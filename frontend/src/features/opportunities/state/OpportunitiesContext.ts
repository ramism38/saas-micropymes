import type { CommercialData } from '../../commercial/loadCommercial';
import type { Activity, manualTypes } from '../../activities/history';
import type { Quote, Draft, QuoteAction } from '../../quotes/quotes';
import type { FollowUp, Schedule } from '../../follow-ups/agenda';

import { createContext } from 'react';

import type {
  OpportunityEditData,
  OpportunityFormData,
  OpportunityListItem,
  OpportunityStatus,
} from '../types/opportunity.types';

/**
 * ============================================================
 * RESULTADO DE CREAR UNA OPORTUNIDAD
 * ============================================================
 *
 * Conservamos los resultados que ya utilizamos
 * en el formulario de creación.
 */
export type CreateOpportunityResult =
  | {
      ok: true;
      opportunity: OpportunityListItem;
    }
  | {
      ok: false;
      reason:
        | 'invalid-data'
        | 'customer-not-found'
        | 'customer-archived';
    };

/**
 * ============================================================
 * RESULTADO DE EDITAR UNA OPORTUNIDAD
 * ============================================================
 *
 * El proveedor puede rechazar la edición si:
 *
 * - no existe la oportunidad;
 * - no existe su cliente;
 * - el cliente está archivado;
 * - los datos editados no son válidos.
 */
export type UpdateOpportunityResult =
  | {
      ok: true;
      opportunity: OpportunityListItem;
    }
  | {
      ok: false;
      reason:
        | 'not-found'
        | 'customer-not-found'
        | 'customer-archived'
        | 'invalid-data';
    };

/**
 * ============================================================
 * RESULTADO DE CAMBIAR EL ESTADO
 * ============================================================
 *
 * Además de validar la oportunidad y el cliente,
 * esta operación debe mantener los contadores coherentes.
 *
 * invalid-count indica que el contador temporal
 * no permite aplicar el cambio solicitado.
 */
export type ChangeOpportunityStatusResult =
  | {
      ok: true;
      opportunity: OpportunityListItem;
    }
  | {
      ok: false;
      reason:
        | 'not-found'
        | 'customer-not-found'
        | 'customer-archived'
        | 'invalid-status'
        | 'invalid-count'
        | 'error';
    };

/**
 * ============================================================
 * CONTRATO DEL CONTEXTO DE OPORTUNIDADES
 * ============================================================
 *
 * Define todo lo que pueden solicitar las pantallas
 * al proveedor compartido.
 */
export interface OpportunitiesContextValue {
  /** Colección actual de oportunidades. */
  opportunities: OpportunityListItem[];
  dashboard?: CommercialData['dashboard'];
  members?: CommercialData['members'];
  busy?: boolean;
  defaultCurrency?: string;
  setArchived?: (id: string, archived: boolean) => Promise<boolean>;
  activities: Activity[];
  addActivity: (id: string, type: keyof typeof manualTypes, description: string) => boolean | Promise<boolean>;
  quotes: Quote[];
  saveDraft: (opportunityId: string, data: Draft, id?: string) => boolean | Promise<boolean>;
  changeQuote: (id: string, action: QuoteAction) => boolean | Promise<boolean>;
  followUps: FollowUp[];
  saveFollowUp: (data: Schedule, id?: string) => boolean | Promise<boolean>;
  finishFollowUp: (id: string, action: 'complete' | 'cancel') => void | Promise<boolean>;

  /** Crea una oportunidad nueva. */
  createOpportunity: (
    data: OpportunityFormData,
  ) => CreateOpportunityResult | Promise<CreateOpportunityResult>;

  /** Edita los campos comerciales permitidos. */
  updateOpportunity: (
    id: string,
    data: OpportunityEditData,
  ) => UpdateOpportunityResult | Promise<UpdateOpportunityResult>;

  /**
   * Cambia el estado comercial.
   *
   * Si la oportunidad se cierra o se reabre,
   * también debe actualizar el contador del cliente.
   */
  changeOpportunityStatus: (
    id: string,
    status: OpportunityStatus,
  ) => ChangeOpportunityStatusResult | Promise<ChangeOpportunityStatusResult>;
}

/**
 * Contexto compartido.
 *
 * undefined nos permite detectar si se utiliza
 * el hook fuera del proveedor correspondiente.
 */
export const OpportunitiesContext = createContext<
  OpportunitiesContextValue | undefined
>(undefined);
