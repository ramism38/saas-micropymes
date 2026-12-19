import { useOpportunities } from '../state/useOpportunities';
import { errorMessage } from '../../../api/client';

import { useId, useState } from 'react';

import type { FormEvent } from 'react';

import { Button } from '../../../components/ui/Button/Button';
import { Drawer } from '../../../components/ui/Drawer/Drawer';

import { useCustomers } from '../../customers/state/useCustomers';

import type {
  OpportunityFormData,
} from '../types/opportunity.types';

import type {
  CreateOpportunityResult,
} from '../state/OpportunitiesContext';

import '../OpportunityForm.css';

/**
 * ============================================================
 * PROPIEDADES DEL FORMULARIO
 * ============================================================
 *
 * onCreate:
 *   Recibe los datos validados y devuelve el resultado
 *   de intentar crear la oportunidad.
 *
 * onClose:
 *   Solicita al componente padre que cierre el drawer.
 *
 * El propio formulario no modifica directamente
 * los datos del proveedor.
 */
interface OpportunityFormDrawerProps {
  onCreate: (
    data: OpportunityFormData,
  ) => Promise<CreateOpportunityResult>;

  onClose: () => void;
}

/**
 * Valores internos del formulario.
 *
 * Utilizamos strings incluso para el valor económico.
 * Los inputs de HTML trabajan con texto y debemos validar
 * y convertir el importe antes de guardarlo.
 */
interface OpportunityFormValues {
  title: string;
  customerId: string;
  description: string;
  estimatedValue: string;
}

/**
 * Errores asociados a los campos editables.
 */
interface OpportunityFormErrors {
  title?: string;
  customerId?: string;
  estimatedValue?: string;
}

/**
 * ============================================================
 * OPPORTUNITY FORM DRAWER
 * ============================================================
 *
 * Formulario para crear nuevas oportunidades comerciales.
 *
 * Responsabilidades:
 *
 * 1. Mostrar clientes activos.
 * 2. Gestionar los valores introducidos.
 * 3. Validar los campos.
 * 4. Convertir el importe a un número.
 * 5. Entregar los datos al componente padre.
 * 6. Mostrar errores si la operación no puede realizarse.
 *
 * Por ahora solamente utilizamos el modo creación.
 *
 * Cuando implementemos edición podremos reutilizar
 * gran parte de este formulario.
 */
