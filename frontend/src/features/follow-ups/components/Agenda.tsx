import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button/Button';
import { PageHeader } from '../../../components/ui/PageHeader/PageHeader';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/ConfirmDialog';
import { useOpportunities } from '../../opportunities/state/useOpportunities';
import { isOpportunityOpen } from '../../opportunities/constants/opportunity.constants';
import { contactTypes, periods, type FollowUp } from '../agenda';
import { useAgenda } from '../useAgenda';
import { ScheduleDrawer } from './ScheduleDrawer';
import '../Agenda.css';

const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
const filters = {
  ALL: 'Todos', PENDING: 'Pendientes', OVERDUE: 'Vencidos', TODAY: 'Hoy',
  UPCOMING: 'Próximos', COMPLETED: 'Completados', CANCELLED: 'Cancelados',
};

export function Agenda({ opportunityId }: { opportunityId?: string }) {
  const { opportunities, finishFollowUp } = useOpportunities();
  const [filter, setFilter] = useState('ALL');
  const [editor, setEditor] = useState<FollowUp | 'new' | null>(null);
  const [cancel, setCancel] = useState<FollowUp | null>(null);
  const options = opportunities.filter(o => !o.archived && isOpportunityOpen(o.status)
    && (!opportunityId || o.id === opportunityId));
  const items = useAgenda().filter(item =>
    (!opportunityId || item.opportunityId === opportunityId)
    && (filter === 'ALL' || filter === item.status || filter === item.period));
  const create = options.length > 0 && (
    <Button onClick={() => setEditor('new')}>Nuevo seguimiento</Button>
  );

  return (
    <section className="agenda" aria-label="Agenda de seguimientos">
      {opportunityId ? (
        <header className="agenda-row"><h2>Seguimientos</h2>{create}</header>
      ) : (
        <PageHeader title="Seguimientos" actions={create}
          description="Organiza los contactos comerciales de tu organización." />
      )}
      <div className="agenda-row">
        <label>Mostrar{' '}
          <select value={filter} onChange={event => setFilter(event.target.value)}>
            {Object.entries(filters).map(([key, text]) =>
              <option key={key} value={key}>{text}</option>)}
          </select>
        </label>
        <small>Horas locales · El día comercial se calcula en UTC</small>
      </div>
      {!options.length && <p>Necesitas una oportunidad abierta para programar contactos.</p>}
      {!items.length && <p role="status">No hay seguimientos en esta vista.</p>}
      {items.map(item => {
        const owner = opportunities.find(o => o.id === item.opportunityId);
        return (
          <article key={item.id} className="agenda-row agenda-card">
            <div className="agenda-info">
              <strong>{contactTypes[item.type]} · <time dateTime={item.scheduledAt}>
                {dateFormat.format(new Date(item.scheduledAt))}
              </time></strong>
              {!opportunityId && <Link to={`/opportunities/${item.opportunityId}`}>
                {owner?.title}
              </Link>}
              {item.assignedToName && <span>Responsable · {item.assignedToName}</span>}
              {item.notes && <p>{item.notes}</p>}
              <span className={item.period === 'OVERDUE' ? 'agenda-overdue' : undefined}>
                {periods[item.period]}
                {item.completedAt && ' · ' + dateFormat.format(new Date(item.completedAt))}
              </span>
            </div>
            {item.status === 'PENDING' && (
              <div className="agenda-actions">
                {owner && !owner.archived && isOpportunityOpen(owner.status) && <>
                  <Button onClick={() => finishFollowUp(item.id, 'complete')}>Completar</Button>
                  <Button variant="secondary" onClick={() => setEditor(item)}>Editar</Button>
                </>}
                <Button variant="ghost" onClick={() => setCancel(item)}>Cancelar</Button>
              </div>
            )}
          </article>
        );
      })}
      {editor && <ScheduleDrawer options={options} item={editor === 'new' ? undefined : editor}
        onClose={() => { setEditor(null); setFilter('ALL'); }} />}
      {cancel && <ConfirmDialog title="Cancelar seguimiento"
        description={`${contactTypes[cancel.type]} del ${dateFormat.format(new Date(cancel.scheduledAt))}. Esta acción es definitiva.`}
        confirmLabel="Sí, cancelar seguimiento" onCancel={() => setCancel(null)}
        onConfirm={() => { finishFollowUp(cancel.id, 'cancel'); setCancel(null); }} />}
    </section>
  );
}
