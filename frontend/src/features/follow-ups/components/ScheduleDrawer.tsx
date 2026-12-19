import { useState } from 'react';
import { Button } from '../../../components/ui/Button/Button';
import { Drawer } from '../../../components/ui/Drawer/Drawer';
import { useOpportunities } from '../../opportunities/state/useOpportunities';
import type { OpportunityListItem } from '../../opportunities/types/opportunity.types';
import { contactTypes, localInput, type FollowUp } from '../agenda';

interface Props {
  item?: FollowUp;
  options: OpportunityListItem[];
  onClose: () => void;
}

export function ScheduleDrawer({ item, options, onClose }: Props) {
  const { saveFollowUp, members, busy } = useOpportunities();
  const [error, setError] = useState('');

  return (
    <Drawer title={item ? 'Editar seguimiento' : 'Nuevo seguimiento'}
      description="Elige una oportunidad abierta y la hora del contacto." onClose={onClose}>
      <form className="agenda-form" onSubmit={async event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const date = String(fields.get('date'));
        const instant = new Date(date);
        // Detecta horas inexistentes durante el cambio de horario.
        if (!Number.isFinite(instant.getTime()) || localInput(instant.toISOString()) !== date) {
          setError('Elige una fecha y una hora local válidas.');
          return;
        }
        const type = String(fields.get('type')) as FollowUp['type'];
        const saved = await saveFollowUp({
          type,
          assignedToMemberId: String(fields.get('member') ?? '') || undefined,
          opportunityId: item?.opportunityId ?? String(fields.get('opportunity')),
          scheduledAt: instant.toISOString(),
          notes: String(fields.get('notes')).trim(),
        }, item?.id);
        if (saved) onClose();
        else setError('Comprueba que la oportunidad siga abierta y el seguimiento pendiente.');
      }}>
        <label>Oportunidad
          <select name="opportunity" required disabled={!!item}
            defaultValue={item?.opportunityId ?? (options.length === 1 ? options[0].id : '')}>
            <option value="" disabled>Elige una oportunidad</option>
            {options.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
          </select>
        </label>
        <label>Tipo de contacto
          <select name="type" defaultValue={item?.type}>
            {Object.entries(contactTypes).map(([key, text]) =>
              <option key={key} value={key}>{text}</option>)}
          </select>
        </label>
        <label>Fecha y hora local
          <input type="datetime-local" name="date" required
            defaultValue={item && localInput(item.scheduledAt)} />
        </label>
        {members && <label>Responsable
          <select name="member" defaultValue={item?.assignedToMemberId ?? ''}>
            <option value="">Sin asignar</option>
            {members.map(m => <option key={m.id} value={m.id}>
              {m.firstName} {m.lastName} · {m.email}
            </option>)}
          </select>
        </label>}
        <label>Notas
          <textarea name="notes" rows={4} defaultValue={item?.notes} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="agenda-actions">
          <Button variant="secondary" onClick={onClose}>Volver</Button>
          <Button type="submit" disabled={busy}>Guardar seguimiento</Button>
        </div>
      </form>
    </Drawer>
  );
}
