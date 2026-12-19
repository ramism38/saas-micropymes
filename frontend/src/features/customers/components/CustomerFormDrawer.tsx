import { errorMessage } from '../../../api/client';

import { useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { Button } from '../../../components/ui/Button/Button';
import { Drawer } from '../../../components/ui/Drawer/Drawer';

import type { CustomerFormData } from '../types/customer.types';

import '../CustomerForm.css';

/**
 * Props del formulario lateral.
 *
 * Incluimos desde el principio un modo "edit", aunque por ahora
 * únicamente utilizaremos "create".
 *
 * Esto permitirá reutilizar el componente cuando implementemos
 * la edición sin tener que construir otro formulario.
 */
interface CustomerFormDrawerProps {
  mode?: 'create' | 'edit';
  initialValues?: CustomerFormData;
  onSave: (data: CustomerFormData) => Promise<void>;
  onClose: () => void;
}

/**
 * Todos los campos de texto que maneja internamente el formulario.
 *
 * Aunque algunos datos sean opcionales al guardar, dentro del formulario
 * los mantenemos como strings para simplificar los inputs controlados.
 */
interface CustomerFormValues {
  name: string;
  companyName: string;
  email: string;
  phone: string;
  notes: string;
}

/**
 * Errores de validación que pueden aparecer junto a los campos.
 *
 * Por ahora únicamente validamos:
 * - nombre obligatorio;
 * - formato básico de email, cuando se facilita uno.
 *
 * No inventamos reglas adicionales que aún no hemos contrastado
 * con nuestro backend.
 */
interface CustomerFormErrors {
  name?: string;
  email?: string;
}

/**
 * Construye los valores iniciales del formulario.
 *
 * Para crear, devuelve los campos vacíos.
 * Para editar, utilizará los datos proporcionados.
 */
function getInitialValues(
  initialValues?: CustomerFormData,
): CustomerFormValues {
  return {
    name: initialValues?.name ?? '',
    companyName: initialValues?.companyName ?? '',
    email: initialValues?.email ?? '',
    phone: initialValues?.phone ?? '',
    notes: initialValues?.notes ?? '',
  };
}

/**
 * Comprueba los campos antes de guardar.
 *
 * La expresión regular verifica un formato básico de email.
 * No sustituye la validación del servidor cuando integremos la API.
 */
function validateCustomer(
  values: CustomerFormValues,
): CustomerFormErrors {
  const errors: CustomerFormErrors = {};

  if (!values.name.trim()) {
    errors.name = 'El nombre del cliente es obligatorio.';
  }

  const email = values.email.trim();

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Introduce un correo electrónico válido.';
  }

  return errors;
}

/**
 * Formulario reutilizable para crear y editar clientes.
 *
 * El estado del formulario pertenece a este componente.
 *
 * Cuando los datos son válidos:
 * 1. Normaliza los valores.
 * 2. Ejecuta onSave().
 * 3. Deja que el componente padre decida cómo guardar y cerrar.
 *
 * En la Fase 6, onSave terminará conectándose con la API.
 */
