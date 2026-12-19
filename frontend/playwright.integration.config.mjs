import { defineConfig } from '@playwright/test';
import base from './playwright.config.mjs';

// Solo para el backend local. Estos recorridos crean usuarios de prueba.
export default defineConfig({ ...base, testDir: './tests/integration' });
