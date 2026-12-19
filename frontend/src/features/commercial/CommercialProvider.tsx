import { useState, type ReactNode } from 'react';
import { useRevalidator } from 'react-router-dom';
import { api, errorMessage } from '../../api/client';
import { CustomersContext, type CustomersContextValue } from '../customers/state/CustomersContext';
import { OpportunitiesContext, type OpportunitiesContextValue } from '../opportunities/state/OpportunitiesContext';
import type { CommercialData } from './loadCommercial';

interface Props {
  data: CommercialData;
  children: ReactNode;
}

export function CommercialProvider({ data, children }: Props) {
  const { revalidate } = useRevalidator();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // La API confirma la operación. Releer también los efectos secundarios
  // (prioridad, cierres, actividades y cancelaciones) evita aplicarlos dos veces.
  async function write(path: string, method: 'POST' | 'PATCH', body?: object) {
    if (busy) return false;
    setError('');
    setBusy(true);
    try {
      await api(data.base + path, method, body);
      await revalidate();
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const customers: CustomersContextValue = {
    customers: data.customers,
    createCustomer: async fields => {
      const row = await api<{ id: string }>(data.base + '/customers', 'POST', fields);
      await revalidate();
      return { ...fields, id: row.id, archived: false, opportunityCount: 0, openOpportunityCount: 0 };
    },
    updateCustomer: async (id, fields) => {
      await api(data.base + '/customers/' + id, 'PATCH', {
        name: fields.name, companyName: fields.companyName ?? '', email: fields.email ?? '',
        phone: fields.phone ?? '', notes: fields.notes ?? '',
      });
      await revalidate();
    },
    archiveCustomer: async id => await write('/customers/' + id + '/archive', 'POST')
      ? 'archived' : 'error',
    restoreCustomer: async id => await write('/customers/' + id + '/restore', 'POST')
      ? 'restored' : 'error',
  };

  const opportunities: OpportunitiesContextValue = {
    ...data,
    busy,
    createOpportunity: async fields => {
      const body = { ...fields, currency: fields.estimatedValue == null ? undefined : data.defaultCurrency };
      const row = await api<{ id: string }>(data.base + '/opportunities', 'POST', body);
      await revalidate();
      return { ok: true, opportunity: { ...body, id: row.id, status: 'NEW', priorityLevel: null, priorityScore: null } };
    },
    updateOpportunity: async (id, fields) => {
      const current = data.opportunities.find(o => o.id === id);
      if (!current) return { ok: false, reason: 'not-found' };
      const currency = fields.estimatedValue == null ? undefined : current.currency ?? data.defaultCurrency;
      await api(data.base + '/opportunities/' + id, 'PATCH', {
        ...fields, currency, description: fields.description ?? '',
      });
      await revalidate();
      return { ok: true, opportunity: { ...current, ...fields, currency } };
    },
    changeOpportunityStatus: async (id, status) => {
      const current = data.opportunities.find(o => o.id === id);
      if (!current) return { ok: false, reason: 'not-found' };
      const ok = await write('/opportunities/' + id + '/status', 'PATCH', { status });
      return ok ? { ok: true, opportunity: { ...current, status } } : { ok: false, reason: 'error' };
    },
    setArchived: (id, archived) =>
      write('/opportunities/' + id + (archived ? '/archive' : '/restore'), 'POST'),
    addActivity: (id, type, description) =>
      write('/opportunities/' + id + '/activities', 'POST', { type, description }),
    saveDraft: (opportunityId, fields, id) => id
      ? write('/quotes/' + id, 'PATCH', fields)
      : write('/opportunities/' + opportunityId + '/quotes', 'POST', fields),
    changeQuote: (id, action) => write('/quotes/' + id + '/' + action, 'POST'),
    saveFollowUp: ({ opportunityId, ...fields }, id) => id
      ? write('/follow-ups/' + id, 'PATCH', {
          ...fields, unassign: !fields.assignedToMemberId,
        })
      : write('/opportunities/' + opportunityId + '/follow-ups', 'POST', fields),
    finishFollowUp: (id, action) => write('/follow-ups/' + id + '/' + action, 'POST'),
  };

  return (
    <CustomersContext.Provider value={customers}>
      <OpportunitiesContext.Provider value={opportunities}>
        {error && <p className="commercial-error" role="alert">{error}
          <button type="button" onClick={() => setError('')}>Cerrar</button>
        </p>}
        {children}
      </OpportunitiesContext.Provider>
    </CustomersContext.Provider>
  );
}
