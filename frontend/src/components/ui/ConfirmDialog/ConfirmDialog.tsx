
import { useEffect, useId, useRef } from 'react';

import { Button } from '../Button/Button';

import './ConfirmDialog.css';

/**
 * Propiedades del diálogo de confirmación.
 *
 * El componente es genérico: no sabe qué operación
 * se está confirmando ni modifica datos por sí mismo.
 */
interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;

  /** Estilo de la acción principal. */
  variant?: 'primary' | 'danger';

  /** Acción que confirma la operación. */
  onConfirm: () => void;

  /** Acción para cancelar y cerrar el diálogo. */
  onCancel: () => void;
}

/**
 * ============================================================
 * CONFIRM DIALOG
 * ============================================================
 *
 * Diálogo modal reutilizable para operaciones importantes.
 *
 * Utiliza el elemento nativo <dialog>, que proporciona
 * comportamiento modal y gestión de foco del navegador.
 *
 * El padre decide cuándo montarlo y desmontarlo:
 *
 * {isOpen && <ConfirmDialog ... />}
 *
 * Este componente no tiene conocimiento de clientes,
 * oportunidades ni ninguna entidad de negocio.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  // Referencia al diálogo nativo.
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Identificadores únicos para accesibilidad.
  const titleId = useId();
  const descriptionId = useId();

  /**
   * Abre el diálogo cuando React monta el componente.
   *
   * Al desmontarse restauramos el scroll anterior
   * y cerramos el diálogo si sigue abierto.
   *
   * Este cleanup también es importante con StrictMode.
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
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        // Escape solicita el cierre desde el componente padre.
        event.preventDefault();
        onCancel();
      }}
      onClick={(event) => {
        // Un clic sobre el fondo también cancela.
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="confirm-dialog__content">
        <h2 id={titleId} className="confirm-dialog__title">
          {title}
        </h2>

        <p
          id={descriptionId}
          className="confirm-dialog__description"
        >
          {description}
        </p>

        <div className="confirm-dialog__actions">
          {/*
           * Damos el foco inicial a Cancelar.
           *
           * Es una buena práctica para confirmaciones
           * de acciones delicadas: el usuario no ejecuta
           * accidentalmente la acción principal al pulsar Enter.
           */}
          <Button
            type="button"
            variant="secondary"
            autoFocus
            onClick={onCancel}
          >
            Cancelar
          </Button>

          <Button
            type="button"
            variant={variant}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
