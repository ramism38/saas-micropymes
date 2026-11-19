import type {
  ButtonHTMLAttributes,
  ReactNode,
} from 'react';

import './Button.css';

/**
 * Variantes visuales disponibles para los botones del SaaS.
 *
 * - primary: acción principal de una pantalla.
 * - secondary: acción secundaria.
 * - ghost: acción discreta.
 * - danger: acción potencialmente destructiva.
 */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger';

/**
 * Propiedades específicas de nuestro componente Button.
 *
 * Extendemos ButtonHTMLAttributes para seguir soportando todas las
 * propiedades normales de un <button> HTML:
 *
 * - disabled
 * - type
 * - onClick
 * - aria-label
 * - title
 * - etc.
 */
interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Contenido visible dentro del botón.
   *
   * Puede ser texto, un icono o una combinación de ambos.
   */
  children: ReactNode;

  /**
   * Variante visual.
   *
   * Si no se especifica ninguna, utilizamos "primary".
   */
  variant?: ButtonVariant;
}

/**
 * Botón reutilizable del Design System.
 *
 * Centralizar los botones evita que cada pantalla cree estilos diferentes
 * para la misma clase de acción.
 */
export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...buttonProps
}: ButtonProps) {
  /**
   * Construimos las clases CSS de forma que se puedan añadir clases
   * adicionales desde una pantalla concreta cuando sea necesario.
   */
  const buttonClassName = [
    'button',
    `button--${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      className={buttonClassName}
      type={type}
      {...buttonProps}
    >
      {children}
    </button>
  );
}