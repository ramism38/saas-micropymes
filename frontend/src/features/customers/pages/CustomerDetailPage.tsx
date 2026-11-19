
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  Archive,
  BriefcaseBusiness,
  MoreHorizontal,
  Pencil,
  RotateCcw,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/ConfirmDialog';
import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';

import { CustomerFormDrawer } from '../components/CustomerFormDrawer';
import { useCustomers } from '../state/useCustomers';

import type { CustomerFormData } from '../types/customer.types';

import '../CustomerDetail.css';

/**
 * ============================================================
 * CUSTOMER DETAIL PAGE
 * ============================================================
 *
 * Ficha individual de cliente.
 *
 * URL: /customers/:customerId
 *
 * Responsabilidades:
 * - Consultar la información del cliente.
 * - Editar sus datos.
 * - Archivar cuando cumpla las condiciones.
 * - Restaurar un cliente archivado.
 * - Mostrar información comercial y mensajes de resultado.
 *
 * La colección sigue perteneciendo a CustomersProvider.
 * Esta página no mantiene otra copia de los datos.
 */
export function CustomerDetailPage() {
  /** Identificador del cliente obtenido de la URL. */
  const { customerId } = useParams<{ customerId: string }>();

  /**
   * Operaciones disponibles en el estado compartido.
   */
  const {
    customers,
    updateCustomer,
    archiveCustomer,
    restoreCustomer,
  } = useCustomers();

  /** Cliente correspondiente a la URL actual. */
  const customer = customers.find(
    (item) => item.id === customerId,
  );

  /** Controla la apertura del formulario de edición. */
  const [isEditDrawerOpen, setIsEditDrawerOpen] =
    useState(false);

  /** Controla la apertura de la confirmación de archivado. */
  const [isArchiveDialogOpen, setIsArchiveDialogOpen] =
    useState(false);

  /** Mensaje de operación completada. */
  const [feedback, setFeedback] = useState<string | null>(null);

  /** Mensaje de operación rechazada o incorrecta. */
  const [error, setError] = useState<string | null>(null);

  /**
   * Referencia al menú de acciones secundarias.
   *
   * Utilizamos <details> para disponer de un desplegable
   * sencillo sin añadir otra librería.
   */
  const actionsMenuRef = useRef<HTMLDetailsElement>(null);

  /**
   * ==========================================================
   * EDITAR
   * ==========================================================
   *
   * Reutilizamos CustomerFormDrawer y delegamos la
   * actualización en CustomersProvider.
   */
  function handleSaveChanges(data: CustomerFormData) {
    if (!customerId || !customer || customer.archived) {
      return;
    }

    updateCustomer(customerId, data);

    setIsEditDrawerOpen(false);
    setError(null);

    setFeedback(
      'Cambios guardados temporalmente. ' +
      'Todavía no se han enviado al servidor.',
    );
  }

  /**
   * ==========================================================
   * ARCHIVAR
   * ==========================================================
   *
   * El usuario ya ha aceptado el diálogo de confirmación.
   *
   * Volvemos a consultar la regla dentro del proveedor,
   * porque no debemos depender únicamente del estado
   * disabled del botón de la interfaz.
   */
  function handleConfirmArchive() {
    if (!customerId) {
      return;
    }

    const result = archiveCustomer(customerId);

    // Cerramos siempre el diálogo al terminar el intento.
    setIsArchiveDialogOpen(false);

    if (result === 'archived') {
      setError(null);
      setFeedback(
        'Cliente archivado temporalmente. ' +
        'Puedes restaurarlo cuando quieras.',
      );
      return;
    }

    setFeedback(null);

    /**
     * Traducimos los resultados técnicos a mensajes
     * comprensibles para el usuario final.
     */
    switch (result) {
      case 'has-open-opportunities':
        setError(
          'No puedes archivar este cliente mientras tenga ' +
          'oportunidades abiertas.',
        );
        break;

      case 'already-archived':
        setError('Este cliente ya está archivado.');
        break;

      case 'not-found':
        setError('No hemos encontrado el cliente solicitado.');
        break;
    }
  }

  /**
   * ==========================================================
   * RESTAURAR
   * ==========================================================
   *
   * Restaurar no elimina ni duplica información:
   * solamente vuelve a marcar al cliente como activo.
   *
   * No pedimos confirmación porque no es una acción destructiva.
   */
  function handleRestore() {
    if (!customerId) {
      return;
    }

    const result = restoreCustomer(customerId);

    if (result === 'restored') {
      setError(null);
      setFeedback(
        'Cliente restaurado temporalmente. ' +
        'Ya puedes volver a editarlo.',
      );
      return;
    }

    setFeedback(null);

    setError(
      result === 'already-active'
        ? 'Este cliente ya está activo.'
        : 'No hemos encontrado el cliente solicitado.',
    );
  }

  /**
   * ==========================================================
   * CLIENTE NO ENCONTRADO
   * ==========================================================
   *
   * Puede ocurrir cuando se introduce un identificador
   * incorrecto o se recarga una ficha creada temporalmente.
   */
  if (!customer) {
    return (
      <section className="customer-detail">
        <PageHeader
          title="Cliente no encontrado"
          description="No existe un cliente con ese identificador."
        />

        <Link
          className="customer-detail__back-link"
          to="/customers"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Volver a clientes
        </Link>
      </section>
    );
  }

  /**
   * Preferimos el nombre de la empresa cuando existe.
   *
   * También calculamos si se puede archivar usando
   * el contador temporal de oportunidades abiertas.
   */
  const displayName = customer.companyName ?? customer.name;

  const canArchive =
    !customer.archived &&
    customer.openOpportunityCount === 0;

  return (
    <section className="customer-detail">
      {/* Enlace para regresar al listado. */}
      <Link
        className="customer-detail__back-link"
        to="/customers"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Volver a clientes
      </Link>

      {/*
       * ========================================================
       * CABECERA Y ACCIONES
       * ========================================================
       *
       * Las acciones cambian según el estado del cliente.
       */}
      <PageHeader
        title={displayName}
        description={
          customer.companyName
            ? `Contacto principal: ${customer.name}`
            : 'Información comercial del cliente.'
        }
        actions={
          customer.archived ? (
            <Button
              variant="secondary"
              onClick={handleRestore}
            >
              <RotateCcw size={17} aria-hidden="true" />
              Restaurar cliente
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setFeedback(null);
                  setError(null);
                  setIsEditDrawerOpen(true);
                }}
              >
                <Pencil size={17} aria-hidden="true" />
                Editar cliente
              </Button>

              {/*
               * Menú de operaciones secundarias.
               *
               * Archivar no aparece como acción principal
               * porque es menos frecuente que editar.
               */}
              <details
                ref={actionsMenuRef}
                className="customer-detail__actions-menu"
              >
                <summary
                  aria-label="Más acciones del cliente"
                  title="Más acciones"
                >
                  <MoreHorizontal
                    size={20}
                    aria-hidden="true"
                  />
                </summary>

                <div className="customer-detail__menu-content">
                  <button
                    type="button"
                    className="customer-detail__menu-danger"
                    disabled={!canArchive}
                    onClick={() => {
                      // Cerramos el desplegable antes del modal.
                      actionsMenuRef.current?.removeAttribute(
                        'open',
                      );

                      setFeedback(null);
                      setError(null);
                      setIsArchiveDialogOpen(true);
                    }}
                  >
                    <Archive size={16} aria-hidden="true" />
                    Archivar cliente
                  </button>

                  {/*
                   * Explicamos por qué el archivado
                   * está deshabilitado si existen
                   * oportunidades abiertas.
                   */}
                  {customer.openOpportunityCount > 0 && (
                    <p className="customer-detail__menu-hint">
                      No puedes archivar: tiene{' '}
                      {customer.openOpportunityCount}{' '}
                      oportunidad(es) abierta(s).
                    </p>
                  )}
                </div>
              </details>
            </>
          )
        }
      />

      {/* Estado actual del cliente. */}
      <div className="customer-detail__status">
        <span
          className={
            customer.archived
              ? 'customer-detail__badge customer-detail__badge--archived'
              : 'customer-detail__badge customer-detail__badge--active'
          }
        >
          {customer.archived ? 'Archivado' : 'Activo'}
        </span>
      </div>

      {/*
       * Aviso especial para clientes archivados.
       *
       * La información sigue visible, pero no permitimos
       * editar mientras el cliente permanezca archivado.
       */}
      {customer.archived && (
        <div className="customer-detail__archived-notice">
          <Archive size={19} aria-hidden="true" />

          <div>
            <strong>Este cliente está archivado.</strong>

            <p>
              Puedes consultar su información histórica.
              Restáuralo para volver a editarlo.
            </p>
          </div>
        </div>
      )}

      {/* Resultados de las operaciones. */}
      {feedback && (
        <div className="customer-detail__feedback" role="status">
          {feedback}
        </div>
      )}

      {error && (
        <div className="customer-detail__error" role="alert">
          {error}
        </div>
      )}

      {/*
       * ========================================================
       * INFORMACIÓN DEL CLIENTE
       * ========================================================
       */}
      <div className="customer-detail__grid">
        <article className="customer-detail__card">
          <h2>Información de contacto</h2>

          <dl className="customer-detail__info-list">
            <div>
              <dt>Nombre</dt>
              <dd>{customer.name}</dd>
            </div>

            <div>
              <dt>Empresa</dt>
              <dd>{customer.companyName || 'No indicada'}</dd>
            </div>

            <div>
              <dt>Correo electrónico</dt>
              <dd>{customer.email || 'No indicado'}</dd>
            </div>

            <div>
              <dt>Teléfono</dt>
              <dd>{customer.phone || 'No indicado'}</dd>
            </div>
          </dl>
        </article>

        <article className="customer-detail__card">
          <div className="customer-detail__card-heading">
            <h2>Resumen comercial</h2>

            <BriefcaseBusiness
              size={20}
              aria-hidden="true"
            />
          </div>

          <div className="customer-detail__metric">
            <strong>{customer.opportunityCount}</strong>
            <span>Oportunidades totales</span>
          </div>

          <p className="customer-detail__open-count">
            Abiertas: {customer.openOpportunityCount}
          </p>

          <p className="customer-detail__hint">
            Estos contadores son datos de prueba.
            En la Fase 6 utilizaremos información real.
          </p>
        </article>
      </div>

      {/* Notas de contacto. */}
      <article className="customer-detail__card customer-detail__notes">
        <h2>Notas</h2>

        <p>
          {customer.notes?.trim() ||
            'Todavía no hay notas para este cliente.'}
        </p>
      </article>

      {/*
       * ========================================================
       * FORMULARIO DE EDICIÓN
       * ========================================================
       *
       * Reutilizamos el drawer que ya construimos.
       */}
      {isEditDrawerOpen && (
        <CustomerFormDrawer
          mode="edit"
          initialValues={{
            name: customer.name,
            companyName: customer.companyName,
            email: customer.email,
            phone: customer.phone,
            notes: customer.notes,
          }}
          onSave={handleSaveChanges}
          onClose={() => setIsEditDrawerOpen(false)}
        />
      )}

      {/*
       * ========================================================
       * CONFIRMACIÓN DE ARCHIVADO
       * ========================================================
       *
       * Solo montamos el diálogo cuando el usuario solicita
       * archivar el cliente.
       */}
      {isArchiveDialogOpen && (
        <ConfirmDialog
          title="Archivar cliente"
          description={
            `¿Quieres archivar "${displayName}"?\n\n` +
            'Dejará de aparecer entre los clientes activos, ' +
            'pero conservará su información y podrás restaurarlo.'
          }
          confirmLabel="Archivar cliente"
          variant="danger"
          onCancel={() => setIsArchiveDialogOpen(false)}
          onConfirm={handleConfirmArchive}
        />
      )}
    </section>
  );
}
