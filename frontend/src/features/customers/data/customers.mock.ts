
import type { CustomerListItem } from '../types/customer.types';

/**
 * ============================================================
 * CLIENTES DE PRUEBA
 * ============================================================
 *
 * Información ficticia utilizada mientras construimos
 * el frontend sin conectarlo todavía con Spring Boot.
 *
 * Estos datos permiten probar los siguientes escenarios:
 *
 * ACME SL:
 *   Tiene oportunidades abiertas. No debe poder archivarse.
 *
 * Demo SL:
 *   Tiene una oportunidad abierta. No debe poder archivarse.
 *
 * TechNova:
 *   Tiene oportunidades históricas, pero ninguna abierta.
 *   Debe poder archivarse.
 *
 * Antigua Empresa SL:
 *   Ya está archivada. Debe poder restaurarse.
 */
export const mockCustomers: CustomerListItem[] = [
  {
    id: 'customer-1',
    name: 'Juan Pérez',
    companyName: 'ACME SL',
    email: 'juan@acme.es',
    phone: '600 123 456',
    notes: 'Cliente interesado en renovar el servicio.',
    opportunityCount: 3,
    openOpportunityCount: 2,
    archived: false,
  },
  {
    id: 'customer-2',
    name: 'Ana Ruiz',
    companyName: 'Demo SL',
    email: 'ana@demo.es',
    phone: '611 222 333',
    notes: 'Contacto comercial principal.',
    opportunityCount: 1,
    openOpportunityCount: 1,
    archived: false,
  },
  {
    id: 'customer-3',
    name: 'Carlos López',
    companyName: 'TechNova',
    email: 'carlos@technova.es',
    phone: '622 987 654',
    notes: 'Las dos oportunidades anteriores están cerradas.',
    opportunityCount: 2,
    openOpportunityCount: 0,
    archived: false,
  },
  {
    id: 'customer-4',
    name: 'María García',
    companyName: 'Antigua Empresa SL',
    email: 'maria@antiguaempresa.es',
    phone: '633 456 789',
    notes: 'Cliente archivado anteriormente.',
    opportunityCount: 0,
    openOpportunityCount: 0,
    archived: true,
  },
];
