import { useHistory } from '../../activities/useHistory';
import { manualTypes } from '../../activities/history';
import { useQuotes } from '../../quotes/useQuotes';
import { OPPORTUNITY_STATUS_LABELS } from '../constants/opportunity.constants';
import { agendaReducer, type Schedule } from '../../follow-ups/agenda';

import {
  useCallback,
  useMemo,
  useReducer,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import { useCustomers } from '../../customers/state/useCustomers';

import {
  isOpportunityOpen,
  isOpportunityStatus,
} from '../constants/opportunity.constants';

import { mockOpportunities } from '../data/opportunities.mock';

import type {
  OpportunityEditData,
  OpportunityFormData,
  OpportunityListItem,
  OpportunityStatus,
} from '../types/opportunity.types';

import { OpportunitiesContext } from './OpportunitiesContext';

import type {
  OpportunitiesContextValue,
  ChangeOpportunityStatusResult,
  CreateOpportunityResult,
  UpdateOpportunityResult,
} from './OpportunitiesContext';

/** Componentes incluidos dentro del proveedor. */
interface OpportunitiesProviderProps {
  children: ReactNode;
}

/**
 * ============================================================
 * OPPORTUNITIES PROVIDER
 * ============================================================
 *
 * Almacena temporalmente las oportunidades comerciales.
 *
 * Operaciones disponibles:
 * - crear;
 * - editar;
 * - cambiar de estado.
 *
 * También coordina los cambios que afectan a los
 * contadores del módulo de Clientes.
 *
 * IMPORTANTE:
 * No existe persistencia en el servidor todavía.
 */
export function OpportunitiesProvider({
  children,
}: OpportunitiesProviderProps) {
  /**
   * Estado compartido de oportunidades.
   *
   * Partimos de los registros de prueba existentes.
   */
  const [opportunities, setOpportunities] =
    useState<OpportunityListItem[]>(
      () => [...mockOpportunities],
    );

  const { activities, record } = useHistory();
  const { quotes, hasAccepted, saveDraft, applyQuote } = useQuotes(opportunities, record);

  const addActivity = useCallback((
    id: string, type: keyof typeof manualTypes, description: string,
  ) => {
    const target = opportunities.find(o => o.id === id);
    if (!target || !isOpportunityOpen(target.status) || !Object.hasOwn(manualTypes, type)) {
      return false;
    }
    record(id, type, description);
    return true;
  }, [opportunities, record]);

  // Compartimos la agenda con las fichas para cancelar pendientes al cerrar.
  const [followUps, dispatch] = useReducer(agendaReducer, []);

  const saveFollowUp = useCallback((data: Schedule, id?: string) => {
    const target = opportunities.find(item => item.id === data.opportunityId);
    if (!target || !isOpportunityOpen(target.status) ||
        !Number.isFinite(Date.parse(data.scheduledAt))) return false;

    if (id) {
      if (!followUps.some(item => item.id === id && item.status === 'PENDING'
        && item.opportunityId === target.id)) return false;
      dispatch({ kind: 'edit', id, data });
    } else {
      dispatch({ kind: 'schedule', id: crypto.randomUUID(), data });
    }
    return true;
  }, [opportunities, followUps]);

  const finishFollowUp = useCallback((id: string, action: 'complete' | 'cancel') => {
    if (action === 'cancel') {
      dispatch({ kind: 'cancel', id });
      return;
    }
    const task = followUps.find(item => item.id === id);
    const target = opportunities.find(item => item.id === task?.opportunityId);
    if (task?.status === 'PENDING' && target && isOpportunityOpen(target.status)) {
      record(target.id, 'FOLLOW_UP_COMPLETED');
      dispatch({ kind: 'complete', id, at: new Date().toISOString() });
    }
  }, [opportunities, followUps, record]);

  const {
    customers,
    registerNewOpportunityForCustomer,
    adjustOpenOpportunityCount,
  } = useCustomers();

  /**
   * ==========================================================
   * CREAR OPORTUNIDAD
   * ==========================================================
   *
   * Conservamos el comportamiento de la Fase 5.6.2.
   *
   * Las nuevas oportunidades comienzan en NEW
   * y con prioridad pendiente de cálculo.
   */
  const createOpportunity = useCallback(
    (
      data: OpportunityFormData,
    ): CreateOpportunityResult => {
      const title = data.title.trim();
      const customerId = data.customerId.trim();

      const invalidEstimatedValue =
        data.estimatedValue !== undefined &&
        (
          !Number.isFinite(data.estimatedValue) ||
          data.estimatedValue < 0
        );

      if (
        !title ||
        !customerId ||
        invalidEstimatedValue
      ) {
        return {
          ok: false,
          reason: 'invalid-data',
        };
      }

      /**
       * Comprobamos y registramos la relación con el cliente.
       *
       * Si está archivado o no existe, no creamos nada.
       *
       * Esta operación también aumenta los contadores
       * temporales del cliente.
       */
      const registrationResult =
        registerNewOpportunityForCustomer!(customerId);

      if (registrationResult === 'not-found') {
        return {
          ok: false,
          reason: 'customer-not-found',
        };
      }

      if (registrationResult === 'archived') {
        return {
          ok: false,
          reason: 'customer-archived',
        };
      }

      const newOpportunity: OpportunityListItem = {
        id: crypto.randomUUID(),

        title,
        description: data.description?.trim() || undefined,
        customerId,

        status: 'NEW',

        priorityLevel: null,
        priorityScore: null,

        estimatedValue: data.estimatedValue,
      };

      // Añadimos la oportunidad al principio del listado.
      record(newOpportunity.id, 'OPPORTUNITY_CREATED');
      setOpportunities((current) => [
        newOpportunity,
        ...current,
      ]);

      return {
        ok: true,
        opportunity: newOpportunity,
      };
    },
    [registerNewOpportunityForCustomer, record],
  );

  /**
   * ==========================================================
   * EDITAR OPORTUNIDAD
   * ==========================================================
   *
   * Permitimos actualizar:
   * - título;
   * - descripción;
   * - valor estimado.
   *
   * NO modificamos el cliente asociado ni su estado.
   * Por tanto, los contadores de Clientes no cambian.
   *
   * Al editar invalidamos la prioridad simulada porque
   * todavía no podemos recalcularla mediante Spring Boot.
   */
  const updateOpportunity = useCallback(
    (
      id: string,
      data: OpportunityEditData,
    ): UpdateOpportunityResult => {
      // Comprobamos que la oportunidad exista.
      const opportunity = opportunities.find(
        (item) => item.id === id,
      );

      if (!opportunity) {
        return {
          ok: false,
          reason: 'not-found',
        };
      }

      /**
       * Comprobamos el cliente asociado.
       *
       * No permitimos modificar oportunidades de clientes
       * archivados desde este frontend provisional.
       */
      const customer = customers.find(
        (item) => item.id === opportunity.customerId,
      );

      if (!customer) {
        return {
          ok: false,
          reason: 'customer-not-found',
        };
      }

      if (customer.archived) {
        return {
          ok: false,
          reason: 'customer-archived',
        };
      }

      // Normalizamos el título y comprobamos el importe.
      if (!isOpportunityOpen(opportunity.status)) {
        return { ok: false, reason: 'invalid-data' };
      }

      const title = data.title.trim();

      const invalidEstimatedValue =
        data.estimatedValue !== undefined &&
        (
          !Number.isFinite(data.estimatedValue) ||
          data.estimatedValue < 0
        );

      if (!title || invalidEstimatedValue) {
        return {
          ok: false,
          reason: 'invalid-data',
        };
      }

      /**
       * Creamos el registro actualizado.
       *
       * ...opportunity conserva:
       * - id;
       * - customerId;
       * - status;
       *
       * Sobrescribimos exclusivamente los campos editables.
       *
       * La prioridad pasa a null, sin inventar una nueva
       * puntuación a partir de información incompleta.
       */
      const updatedOpportunity: OpportunityListItem = {
        ...opportunity,

        title,
        description: data.description?.trim() || undefined,
        estimatedValue: data.estimatedValue,

        priorityLevel: null,
        priorityScore: null,
      };

      setOpportunities((current) =>
        current.map((item) =>
          item.id === id ? updatedOpportunity : item,
        ),
      );

      return {
        ok: true,
        opportunity: updatedOpportunity,
      };
    },
    [opportunities, customers],
  );

  /**
   * ==========================================================
   * CAMBIAR ESTADO COMERCIAL
   * ==========================================================
   *
   * Esta es la operación más importante de este bloque.
   *
   * Debe mantener sincronizados:
   *
   * 1. El estado de la oportunidad.
   * 2. El contador de oportunidades abiertas del cliente.
   *
   * Una oportunidad se considera abierta mientras
   * no esté en WON o LOST.
   *
   * No aplicamos restricciones adicionales entre etapas
   * porque todavía no hemos integrado las reglas del backend.
   */
  const changeOpportunityStatus = useCallback(
    (
      id: string,
      nextStatus: OpportunityStatus,
    ): ChangeOpportunityStatusResult => {
      // La oportunidad debe existir.
      const opportunity = opportunities.find(
        (item) => item.id === id,
      );

      if (!opportunity) {
        return {
          ok: false,
          reason: 'not-found',
        };
      }

      /**
       * Validamos también el valor recibido en ejecución.
       *
       * TypeScript protege nuestro código durante el desarrollo,
       * pero una comprobación de datos añade otra capa
       * de seguridad frente a valores inesperados.
       */
      if (!isOpportunityStatus(nextStatus)) {
        return {
          ok: false,
          reason: 'invalid-status',
        };
      }

      // Comprobamos que el cliente asociado esté activo.
      const customer = customers.find(
        (item) => item.id === opportunity.customerId,
      );

      if (!customer) {
        return {
          ok: false,
          reason: 'customer-not-found',
        };
      }

      if (customer.archived) {
        return {
          ok: false,
          reason: 'customer-archived',
        };
      }

      /**
       * Si el estado solicitado ya es el actual,
       * no necesitamos modificar nada.
       */
      if (opportunity.status === nextStatus) {
        return {
          ok: true,
          opportunity,
        };
      }

      /**
       * ======================================================
       * REVISAR SI CAMBIA EL NÚMERO DE ABIERTAS
       * ======================================================
       *
       * Ejemplos:
       *
       * NEW -> CONTACTED:
       *   abierta -> abierta
       *   Contador sin cambios.
       *
       * NEGOTIATION -> WON:
       *   abierta -> cerrada
       *   Contador -1.
       *
       * LOST -> NEW:
       *   cerrada -> abierta
       *   Contador +1.
       *
       * El backend prohíbe pasar directamente de WON a LOST o viceversa.
       */
      const wasOpen = isOpportunityOpen(
        opportunity.status,
      );

      const willBeOpen = isOpportunityOpen(
        nextStatus,
      );

      if (!wasOpen && (!willBeOpen || hasAccepted(id))) {
        return { ok: false, reason: 'invalid-status' };
      }

      if (wasOpen !== willBeOpen) {
        const change: -1 | 1 = willBeOpen ? 1 : -1;

        /**
         * Solicitamos al módulo de Clientes que ajuste
         * su contador antes de actualizar la oportunidad.
         *
         * Si detecta una incoherencia, detenemos la operación.
         */
        const adjustmentResult = adjustOpenOpportunityCount!(
          opportunity.customerId,
          change,
        );

        if (adjustmentResult === 'not-found') {
          return {
            ok: false,
            reason: 'customer-not-found',
          };
        }

        if (adjustmentResult === 'archived') {
          return {
            ok: false,
            reason: 'customer-archived',
          };
        }

        if (adjustmentResult === 'invalid-count') {
          return {
            ok: false,
            reason: 'invalid-count',
          };
        }
      }

      /**
       * Actualizamos el estado de la oportunidad.
       *
       * La prioridad queda pendiente de cálculo porque
       * el estado comercial puede afectar a sus reglas.
       */
      record(id, 'STATUS_CHANGE',
        `${OPPORTUNITY_STATUS_LABELS[opportunity.status]} → ${OPPORTUNITY_STATUS_LABELS[nextStatus]}`);
      if (!willBeOpen) dispatch({ kind: 'closeOpportunity', opportunityId: id });

      const updatedOpportunity: OpportunityListItem = {
        ...opportunity,

        status: nextStatus,

        priorityLevel: null,
        priorityScore: null,
      };

      setOpportunities((current) =>
        current.map((item) =>
          item.id === id ? updatedOpportunity : item,
        ),
      );

      return {
        ok: true,
        opportunity: updatedOpportunity,
      };
    },
    [
      opportunities,
      customers,
      adjustOpenOpportunityCount,
      record,
      hasAccepted,
    ],
  );

  /**
   * ==========================================================
   * VALOR COMPARTIDO
   * ==========================================================
   *
   * Exponemos las tres operaciones de Oportunidades
   * y la colección de datos actual.
   */
  const changeQuote = useCallback<OpportunitiesContextValue['changeQuote']>(
    (id, action) => applyQuote(id, action, changeOpportunityStatus),
    [applyQuote, changeOpportunityStatus],
  );

  const contextValue = useMemo(
    () => ({
      opportunities,
      createOpportunity,
      updateOpportunity,
      changeOpportunityStatus,
      followUps,
      saveFollowUp,
      finishFollowUp,
      activities,
      addActivity,
      quotes,
      saveDraft,
      changeQuote,
    }),
    [
      opportunities,
      createOpportunity,
      updateOpportunity,
      changeOpportunityStatus,
      followUps,
      saveFollowUp,
      finishFollowUp,
      activities,
      addActivity,
      quotes,
      saveDraft,
      changeQuote,
    ],
  );

  return (
    <OpportunitiesContext.Provider value={contextValue}>
      {children}
    </OpportunitiesContext.Provider>
  );
}
