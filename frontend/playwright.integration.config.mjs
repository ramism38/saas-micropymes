import { defineConfig } from '@playwright/test';
import base from './playwright.config.mjs';

// Solo para el backend local. Estos recorridos crean usuarios de prueba.
// Validamos el bundle de producción con el proxy local de Vite.
export default defineConfig({
  ...base,
  testDir: './tests/integration',
  webServer: {
    ...base.webServer,
    command: 'npm run preview -- --host 127.0.0.1 --port 5174 --strictPort',
  },
});
