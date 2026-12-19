
import { useContext } from 'react';

import { OpportunitiesContext } from './OpportunitiesContext';

/**
 * ============================================================
 * HOOK DE OPORTUNIDADES
 * ============================================================
 *
 * Permite acceder al estado compartido sin tener que
 * importar directamente el contexto en cada pantalla.
 *
 * Ejemplo:
 *
 * const { opportunities } = useOpportunities();
 *
 * const { createOpportunity } = useOpportunities();
 */
export function useOpportunities() {
  const context = useContext(OpportunitiesContext);

  /**
   * Detectamos si alguien intenta utilizar el hook
   * fuera de OpportunitiesProvider.
   */
  if (context === undefined) {
    throw new Error(
      'useOpportunities debe utilizarse dentro de OpportunitiesProvider.',
    );
  }

  return context;
}
