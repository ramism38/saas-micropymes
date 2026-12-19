import { useState } from 'react';
import { Button } from '../../components/ui/Button/Button';
import { Drawer } from '../../components/ui/Drawer/Drawer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { localInput } from '../follow-ups/agenda';
import { isOpportunityOpen } from '../opportunities/constants/opportunity.constants';
import type { OpportunityListItem } from '../opportunities/types/opportunity.types';
import { useOpportunities } from '../opportunities/state/useOpportunities';
import { quoteLabels, type Quote } from './quotes';

const actions = {
  send: 'Marcar como enviado',
  accept: 'Aceptar presupuesto',
  reject: 'Rechazar presupuesto',
};

function amount(q: Quote) {
  return q.amount.toLocaleString('es', { minimumFractionDigits: 2 }) + ' ' + q.currency;
}

export function QuotePanel({ opportunity }: { opportunity: OpportunityListItem }) {
  const { quotes, changeQuote } = useOpportunities();
  const items = quotes.filter(q => q.opportunityId === opportunity.id);
  const open = !opportunity.archived && isOpportunityOpen(opportunity.status);
  const [editor, setEditor] = useState<Quote | 'new' | null>(null);
  const [pending, setPending] = useState<{ quote: Quote; action: keyof typeof actions } | null>(null);
  const [error, setError] = useState('');

  return (
    <section className="agenda" aria-label="Presupuestos">
      <header className="agenda-row">
        <h2>Presupuestos</h2>
        {open && <Button onClick={() => setEditor('new')}>Nuevo presupuesto</Button>}
      </header>
      <small>Marcar como enviado registra el envío sin mandar un correo.</small>
      {!items.length && <p>No hay presupuestos para esta oportunidad.</p>}
      {error && <p role="alert">{error}</p>}
      {items.map(q => (
        <article className="agenda-card agenda-row" key={q.id}>
          <div className="agenda-info">
            <strong>{amount(q)} · {quoteLabels[q.status]}</strong>
            {q.sentAt && <span>Envío · {new Date(q.sentAt).toLocaleString('es')}</span>}
            {q.expiresAt && <span>Vencimiento · {new Date(q.expiresAt).toLocaleString('es')}</span>}
            {q.notes && <p>{q.notes}</p>}
          </div>
          {open && q.status === 'DRAFT' && <div className="agenda-actions">
            <Button variant="secondary" onClick={() => setEditor(q)}>Editar borrador</Button>
            <Button onClick={() => setPending({ quote: q, action: 'send' })}>{actions.send}</Button>
          </div>}
          {open && q.status === 'SENT' && <div className="agenda-actions">
            <Button onClick={() => setPending({ quote: q, action: 'accept' })}>{actions.accept}</Button>
            <Button variant="secondary" onClick={() => setPending({ quote: q, action: 'reject' })}>
              {actions.reject}
            </Button>
          </div>}
        </article>
      ))}
      {editor && <DraftDrawer opportunityId={opportunity.id}
        quote={editor === 'new' ? undefined : editor}
        onClose={() => { setEditor(null); setError(''); }} />}
      {pending && <ConfirmDialog title={actions[pending.action]}
        description={amount(pending.quote) + (pending.action === 'accept'
          ? ' · Se ganará la oportunidad, se cancelarán los seguimientos pendientes y no podrás reabrirla.'
          : ' · Este cambio de estado es definitivo.')}
        confirmLabel="Confirmar" variant={pending.action === 'reject' ? 'danger' : 'primary'}
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          const ok = await changeQuote(pending.quote.id, pending.action);
          setError(ok ? '' : 'Revisa la fecha de vencimiento y el estado de la oportunidad.');
          setPending(null);
        }} />}
    </section>
  );
}

function DraftDrawer({ opportunityId, quote, onClose }: {
  opportunityId: string; quote?: Quote; onClose: () => void;
}) {
  const { saveDraft, defaultCurrency, busy } = useOpportunities();
  const [error, setError] = useState('');
  return (
    <Drawer title={quote ? 'Editar borrador' : 'Nuevo presupuesto'} onClose={onClose}>
      <form className="agenda-form" onSubmit={async event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const date = String(fields.get('expiresAt'));
        const expiresAt = date ? new Date(date).toISOString() : null;
        if (expiresAt && localInput(expiresAt) !== date) {
          setError('Elige una hora local válida.');
          return;
        }
        const ok = await saveDraft(opportunityId, {
          amount: Number(fields.get('amount')),
          currency: String(fields.get('currency')),
          expiresAt,
          notes: String(fields.get('notes')),
        }, quote?.id);
        if (ok) onClose();
        else setError('Revisa el importe, la moneda y el estado de la oportunidad.');
      }}>
        <label>Importe
          <input type="number" required min="0.01" max="9999999999.99" step="0.01"
            name="amount" defaultValue={quote?.amount} />
        </label>
        <label>Moneda (tres letras)
          <input name="currency" defaultValue={quote?.currency ?? defaultCurrency ?? 'EUR'} required
            pattern="[A-Za-z]{3}" maxLength={3} />
        </label>
        <label>Vencimiento (hora local)
          <input type="datetime-local" name="expiresAt" required={!!quote?.expiresAt}
            defaultValue={quote?.expiresAt ? localInput(quote.expiresAt) : ''} />
        </label>
        <label>Notas<textarea name="notes" rows={4} defaultValue={quote?.notes} /></label>
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>Guardar borrador</Button>
      </form>
    </Drawer>
  );
}
