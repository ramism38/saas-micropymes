
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

import type {
  CustomerListItem,
} from '../../customers/types/customer.types';

import type {
  OpportunityListItem,
} from '../types/opportunity.types';

import {
  OPPORTUNITY_PRIORITY_LABELS,
  OPPORTUNITY_STATUS_LABELS,
} from '../constants/opportunity.constants';

/**
 * ============================================================
 * FORMATEADOR DE IMPORTES
 * ============================================================
 *
 * Utilizamos Intl.NumberFormat para mostrar correctamente
 * las cantidades económicas.
 *
 * Por ejemplo:
 *
 * 2500    -> 2500,00 €
 * 2500.50 -> 2500,50 €
 *
 * Lo declaramos fuera del componente para no crear
 * una nueva instancia en cada renderizado.
 */
const euroFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * ============================================================
 * PROPIEDADES DEL COMPONENTE
 * ============================================================
 *
 * opportunities:
 *   Lista de oportunidades que debemos mostrar.
 *
 * customersById:
 *   Mapa que permite recuperar los datos de un cliente
 *   a partir de su identificador.
 *
 * La tabla recibe los datos ya preparados.
 * No realiza búsquedas, filtros ni peticiones HTTP.
 */
interface OpportunityTableProps {
  opportunities: OpportunityListItem[];

  customersById: ReadonlyMap<string, CustomerListItem>;
}

/**
 * ============================================================
 * OPPORTUNITY TABLE
 * ============================================================
 *
 * Tabla reutilizable del módulo de Oportunidades.
 *
 * Responsabilidades:
 *
 * 1. Mostrar las oportunidades recibidas.
 * 2. Resolver el nombre del cliente asociado.
 * 3. Traducir los estados comerciales.
 * 4. Mostrar niveles y puntuaciones de prioridad.
 * 5. Gestionar oportunidades sin prioridad calculada.
 * 6. Formatear importes económicos.
 * 7. Facilitar la navegación a los detalles.
 *
 * IMPORTANTE:
 *
 * Este componente es únicamente de presentación.
 * La lógica del negocio pertenece a otros módulos.
 */
