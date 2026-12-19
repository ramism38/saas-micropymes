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
