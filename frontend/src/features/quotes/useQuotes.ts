import { useCallback, useEffect, useState } from 'react';
import type { RecordActivity } from '../activities/history';
import { isOpportunityOpen } from '../opportunities/constants/opportunity.constants';
import type { OpportunityListItem } from '../opportunities/types/opportunity.types';
import type { OpportunitiesContextValue } from '../opportunities/state/OpportunitiesContext';
import { shouldExpire, transition, type Draft, type Quote, type QuoteAction } from './quotes';

export function useQuotes(opportunities: OpportunityListItem[], record: RecordActivity) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const hasAccepted = useCallback((id: string) =>
    quotes.some(q => q.opportunityId === id && q.status === 'ACCEPTED'), [quotes]);

  const saveDraft = useCallback((opportunityId: string, data: Draft, id?: string) => {
    const target = opportunities.find(o => o.id === opportunityId);
    if (!target || !isOpportunityOpen(target.status) || !Number.isFinite(data.amount)
      || data.amount < 0.01 || data.amount > 9999999999.99
      || !/^[a-z]{3}$/i.test(data.currency)) return false;

    const fields = { ...data, currency: data.currency.toUpperCase(), notes: data.notes.trim() };
    if (id) {
      const current = quotes.find(q => q.id === id && q.opportunityId === opportunityId);
      if (current?.status !== 'DRAFT') return false;
      // Un PATCH con expiresAt nulo conserva el vencimiento anterior.
      fields.expiresAt ??= current.expiresAt;
      setQuotes(items => items.map(q => q.id === id ? { ...q, ...fields } : q));
    } else {
      const key = crypto.randomUUID();
      setQuotes(items => [
        { ...fields, id: key, opportunityId, status: 'DRAFT', sentAt: null }, ...items,
      ]);
    }
    return true;
  }, [opportunities, quotes]);

  const applyQuote = useCallback((
    id: string, action: QuoteAction,
    changeStatus: OpportunitiesContextValue['changeOpportunityStatus'],
  ) => {
    const quote = quotes.find(q => q.id === id);
    const target = opportunities.find(o => o.id === quote?.opportunityId);
    if (!quote || !target) return false;
    const result = transition(quote, action, target.status, hasAccepted(target.id), Date.now());
    if (!result) return false;
    if (result.stage !== target.status) {
      const updated = changeStatus(target.id, result.stage);
      if (updated instanceof Promise || !updated.ok) return false;
    }
    setQuotes(items => items.map(q => q.id === id ? result.quote : q));
    if (action === 'send') record(target.id, 'QUOTE_SENT');
    return true;
  }, [opportunities, quotes, hasAccepted, record]);

  // La simulación local se sustituirá por el scheduler de Spring al integrar.
  useEffect(() => {
    if (!quotes.some(q => q.status === 'SENT' && q.expiresAt)) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const due = quotes.filter(q => shouldExpire(q, now));
      if (!due.length) return;
      setQuotes(items => items.map(q => due.includes(q) ? { ...q, status: 'EXPIRED' } : q));
      due.forEach(q => record(q.opportunityId, 'QUOTE_EXPIRED'));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quotes, record]);

  return { quotes, saveDraft, hasAccepted, applyQuote };
}
