
import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';

import './Drawer.css';

/**
 * Propiedades de nuestro panel lateral reutilizable.
 *
 * El Drawer no gestiona formularios ni lógica de negocio.
 * Únicamente muestra contenido en un panel modal.
 */
interface DrawerProps {
  // Título accesible y visible en la cabecera.
  title: string;

  // Explicación opcional situada debajo del título.
  description?: string;

  // Contenido que se mostrará dentro del panel.
  children: ReactNode;

  // Función que ejecuta el componente padre para cerrarlo.
  onClose: () => void;
}

/**
 * Drawer genérico del Design System.
 *
 * Utilizamos un <dialog> nativo para obtener:
 * - comportamiento modal;
 * - gestión básica del foco mediante el navegador;
 * - soporte de teclado;
 * - una capa oscura detrás del panel.
 *
 * El componente padre controla cuándo existe el Drawer:
 *
 * {isOpen && <Drawer ... />}
 */
export function Drawer({
  title,
  description,
  children,
  onClose,
}: DrawerProps) {
  // Referencia al elemento HTML <dialog>.
  // La necesitamos para llamar a showModal() y close().
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Identificadores únicos utilizados por los atributos ARIA.
  const titleId = useId();
  const descriptionId = useId();

  /**
   * Sincroniza el ciclo de vida de React con el diálogo del navegador.
   *
   * Cuando el componente se monta:
   * 1. Abre el panel como modal.
   * 2. Impide el scroll del contenido de fondo.
   *
   * Cuando se desmonta:
   * 1. Restaura el scroll anterior.
   * 2. Cierra el diálogo.
   *
   * El cleanup también permite funcionar correctamente con StrictMode.
   */
  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;

      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}

      /*
       * Al pulsar Escape, pedimos al componente padre que cierre
       * el panel. Prevenimos el cierre automático para que el estado
       * de React siga siendo la única fuente de verdad.
       */
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}

      /*
       * Un clic directamente sobre el fondo del diálogo
       * también permite cerrarlo.
       *
       * Comprobamos target === currentTarget para no cerrarlo
       * cuando el usuario pulsa un campo o botón interior.
       */
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="drawer__header">
        <div className="drawer__heading">
          <h2 id={titleId} className="drawer__title">
            {title}
          </h2>

          {description && (
            <p id={descriptionId} className="drawer__description">
              {description}
            </p>
          )}
        </div>

        <button
          type="button"
          className="drawer__close"
          onClick={onClose}
          aria-label="Cerrar panel"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      {/*
       * El contenido se recibe desde children.
       * Así el Drawer puede utilizarse con cualquier formulario.
       */}
      <div className="drawer__body">
        {children}
      </div>
    </dialog>
  );
}