export function OpportunityFormDrawer({
  onCreate,
  onClose,
}: OpportunityFormDrawerProps) {
  /**
   * Consultamos los clientes desde CustomersProvider.
   *
   * No utilizamos una segunda colección de prueba.
   *
   * Si creamos un cliente en el módulo Clientes,
   * también estará disponible aquí.
   */
  const { defaultCurrency } = useOpportunities();
  const { customers } = useCustomers();

  /**
   * Solamente permitimos seleccionar clientes activos.
   *
   * Los clientes archivados no aparecen entre las opciones
   * disponibles para crear una oportunidad.
   */
  const activeCustomers = customers.filter(
    (customer) => !customer.archived,
  );

  /** Estado de los campos del formulario. */
  const [values, setValues] = useState<OpportunityFormValues>({
    title: '',
    customerId: '',
    description: '',
    estimatedValue: '',
  });

  /** Errores individuales de validación. */
  const [errors, setErrors] = useState<OpportunityFormErrors>({});

  /** Error general devuelto por el proveedor. */
  const [formError, setFormError] = useState<string | null>(
    null,
  );

  /**
   * Identificador único para conectar etiquetas,
   * controles y mensajes de error.
   */
  const formId = useId();

  const titleId = `${formId}-title`;
  const customerId = `${formId}-customer`;
  const descriptionId = `${formId}-description`;
  const estimatedValueId = `${formId}-estimated-value`;

  /**
   * ==========================================================
   * ACTUALIZAR UN CAMPO
   * ==========================================================
   *
   * Esta función nos permite utilizar un único patrón
   * para actualizar cualquiera de los controles.
   *
   * Cuando el usuario modifica un campo, también retiramos
   * el error antiguo correspondiente a ese campo.
   */
  function updateField(
    field: keyof OpportunityFormValues,
    value: string,
  ) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    if (field !== 'description') {
      setErrors((current) => ({
        ...current,
        [field]: undefined,
      }));
    }

    setFormError(null);
  }

  /**
   * ==========================================================
   * VALIDAR Y ENVIAR
   * ==========================================================
   *
   * No dependemos únicamente de las validaciones nativas
   * del navegador.
   *
   * Comprobamos explícitamente las reglas del formulario
   * antes de llamar al proveedor.
   */
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Evita que el navegador recargue la página.
    event.preventDefault();
    if (saving) return;

    const nextErrors: OpportunityFormErrors = {};

    /**
     * TÍTULO
     *
     * Es obligatorio y no puede estar formado
     * solamente por espacios.
     */
    const title = values.title.trim();

    if (!title) {
      nextErrors.title =
        'Introduce un título para la oportunidad.';
    }

    /**
     * CLIENTE
     *
     * Debe existir y estar activo en el momento de guardar.
     *
     * Esto complementa la validación de OpportunitiesProvider.
     */
    const selectedCustomer = customers.find(
      (customer) =>
        customer.id === values.customerId &&
        !customer.archived,
    );

    if (!selectedCustomer) {
      nextErrors.customerId =
        'Selecciona un cliente activo.';
    }

    /**
     * VALOR ESTIMADO
     *
     * Es opcional.
     *
     * Admitimos:
     * - 2500
     * - 2500.50
     * - 2500,50
     *
     * De esta forma el usuario puede introducir el separador
     * decimal español (coma) o el punto.
     *
     * No admitimos cantidades negativas ni más
     * de dos decimales en este formulario.
     */
    let estimatedValue: number | undefined;

    const amountText = values.estimatedValue.trim();

    if (amountText !== '') {
      const normalizedAmount = amountText.replace(',', '.');

      const validAmountFormat =
        /^\d+(?:\.\d{1,2})?$/.test(normalizedAmount);

      if (!validAmountFormat) {
        nextErrors.estimatedValue =
          'Introduce un importe válido, positivo y con ' +
          'un máximo de dos decimales.';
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

    /**
     * Si hay errores, impedimos el guardado.
     */
    setErrors(nextErrors);

    if (
      nextErrors.title ||
      nextErrors.customerId ||
      nextErrors.estimatedValue
    ) {
      return;
    }

    /**
     * Construimos los datos finales del formulario.
     *
     * No añadimos estado ni prioridad.
     * OpportunitiesProvider es quien decide esos valores.
     */
    const formData: OpportunityFormData = {
      title,
      customerId: values.customerId,
      description: values.description.trim() || undefined,
      estimatedValue,
    };

    /**
     * Solicitamos la creación.
     *
     * El proveedor puede rechazarla si el cliente cambia
     * de estado o si recibe datos incorrectos.
     */
    let result;
    setSaving(true);
    try {
      result = await onCreate(formData);
    } catch (cause) {
      setFormError(errorMessage(cause));
      return;
    } finally {
      setSaving(false);
    }

    if (result.ok) {
      /**
       * El componente padre se encarga de cerrar el drawer
       * y mostrar el resultado en la página.
       *
       * No necesitamos duplicar esa responsabilidad aquí.
       */
      return;
    }

    /**
     * Traducimos los posibles errores del proveedor
     * a mensajes comprensibles para el usuario.
     */
    switch (result.reason) {
      case 'customer-not-found':
        setFormError(
          'El cliente seleccionado ya no está disponible.',
        );
        break;

      case 'customer-archived':
        setFormError(
          'No puedes crear oportunidades para un cliente archivado.',
        );
        break;

      case 'invalid-data':
        setFormError(
          'No hemos podido validar los datos de la oportunidad.',
        );
        break;
    }
  }

  return (
    <Drawer
      title="Nueva oportunidad"
      description="Registra una nueva operación comercial."
      onClose={onClose}
    >
      <form
        className="opportunity-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="opportunity-form__fields">
          {/*
           * ====================================================
           * TÍTULO
           * ====================================================
           */}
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
              placeholder="Ej. Renovación de licencias"
              aria-required="true"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? `${titleId}-error` : undefined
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
           * ====================================================
           * CLIENTE
           * ====================================================
           *
           * Las opciones proceden del estado compartido.
           * Solamente mostramos clientes activos.
           */}
          <div className="opportunity-form__field">
            <label htmlFor={customerId}>
              Cliente
              <span aria-hidden="true"> *</span>
            </label>

            <select
              id={customerId}
              value={values.customerId}
              aria-required="true"
              aria-invalid={Boolean(errors.customerId)}
              aria-describedby={
                errors.customerId
                  ? `${customerId}-error`
                  : undefined
              }
              disabled={saving || activeCustomers.length === 0}
              onChange={(event) =>
                updateField('customerId', event.target.value)
              }
            >
              <option value="">
                Selecciona un cliente activo
              </option>

              {activeCustomers.map((customer) => (
                <option
                  key={customer.id}
                  value={customer.id}
                >
                  {customer.companyName ?? customer.name}
                </option>
              ))}
            </select>

            {errors.customerId && (
              <span
                id={`${customerId}-error`}
                className="opportunity-form__error"
                role="alert"
              >
                {errors.customerId}
              </span>
            )}

            {activeCustomers.length === 0 && (
              <p className="opportunity-form__hint">
                No hay clientes activos disponibles.
                Crea o restaura un cliente antes de continuar.
              </p>
            )}
          </div>

          {/*
           * ====================================================
           * DESCRIPCIÓN
           * ====================================================
           *
           * Es opcional. Permitimos texto de varias líneas.
           */}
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

          {/*
           * ====================================================
           * VALOR ESTIMADO
           * ====================================================
           *
           * inputMode="decimal" muestra un teclado numérico
           * apropiado en dispositivos móviles.
           *
           * Utilizamos type="text" para permitir tanto
           * la coma como el punto decimal.
           */}
          <div className="opportunity-form__field">
            <label htmlFor={estimatedValueId}>
              Valor estimado ({defaultCurrency ?? 'EUR'})
            </label>

            <input
              id={estimatedValueId}
              type="text"
              inputMode="decimal"
              value={values.estimatedValue}
              placeholder="Ej. 2500,00"
              aria-invalid={Boolean(errors.estimatedValue)}
              aria-describedby={
                errors.estimatedValue
                  ? `${estimatedValueId}-error`
                  : undefined
              }
              onChange={(event) =>
                updateField('estimatedValue', event.target.value)
              }
            />

            {errors.estimatedValue && (
              <span
                id={`${estimatedValueId}-error`}
                className="opportunity-form__error"
                role="alert"
              >
                {errors.estimatedValue}
              </span>
            )}
          </div>

          {/*
           * ====================================================
           * INFORMACIÓN SOBRE ESTADO Y PRIORIDAD
           * ====================================================
           *
           * El usuario no elige ninguno de estos datos
           * porque son responsabilidad del sistema.
           */}
          <div className="opportunity-form__info">
            <strong>Estado inicial: Nueva</strong>

            <p>
              El sistema calcula la prioridad de las oportunidades abiertas.
            </p>
          </div>

          {/*
           * Error general de creación.
           *
           * Puede aparecer si el cliente deja de ser válido
           * entre la selección y el envío del formulario.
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

        {/*
         * ======================================================
         * BOTONES DEL FORMULARIO
         * ======================================================
         */}
        <div className="opportunity-form__footer">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Cancelar
          </Button>

          <Button
            type="submit"
            disabled={saving || activeCustomers.length === 0}
          >
            Crear oportunidad
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
