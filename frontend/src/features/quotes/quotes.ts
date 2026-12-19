import type { OpportunityStatus } from '../opportunities/types/opportunity.types';

export const quoteLabels = {
  DRAFT: 'Borrador', SENT: 'Enviado', ACCEPTED: 'Aceptado',
  REJECTED: 'Rechazado', EXPIRED: 'Caducado',
};

export interface Draft {
  amount: number;
  currency: string;
  notes: string;
  expiresAt: string | null;
}

export interface Quote extends Draft {
  id: string;
  opportunityId: string;
  status: keyof typeof quoteLabels;
  sentAt: string | null;
}

export type QuoteAction = 'send' | 'accept' | 'reject';

export function isDue(quote: Quote, now: number) {
  return quote.expiresAt !== null && Date.parse(quote.expiresAt) <= now;
}

export function shouldExpire(quote: Quote, now: number) {
  return quote.status === 'SENT' && isDue(quote, now);
}

// Devuelve ambos cambios juntos. El proveedor valida el cambio de etapa
// antes de aplicar el presupuesto para evitar un cierre parcial.
export function transition(
  quote: Quote, action: QuoteAction, stage: OpportunityStatus,
  hasAccepted: boolean, now: number,
): { quote: Quote; stage: OpportunityStatus } | null {
  if (stage === 'WON' || stage === 'LOST') return null;
  if (action === 'send') {
    if (quote.status !== 'DRAFT' ||
      (quote.expiresAt && Date.parse(quote.expiresAt) < now)) return null;
    return {
      quote: { ...quote, status: 'SENT', sentAt: new Date(now).toISOString() },
      stage: stage === 'NEW' || stage === 'CONTACTED' ? 'PROPOSAL_SENT' : stage,
    };
  }
  if (quote.status !== 'SENT') return null;
  if (action === 'reject') return { quote: { ...quote, status: 'REJECTED' }, stage };
  if (hasAccepted || isDue(quote, now)) return null;
  return { quote: { ...quote, status: 'ACCEPTED' }, stage: 'WON' };
}
