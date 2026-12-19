
import type {
  OpportunityPriority,
  OpportunityStatus,
} from '../types/opportunity.types';

/**
 * ============================================================
 * CONFIGURACIÓN VISUAL DE OPORTUNIDADES
 * ============================================================
 *
 * Centralizamos las etiquetas que ve el usuario.
 *
 * El backend utiliza valores como PROPOSAL_SENT.
 * La interfaz debe mostrar textos como "Propuesta enviada".
 *
 * Si cambiamos una traducción, solamente tendremos que
 * modificarla en este archivo.
 */

/** Etiquetas legibles de los estados comerciales. */
export const OPPORTUNITY_STATUS_LABELS:
  Record<OpportunityStatus, string> = {
    NEW: 'Nueva',
    CONTACTED: 'Contactada',
    PROPOSAL_SENT: 'Propuesta enviada',
    NEGOTIATION: 'Negociación',
    WON: 'Ganada',
    LOST: 'Perdida',
  };

/** Etiquetas legibles de los niveles de prioridad. */
export const OPPORTUNITY_PRIORITY_LABELS:
  Record<OpportunityPriority, string> = {
    LOW: 'Baja',
    MEDIUM: 'Media',
    HIGH: 'Alta',
    URGENT: 'Urgente',
  };

/**
 * Orden de los estados dentro del filtro.
 *
 * Lo definimos explícitamente para que el selector
 * siga el proceso comercial y no el orden alfabético.
 */
export const OPPORTUNITY_STATUS_OPTIONS:
  OpportunityStatus[] = [
    'NEW',
    'CONTACTED',
    'PROPOSAL_SENT',
    'NEGOTIATION',
    'WON',
    'LOST',
  ];

/**
 * Orden de los niveles de prioridad.
 *
 * Colocamos primero las oportunidades más importantes.
 */
export const OPPORTUNITY_PRIORITY_OPTIONS:
  OpportunityPriority[] = [
    'URGENT',
    'HIGH',
    'MEDIUM',
    'LOW',
  ];

/**
 * Determina si una oportunidad continúa abierta.
 *
 * WON y LOST son los estados terminales del flujo
 * comercial que hemos definido.
 *
 * Esta función será útil en distintas partes del SaaS:
 * - listados;
 * - resúmenes;
 * - contadores;
 * - comprobaciones visuales.
 */
export function isOpportunityOpen(
  status: OpportunityStatus,
): boolean {
  return status !== 'WON' && status !== 'LOST';
}

/**
 * Validaciones de tipos para los valores que llegan
 * desde los elementos HTML <select>.
 *
 * Un select siempre devuelve un string, incluso cuando
 * sus opciones representan un tipo concreto.
 */
export function isOpportunityStatus(
  value: string,
): value is OpportunityStatus {
  return OPPORTUNITY_STATUS_OPTIONS.some(
    (status) => status === value,
  );
}

export function isOpportunityPriority(
  value: string,
): value is OpportunityPriority {
  return OPPORTUNITY_PRIORITY_OPTIONS.some(
    (priority) => priority === value,
  );
}
