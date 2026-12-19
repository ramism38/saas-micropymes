
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ThemeProvider } from './app/providers/theme/ThemeProvider';

import { CustomersProvider } from './features/customers/state/CustomersProvider';
import { OpportunitiesProvider } from './features/opportunities/state/OpportunitiesProvider';

import App from './App';

import './index.css';

/**
 * ============================================================
 * PUNTO DE ENTRADA DE LA APLICACIÓN
 * ============================================================
 *
 * Configuramos los proveedores compartidos.
 *
 * 1. ThemeProvider:
 *    Preferencias y apariencia visual.
 *
 * 2. CustomersProvider:
 *    Estado temporal de los clientes.
 *
 * 3. OpportunitiesProvider:
 *    Estado temporal de las oportunidades.
 *
 * OpportunitiesProvider está DENTRO de CustomersProvider
 * porque necesita utilizar useCustomers() para comprobar
 * los clientes y registrar sus nuevas oportunidades.
 *
 * Ninguno de estos estados se guarda todavía en PostgreSQL.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <CustomersProvider>
        <OpportunitiesProvider>
          <App />
        </OpportunitiesProvider>
      </CustomersProvider>
    </ThemeProvider>
  </StrictMode>,
);
