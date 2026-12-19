
import {
  useCallback,
  useMemo,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import { mockCustomers } from '../data/customers.mock';

import type {
  CustomerFormData,
  CustomerListItem,
} from '../types/customer.types';

import { CustomersContext } from './CustomersContext';



import type {
  ArchiveCustomerResult,
  RestoreCustomerResult,
  RegisterOpportunityResult,
  AdjustOpenOpportunityCountResult,
} from './CustomersContext';



/** Componentes que estarán dentro del proveedor. */
interface CustomersProviderProps {
  children: ReactNode;
}

/**
 * ============================================================
 * CUSTOMERS PROVIDER
 * ============================================================
 *
 * Almacena temporalmente los clientes y ofrece operaciones
 * compartidas para todas las pantallas de esta funcionalidad.
 *
 * Operaciones:
 * - createCustomer: crear.
 * - updateCustomer: editar.
 * - archiveCustomer: archivar.
 * - restoreCustomer: restaurar.
 *
 * IMPORTANTE:
 * Las operaciones todavía son locales. No utilizan la API.
 *
 * Al integrar Spring Boot:
 * - los datos procederán del servidor;
 * - el backend verificará todas las reglas de negocio;
 * - no dependeremos del contador temporal de oportunidades.
 */
export function CustomersProvider({
  children,
}: CustomersProviderProps) {
  /**
   * Inicializamos la colección con los clientes de prueba.
   *
   * Todos los cambios se mantienen mientras el proveedor
   * continúe montado, incluso al navegar entre páginas.
   */
  const [customers, setCustomers] = useState<CustomerListItem[]>(
    () => [...mockCustomers],
  );

  /**
   * ==========================================================
   * CREAR CLIENTE
   * ==========================================================
   *
   * Añadimos los campos que gestiona la aplicación.
   *
   * Un cliente recién creado:
   * - tiene un ID temporal;
   * - no tiene oportunidades;
   * - no está archivado.
   */
  const createCustomer = useCallback(
    (data: CustomerFormData): CustomerListItem => {
      const newCustomer: CustomerListItem = {
        id: crypto.randomUUID(),
        ...data,
        opportunityCount: 0,
        openOpportunityCount: 0,
        archived: false,
      };

      setCustomers((current) => [
        newCustomer,
        ...current,
      ]);

      return newCustomer;
    },
    [],
  );

  /**
   * ==========================================================
   * EDITAR CLIENTE
   * ==========================================================
   *
   * Actualizamos exclusivamente los campos del formulario.
   *
   * También comprobamos que el cliente no esté archivado.
   * Así evitamos depender únicamente de que el botón Editar
   * aparezca deshabilitado en la interfaz.
   */
  const updateCustomer = useCallback(
    (id: string, data: CustomerFormData): void => {
      setCustomers((current) =>
        current.map((customer) => {
          if (customer.id !== id || customer.archived) {
            return customer;
          }

          return {
            ...customer,
            name: data.name,
            companyName: data.companyName,
            email: data.email,
            phone: data.phone,
            notes: data.notes,
          };
        }),
      );
    },
    [],
  );

  /**
   * ==========================================================
   * ARCHIVAR CLIENTE
   * ==========================================================
   *
   * Validaciones temporales:
   *
   * 1. El cliente debe existir.
   * 2. No debe estar archivado previamente.
   * 3. No debe tener oportunidades abiertas.
   *
   * Devolvemos un resultado concreto para que la interfaz
   * pueda mostrar mensajes adecuados.
   */
  const archiveCustomer = useCallback(
    (id: string): ArchiveCustomerResult => {
      const customer = customers.find(
        (item) => item.id === id,
      );

      if (!customer) {
        return 'not-found';
      }

      if (customer.archived) {
        return 'already-archived';
      }

      if (customer.openOpportunityCount > 0) {
        return 'has-open-opportunities';
      }

      /**
       * Actualizamos únicamente el campo archived.
       *
       * Conservamos todos los demás datos, incluidas
       * las oportunidades históricas y las notas.
       *
       * Repetimos las condiciones dentro de la actualización
       * para evitar modificar un registro que ya no cumpla
       * las condiciones al procesar el estado.
       */
      setCustomers((current) =>
        current.map((item) =>
          item.id === id &&
          !item.archived &&
          item.openOpportunityCount === 0
            ? { ...item, archived: true }
            : item,
        ),
      );

      return 'archived';
    },
    [customers],
  );

  /**
   * ==========================================================
   * RESTAURAR CLIENTE
   * ==========================================================
   *
   * Restaurar significa volver a marcar al cliente
   * como activo, sin perder su información anterior.
   *
   * No creamos un segundo cliente ni cambiamos su ID.
   */
  const restoreCustomer = useCallback(
    (id: string): RestoreCustomerResult => {
      const customer = customers.find(
        (item) => item.id === id,
      );

      if (!customer) {
        return 'not-found';
      }

      if (!customer.archived) {
        return 'already-active';
      }

      setCustomers((current) =>
        current.map((item) =>
          item.id === id && item.archived
            ? { ...item, archived: false }
            : item,
        ),
      );

      return 'restored';
    },
    [customers],
  );


/**
 * ==========================================================
 * REGISTRAR UNA OPORTUNIDAD NUEVA
 * ==========================================================
 *
 * Operación de coordinación temporal entre Clientes
 * y Oportunidades.
 *
 * Comprueba:
 * 1. Que el cliente exista.
 * 2. Que no esté archivado.
 *
 * Si cumple ambas condiciones, aumenta:
 * - el total de oportunidades;
 * - las oportunidades abiertas.
 *
 * Todas las oportunidades nuevas comienzan en NEW,
 * por lo que inicialmente siempre cuentan como abiertas.
 *
 * IMPORTANTE:
 * Esta solución sirve para nuestros mocks en memoria.
 * En la Fase 6 los datos se sincronizarán con Spring Boot.
 */
const registerNewOpportunityForCustomer = useCallback(
  (customerId: string): RegisterOpportunityResult => {
    const customer = customers.find(
      (item) => item.id === customerId,
    );

    if (!customer) {
      return 'not-found';
    }

    if (customer.archived) {
      return 'archived';
    }

    /**
     * Actualizamos los contadores sin modificar el resto
     * de la información del cliente.
     *
     * Repetimos la condición de activo dentro de setState
     * como protección adicional del estado temporal.
     */
    setCustomers((current) =>
      current.map((item) => {
        if (item.id !== customerId || item.archived) {
          return item;
        }

        return {
          ...item,
          opportunityCount: item.opportunityCount + 1,
          openOpportunityCount: item.openOpportunityCount + 1,
        };
      }),
    );

    return 'registered';
  },
  [customers],
);


/**
 * ==========================================================
 * AJUSTAR OPORTUNIDADES ABIERTAS
 * ==========================================================
 *
 * Se ejecuta cuando una oportunidad cambia entre:
 *
 * ABIERTA:
 * NEW, CONTACTED, PROPOSAL_SENT, NEGOTIATION.
 *
 * CERRADA:
 * WON, LOST.
 *
 * Si pasa de abierta a cerrada:
 * change = -1
 *
 * Si pasa de cerrada a abierta:
 * change = 1
 *
 * No modificamos opportunityCount porque la oportunidad
 * sigue existiendo, independientemente de su estado.
 */
const adjustOpenOpportunityCount = useCallback(
  (
    customerId: string,
    change: -1 | 1,
  ): AdjustOpenOpportunityCountResult => {
    // Buscamos el cliente asociado.
    const customer = customers.find(
      (item) => item.id === customerId,
    );

    if (!customer) {
      return 'not-found';
    }

    /**
     * Durante esta fase tratamos los clientes archivados
     * como registros de consulta, no editables.
     *
     * Si queremos reabrir una oportunidad histórica
     * de un cliente archivado, primero habrá que restaurarlo.
     */
    if (customer.archived) {
      return 'archived';
    }

    // Calculamos cómo quedaría el contador.
    const nextOpenCount =
      customer.openOpportunityCount + change;

    /**
     * Comprobamos dos reglas:
     *
     * 1. El número de abiertas nunca puede ser negativo.
     * 2. Nunca puede superar el número total.
     *
     * Devolver invalid-count ayuda a detectar incoherencias
     * en nuestros datos temporales.
     */
    if (
      nextOpenCount < 0 ||
      nextOpenCount > customer.opportunityCount
    ) {
      return 'invalid-count';
    }

    /**
     * Actualizamos el cliente de forma inmutable.
     *
     * Repetimos las condiciones esenciales dentro del
     * actualizador para no aplicar un contador inválido
     * si el estado local hubiera cambiado.
     */
    setCustomers((current) =>
      current.map((item) => {
        if (item.id !== customerId || item.archived) {
          return item;
        }

        const updatedCount =
          item.openOpportunityCount + change;

        if (
          updatedCount < 0 ||
          updatedCount > item.opportunityCount
        ) {
          return item;
        }

        return {
          ...item,
          openOpportunityCount: updatedCount,
        };
      }),
    );

    return 'updated';
  },
  [customers],
);


/**
 * Compartimos las operaciones de Clientes.
 *
 * La nueva función de ajuste podrá ser utilizada desde
 * OpportunitiesProvider sin que tengamos que modificar
 * directamente el estado privado de CustomersProvider.
 */
const contextValue = useMemo(
  () => ({
    customers,
    createCustomer,
    updateCustomer,
    archiveCustomer,
    restoreCustomer,
    registerNewOpportunityForCustomer,
    adjustOpenOpportunityCount,
  }),
  [
    customers,
    createCustomer,
    updateCustomer,
    archiveCustomer,
    restoreCustomer,
    registerNewOpportunityForCustomer,
    adjustOpenOpportunityCount,
  ],
);



  return (
    <CustomersContext.Provider value={contextValue}>
      {children}
    </CustomersContext.Provider>
  );
}
