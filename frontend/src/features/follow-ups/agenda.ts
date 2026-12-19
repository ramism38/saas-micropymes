export const contactTypes = {
  CALL: 'Llamada', EMAIL: 'Correo', WHATSAPP: 'WhatsApp',
  MEETING: 'Reunión', OTHER: 'Otro',
};

export interface Schedule {
  assignedToMemberId?: string | null;
  opportunityId: string;
  type: keyof typeof contactTypes;
  scheduledAt: string;
  notes: string;
}

export interface FollowUp extends Schedule {
  assignedToName?: string | null;
  id: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  completedAt: string | null;
}

type AgendaAction =
  | { kind: 'schedule'; id: string; data: Schedule }
  | { kind: 'edit'; id: string; data: Schedule }
  | { kind: 'complete'; id: string; at: string }
  | { kind: 'cancel'; id: string }
  | { kind: 'closeOpportunity'; opportunityId: string };

// El proveedor valida la oportunidad. El reductor solo gestiona su agenda.
export function agendaReducer(items: FollowUp[], action: AgendaAction): FollowUp[] {
  if (action.kind === 'schedule') {
    return [...items, {
      ...action.data, id: action.id, status: 'PENDING', completedAt: null,
    }];
  }
  return items.map(item => {
    if (item.status !== 'PENDING') return item;
    if (action.kind === 'closeOpportunity') {
      return item.opportunityId === action.opportunityId
        ? { ...item, status: 'CANCELLED' } : item;
    }
    if (item.id !== action.id) return item;
    switch (action.kind) {
      case 'edit':
        return item.opportunityId === action.data.opportunityId
          ? { ...item, ...action.data } : item;
      case 'complete':
        return { ...item, status: 'COMPLETED', completedAt: action.at };
      case 'cancel':
        return { ...item, status: 'CANCELLED' };
    }
  });
}

export const periods = {
  OVERDUE: 'Vencido', TODAY: 'Hoy', UPCOMING: 'Próximo',
  COMPLETED: 'Completado', CANCELLED: 'Cancelado',
};

// DashboardService excluye vencidos de «hoy» y usa medianoche UTC.
export function period(item: FollowUp, now: number): keyof typeof periods {
  if (item.status !== 'PENDING') return item.status;
  const time = Date.parse(item.scheduledAt);
  if (time < now) return 'OVERDUE';
  const tomorrow = new Date(now);
  tomorrow.setUTCHours(24, 0, 0, 0);
  return time < tomorrow.getTime() ? 'TODAY' : 'UPCOMING';
}

export function localInput(instant: string) {
  const date = new Date(instant);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
}
