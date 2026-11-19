
import { useContext } from 'react';

import { CustomersContext } from './CustomersContext';

/**
 * ============================================================
 * HOOK useCustomers
 * ============================================================
 *
 * Permite acceder fácilmente al estado compartido de clientes.
 *
 * Ejemplo:
 *
 * const { customers } = useCustomers();
 *
 * const { updateCustomer } = useCustomers();
 *
 * El componente que lo utiliza no necesita saber
 * cómo se implementa internamente CustomersProvider.
 */
export function useCustomers() {

  // Buscamos el proveedor de clientes más cercano.
  const context = useContext(CustomersContext);

  /**
   * Si no existe contexto, significa que se ha utilizado
   * el hook fuera de CustomersProvider.
   *
   * Mostramos un error claro para facilitar
   * la depuración durante el desarrollo.
   */
  if (context === undefined) {
    throw new Error(
      'useCustomers debe utilizarse dentro de CustomersProvider.'
    );
  }

  return context;
}
