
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
 * IMPORTANTE:
 * Por ahora son tipos del frontend. En la Fase 6 los
 * revisaremos contra los DTO reales de Spring Boot.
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

  /**
   * Número provisional de oportunidades asociadas.
   *
   * Actualmente procede de los datos de prueba.
   * Más adelante deberá venir de información real.
   */
  opportunityCount: number;

  /** Indica si el cliente está archivado. */
  archived: boolean;


/**
 * Número de oportunidades abiertas de este cliente.
 *
 * Durante la Fase 5 es un dato de prueba.
 *
 * Lo utilizamos para simular una regla importante:
 * no se puede archivar un cliente mientras tenga oportunidades
 * comerciales abiertas.
 *
 * No confundir con opportunityCount, que incluye también
 * las oportunidades cerradas o históricas.
 *
 * En la Fase 6 esta información deberá proceder de datos
 * reales y la restricción será comprobada por Spring Boot.
 */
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
