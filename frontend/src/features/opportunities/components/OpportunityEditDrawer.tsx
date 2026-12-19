import { useOpportunities } from '../state/useOpportunities';
import { errorMessage } from '../../../api/client';

import { useId, useState } from 'react';

import type { FormEvent } from 'react';

import { Button } from '../../../components/ui/Button/Button';
import { Drawer } from '../../../components/ui/Drawer/Drawer';

import type {
  OpportunityEditData,
  OpportunityListItem,
} from '../types/opportunity.types';

import type {
  UpdateOpportunityResult,
} from '../state/OpportunitiesContext';

import '../OpportunityForm.css';

/**
 * Valores internos del formulario.
 *
 * estimatedValue se mantiene inicialmente como texto
 * porque los controles HTML trabajan con strings.
 */
interface EditFormValues {
  title: string;
  description: string;
  estimatedValue: string;
}

/** Errores que pueden aparecer junto a los campos. */
interface EditFormErrors {
  title?: string;
  estimatedValue?: string;
}

/**
 * Propiedades del formulario de edición.
 *
 * opportunity:
 *   Contiene los datos actuales que vamos a precargar.
 *
 * customerName:
 *   Nombre del cliente asociado, solo para mostrarlo.
 *
 * onSave:
 *   Solicita al proveedor que guarde los cambios.
 *
 * onClose:
 *   Cierra el panel sin modificar los datos.
 */
interface OpportunityEditDrawerProps {
  opportunity: OpportunityListItem;
  customerName: string;

  onSave: (
    data: OpportunityEditData,
  ) => Promise<UpdateOpportunityResult>;

  onClose: () => void;
}

/**
 * ============================================================
 * OPPORTUNITY EDIT DRAWER
 * ============================================================
 *
 * Permite modificar los campos comerciales de una oportunidad.
 *
 * El formulario no modifica directamente el estado compartido.
 * Su responsabilidad es:
 *
 * 1. Mostrar los valores actuales.
 * 2. Permitir modificarlos.
 * 3. Validarlos.
 * 4. Entregarlos mediante onSave().
 * 5. Mostrar los errores de la operación.
 *
 * El proveedor es quien actualiza realmente la oportunidad.
 */
