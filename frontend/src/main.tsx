
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ThemeProvider } from './app/providers/theme/ThemeProvider';
import { CustomersProvider } from './features/customers/state/CustomersProvider';

import App from './App';

import './index.css';

/**
 * ============================================================
 * PUNTO DE ENTRADA DE REACT
 * ============================================================
 *
 * Aquí configuramos los proveedores globales.
 *
 * ThemeProvider:
 * - Gestiona modo claro, oscuro y sistema.
 *
 * CustomersProvider:
 * - Comparte temporalmente los clientes entre pantallas.
 *
 * App:
 * - Contiene React Router y el resto de la aplicación.
 *
 * El orden es importante: los componentes que necesiten
 * utilizar un contexto deben estar DENTRO de su proveedor.
 *
 * En la Fase 6 revisaremos CustomersProvider para integrar
 * correctamente sesión, organizaciones y datos del servidor.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <CustomersProvider>
        <App />
      </CustomersProvider>
    </ThemeProvider>
  </StrictMode>
);
