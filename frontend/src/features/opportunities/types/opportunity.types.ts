
/**
 * ============================================================
 * TIPOS DEL MÓDULO DE OPORTUNIDADES
 * ============================================================
 *
 * Centralizamos los contratos que comparten los componentes,
 * las páginas y el proveedor de estado.
 */

/**
 * Etapas comerciales definidas en nuestro backend.
 */
export type OpportunityStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'PROPOSAL_SENT'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST';

/**
 * Niveles de prioridad calculados por el sistema.
 */
export type OpportunityPriority =
  | 'LOW'
  | 'MEDIUM'
  | 'HIGH'
  | 'URGENT';

/**
 * Oportunidad que ya existe en la aplicación.
 *
 * La relación con Clientes se establece mediante customerId,
 * evitando duplicar el nombre o la empresa del cliente.
 */
export interface OpportunityListItem {
  archived?: boolean;
  currency?: string;
  /** Identificador de la oportunidad. */
  id: string;

  /** Nombre y descripción de la operación comercial. */
  title: string;
  description?: string;

  /** Cliente al que pertenece la oportunidad. */
  customerId: string;

  /** Etapa comercial actual. */
  status: OpportunityStatus;

  /**
   * Prioridad de la oportunidad.
   *
   * null significa que todavía no se ha calculado.
   * No equivale a LOW: una prioridad baja sí es un resultado.
   */
  priorityLevel: OpportunityPriority | null;

  /**
   * Puntuación de prioridad.
   *
   * null representa un cálculo pendiente.
   * Un valor numérico representa una puntuación disponible.
   */
  priorityScore: number | null;

  /** Valor económico estimado en euros, si se conoce. */
  estimatedValue?: number;
}

/**
 * Datos que introduce el usuario al crear una oportunidad.
 *
 * No pedimos:
 *
 * - id: lo genera la aplicación temporalmente;
 * - status: comenzará en NEW;
 * - priorityLevel: lo calcula el backend;
 * - priorityScore: lo calcula el backend.
 *
 * Esta separación evita que el formulario tenga acceso
 * a campos que no debería controlar.
 */
export interface OpportunityFormData {
  title: string;
  customerId: string;
  description?: string;
  estimatedValue?: number;
}


/**
 * ============================================================
 * DATOS EDITABLES DE UNA OPORTUNIDAD
 * ============================================================
 *
 * Por ahora permitimos editar:
 * - título;
 * - descripción;
 * - valor estimado.
 *
 * No incluimos customerId porque en este bloque
 * mantendremos fija la asociación con el cliente.
 *
 * Tampoco incluimos estado ni prioridad:
 * esas propiedades tienen sus propias operaciones.
 */
export interface OpportunityEditData {
  title: string;
  description?: string;
  estimatedValue?: number;
}

