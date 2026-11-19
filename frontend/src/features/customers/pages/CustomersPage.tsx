
import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';

import { Button } from '../../../components/ui/Button/Button';
import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';

import { CustomerFormDrawer } from '../components/CustomerFormDrawer';
import { CustomerTable } from '../components/CustomerTable';

import { useCustomers } from '../state/useCustomers';

import type { CustomerFormData } from '../types/customer.types';

import '../Customers.css';

/**
 * Estados disponibles en el filtro de clientes.
 */
type CustomerStatusFilter = 'active' | 'archived' | 'all';

/**
 * Comprueba que un valor de <select> sea válido.
 *
 * Evitamos convertir directamente cualquier string
 * a CustomerStatusFilter sin comprobarlo.
 */
function isCustomerStatusFilter(
  value: string
): value is CustomerStatusFilter {
  return (
    value === 'active' ||
    value === 'archived' ||
    value === 'all'
  );
}

/**
 * ============================================================
 * CUSTOMERS PAGE
 * ============================================================
 *
 * Página principal del listado de clientes.
 *
 * Gestiona únicamente los estados visuales de esta pantalla:
 *
 * - búsqueda;
 * - filtro;
 * - apertura del formulario;
 * - mensaje de confirmación.
 *
 * Los clientes ya no se almacenan aquí.
 * Proceden de CustomersProvider mediante useCustomers().
 */
export function CustomersPage() {

  /**
   * Obtenemos los clientes y la función para crearlos.
   *
   * Los mismos datos estarán disponibles en CustomerDetailPage.
   */
  const { customers, createCustomer } = useCustomers();

  // Texto del buscador.
  const [searchQuery, setSearchQuery] = useState('');

  // Por defecto mostramos clientes activos.
  const [statusFilter, setStatusFilter] =
    useState<CustomerStatusFilter>('active');

  // Controla la visibilidad del drawer.
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] =
    useState(false);

  // Mensaje informativo después de crear un cliente.
  const [feedback, setFeedback] = useState<string | null>(null);

  /**
   * Crea un cliente utilizando CustomersProvider.
   *
   * CustomerFormDrawer ya se encarga de validar los datos
   * antes de ejecutar esta función.
   */
  function handleCreateCustomer(data: CustomerFormData) {
    const newCustomer = createCustomer(data);

    /**
     * Limpiamos la búsqueda y mostramos activos.
     *
     * De esta forma el nuevo cliente aparece inmediatamente
     * aunque el usuario estuviera filtrando otros resultados.
     */
    setSearchQuery('');
    setStatusFilter('active');

    // Cerramos el formulario.
    setIsCreateDrawerOpen(false);

    const displayName =
      newCustomer.companyName ?? newCustomer.name;

    setFeedback(
      `Cliente "${displayName}" creado temporalmente. ` +
      'Los cambios todavía no se guardan en el servidor.'
    );
  }

  /**
   * ==========================================================
   * FILTRADO DE CLIENTES
   * ==========================================================
   *
   * Aplicamos primero el filtro de estado y después la búsqueda.
   *
   * useMemo conserva el resultado mientras no cambien:
   * - customers;
   * - searchQuery;
   * - statusFilter.
   */
  const filteredCustomers = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return customers.filter((customer) => {

      // ¿Coincide con el filtro de archivado?
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && !customer.archived) ||
        (statusFilter === 'archived' && customer.archived);

      if (!matchesStatus) {
        return false;
      }

      // Si no hay texto, basta con que coincida el estado.
      if (!normalizedSearch) {
        return true;
      }

      /**
       * Buscamos por nombre, empresa y correo.
       *
       * Convertimos todos los campos a minúsculas para
       * ignorar diferencias entre mayúsculas y minúsculas.
       */
      const searchableText = [
        customer.name,
        customer.companyName ?? '',
        customer.email ?? '',
      ]
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [customers, searchQuery, statusFilter]);

  return (
    <section className="customers">
      <PageHeader
        title="Clientes"
        description="Gestiona tus clientes y sus oportunidades."
        actions={
          <Button
            onClick={() => {
              setFeedback(null);
              setIsCreateDrawerOpen(true);
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Nuevo cliente
          </Button>
        }
      />

      {/* Mensaje después de crear un cliente. */}
      {feedback && (
        <div className="customers-feedback" role="status">
          {feedback}
        </div>
      )}

      {/*
       * ========================================================
       * HERRAMIENTAS DEL LISTADO
       * ========================================================
       */}
      <div className="customers-toolbar">
        <div className="customers-search">
          <Search
            className="customers-search__icon"
            size={18}
            aria-hidden="true"
          />

          <input
            className="customers-search__input"
            type="search"
            placeholder="Buscar cliente..."
            aria-label="Buscar cliente"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
            }}
          />
        </div>

        <select
          className="customers-filter-select"
          aria-label="Filtrar clientes por estado"
          value={statusFilter}
          onChange={(event) => {
            const value = event.target.value;

            if (isCustomerStatusFilter(value)) {
              setStatusFilter(value);
            }
          }}
        >
          <option value="active">Activos</option>
          <option value="archived">Archivados</option>
          <option value="all">Todos</option>
        </select>
      </div>

      {/*
       * CustomerTable continúa siendo un componente visual.
       *
       * Recibe los clientes filtrados, sin conocer cómo se
       * obtienen o almacenan los datos.
       */}
      <CustomerTable customers={filteredCustomers} />

      {/*
       * El formulario solamente existe cuando está abierto.
       *
       * Al cerrarse se desmonta; al abrirse de nuevo
       * comienza con los campos vacíos.
       */}
      {isCreateDrawerOpen && (
        <CustomerFormDrawer
          mode="create"
          onSave={handleCreateCustomer}
          onClose={() => setIsCreateDrawerOpen(false)}
        />
      )}
    </section>
  );
}
