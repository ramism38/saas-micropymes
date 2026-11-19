
import type { ChangeEvent } from 'react';

import {
  Monitor,
  Moon,
  Sun,
} from 'lucide-react';

import { useTheme } from '../../../app/providers/theme/useTheme';

import type {
  ThemePreference,
} from '../../../app/providers/theme/theme.types';

import './ThemeSelector.css';

/**
 * ============================================================
 * THEME SELECTOR
 * ============================================================
 *
 * Permite cambiar la apariencia de la aplicación.
 *
 * Opciones:
 *
 * - Sistema
 * - Claro
 * - Oscuro
 *
 * Este componente NO implementa la lógica del tema.
 *
 * La selección, persistencia y aplicación al documento
 * siguen siendo responsabilidad de ThemeProvider.
 */

/**
 * Verifica que el valor seleccionado sea uno de los admitidos.
 *
 * Los valores procedentes de un <select> son strings.
 * Con esta función evitamos asumir que cualquier string
 * puede convertirse directamente en ThemePreference.
 */
function isThemePreference(
  value: string,
): value is ThemePreference {
  return (
    value === 'light' ||
    value === 'dark' ||
    value === 'system'
  );
}

/**
 * Componente visual para seleccionar la apariencia.
 *
 * Obtiene del contexto:
 *
 * - theme: preferencia actual del usuario.
 * - setTheme: función para cambiar esa preferencia.
 *
 * No necesita conocer localStorage ni matchMedia.
 */
export function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  /**
   * Se ejecuta cuando el usuario selecciona una opción.
   *
   * Validamos el valor y después pedimos al ThemeProvider
   * que cambie la preferencia.
   */
  function handleThemeChange(
    event: ChangeEvent<HTMLSelectElement>,
  ) {
    const selectedTheme = event.target.value;

    if (isThemePreference(selectedTheme)) {
      setTheme(selectedTheme);
    }
  }

  return (
    <div className="theme-selector">
      {/*
       * ========================================================
       * ICONO DE APARIENCIA
       * ========================================================
       *
       * Representa la PREFERENCIA seleccionada.
       *
       * Por ejemplo, si theme === "system" mostramos Monitor,
       * aunque Windows esté actualmente en modo oscuro.
       *
       * Utilizamos componentes Lucide directamente.
       * No creamos un componente dinámico durante el renderizado.
       */}

      {theme === 'light' && (
        <Sun
          className="theme-selector__icon"
          size={18}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}

      {theme === 'dark' && (
        <Moon
          className="theme-selector__icon"
          size={18}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}

      {theme === 'system' && (
        <Monitor
          className="theme-selector__icon"
          size={18}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}

      {/*
       * ========================================================
       * SELECTOR NATIVO
       * ========================================================
       *
       * Mantenemos un <select> HTML para aprovechar:
       *
       * - navegación por teclado;
       * - soporte de accesibilidad del navegador;
       * - comportamiento estándar de formularios.
       *
       * value convierte el select en un control gestionado
       * por el estado de React.
       */}
      <select
        className="theme-selector__select"
        aria-label="Seleccionar apariencia"
        value={theme}
        onChange={handleThemeChange}
      >
        <option value="system">
          Sistema
        </option>

        <option value="light">
          Claro
        </option>

        <option value="dark">
          Oscuro
        </option>
      </select>
    </div>
  );
}