export function CustomerFormDrawer({
  mode = 'create',
  initialValues,
  onSave,
  onClose,
}: CustomerFormDrawerProps) {
  // React conserva los valores introducidos en estos estados.
  const [values, setValues] = useState<CustomerFormValues>(
    () => getInitialValues(initialValues),
  );

  // Mensajes que aparecen junto a los campos incorrectos.
  const [errors, setErrors] = useState<CustomerFormErrors>({});

  // Referencias para enfocar el primer campo que tenga un error.
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  // IDs únicos para conectar cada label y mensaje de error.
  const formId = useId();
  const nameId = `${formId}-name`;
  const companyId = `${formId}-company`;
  const emailId = `${formId}-email`;
  const phoneId = `${formId}-phone`;
  const notesId = `${formId}-notes`;

  const isEditing = mode === 'edit';

  /**
   * Actualiza un campo cuando el usuario escribe.
   *
   * También elimina el error anterior de ese campo, para que el
   * usuario pueda corregirlo sin seguir viendo un mensaje obsoleto.
   */
  function updateField(
    field: keyof CustomerFormValues,
    value: string,
  ) {
    setValues((current) => ({
      ...current,
      [field]: value,
    }));

    if (field === 'name' || field === 'email') {
      setErrors((current) => ({
        ...current,
        [field]: undefined,
      }));
    }
  }

  /**
   * Gestiona el envío del formulario.
   *
   * preventDefault impide que el navegador recargue la página.
   * React será quien gestione el proceso.
   */
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const nextErrors = validateCustomer(values);
    setErrors(nextErrors);

    // Si hay errores, no intentamos guardar.
    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }

    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }

    /**
     * Normalizamos los valores antes de entregarlos al padre.
     *
     * Los campos opcionales vacíos se convierten en undefined.
     * Esto evita tratar cadenas vacías como información útil.
     */
    const customerData: CustomerFormData = {
      name: values.name.trim(),
      companyName: values.companyName.trim() || undefined,
      email: values.email.trim() || undefined,
      phone: values.phone.trim() || undefined,
      notes: values.notes.trim() || undefined,
    };

    setSaving(true);
    try {
      await onSave(customerData);
    } catch (cause) {
      setFormError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer
      title={isEditing ? 'Editar cliente' : 'Nuevo cliente'}
      description={
        isEditing
          ? 'Actualiza la información de este cliente.'
          : 'Añade un contacto a tu cartera comercial.'
      }
      onClose={onClose}
    >
      <form
        className="customer-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="customer-form__fields">
          {/* NOMBRE: obligatorio. */}
          <div className="customer-form__field">
            <label htmlFor={nameId}>
              Nombre <span aria-hidden="true">*</span>
            </label>

            <input
              ref={nameRef}
              id={nameId}
              type="text"
              autoFocus
              autoComplete="name"
              value={values.name}
              onChange={(event) =>
                updateField('name', event.target.value)
              }
              aria-required="true"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? `${nameId}-error` : undefined
              }
              placeholder="Ej. Juan Pérez"
            />

            {errors.name && (
              <span
                id={`${nameId}-error`}
                className="customer-form__error"
                role="alert"
              >
                {errors.name}
              </span>
            )}
          </div>

          {/* EMPRESA: opcional. */}
          <div className="customer-form__field">
            <label htmlFor={companyId}>Empresa</label>

            <input
              id={companyId}
              type="text"
              autoComplete="organization"
              value={values.companyName}
              onChange={(event) =>
                updateField('companyName', event.target.value)
              }
              placeholder="Ej. ACME SL"
            />
          </div>

          {/* EMAIL: opcional, pero debe tener formato válido. */}
          <div className="customer-form__field">
            <label htmlFor={emailId}>Correo electrónico</label>

            <input
              ref={emailRef}
              id={emailId}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(event) =>
                updateField('email', event.target.value)
              }
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? `${emailId}-error` : undefined
              }
              placeholder="juan@empresa.es"
            />

            {errors.email && (
              <span
                id={`${emailId}-error`}
                className="customer-form__error"
                role="alert"
              >
                {errors.email}
              </span>
            )}
          </div>

          {/* TELÉFONO: utilizamos texto para conservar prefijos. */}
          <div className="customer-form__field">
            <label htmlFor={phoneId}>Teléfono</label>

            <input
              id={phoneId}
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(event) =>
                updateField('phone', event.target.value)
              }
              placeholder="Ej. 600 123 456"
            />
          </div>

          {/* NOTAS: texto libre adicional. */}
          <div className="customer-form__field">
            <label htmlFor={notesId}>Notas</label>

            <textarea
              id={notesId}
              rows={4}
              value={values.notes}
              onChange={(event) =>
                updateField('notes', event.target.value)
              }
              placeholder="Información adicional..."
            />
          </div>
        </div>

        {/*
         * Footer del formulario.
         *
         * Cancelar cierra sin guardar.
         * El botón submit ejecuta handleSubmit mediante el formulario.
         */}
        <div className="customer-form__footer">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
          >
            Cancelar
          </Button>

          {formError && <p role="alert">{formError}</p>}
          <Button type="submit" disabled={saving}>
            {isEditing ? 'Guardar cambios' : 'Crear cliente'}
          </Button>
        </div>
      </form>
    </Drawer>
  );
}
