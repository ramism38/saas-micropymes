
import { createContext } from 'react';

import type {
  CustomerFormData,
  CustomerListItem,
} from '../types/customer.types';

/**
 * ============================================================
 * RESULTADOS DE ARCHIVADO Y RESTAURACIÓN
 * ============================================================
 *
 * Utilizamos tipos de unión para representar todos los
 * resultados posibles de una operación.
 *
 * Esto es más expresivo que devolver simplemente un booleano.
 */

/**
 * Posibles resultados de intentar archivar un cliente.
 */
export type ArchiveCustomerResult =
  | 'archived'
  | 'not-found'
  | 'already-archived'
  | 'has-open-opportunities'
  | 'error';

/**
 * Posibles resultados de intentar restaurar un cliente.
 */
export type RestoreCustomerResult =
  | 'restored'
  | 'not-found'
  | 'already-active'
  | 'error';


/**
 * ============================================================
 * RESULTADO DE ACTUALIZAR OPORTUNIDADES ABIERTAS
 * ============================================================
 *
 * Esta operación se utilizará cuando una oportunidad:
 *
 * - Pase de abierta a ganada/perdida.
 * - Pase de ganada/perdida a abierta.
 *
 * Solamente modificará openOpportunityCount.
 * El total de oportunidades no cambia.
 */
export type AdjustOpenOpportunityCountResult =
  | 'updated'
  | 'not-found'
  | 'archived'
  | 'invalid-count';


/**
 * ============================================================
 * CONTRATO DEL CONTEXTO
 * ============================================================
 *
 * Define la información y operaciones que las páginas
 * de Clientes pueden solicitar a CustomersProvider.
 */
export interface CustomersContextValue {
  /** Clientes disponibles en el estado compartido. */
  customers: CustomerListItem[];

  /** Crea un nuevo cliente. */
  createCustomer: (
    data: CustomerFormData,
  ) => CustomerListItem | Promise<CustomerListItem>;

  /** Actualiza los campos editables de un cliente. */
  updateCustomer: (
    id: string,
    data: CustomerFormData,
  ) => void | Promise<void>;

  /**
   * Archiva un cliente.
   *
   * La implementación temporal comprueba que no tenga
   * oportunidades abiertas.
   */
  archiveCustomer: (
    id: string,
  ) => ArchiveCustomerResult | Promise<ArchiveCustomerResult>;

  /**
   * Restaura un cliente archivado.
   */
  restoreCustomer: (
    id: string,
  ) => RestoreCustomerResult | Promise<RestoreCustomerResult>;


/**
 * Registra que se ha creado una oportunidad abierta
 * asociada al cliente.
 *
 * Aumenta:
 * - opportunityCount;
 * - openOpportunityCount.
 *
 * Es una operación temporal de sincronización de mocks.
 */
registerNewOpportunityForCustomer?: (
  customerId: string,
) => RegisterOpportunityResult;


/**
 * Ajusta el número de oportunidades abiertas.
 *
 * change = 1  -> incrementa una oportunidad abierta.
 * change = -1 -> reduce una oportunidad abierta.
 *
 * Devuelve un resultado que indica si la operación
 * se ha podido realizar.
 */
adjustOpenOpportunityCount?: (
  customerId: string,
  change: -1 | 1,
) => AdjustOpenOpportunityCountResult;


}


/**
 * Resultado de asociar una nueva oportunidad a un cliente.
 *
 * El registro solo es válido si el cliente existe
 * y continúa activo.
 */
export type RegisterOpportunityResult =
  | 'registered'
  | 'not-found'
  | 'archived';


/**
 * Contexto compartido de Clientes.
 *
 * El valor inicial undefined permite detectar el uso
 * incorrecto del contexto fuera de CustomersProvider.
 */
export const CustomersContext = createContext<
  CustomersContextValue | undefined
>(undefined);


