import { formatAmount } from '../formatAmount';
import { QuotePanel } from '../../quotes/QuotePanel';
import { ActivityPanel } from '../../activities/ActivityPanel';
import { Agenda } from '../../follow-ups/components/Agenda';

import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import {
  ArrowLeft,
  BriefcaseBusiness,
  Pencil,
} from 'lucide-react';

import { Button } from '../../../components/ui/Button/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/ConfirmDialog';
import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';

import { useCustomers } from '../../customers/state/useCustomers';

import { OpportunityEditDrawer } from '../components/OpportunityEditDrawer';

import {
  isOpportunityOpen,
  isOpportunityStatus,
  OPPORTUNITY_PRIORITY_LABELS,
  OPPORTUNITY_STATUS_LABELS,
  OPPORTUNITY_STATUS_OPTIONS,
} from '../constants/opportunity.constants';

import { useOpportunities } from '../state/useOpportunities';

import type {
  UpdateOpportunityResult,
} from '../state/OpportunitiesContext';

import type {
  OpportunityEditData,
  OpportunityStatus,
} from '../types/opportunity.types';

import '../Opportunities.css';
import '../OpportunityDetail.css';

/**
 * ============================================================
 * OPPORTUNITY DETAIL PAGE
 * ============================================================
 *
 * Ficha individual de una oportunidad comercial.
 *
 * URL:
 *
 * /opportunities/:opportunityId
 *
 * Responsabilidades:
 *
 * 1. Recuperar el ID de la URL.
 * 2. Consultar la oportunidad compartida.
 * 3. Mostrar el cliente asociado.
 * 4. Mostrar estado, prioridad y valor económico.
 * 5. Abrir el formulario de edición.
 * 6. Solicitar cambios de estado.
 * 7. Confirmar los cambios que cierran oportunidades.
 * 8. Mostrar mensajes de resultado.
 *
 * La ficha no mantiene otra copia de la oportunidad:
 * siempre consulta el estado compartido del proveedor.
 */
