import type { OpportunityListItem } from './types/opportunity.types';

export function formatAmount({ estimatedValue, currency }: OpportunityListItem) {
  if (estimatedValue === undefined) return 'Sin valorar';
  return new Intl.NumberFormat('es-ES', {
    style: 'currency', currency: currency ?? 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(estimatedValue);
}
