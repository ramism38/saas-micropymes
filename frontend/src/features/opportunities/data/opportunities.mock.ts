
import type {
  OpportunityListItem,
} from '../types/opportunity.types';

/**
 * ============================================================
 * OPORTUNIDADES DE PRUEBA
 * ============================================================
 *
 * Estos registros son ficticios.
 *
 * Nos permiten implementar y comprobar la interfaz
 * sin realizar todavía peticiones HTTP.
 *
 * Hemos utilizado los mismos customerId que aparecen
 * en customers.mock.ts para mantener las relaciones.
 *
 * IMPORTANTE:
 *
 * Los valores de priorityScore son simulados.
 * Cuando conectemos el backend, Spring Boot calculará
 * las prioridades a partir de las reglas comerciales.
 */
export const mockOpportunities: OpportunityListItem[] = [
  {
    id: 'opportunity-1',
    title: 'Renovación de licencias',
    description: 'Renovación anual del contrato de software.',
    customerId: 'customer-1',
    status: 'NEGOTIATION',
    priorityLevel: 'URGENT',
    priorityScore: 85,
    estimatedValue: 7400,
  },
  {
    id: 'opportunity-2',
    title: 'Nuevo contrato de mantenimiento',
    description: 'Servicio de mantenimiento y soporte técnico.',
    customerId: 'customer-2',
    status: 'PROPOSAL_SENT',
    priorityLevel: 'HIGH',
    priorityScore: 62,
    estimatedValue: 4800,
  },
  {
    id: 'opportunity-3',
    title: 'Ampliación de soporte',
    description: 'Ampliación del servicio actual del cliente.',
    customerId: 'customer-1',
    status: 'CONTACTED',
    priorityLevel: 'MEDIUM',
    priorityScore: 37,
    estimatedValue: 1600,
  },
  {
    id: 'opportunity-4',
    title: 'Proyecto de migración',
    description: 'Migración del entorno tecnológico del cliente.',
    customerId: 'customer-1',
    status: 'WON',
    priorityLevel: 'LOW',
    priorityScore: 12,
    estimatedValue: 9700,
  },
  {
    id: 'opportunity-5',
    title: 'Actualización de infraestructura',
    description: 'Renovación de equipos e infraestructura.',
    customerId: 'customer-3',
    status: 'LOST',
    priorityLevel: 'LOW',
    priorityScore: 9,
    estimatedValue: 2200,
  },
  {
    id: 'opportunity-6',
    title: 'Consultoría de procesos',
    description: 'Optimización de procesos internos.',
    customerId: 'customer-3',
    status: 'WON',
    priorityLevel: 'LOW',
    priorityScore: 5,
    estimatedValue: 3100,
  },
];