export function OpportunityDetailPage() {
  /**
   * Recuperamos el identificador desde React Router.
   *
   * Por ejemplo:
   * /opportunities/opportunity-1
   *
   * opportunityId = "opportunity-1"
   */
  const { opportunityId } = useParams<{
    opportunityId: string;
  }>();

  /** Estado compartido de oportunidades. */
  const {
    opportunities,
    quotes,
    setArchived,
    updateOpportunity,
    changeOpportunityStatus,
  } = useOpportunities();

  /** Clientes compartidos. */
  const [confirmArchive, setConfirmArchive] = useState(false);
  const { customers } = useCustomers();

  /**
   * Buscamos la oportunidad correspondiente a la URL.
   *
   * No utilizamos useState para guardar otra copia,
   * porque el dato ya existe en OpportunitiesProvider.
   */
  const opportunity = opportunities.find(
    (item) => item.id === opportunityId,
  );

  /**
   * Recuperamos el cliente asociado a la oportunidad.
   *
   * Si el cliente cambia de nombre en Clientes,
   * aquí también veremos el nuevo nombre.
   */
  const customer = customers.find(
    (item) => item.id === opportunity?.customerId,
  );

  /** Controla la apertura del formulario de edición. */
  const [isEditDrawerOpen, setIsEditDrawerOpen] =
    useState(false);

  /**
   * Estado que estamos pendientes de confirmar.
   *
   * null:
   *   No existe ninguna confirmación pendiente.
   *
   * WON / LOST:
   *   El usuario quiere cerrar la oportunidad.
   */
  const [pendingStatus, setPendingStatus] =
    useState<OpportunityStatus | null>(null);

  /** Mensajes de éxito y error. */
  const [feedback, setFeedback] = useState<string | null>(
    null,
  );

  const [error, setError] = useState<string | null>(
    null,
  );

  /**
   * ==========================================================
   * GUARDAR EDICIÓN
   * ==========================================================
   *
   * Recibe los datos validados por OpportunityEditDrawer.
   *
   * Delegamos la actualización en OpportunitiesProvider.
   *
   * Cuando se guarda correctamente:
   * - cerramos el drawer;
   * - mostramos confirmación;
   * - la ficha se actualiza automáticamente.
   */
  async function handleSaveChanges(
    data: OpportunityEditData,
  ): Promise<UpdateOpportunityResult> {
    const result = await updateOpportunity(
      opportunityId ?? '',
      data,
    );

    if (result.ok) {
      setIsEditDrawerOpen(false);
      setError(null);

      setFeedback(
        'Oportunidad actualizada.',
      );
    }

    return result;
  }

  /**
   * ==========================================================
   * APLICAR CAMBIO DE ESTADO
   * ==========================================================
   *
   * El proveedor actualiza:
   * - el estado comercial;
   * - la prioridad pendiente;
   * - el contador del cliente, si corresponde.
   *
   * Esta función traduce los resultados de negocio
   * a mensajes comprensibles para el usuario.
   */
  async function applyStatusChange(
    nextStatus: OpportunityStatus,
  ) {
    if (!opportunityId) {
      return;
    }

    const result = await changeOpportunityStatus(
      opportunityId,
      nextStatus,
    );

    if (result.ok) {
      setError(null);

      setFeedback(
        `Estado actualizado a "${OPPORTUNITY_STATUS_LABELS[nextStatus]}". ` +
        'Cambios guardados.',
      );

      return;
    }

    setFeedback(null);

    switch (result.reason) {
      case 'not-found':
        setError(
          'La oportunidad ya no está disponible.',
        );
        break;

      case 'customer-not-found':
        setError(
          'No se ha encontrado el cliente asociado.',
        );
        break;

      case 'customer-archived':
        setError(
          'No puedes modificar esta oportunidad mientras ' +
          'su cliente esté archivado.',
        );
        break;

      case 'invalid-status':
        setError(
          'El estado solicitado no es válido.',
        );
        break;

      case 'invalid-count':
        setError(
          'No se ha podido actualizar el contador de ' +
          'oportunidades abiertas del cliente.',
        );
        break;
    }
  }

  /**
   * ==========================================================
   * SOLICITAR CAMBIO DE ESTADO
   * ==========================================================
   *
   * El selector entrega un string.
   *
   * Validamos que corresponda a uno de nuestros
   * estados comerciales antes de continuar.
   *
   * WON y LOST requieren confirmación.
   * Los demás estados se actualizan directamente.
   */
  function requestStatusChange(value: string) {
    if (
      !opportunity ||
      !isOpportunityStatus(value) ||
      value === opportunity.status
    ) {
      return;
    }

    /**
     * Marcar una oportunidad como ganada o perdida
     * puede tener consecuencias comerciales importantes.
     *
     * Por eso solicitamos confirmación antes de cerrar.
     */
    if (value === 'WON' || value === 'LOST') {
      setPendingStatus(value);
      return;
    }

    // Para el resto de cambios aplicamos directamente.
    applyStatusChange(value);
  }

  /**
   * ==========================================================
   * OPORTUNIDAD NO ENCONTRADA
   * ==========================================================
   *
   * Puede suceder si:
   * - la URL contiene un ID inexistente;
   * - se utiliza un enlace antiguo;
   * - se recarga una oportunidad creada temporalmente.
   */
  if (!opportunity) {
    return (
      <section className="opportunity-detail">
        <PageHeader
          title="Oportunidad no encontrada"
          description="No existe una oportunidad con ese identificador."
        />

        <Link
          className="opportunity-detail__back-link"
          to="/opportunities"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          Volver a oportunidades
        </Link>
      </section>
    );
  }

  /**
   * Nombre actual del cliente asociado.
   */
  const customerName =
    customer?.companyName ??
    customer?.name ??
    'Cliente no disponible';

  /**
   * Solo permitimos editar cuando:
   * - el cliente existe;
   * - el cliente está activo.
   *
   * Las fichas de clientes archivados siguen siendo
   * consultables, pero no editables por ahora.
   */
  const hasAcceptedQuote = quotes.some(q =>
    q.opportunityId === opportunity.id && q.status === 'ACCEPTED');
  const isReadOnly =
    !customer || customer.archived || !!opportunity.archived;

  /**
   * ==========================================================
   * PRIORIDAD
   * ==========================================================
   *
   * El nivel y la puntuación deben existir para considerar
   * que la prioridad está disponible.
   *
   * Si falta cualquiera de los dos valores, mostraremos
   * "Pendiente" en lugar de inventar información.
   */
  const hasPriority =
    opportunity.priorityLevel !== null &&
    opportunity.priorityScore !== null;

  const priorityLabel = hasPriority &&
    opportunity.priorityLevel !== null
      ? OPPORTUNITY_PRIORITY_LABELS[
          opportunity.priorityLevel
        ]
      : 'Pendiente';

  const priorityClassName = hasPriority
    ? `opportunities-badge--priority-${opportunity.priorityLevel}`
    : 'opportunities-badge--priority-pending';

  return (
    <section className="opportunity-detail">
      {/*
       * ========================================================
       * NAVEGACIÓN
       * ========================================================
       */}
      <Link
        className="opportunity-detail__back-link"
        to="/opportunities"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Volver a oportunidades
      </Link>

      {/*
       * ========================================================
       * CABECERA
       * ========================================================
       */}
      <PageHeader
        title={opportunity.title}
        description="Información y gestión de la oportunidad comercial."
        actions={
          <Button
            variant="secondary"
            disabled={isReadOnly || !isOpportunityOpen(opportunity.status)}
            onClick={() => {
              setError(null);
              setFeedback(null);
              setIsEditDrawerOpen(true);
            }}
          >
            <Pencil size={17} aria-hidden="true" />
            Editar oportunidad
          </Button>
        }
      />

      {/*
       * Cliente no disponible o archivado.
       *
       * Mantenemos la información visible, pero no
       * permitimos editar ni cambiar el estado.
       */}
      {isReadOnly && !opportunity.archived && (
        <div className="opportunity-detail__notice">
          {customer?.archived
            ? 'El cliente asociado está archivado. ' +
              'Restáuralo para modificar la oportunidad.'
            : 'No se encuentra el cliente asociado. ' +
              'No es posible modificar la oportunidad.'}
        </div>
      )}

      {setArchived && <div>
        <Button variant="secondary" disabled={!!opportunity.archived && customer?.archived}
          onClick={() => setConfirmArchive(true)}>
          {opportunity.archived ? 'Restaurar oportunidad' : 'Archivar oportunidad'}
        </Button>
        {opportunity.archived && customer?.archived && <p>Restaura primero al cliente.</p>}
        {confirmArchive && <ConfirmDialog
          title={opportunity.archived ? 'Restaurar oportunidad' : 'Archivar oportunidad'}
          description={opportunity.archived ? 'Volverá al listado de oportunidades.'
            : 'Se cancelarán los seguimientos pendientes de esta oportunidad.'}
          confirmLabel="Confirmar"
          onCancel={() => setConfirmArchive(false)}
          onConfirm={() => {
            setConfirmArchive(false);
            setFeedback(null);
            void setArchived(opportunity.id, !opportunity.archived);
          }} />}
      </div>}

      {/* Mensajes de resultado. */}
      {feedback && (
        <div
          className="opportunity-detail__feedback"
          role="status"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          className="opportunity-detail__error"
          role="alert"
        >
          {error}
        </div>
      )}

      {/*
       * ========================================================
       * INFORMACIÓN PRINCIPAL
       * ========================================================
       */}
      <div className="opportunity-detail__grid">
        <article className="opportunity-detail__card">
          <h2>Información comercial</h2>

          <dl className="opportunity-detail__info-list">
            <div>
              <dt>Cliente</dt>

              <dd>
                {customer ? (
                  <Link to={`/customers/${customer.id}`}>
                    {customerName}
                  </Link>
                ) : (
                  customerName
                )}
              </dd>
            </div>

            <div>
              <dt>Valor estimado</dt>

              <dd>
                {formatAmount(opportunity)}
              </dd>
            </div>

            <div>
              <dt>Descripción</dt>

              <dd className="opportunity-detail__description">
                {opportunity.description?.trim() ||
                  'Todavía no hay una descripción.'}
              </dd>
            </div>
          </dl>
        </article>

        {/*
         * ======================================================
         * ESTADO Y PRIORIDAD
         * ======================================================
         */}
        <article className="opportunity-detail__card">
          <div className="opportunity-detail__card-heading">
            <h2>Estado comercial</h2>

            <BriefcaseBusiness
              size={20}
              aria-hidden="true"
            />
          </div>

          {/*
           * Badge del estado actual.
           *
           * Utilizamos las mismas clases del listado.
           */}
          <div className="opportunity-detail__current-status">
            <span
              className={
                'opportunities-badge ' +
                `opportunities-badge--status-${opportunity.status}`
              }
            >
              {OPPORTUNITY_STATUS_LABELS[opportunity.status]}
            </span>
          </div>

          {/*
           * Selector para cambiar de estado.
           *
           * Su valor procede del estado compartido.
           *
           * Si se confirma un cambio, React actualizará
           * automáticamente el valor seleccionado.
           */}
          <div className="opportunity-detail__status-control">
            <label htmlFor="opportunity-status-select">
              Cambiar estado
            </label>

            <select
              id="opportunity-status-select"
              value={opportunity.status}
              disabled={isReadOnly || hasAcceptedQuote}
              onChange={(event) =>
                requestStatusChange(event.target.value)
              }
            >
              {OPPORTUNITY_STATUS_OPTIONS.map((status) => (
                <option
                  key={status}
                  disabled={!isOpportunityOpen(opportunity.status) && !isOpportunityOpen(status) && status !== opportunity.status}
                  value={status}
                >
                  {OPPORTUNITY_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          {/*
           * ====================================================
           * PRIORIDAD
           * ====================================================
           *
           * La puntuación real será calculada por Spring Boot.
           */}
          <div className="opportunity-detail__priority-section">
            <h3>Prioridad</h3>

            <span
              className={
                'opportunities-badge ' +
                priorityClassName
              }
            >
              {priorityLabel}
            </span>

            <p>
              {hasPriority
                ? `Puntuación: ${opportunity.priorityScore}/100`
                : 'Sin puntuación disponible.'}
            </p>
          </div>
        </article>
      </div>

      {/*
       * ========================================================
       * RESUMEN DEL ESTADO
       * ========================================================
       *
       * Una oportunidad está abierta si no está en WON/LOST.
       */}
      <div className="opportunity-detail__summary">
        <strong>
          {opportunity.archived ? 'Oportunidad archivada' : isOpportunityOpen(opportunity.status)
            ? 'Oportunidad abierta'
            : 'Oportunidad cerrada'}
        </strong>

        <p>
          {opportunity.archived ? 'Restaura la oportunidad para volver a gestionarla.' : isOpportunityOpen(opportunity.status)
            ? 'Esta oportunidad continúa formando parte ' +
              'del proceso comercial activo.'
            : 'Esta oportunidad ya no cuenta como abierta ' +
              'en el resumen de su cliente.'}
        </p>
      </div>

      {hasAcceptedQuote && <p>Un presupuesto aceptado impide reabrir esta oportunidad.</p>}
      <QuotePanel key={'quotes-' + opportunity.id} opportunity={opportunity} />
      <ActivityPanel key={'history-' + opportunity.id} opportunity={opportunity} />
      <Agenda key={opportunity.id} opportunityId={opportunity.id} />

      {/*
       * ========================================================
       * FORMULARIO DE EDICIÓN
       * ========================================================
       */}
      {isEditDrawerOpen && !isReadOnly && (
        <OpportunityEditDrawer
          opportunity={opportunity}
          customerName={customerName}
          onSave={handleSaveChanges}
          onClose={() => setIsEditDrawerOpen(false)}
        />
      )}

      {/*
       * ========================================================
       * CONFIRMACIÓN DE CIERRE
       * ========================================================
       *
       * Se utiliza cuando el usuario selecciona:
       * - WON;
       * - LOST.
       *
       * El cambio solamente se aplica al confirmar.
       */}
      {pendingStatus !== null && (
        <ConfirmDialog
          title={
            pendingStatus === 'WON'
              ? 'Marcar oportunidad como ganada'
              : 'Marcar oportunidad como perdida'
          }
          description={
            `¿Quieres cambiar el estado a ` +
            `"${OPPORTUNITY_STATUS_LABELS[pendingStatus]}"?\n\n` +
            (
              isOpportunityOpen(opportunity.status)
                ? 'Se cancelarán los seguimientos pendientes de esta oportunidad.'
                : 'La oportunidad ya estaba cerrada, ' +
                  'por lo que el contador no cambiará.'
            ) +
            '\n\nEl cambio se registrará en el historial.'
          }
          confirmLabel={
            pendingStatus === 'WON'
              ? 'Marcar como ganada'
              : 'Marcar como perdida'
          }
          variant={
            pendingStatus === 'LOST'
              ? 'danger'
              : 'primary'
          }
          onCancel={() => setPendingStatus(null)}
          onConfirm={() => {
            applyStatusChange(pendingStatus);
            setPendingStatus(null);
          }}
        />
      )}
    </section>
  );
}