export function OpportunityTable({
  opportunities,
  customersById,
}: OpportunityTableProps) {

  /**
   * ==========================================================
   * ESTADO VACÍO
   * ==========================================================
   *
   * Cuando una búsqueda o combinación de filtros
   * no encuentra resultados, mostramos un mensaje.
   */
  if (opportunities.length === 0) {
    return (
      <div
        className="opportunities-empty"
        role="status"
      >
        <h2>No se encontraron oportunidades</h2>

        <p>
          Prueba a modificar la búsqueda o los filtros
          para encontrar otros resultados.
        </p>
      </div>
    );
  }

  return (
    <div className="opportunities-table-container">

      {/*
       * Este contenedor permite desplazamiento horizontal
       * cuando no hay espacio suficiente.
       */}
      <div className="opportunities-table-scroll">

        <table className="opportunities-table">

          <caption className="opportunities-table__caption">
            Listado de oportunidades comerciales
          </caption>

          {/*
           * ===================================================
           * CABECERA DE LA TABLA
           * ===================================================
           */}
          <thead>
            <tr>
              <th scope="col">Oportunidad</th>
              <th scope="col">Cliente</th>
              <th scope="col">Estado</th>
              <th scope="col">Prioridad</th>
              <th scope="col">Valor estimado</th>

              <th scope="col">
                <span className="opportunities-table__caption">
                  Acciones
                </span>
              </th>
            </tr>
          </thead>

          {/*
           * ===================================================
           * CUERPO DE LA TABLA
           * ===================================================
           *
           * Recorremos todas las oportunidades recibidas.
           *
           * Por cada oportunidad construimos una fila.
           */}
          <tbody>
            {opportunities.map((opportunity) => {

              /**
               * ================================================
               * RESOLVER EL CLIENTE ASOCIADO
               * ================================================
               *
               * Cada oportunidad guarda un customerId.
               *
               * Utilizamos ese identificador para recuperar
               * los datos actuales del cliente.
               *
               * Así evitamos duplicar nombres de clientes
               * en distintos módulos de la aplicación.
               */
              const customer = customersById.get(
                opportunity.customerId,
              );

              /**
               * Mostramos la empresa si existe.
               *
               * Si no tiene empresa, mostramos su nombre.
               *
               * Si el cliente no está disponible,
               * mostramos un mensaje alternativo.
               */
              const customerDisplayName =
                customer?.companyName ??
                customer?.name ??
                'Cliente no disponible';

              /**
               * ================================================
               * GESTIÓN SEGURA DE LA PRIORIDAD
               * ================================================
               *
               * En nuestro modelo existen dos posibilidades:
               *
               * 1. Prioridad disponible:
               *    priorityLevel = 'HIGH'
               *    priorityScore = 62
               *
               * 2. Prioridad pendiente:
               *    priorityLevel = null
               *    priorityScore = null
               *
               * No debemos asumir que siempre existe
               * una prioridad calculada.
               */

              // Guardamos ambos campos en constantes locales.
              const priorityLevel = opportunity.priorityLevel;
              const priorityScore = opportunity.priorityScore;

              /**
               * La prioridad se considera pendiente si
               * falta cualquiera de sus dos componentes.
               */
              const isPriorityPending =
                priorityLevel === null ||
                priorityScore === null;

              /**
               * ================================================
               * ETIQUETA DE PRIORIDAD
               * ================================================
               *
               * CORRECCIÓN IMPORTANTE:
               *
               * Antes utilizábamos:
               *
               * OPPORTUNITY_PRIORITY_LABELS[
               *   opportunity.priorityLevel!
               * ]
               *
               * El símbolo ! obliga a TypeScript a asumir
               * que el valor nunca será null.
               *
               * Ahora comprobamos explícitamente su valor.
               *
               * Si falta cualquier dato de prioridad,
               * mostramos "Pendiente".
               *
               * Si ambos existen, recuperamos la etiqueta
               * correspondiente al nivel de prioridad.
               */
              const priorityLabel = isPriorityPending
                ? 'Pendiente'
                : priorityLevel !== null
                  ? OPPORTUNITY_PRIORITY_LABELS[priorityLevel]
                  : 'Pendiente';

              /**
               * ================================================
               * CLASE CSS DE PRIORIDAD
               * ================================================
               *
               * Cuando la prioridad esté pendiente,
               * utilizamos el estilo neutro.
               *
               * Si está disponible, aplicamos la clase
               * correspondiente a LOW, MEDIUM, HIGH o URGENT.
               */
              const priorityClassName = isPriorityPending
                ? 'opportunities-badge--priority-pending'
                : `opportunities-badge--priority-${priorityLevel}`;

              /**
               * ================================================
               * FILA DE LA OPORTUNIDAD
               * ================================================
               *
               * key permite a React identificar correctamente
               * cada registro al actualizar el listado.
               */
              return (
                <tr key={opportunity.id}>

                  {/* ---------------------------------------
                      COLUMNA: OPORTUNIDAD
                     --------------------------------------- */}
                  <td>
                    <div className="opportunities-table__main-cell">

                      <Link
                        className="opportunities-table__title"
                        to={`/opportunities/${opportunity.id}`}
                      >
                        {opportunity.title}
                      </Link>

                      {opportunity.description && (
                        <span className="opportunities-table__description">
                          {opportunity.description}
                        </span>
                      )}

                    </div>
                  </td>

                  {/* ---------------------------------------
                      COLUMNA: CLIENTE
                     --------------------------------------- */}
                  <td>
                    {customer ? (
                      <Link
                        className="opportunities-table__customer"
                        to={`/customers/${customer.id}`}
                      >
                        {customerDisplayName}
                      </Link>
                    ) : (
                      <span className="opportunities-table__muted">
                        {customerDisplayName}
                      </span>
                    )}
                  </td>

                  {/* ---------------------------------------
                      COLUMNA: ESTADO COMERCIAL
                     --------------------------------------- */}
                  <td>
                    <span
                      className={
                        'opportunities-badge ' +
                        `opportunities-badge--status-${opportunity.status}`
                      }
                    >
                      {
                        OPPORTUNITY_STATUS_LABELS[
                          opportunity.status
                        ]
                      }
                    </span>
                  </td>

                  {/* ---------------------------------------
                      COLUMNA: PRIORIDAD
                     --------------------------------------- */}
                  <td>
                    <div className="opportunities-table__priority">

                      {/*
                       * Mostramos la etiqueta correspondiente.
                       *
                       * Ejemplos:
                       * - Urgente
                       * - Alta
                       * - Media
                       * - Baja
                       * - Pendiente
                       */}
                      <span
                        className={
                          'opportunities-badge ' +
                          priorityClassName
                        }
                      >
                        {priorityLabel}
                      </span>

                      {/*
                       * La puntuación solamente se muestra
                       * si está disponible.
                       *
                       * No sustituimos null por cero,
                       * porque falsearía la información.
                       */}
                      <span className="opportunities-table__score">
                        {isPriorityPending
                          ? 'Sin calcular'
                          : `${priorityScore}/100`}
                      </span>

                    </div>
                  </td>

                  {/* ---------------------------------------
                      COLUMNA: VALOR ESTIMADO
                     --------------------------------------- */}
                  <td className="opportunities-table__amount">
                    {opportunity.estimatedValue === undefined
                      ? 'Sin valorar'
                      : euroFormatter.format(
                          opportunity.estimatedValue,
                        )}
                  </td>

                  {/* ---------------------------------------
                      COLUMNA: NAVEGACIÓN
                     --------------------------------------- */}
                  <td className="opportunities-table__action">
                    <Link
                      to={`/opportunities/${opportunity.id}`}
                      aria-label={
                        `Ver oportunidad: ${opportunity.title}`
                      }
                    >
                      <ArrowUpRight
                        size={18}
                        aria-hidden="true"
                      />
                    </Link>
                  </td>

                </tr>
              );
            })}
          </tbody>

        </table>
      </div>
    </div>
  );
}