export function OpportunityEditDrawer({
  opportunity,
  customerName,
  onSave,
  onClose,
}: OpportunityEditDrawerProps) {
  /**
   * Inicializamos el formulario utilizando los datos
   * actuales de la oportunidad.
   *
   * Como el drawer solo se monta cuando está abierto,
   * estos valores se cargan nuevamente en cada apertura.
   */
  const [values, setValues] = useState<EditFormValues>(
    () => ({
      title: opportunity.title,
      description: opportunity.description ?? '',

      estimatedValue:
        opportunity.estimatedValue === undefined
          ? ''
          : String(opportunity.estimatedValue),
    }),
  );

  /** Mensajes de validación. */
  const { defaultCurrency } = useOpportunities();
  const [errors, setErrors] = useState<EditFormErrors>({});

  /** Error general devuelto desde el proveedor. */
  const [formError, setFormError] = useState<string | null>(
    null,
  );

  /** IDs únicos para asociar etiquetas y controles. */
  const formId = useId();

  const titleId = `${formId}-title`;
  const customerId = `${formId}-customer`;
  const descriptionId = `${formId}-description`;
  const amountId = `${formId}-amount`;

  /**
   * ==========================================================
   * ACTUALIZAR CAMPOS
   * ==========================================================
   *
   * Al escribir, actualizamos el valor correspondiente.
   *
   * También retiramos los errores antiguos para que
   * no permanezcan visibles mientras el usuario corrige.
   */
  function updateField(
    field: keyof EditFormValues,
    value: string,
  ) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    if (field === 'title' || field === 'estimatedValue') {
      setErrors((current) => ({
        ...current,
        [field]: undefined,
      }));
    }

    setFormError(null);
  }

  /**
   * ==========================================================
   * VALIDAR Y GUARDAR
   * ==========================================================
   *
   * Comprobamos los datos antes de llamar al proveedor.
   */
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const nextErrors: EditFormErrors = {};

    /**
     * TÍTULO
     *
     * No puede quedar vacío ni contener solamente espacios.
     */
    const title = values.title.trim();

    if (!title) {
      nextErrors.title =
        'El título de la oportunidad es obligatorio.';
    }

    /**
     * VALOR ESTIMADO
     *
     * Es opcional.
     *
     * Aceptamos un número no negativo con un máximo
     * de dos cifras decimales.
     *
     * Admitimos tanto 1250.50 como 1250,50.
     */
    const amountText = values.estimatedValue.trim();

    let estimatedValue: number | undefined;

    if (amountText !== '') {
      const normalizedAmount = amountText.replace(',', '.');

      const isValidFormat =
        /^\d+(?:\.\d{1,2})?$/.test(normalizedAmount);

      if (!isValidFormat) {
        nextErrors.estimatedValue =
          'Introduce un importe válido con un máximo ' +
          'de dos decimales.';
      } else {
        const parsedAmount = Number(normalizedAmount);

        if (!Number.isFinite(parsedAmount)) {
          nextErrors.estimatedValue =
            'El importe introducido no es válido.';
        } else {
          estimatedValue = parsedAmount;
        }
      }
    }

    if (opportunity.estimatedValue !== undefined && estimatedValue === undefined) {
      nextErrors.estimatedValue ??= 'El servidor no permite borrar un importe ya registrado.';
    }
    // Mostramos los errores de validación detectados.
    setErrors(nextErrors);

    if (
      nextErrors.title ||
      nextErrors.estimatedValue
    ) {
      return;
    }

    /**
     * Construimos el objeto con los campos editables.
     *
     * No incluimos:
     * - customerId;
     * - status;
     * - priorityLevel;
     * - priorityScore.
     *
     * De esa forma este formulario no puede modificar
     * por accidente ninguna de esas propiedades.
     */
    const editData: OpportunityEditData = {
      title,
      description: values.description.trim() || undefined,
      estimatedValue,
    };

    let result;
    setSaving(true);
    try {
      result = await onSave(editData);
    } catch (cause) {
      setFormError(errorMessage(cause));
      return;
    } finally {
      setSaving(false);
    }

    /**
     * Si se ha guardado correctamente, el componente padre
     * cerrará el drawer y actualizará la ficha.
     */
    if (result.ok) {
      return;
    }

    /**
     * Convertimos los errores de negocio en mensajes
     * comprensibles para el usuario.
     */
    switch (result.reason) {
      case 'not-found':
        setFormError(
          'La oportunidad ya no está disponible.',
        );
        break;

      case 'customer-not-found':
        setFormError(
          'No hemos encontrado el cliente asociado.',
        );
        break;

      case 'customer-archived':
        setFormError(
          'No puedes editar una oportunidad de un ' +
          'cliente archivado.',
        );
        break;

      case 'invalid-data':
        setFormError(
          'Los datos introducidos no son válidos.',
        );
        break;
    }
  }

  return (
    <Drawer
      title="Editar oportunidad"
      description="Actualiza los datos comerciales de esta oportunidad."
      onClose={onClose}
    >
      <form
        className="opportunity-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="opportunity-form__fields">
          {/* TÍTULO */}
          <div className="opportunity-form__field">
            <label htmlFor={titleId}>
              Título de la oportunidad
              <span aria-hidden="true"> *</span>
            </label>

            <input
              id={titleId}
              type="text"
              autoFocus
              value={values.title}
              aria-required="true"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title
                  ? `${titleId}-error`
                  : undefined
              }
              onChange={(event) =>
                updateField('title', event.target.value)
              }
            />

            {errors.title && (
              <span
                id={`${titleId}-error`}
                className="opportunity-form__error"
                role="alert"
              >
                {errors.title}
              </span>
            )}
          </div>

          {/*
           * CLIENTE ASOCIADO
           *
           * Mostramos el cliente, pero no permitimos
           * modificar la relación en este bloque.
           */}
          <div className="opportunity-form__field">
            <label id={customerId}>Cliente asociado</label>

            <div
              className="opportunity-form__readonly"
              aria-labelledby={customerId}
            >
              {customerName}
            </div>

            <p className="opportunity-form__hint">
              La reasignación de clientes se incorporará
              en un bloque posterior.
            </p>
          </div>

          {/* DESCRIPCIÓN */}
          <div className="opportunity-form__field">
            <label htmlFor={descriptionId}>
              Descripción
            </label>

            <textarea
              id={descriptionId}
              rows={4}
              value={values.description}
              placeholder="Información sobre la oportunidad..."
              onChange={(event) =>
                updateField('description', event.target.value)
              }
            />
          </div>

          {/* VALOR ESTIMADO */}
          <div className="opportunity-form__field">
            <label htmlFor={amountId}>
              Valor estimado ({opportunity.currency ?? defaultCurrency ?? 'EUR'})
            </label>

            <input
              id={amountId}
              type="text"
              inputMode="decimal"
              value={values.estimatedValue}
              placeholder="Ej. 2500,00"
              aria-invalid={Boolean(errors.estimatedValue)}
              aria-describedby={
                errors.estimatedValue
                  ? `${amountId}-error`
                  : undefined
              }
              onChange={(event) =>
                updateField('estimatedValue', event.target.value)
              }
            />

            {errors.estimatedValue && (
              <span
                id={`${amountId}-error`}
                className="opportunity-form__error"
                role="alert"
              >
                {errors.estimatedValue}
              </span>
            )}
          </div>

          {/*
           * ERROR GENERAL
           *
           * Aparece cuando el proveedor rechaza la operación.
           */}
          {formError && (
            <p
              className="opportunity-form__general-error"
              role="alert"
            >
              {formError}
            </p>
          )}
        </div>

        {/* ACCIONES DEL FORMULARIO */}
        <div className="opportunity-form__footer">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Cancelar
          </Button>

          <Button type="submit" disabled={saving}>
            Guardar cambios
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
