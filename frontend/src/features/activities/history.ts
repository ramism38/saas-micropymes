export const manualTypes = {
  NOTE: 'Nota', CALL: 'Llamada', EMAIL: 'Correo', MEETING: 'Reunión', OTHER: 'Otro',
};
export const activityLabels = {
  ...manualTypes,
  SYSTEM: 'Sistema',
  OPPORTUNITY_CREATED: 'Oportunidad creada',
  STATUS_CHANGE: 'Cambio de estado',
  QUOTE_SENT: 'Presupuesto enviado',
  QUOTE_EXPIRED: 'Presupuesto caducado',
  FOLLOW_UP_COMPLETED: 'Seguimiento completado',
};

export interface Activity {
  id: string;
  opportunityId: string;
  type: keyof typeof activityLabels;
  description: string;
  occurredAt: string;
  actorName?: string | null;
}

export type RecordActivity = (
  opportunityId: string, type: Activity['type'], description?: string,
) => void;
