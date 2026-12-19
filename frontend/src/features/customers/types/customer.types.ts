
/**
 * ============================================================
 * MODELOS DE DATOS DE CLIENTES
 * ============================================================
 *
 * Este archivo contiene los tipos TypeScript utilizados por
 * las pantallas y componentes de la funcionalidad Clientes.
 *
 * Centralizar estos contratos evita que cada componente
 * invente su propia estructura de datos.
 *
 * loadCommercial adapta CustomerResponse y calcula los contadores.
 */

/**
 * Representa un cliente que ya existe en nuestra aplicación.
 *
 * Se utiliza tanto en el listado como en la ficha de detalle.
 */
export interface CustomerListItem {
  /** Identificador único del cliente. */
  id: string;

  /** Nombre del contacto. Es obligatorio. */
  name: string;

  /** Empresa a la que pertenece, si existe. */
  companyName?: string;

  /** Datos de contacto opcionales. */
  email?: string;
  phone?: string;

  /** Información adicional introducida por el usuario. */
  notes?: string;

  /** Total de oportunidades, incluidas las archivadas. */
  opportunityCount: number;
  archived: boolean;
  /** El servidor vuelve a comprobar esta restricción al archivar. */
  openOpportunityCount: number;
}

/**
 * Datos que se pueden introducir mediante el formulario.
 *
 * Esta interfaz es distinta de CustomerListItem porque
 * el usuario NO debe proporcionar:
 *
 * - id
 * - opportunityCount
 * - archived
 *
 * Esos campos los gestionará la aplicación.
 */
export interface CustomerFormData {
  name: string;
  companyName?: string;
  email?: string;
  phone?: string;
  notes?: string;
}
