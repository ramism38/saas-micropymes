import { expect, test } from '@playwright/test';

const button = (page, name) => page.getByRole('button', { name, exact: true });

async function schedule(page) {
  await button(page, 'Nuevo seguimiento').click();
  await page.getByLabel('Fecha y hora local').fill('2026-07-01T14:30');
  await button(page, 'Guardar seguimiento').click();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-07-01T10:00:00Z') });
  // La demo comercial no necesita crear usuarios ni escribir en la base de datos.
  await page.route('**/api/v1/auth/me', route => route.fulfill({ json: {
    id: 'demo', email: 'demo@example.test', firstName: 'Demo', lastName: 'Local',
    organizations: [{ organizationId: 'company', organizationName: 'Demo', role: 'OWNER' }],
  } }));
  await page.goto('/opportunities/opportunity-3');
});

test('la ficha y el Dashboard comparten la agenda de hoy', async ({ page }) => {
  await schedule(page);
  await button(page, 'Editar').click();
  await page.getByLabel('Tipo de contacto').selectOption('EMAIL');
  await button(page, 'Guardar seguimiento').click();
  const dashboard = page.getByRole('link', { name: 'Dashboard' });
  await dashboard.click();
  const totals = page.locator('.summary-card__value');
  await expect(totals).toHaveText(['3', '1', '0', '1']);
  await page.locator('.dashboard-follow-up-item').click();
  await button(page, 'Completar').click();
  await expect(page.getByText('Seguimiento completado', { exact: true })).toBeVisible();
  await dashboard.click();
  await expect(totals).toHaveText(['3', '0', '0', '0']);
});

test('aceptar cierra, cancela pendientes y bloquea la reapertura', async ({ page }) => {
  await schedule(page);
  await button(page, 'Registrar actividad').click();
  await expect(page.locator('[name=type] option')).toHaveText([
    'Nota', 'Llamada', 'Correo', 'Reunión', 'Otro',
  ]);
  await page.getByLabel('Descripción', { exact: true }).fill('Interés confirmado');
  await button(page, 'Guardar actividad').click();
  await expect(page.getByText('Interés confirmado')).toBeVisible();
  const stage = page.locator('#opportunity-status-select');
  for (const action of ['Rechazar presupuesto', 'Aceptar presupuesto']) {
    await button(page, 'Nuevo presupuesto').click();
    await page.getByLabel('Importe').fill('125.50');
    await button(page, 'Guardar borrador').click();
    await button(page, 'Editar borrador').click();
    await page.getByLabel('Importe').fill('250');
    await button(page, 'Guardar borrador').click();
    await button(page, 'Marcar como enviado').click();
    await button(page, 'Confirmar').click();
    await expect(stage).toHaveValue('PROPOSAL_SENT');
    await button(page, action).click();
    await button(page, 'Confirmar').click();
  }
  await expect(stage).toHaveValue('WON');
  await expect(stage).toBeDisabled();
  await expect(page.getByText('Cancelado', { exact: true })).toBeVisible();
  await expect(page.getByText('250,00 EUR · Aceptado')).toBeVisible();
  await expect(page.getByText('Presupuesto enviado', { exact: true })).toHaveCount(2);
});

test('un presupuesto enviado caduca y deja una actividad', async ({ page }) => {
  await button(page, 'Nuevo presupuesto').click();
  await page.getByLabel('Importe').fill('90');
  await page.getByLabel('Vencimiento (hora local)').fill('2026-07-01T12:01');
  await button(page, 'Guardar borrador').click();
  await button(page, 'Marcar como enviado').click();
  await button(page, 'Confirmar').click();
  await expect(button(page, 'Aceptar presupuesto')).toBeVisible();
  await page.clock.fastForward(65000);
  await expect(page.getByText('Presupuesto caducado', { exact: true })).toBeVisible();
  await expect(button(page, 'Aceptar presupuesto')).toHaveCount(0);
});

test('la navegación móvil se cierra con Escape y al cambiar de página', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const menu = button(page, 'Abrir navegación');
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await menu.click();
  await page.getByRole('link', { name: 'Seguimientos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Seguimientos' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
