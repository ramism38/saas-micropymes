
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
  | 'has-open-opportunities';

/**
 * Posibles resultados de intentar restaurar un cliente.
 */
export type RestoreCustomerResult =
  | 'restored'
  | 'not-found'
  | 'already-active';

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
  ) => CustomerListItem;

  /** Actualiza los campos editables de un cliente. */
  updateCustomer: (
    id: string,
    data: CustomerFormData,
  ) => void;

  /**
   * Archiva un cliente.
   *
   * La implementación temporal comprueba que no tenga
   * oportunidades abiertas.
   */
  archiveCustomer: (
    id: string,
  ) => ArchiveCustomerResult;

  /**
   * Restaura un cliente archivado.
   */
  restoreCustomer: (
    id: string,
  ) => RestoreCustomerResult;
}

/**
 * Contexto compartido de Clientes.
 *
 * El valor inicial undefined permite detectar el uso
 * incorrecto del contexto fuera de CustomersProvider.
 */
export const CustomersContext = createContext<
  CustomersContextValue | undefined
>(undefined);
