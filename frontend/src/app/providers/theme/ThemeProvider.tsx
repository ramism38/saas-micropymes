
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';

import type { ReactNode } from 'react';

import { ThemeContext } from './ThemeContext';

import type {
  ResolvedTheme,
  ThemePreference,
} from './theme.types';

/**
 * ============================================================
 * CONFIGURACIÓN DEL SISTEMA DE TEMAS
 * ============================================================
 *
 * Preferencias disponibles:
 *
 * light  -> Siempre claro.
 * dark   -> Siempre oscuro.
 * system -> Sigue la configuración del sistema operativo.
 *
 * La selección se guarda en localStorage para conservarla
 * cuando se cierra y vuelve a abrir el navegador.
 */

/** Nombre utilizado para guardar la preferencia. */
const THEME_STORAGE_KEY = 'saas-micropymes-theme';

/** Media query que indica si el sistema utiliza modo oscuro. */
const SYSTEM_DARK_MODE_QUERY =
  '(prefers-color-scheme: dark)';

/**
 * Comprueba si una cadena corresponde a una preferencia válida.
 *
 * Aunque la aplicación controla qué valores guarda, localStorage
 * podría contener información antigua o modificada manualmente.
 */
function isThemePreference(
  value: string | null,
): value is ThemePreference {
  return (
    value === 'light' ||
    value === 'dark' ||
    value === 'system'
  );
}

/**
 * Recupera la preferencia inicial del usuario.
 *
 * Si todavía no existe ninguna preferencia válida,
 * utilizamos "system" como valor predeterminado.
 *
 * La función se proporciona a useState para ejecutarse
 * únicamente durante la inicialización del estado.
 */
function getInitialThemePreference(): ThemePreference {
  const storedTheme = window.localStorage.getItem(
    THEME_STORAGE_KEY,
  );

  return isThemePreference(storedTheme)
    ? storedTheme
    : 'system';
}

/**
 * ============================================================
 * DETECCIÓN DEL TEMA DEL SISTEMA OPERATIVO
 * ============================================================
 *
 * matchMedia permite consultar preferencias del navegador,
 * como el modo claro u oscuro de Windows.
 *
 * Utilizaremos useSyncExternalStore porque esta información:
 *
 * - existe fuera del estado de React;
 * - puede cambiar mientras la aplicación está abierta;
 * - permite suscribirse a eventos de cambio.
 */

/**
 * Lee la configuración actual del sistema.
 *
 * Devuelve:
 * true  -> Sistema oscuro.
 * false -> Sistema claro.
 *
 * Al devolver un booleano, React puede comparar fácilmente
 * los valores anteriores y nuevos.
 */
function getSystemIsDark(): boolean {
  return window.matchMedia(
    SYSTEM_DARK_MODE_QUERY,
  ).matches;
}

/**
 * Suscribe React a los cambios de apariencia del sistema.
 *
 * callback es una función proporcionada por React.
 * Debemos ejecutarla cuando cambie la media query.
 *
 * Devuelve una función de limpieza para eliminar el listener
 * cuando React deje de necesitar la suscripción.
 *
 * Esta función se declara FUERA del componente para mantener
 * una referencia estable entre renderizados.
 */
function subscribeToSystemTheme(
  callback: () => void,
): () => void {
  const mediaQuery = window.matchMedia(
    SYSTEM_DARK_MODE_QUERY,
  );

  mediaQuery.addEventListener('change', callback);

  return () => {
    mediaQuery.removeEventListener('change', callback);
  };
}

/**
 * Valor de referencia para entornos con renderizado en servidor.
 *
 * Nuestro proyecto utiliza Vite como SPA de navegador,
 * pero dejamos esta función para definir explícitamente
 * un comportamiento inicial seguro fuera del navegador.
 */
function getServerSystemIsDark(): boolean {
  return false;
}

/**
 * ============================================================
 * RESOLUCIÓN DEL TEMA
 * ============================================================
 *
 * Diferenciamos:
 *
 * theme         -> Preferencia elegida por el usuario.
 * resolvedTheme -> Tema visual aplicado realmente.
 *
 * Ejemplo:
 *
 * theme = "system"
 * sistema operativo = oscuro
 * resolvedTheme = "dark"
 */

/**
 * Calcula el tema visual real.
 *
 * IMPORTANTE:
 * Esta función no modifica estados ni elementos HTML.
 * Solamente calcula un resultado a partir de sus argumentos.
 */
function resolveTheme(
  preference: ThemePreference,
  systemIsDark: boolean,
): ResolvedTheme {
  if (preference === 'system') {
    return systemIsDark ? 'dark' : 'light';
  }

  return preference;
}

/** Propiedades que recibe nuestro proveedor. */
interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * ============================================================
 * THEME PROVIDER
 * ============================================================
 *
 * Proveedor global de apariencia.
 *
 * Responsabilidades:
 *
 * 1. Recordar la preferencia del usuario.
 * 2. Detectar cambios de apariencia del sistema.
 * 3. Calcular qué tema debe mostrarse.
 * 4. Aplicar data-theme al elemento <html>.
 * 5. Guardar la preferencia en localStorage.
 * 6. Compartir theme, resolvedTheme y setTheme.
 *
 * No necesitamos dos estados independientes.
 *
 * theme es el único estado propio del proveedor.
 * resolvedTheme se calcula a partir de theme y systemIsDark.
 *
 * Así evitamos estados duplicados y renderizados innecesarios.
 */
export function ThemeProvider({
  children,
}: ThemeProviderProps) {
  /**
   * Preferencia seleccionada por el usuario.
   *
   * El estado se inicializa leyendo localStorage.
   */
  const [theme, setTheme] = useState<ThemePreference>(
    getInitialThemePreference,
  );

  /**
   * Observamos si el sistema operativo está en modo oscuro.
   *
   * useSyncExternalStore realiza tres operaciones:
   *
   * - Consulta el valor actual mediante getSystemIsDark.
   * - Se suscribe a cambios mediante subscribeToSystemTheme.
   * - Notifica a React cuando la preferencia cambia.
   *
   * No necesitamos actualizar un useState manualmente
   * dentro de un useEffect.
   */
  const systemIsDark = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemIsDark,
    getServerSystemIsDark,
  );

  /**
   * Calculamos directamente el tema que debe mostrarse.
   *
   * No es un estado adicional porque ya disponemos
   * de toda la información necesaria para obtenerlo.
   *
   * Esta es la modificación principal que resuelve
   * el error react-hooks/set-state-in-effect.
   */
  const resolvedTheme = resolveTheme(
    theme,
    systemIsDark,
  );

  /**
   * Sincroniza el tema calculado con el documento HTML.
   *
   * El efecto solamente modifica un sistema externo:
   * el DOM del navegador.
   *
   * No ejecuta setState, por lo que no provoca
   * una actualización adicional del estado de React.
   */
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  /**
   * Guarda la preferencia elegida por el usuario.
   *
   * Almacenamos "system", "light" o "dark".
   *
   * No guardamos resolvedTheme porque, cuando se selecciona
   * "system", queremos que la aplicación pueda adaptarse
   * automáticamente a cambios futuros del sistema operativo.
   */
  useEffect(() => {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      theme,
    );
  }, [theme]);

  /**
   * Compartimos la información del tema mediante React Context.
   *
   * useMemo evita crear innecesariamente un nuevo objeto
   * cuando las dependencias no han cambiado.
   *
   * setTheme es la función estable proporcionada por useState.
   */
  const contextValue = useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
    }),
    [theme, resolvedTheme],
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}
