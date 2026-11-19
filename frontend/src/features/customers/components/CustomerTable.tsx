import {
  ArrowRight,
  Archive,
} from 'lucide-react';

import { Link } from 'react-router-dom';

import type { CustomerListItem } from '../types/customer.types';

interface CustomerTableProps {
  /**
   * Clientes que deben representarse actualmente.
   *
   * CustomersPage será responsable de aplicar búsqueda y filtros antes
   * de pasar los resultados al componente.
   */
  customers: CustomerListItem[];
}

/**
 * Tabla de clientes para pantallas de escritorio.
 *
 * Este componente tiene una responsabilidad muy concreta:
 *
 * recibir una colección de clientes y representarla.
 *
 * No realiza:
 *
 * - llamadas a API;
 * - búsqueda;
 * - filtrado;
 * - modificaciones.
 *
 * Esa separación hace que el componente sea sencillo de reutilizar
 * y probar.
 */
export function CustomerTable({
  customers,
}: CustomerTableProps) {
  /**
   * Estado vacío cuando los filtros actuales no producen resultados.
   */
  if (customers.length === 0) {
    return (
      <div className="customers-empty">
        <p className="customers-empty__title">
          No hemos encontrado clientes.
        </p>

        <p className="customers-empty__description">
          Prueba a cambiar la búsqueda o los filtros seleccionados.
        </p>
      </div>
    );
  }

  return (
    <div className="customers-table-wrapper">
      <table className="customers-table">
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Contacto</th>
            <th>Email</th>
            <th>Teléfono</th>
            <th>Oportunidades</th>

            {/*
             * Columna sin título utilizada únicamente para el indicador
             * de navegación situado al final de cada fila.
             */}
            <th aria-label="Acciones" />
          </tr>
        </thead>

        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>
                <Link
                  className="customers-table__customer-link"
                  to={`/customers/${customer.id}`}
                >
                  <div className="customers-table__customer">
                    <strong>
                      {customer.companyName ?? customer.name}
                    </strong>

                    {customer.archived && (
                      <span className="customers-table__archived">
                        <Archive
                          size={13}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />

                        Archivado
                      </span>
                    )}
                  </div>
                </Link>
              </td>

              <td>{customer.name}</td>

              <td>
                {customer.email ?? '—'}
              </td>

              <td>
                {customer.phone ?? '—'}
              </td>

              <td>
                {customer.opportunityCount}
              </td>

              <td>
                <Link
                  className="customers-table__open"
                  to={`/customers/${customer.id}`}
                  aria-label={`Abrir cliente ${customer.companyName ?? customer.name}`}
                >
                  <ArrowRight
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}