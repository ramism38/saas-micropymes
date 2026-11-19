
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
   * VALOR COMPARTIDO
   * ==========================================================
   *
   * Las páginas reciben el mismo estado y operaciones.
   *
   * useMemo evita crear un nuevo objeto mientras
   * ninguna de sus dependencias haya cambiado.
   */
  const contextValue = useMemo(
    () => ({
      customers,
      createCustomer,
      updateCustomer,
      archiveCustomer,
      restoreCustomer,
    }),
    [
      customers,
      createCustomer,
      updateCustomer,
      archiveCustomer,
      restoreCustomer,
    ],
  );

  return (
    <CustomersContext.Provider value={contextValue}>
      {children}
    </CustomersContext.Provider>
  );
}
