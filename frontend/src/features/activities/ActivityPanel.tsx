import { useState } from 'react';
import { Button } from '../../components/ui/Button/Button';
import { Drawer } from '../../components/ui/Drawer/Drawer';
import { isOpportunityOpen } from '../opportunities/constants/opportunity.constants';
import type { OpportunityListItem } from '../opportunities/types/opportunity.types';
import { useOpportunities } from '../opportunities/state/useOpportunities';
import { activityLabels, manualTypes } from './history';

export function ActivityPanel({ opportunity }: { opportunity: OpportunityListItem }) {
  const [error, setError] = useState(false);
  const { activities, addActivity, busy } = useOpportunities();
  const [editing, setEditing] = useState(false);
  const items = activities.filter(a => a.opportunityId === opportunity.id);
  return (
    <section className="agenda" aria-label="Actividades">
      <header className="agenda-row">
        <h2>Actividades</h2>
        {!opportunity.archived && isOpportunityOpen(opportunity.status) &&
          <Button variant="secondary" onClick={() => setEditing(true)}>Registrar actividad</Button>}
      </header>
      {!items.length && <p>Todavía no hay actividad en esta sesión.</p>}
      {items.map(item => (
        <article className="agenda-card agenda-info" key={item.id}>
          <strong>{activityLabels[item.type]}</strong>
          {item.actorName && <span>{item.actorName}</span>}
          <time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString('es')}</time>
          {item.description && <p>{item.description}</p>}
        </article>
      ))}
      {editing && <Drawer title="Registrar actividad" onClose={() => setEditing(false)}>
        <form className="agenda-form" onSubmit={async event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          if (await addActivity(opportunity.id, fields.get('type') as keyof typeof manualTypes,
            String(fields.get('description')))) setEditing(false);
          else setError(true);
        }}>
          <label>Tipo de actividad
            <select name="type">
              {Object.entries(manualTypes).map(([key, text]) =>
                <option key={key} value={key}>{text}</option>)}
            </select>
          </label>
          <label>Descripción<textarea rows={4} name="description" /></label>
          {error && <p role="alert">No se pudo registrar la actividad.</p>}
          <Button type="submit" disabled={busy}>Guardar actividad</Button>
        </form>
      </Drawer>}
    </section>
  );
}
