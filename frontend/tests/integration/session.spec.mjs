import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

const button = (page, name) => page.getByRole('button', { name, exact: true });

async function register(page, organization) {
  const email = randomUUID() + '@example.test';
  const password = randomUUID();
  await page.goto('/register');
  await page.getByLabel('Nombre', { exact: true }).fill('Prueba');
  await page.getByLabel('Apellidos').fill('Local');
  await page.getByLabel('Organización').fill(organization);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await button(page, 'Crear cuenta').click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return { email, password };
}

test('la sesión exige CSRF y se invalida al salir', async ({ page }) => {
  await page.goto('/customers');
  await expect(page).toHaveURL(/\/login$/);
  const credentials = await register(page, 'Sesión local');
  await page.reload();
  await expect(page.getByLabel('Organización activa')).toContainText('Sesión local');
  const denied = await page.request.post('/api/v1/auth/logout');
  expect(denied.status()).toBe(403);
  await button(page, 'Cerrar sesión').click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get('/api/v1/auth/me')).status()).toBe(401);
  await page.getByLabel('Correo electrónico').fill(credentials.email);
  await page.getByLabel('Contraseña').fill(credentials.password);
  await button(page, 'Iniciar sesión').click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('aislamiento, administración de miembros y cambio de organización', async ({ page, browser }) => {
  await register(page, 'Empresa A');
  const id = await page.getByLabel('Organización activa').inputValue();
  const path = '/api/v1/organizations/' + id;
  const other = await browser.newPage({ baseURL: 'http://127.0.0.1:5174' });
  const guest = await register(other, 'Empresa B');
  expect((await other.request.get(path + '/members')).status()).toBe(404);

  await page.getByRole('link', { name: 'Organización', exact: true }).click();
  await expect(page.getByText('Debe quedar al menos un propietario.')).toBeVisible();
  await expect(button(page, 'Desactivar')).toHaveCount(0);
  await page.getByLabel('Nombre de la organización').fill('Empresa A actualizada');
  await button(page, 'Guardar organización').click();
  await expect(page.getByLabel('Organización activa')).toContainText('Empresa A actualizada');
  await page.getByLabel('Correo de una cuenta existente').fill(guest.email);
  await button(page, 'Añadir miembro').click();
  const row = page.locator('article').filter({ hasText: guest.email });
  await expect(row).toContainText('Miembro');

  await other.goto('/organization');
  await other.getByLabel('Organización activa').selectOption(id);
  await expect(other.getByText('Empresa A actualizada · Miembro')).toBeVisible();
  await expect(button(other, 'Añadir miembro')).toHaveCount(0);
  await other.reload();
  await expect(other.getByLabel('Organización activa')).toHaveValue(id);
  // Con CSRF válido, el servidor debe seguir rechazando una escritura de MEMBER.
  const status = await other.evaluate(async path => {
    await fetch('/api/v1/auth/csrf');
    const token = document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN=')).split('=')[1];
    const response = await fetch(path, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token },
      body: JSON.stringify({ name: 'Cambio no autorizado' }),
    });
    return [response.status, (await response.json()).code];
  }, path);
  expect(status).toEqual([403, 'OWNER_PERMISSION_REQUIRED']);

  await row.getByRole('button', { name: 'Hacer propietario' }).click();
  await button(page, 'Confirmar').click();
  await expect(row).toContainText('Propietario');
  await row.getByRole('button', { name: 'Cambiar a miembro' }).click();
  await button(page, 'Confirmar').click();
  await expect(row).toContainText('Miembro');
  await row.getByRole('button', { name: 'Desactivar' }).click();
  await button(page, 'Confirmar').click();
  await expect(page.getByText('Debe quedar al menos un propietario.')).toBeVisible();
  await expect(row).toHaveCount(0);
  expect((await other.request.get(path)).status()).toBe(404);
  await other.close();
});

test('ciclo comercial real con presupuesto, seguimiento, prioridad e historial', async ({ page }) => {
  await register(page, 'Ciclo comercial');
  const id = await page.getByLabel('Organización activa').inputValue();
  const base = '/api/v1/organizations/' + id;
  await page.request.get('/api/v1/auth/csrf');
  const cookie = (await page.context().cookies()).find(c => c.name === 'XSRF-TOKEN');
  async function request(path, method = 'GET', data) {
    const response = await page.request.fetch(base + path, {
      method, data, headers: { 'X-XSRF-TOKEN': cookie.value },
    });
    expect(response.ok(), method + ' ' + path + ' · ' + response.status()).toBeTruthy();
    if (response.status() !== 204) return response.json();
  }

  const customer = await request('/customers', 'POST', { name: 'Cliente de integración' });
  const opportunity = await request('/opportunities', 'POST', {
    title: 'Contrato anual', customerId: customer.id, estimatedValue: 200, currency: 'EUR',
  });
  const item = '/opportunities/' + opportunity.id;
  const task = await request(item + '/follow-ups', 'POST', {
    scheduledAt: new Date(Date.now() - 60000).toISOString(), type: 'CALL',
  });
  expect(task.overdue).toBe(true);
  expect((await request('/customers?size=100')).items[0].id).toBe(customer.id);
  expect((await request('/opportunities?size=100')).items[0].id).toBe(opportunity.id);
  expect((await request('/dashboard/today')).summary.overdueFollowUps).toBe(1);
  expect((await request('/opportunity-priorities'))[0].opportunityId).toBe(opportunity.id);
  await request(item + '/activities', 'POST', { type: 'NOTE', description: 'Interés' });
  const quote = await request(item + '/quotes', 'POST', { currency: 'EUR', amount: 150 });
  await request('/quotes/' + quote.id + '/send', 'POST');
  await request('/quotes/' + quote.id + '/accept', 'POST');
  expect((await request(item)).status).toBe('WON');
  expect((await request('/follow-ups')).items[0].status).toBe('CANCELLED');
  expect((await request(item + '/activities')).map(a => a.type)).toEqual(
    expect.arrayContaining(['NOTE', 'QUOTE_SENT', 'STATUS_CHANGE']));
  expect((await request('/dashboard/today')).summary.openOpportunities).toBe(0);
  await request(item + '/archive', 'POST');
  await request('/customers/' + customer.id + '/archive', 'POST');
  expect((await request('/customers?archived=true')).items[0].id).toBe(customer.id);
  await request('/customers/' + customer.id + '/restore', 'POST');
  await request(item + '/restore', 'POST');
});

