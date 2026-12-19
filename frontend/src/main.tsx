
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ThemeProvider } from './app/providers/theme/ThemeProvider';

import App from './App';
import './index.css';

// Los proveedores comerciales se crean dentro de la sesión por organización.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>,
);
