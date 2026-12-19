
import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';

import { Button } from '../../../components/ui/Button/Button';
import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';

import { useCustomers } from '../../customers/state/useCustomers';

import { OpportunityFormDrawer } from '../components/OpportunityFormDrawer';
import { OpportunityTable } from '../components/OpportunityTable';

import {
  isOpportunityOpen,
  isOpportunityPriority,
  isOpportunityStatus,
  OPPORTUNITY_PRIORITY_LABELS,
  OPPORTUNITY_PRIORITY_OPTIONS,
  OPPORTUNITY_STATUS_LABELS,
  OPPORTUNITY_STATUS_OPTIONS,
} from '../constants/opportunity.constants';

import { useOpportunities } from '../state/useOpportunities';

import type {
  CreateOpportunityResult,
} from '../state/OpportunitiesContext';

import type {
  OpportunityFormData,
  OpportunityPriority,
  OpportunityStatus,
} from '../types/opportunity.types';

import '../Opportunities.css';

/**
 * ============================================================
 * TIPOS DE FILTROS
 * ============================================================
 *
 * ALL significa que no se aplica el filtro.
 *
 * PENDING permite mostrar solamente oportunidades
 * cuya prioridad todavía no se haya calculado.
 */
type StatusFilter = OpportunityStatus | 'ALL';

type PriorityFilter =
  | OpportunityPriority
  | 'PENDING'
  | 'ALL';

/**
 * ============================================================
 * OPPORTUNITIES PAGE
 * ============================================================
 *
 * Pantalla principal del módulo de Oportunidades.
 *
 * Responsabilidades:
 *
 * - Mostrar las oportunidades compartidas.
 * - Obtener los datos actuales de sus clientes.
 * - Gestionar búsqueda y filtros.
 * - Ordenar por prioridad.
 * - Mostrar un resumen comercial.
 * - Abrir el formulario de creación.
 *
 * La creación real se delega en OpportunitiesProvider.
 */