test('la interfaz comercial persiste tras recargar y refleja el cierre en Dashboard', async ({ page }) => {
  await register(page, 'Prueba UI');
  const link = name => page.getByRole('link', { name, exact: true });
  const click = name => button(page, name).click({ timeout: 5000 });
  await link('Clientes').click();
  await click('Nuevo cliente');
  await page.getByRole('dialog').getByLabel('Nombre').fill('Cliente comercio');
  await click('Crear cliente');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await link('Oportunidades').click();
  await click('Nueva oportunidad');
  await page.getByLabel('Título de la oportunidad').fill('Venta de prueba');
  await page.getByRole('dialog').locator('select').selectOption({ index: 1 });
  await page.getByLabel(/Valor estimado/).fill('350');
  await click('Crear oportunidad');
  await link('Venta de prueba').click({ timeout: 5000 });
  await click('Nuevo seguimiento');
  await page.getByLabel('Fecha y hora local').fill('2020-05-05T13:05');
  await page.getByLabel('Responsable').selectOption({ index: 1 });
  await click('Guardar seguimiento');
  await expect(page.getByText('Vencido', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Vencido', { exact: true })).toBeVisible();
  await expect(page.getByText('Responsable · Prueba Local')).toBeVisible();
  await click('Editar');
  await page.getByLabel('Responsable').selectOption('');
  await click('Guardar seguimiento');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Vencido', { exact: true })).toBeVisible();
  await expect(page.getByText('Responsable · Prueba Local')).toHaveCount(0);
  await click('Registrar actividad');
  await page.getByLabel('Descripción', { exact: true }).fill('Propuesta revisada');
  await click('Guardar actividad');
  await expect(page.getByText('Propuesta revisada')).toBeVisible();
  await click('Nuevo presupuesto');
  await page.getByLabel('Importe').fill('345.25');
  await click('Guardar borrador');
  await click('Marcar como enviado');
  await click('Confirmar');
  await click('Aceptar presupuesto');
  await click('Confirmar');
  await expect(page.locator('#opportunity-status-select')).toHaveValue('WON');
  await page.reload();
  await expect(page.locator('#opportunity-status-select')).toBeDisabled();
  await expect(page.getByText('Cancelado', { exact: true })).toBeVisible();
  await expect(page.getByText('345,25 EUR · Aceptado')).toBeVisible();
  await click('Archivar oportunidad');
  await click('Confirmar');
  await click('Restaurar oportunidad');
  await click('Confirmar');
  await expect(button(page, 'Archivar oportunidad')).toBeVisible();
  await link('Dashboard').click();
  await expect(page.locator('.summary-card__value')).toHaveText(['0', '0', '0', '0']);
});

test('edición, archivo y restauración en móvil con tema persistente', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await register(page, 'Pruebas de navegación móvil');
  const theme = page.getByLabel('Seleccionar apariencia');
  await theme.selectOption('dark');
  const click = name => button(page, name).click({ timeout: 5000 });
  for (const path of ['dashboard', 'opportunities', 'follow-ups', 'organization', 'customers']) {
    await page.goto('/' + path);
    await expect(theme).toHaveValue('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
  }
  await theme.selectOption('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await theme.selectOption('system');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await click('Nuevo cliente');
  await page.getByRole('dialog').getByLabel('Nombre').fill('Cliente móvil');
  await click('Crear cliente');
  await page.getByRole('link', { name: 'Cliente móvil', exact: true }).click({ timeout: 5000 });
  await click('Editar cliente');
  await page.getByRole('dialog').getByLabel('Nombre').fill('Cliente modificado');
  await click('Guardar cambios');
  await expect(page.getByRole('heading', { name: 'Cliente modificado' })).toBeVisible();
  await page.getByLabel('Más acciones del cliente').click();
  await click('Archivar cliente');
  await click('Archivar cliente');
  await click('Restaurar cliente');
  await expect(button(page, 'Editar cliente')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Cliente modificado' })).toBeVisible();
});