export function OpportunitiesPage() {
  /** Estado compartido de clientes. */
  const { customers } = useCustomers();

  /** Estado compartido de oportunidades. */
  const {
    opportunities: allOpportunities,
    createOpportunity,
  } = useOpportunities();

  /**
   * Estados exclusivos de esta pantalla.
   *
   * No pertenecen al proveedor porque solo afectan
   * a la presentación de este listado.
   */
  const [archived, setArchived] = useState(false);
  const opportunities = useMemo(() =>
    allOpportunities.filter(o => Boolean(o.archived) === archived),
  [allOpportunities, archived]);
  const [searchQuery, setSearchQuery] = useState('');

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('ALL');

  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>('ALL');

  /** Controla la visibilidad del formulario. */
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] =
    useState(false);

  /** Mensaje después de crear una oportunidad. */
  const [feedback, setFeedback] = useState<string | null>(
    null,
  );

  /**
   * ==========================================================
   * ÍNDICE DE CLIENTES
   * ==========================================================
   *
   * Construimos un Map para consultar clientes por ID.
   *
   * Los datos proceden de CustomersProvider.
   *
   * Si cambia el nombre de un cliente, el Map se vuelve
   * a calcular y se actualiza el listado automáticamente.
   */
  const customersById = useMemo(
    () =>
      new Map(
        customers.map((customer) => [
          customer.id,
          customer,
        ]),
      ),
    [customers],
  );

  /**
   * ==========================================================
   * RESUMEN COMERCIAL
   * ==========================================================
   *
   * Ya no utilizamos contadores calculados a partir
   * de un array fijo de mocks.
   *
   * Los calculamos desde las oportunidades actuales,
   * incluyendo las que cree el usuario.
   */
  const summary = useMemo(
    () => ({
      total: opportunities.length,

      open: opportunities.filter(
        (opportunity) =>
          !opportunity.archived && isOpportunityOpen(opportunity.status),
      ).length,

      won: opportunities.filter(
        (opportunity) =>
          opportunity.status === 'WON',
      ).length,
    }),
    [opportunities],
  );

  /**
   * ==========================================================
   * CREAR OPORTUNIDAD
   * ==========================================================
   *
   * El formulario entrega los datos ya validados.
   *
   * El proveedor:
   * - comprueba el cliente;
   * - registra los contadores;
   * - crea la oportunidad;
   * - actualiza el estado compartido.
   *
   * Si la operación tiene éxito, cerramos el drawer
   * y limpiamos los filtros para mostrar el resultado.
   */
  async function handleCreateOpportunity(
    data: OpportunityFormData,
  ): Promise<CreateOpportunityResult> {
    const result = await createOpportunity(data);

    if (result.ok) {
      setArchived(false);
      setSearchQuery('');
      setStatusFilter('ALL');
      setPriorityFilter('ALL');

      // Cerramos el formulario.
      setIsCreateDrawerOpen(false);

      // Mostramos confirmación de creación.
      setFeedback(
        `Oportunidad "${result.opportunity.title}" creada ` +
        'correctamente.',
      );
    }

    return result;
  }

  /**
   * Indica si hay alguna búsqueda o filtro aplicado.
   */
  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    statusFilter !== 'ALL' ||
    priorityFilter !== 'ALL';

  /**
   * Restablece búsqueda y filtros.
   */
  function clearFilters() {
    setSearchQuery('');
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
  }

  /**
   * ==========================================================
   * FILTRADO Y ORDENACIÓN
   * ==========================================================
   *
   * Aplicamos:
   *
   * 1. Filtro por estado.
   * 2. Filtro por prioridad.
   * 3. Búsqueda por oportunidad y cliente.
   * 4. Ordenación por priorityScore descendente.
   *
   * Las oportunidades con prioridad pendiente quedan
   * al final de la tabla, sin asignarles una puntuación.
   */
  const filteredOpportunities = useMemo(() => {
    const normalizedSearch = searchQuery
      .trim()
      .toLowerCase();

    return opportunities
      .filter((opportunity) => {
        /**
         * 1. ESTADO
         */
        const matchesStatus =
          statusFilter === 'ALL' ||
          opportunity.status === statusFilter;

        if (!matchesStatus) {
          return false;
        }

        /**
         * 2. PRIORIDAD
         *
         * PENDING contempla las nuevas oportunidades
         * que todavía no han recibido una prioridad.
         */
        const matchesPriority =
          priorityFilter === 'ALL' ||
          (
            priorityFilter === 'PENDING'
              ? opportunity.priorityLevel === null ||
                opportunity.priorityScore === null
              : opportunity.priorityLevel === priorityFilter
          );

        if (!matchesPriority) {
          return false;
        }

        /**
         * 3. BÚSQUEDA
         *
         * Si el buscador está vacío, no restringimos
         * los resultados por texto.
         */
        if (!normalizedSearch) {
          return true;
        }

        const customer = customersById.get(
          opportunity.customerId,
        );

        const searchableText = [
          opportunity.title,
          opportunity.description ?? '',
          customer?.name ?? '',
          customer?.companyName ?? '',
          customer?.email ?? '',
        ]
          .join(' ')
          .toLowerCase();

        return searchableText.includes(normalizedSearch);
      })

      /**
       * 4. ORDENACIÓN
       *
       * null representa ausencia de puntuación.
       *
       * Utilizamos -1 solamente como valor auxiliar
       * para ordenar: nunca se guarda en la oportunidad
       * ni se muestra al usuario.
       *
       * Como las puntuaciones válidas van de 0 a 100,
       * las oportunidades pendientes aparecen al final.
       */
      .sort(
        (first, second) =>
          (second.priorityScore ?? -1) -
          (first.priorityScore ?? -1),
      );
  }, [
    opportunities,
    searchQuery,
    statusFilter,
    priorityFilter,
    customersById,
  ]);

  return (
    <section className="opportunities-page">
      {/*
       * ========================================================
       * CABECERA
       * ========================================================
       *
       * El botón Nueva oportunidad ya es funcional.
       */}
      <PageHeader
        title="Oportunidades"
        description="Consulta y organiza tus oportunidades comerciales."
        actions={
          <Button
            onClick={() => {
              setFeedback(null);
              setIsCreateDrawerOpen(true);
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Nueva oportunidad
          </Button>
        }
      />

      {/* Confirmación de creación. */}
      {feedback && (
        <div
          className="opportunities-page__feedback"
          role="status"
        >
          {feedback}
        </div>
      )}

      {/*
       * ========================================================
       * RESUMEN COMERCIAL
       * ========================================================
       *
       * Ahora los contadores cambian al crear oportunidades.
       */}
      <div className="opportunities-page__summary">
        <div className="opportunities-page__summary-item">
          <strong>{summary.total}</strong>
          <span>Oportunidades totales</span>
        </div>

        <div className="opportunities-page__summary-item">
          <strong>{summary.open}</strong>
          <span>Abiertas</span>
        </div>

        <div className="opportunities-page__summary-item">
          <strong>{summary.won}</strong>
          <span>Ganadas</span>
        </div>
      </div>

      {/*
       * ========================================================
       * BÚSQUEDA Y FILTROS
       * ========================================================
       */}
      <label>
        <input type="checkbox" checked={archived} onChange={event => setArchived(event.target.checked)} />
        {' '}Ver solo archivadas
      </label>
      <div className="opportunities-page__toolbar">
        {/* BÚSQUEDA */}
        <div className="opportunities-page__field opportunities-page__field--search">
          <label htmlFor="opportunities-search">
            Buscar
          </label>

          <div className="opportunities-page__search-wrapper">
            <Search
              size={18}
              aria-hidden="true"
              className="opportunities-page__search-icon"
            />

            <input
              id="opportunities-search"
              type="search"
              value={searchQuery}
              placeholder="Oportunidad o cliente..."
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
            />
          </div>
        </div>

        {/* ESTADO */}
        <div className="opportunities-page__field">
          <label htmlFor="opportunities-status">
            Estado
          </label>

          <select
            id="opportunities-status"
            value={statusFilter}
            onChange={(event) => {
              const value = event.target.value;

              if (
                value === 'ALL' ||
                isOpportunityStatus(value)
              ) {
                setStatusFilter(value);
              }
            }}
          >
            <option value="ALL">
              Todos los estados
            </option>

            {OPPORTUNITY_STATUS_OPTIONS.map((status) => (
              <option
                key={status}
                value={status}
              >
                {OPPORTUNITY_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        {/* PRIORIDAD */}
        <div className="opportunities-page__field">
          <label htmlFor="opportunities-priority">
            Prioridad
          </label>

          <select
            id="opportunities-priority"
            value={priorityFilter}
            onChange={(event) => {
              const value = event.target.value;

              if (
                value === 'ALL' ||
                value === 'PENDING' ||
                isOpportunityPriority(value)
              ) {
                setPriorityFilter(value);
              }
            }}
          >
            <option value="ALL">
              Todas las prioridades
            </option>

            <option value="PENDING">
              Pendiente de cálculo
            </option>

            {OPPORTUNITY_PRIORITY_OPTIONS.map(
              (priority) => (
                <option
                  key={priority}
                  value={priority}
                >
                  {
                    OPPORTUNITY_PRIORITY_LABELS[
                      priority
                    ]
                  }
                </option>
              ),
            )}
          </select>
        </div>
      </div>

      {/*
       * ========================================================
       * RESULTADOS
       * ========================================================
       */}
      <div className="opportunities-page__results">
        <p aria-live="polite">
          Mostrando {filteredOpportunities.length} de{' '}
          {opportunities.length} oportunidades
        </p>

        {hasActiveFilters && (
          <Button
            variant="secondary"
            onClick={clearFilters}
          >
            Limpiar filtros
          </Button>
        )}
      </div>

      {/*
       * ========================================================
       * TABLA
       * ========================================================
       *
       * El listado ya procede del estado compartido.
       * Incluye automáticamente los nuevos registros.
       */}
      <OpportunityTable
        opportunities={filteredOpportunities}
        customersById={customersById}
      />

      {/*
       * ========================================================
       * FORMULARIO DE CREACIÓN
       * ========================================================
       *
       * El drawer solo existe mientras está abierto.
       *
       * Cuando se cierra, React desmonta el formulario.
       * Al abrirlo otra vez, los campos estarán vacíos.
       */}
      {isCreateDrawerOpen && (
        <OpportunityFormDrawer
          onCreate={handleCreateOpportunity}
          onClose={() => setIsCreateDrawerOpen(false)}
        />
      )}
    </section>
  );
}
