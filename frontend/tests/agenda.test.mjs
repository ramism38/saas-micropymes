import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agendaReducer, period, localInput } from '../src/features/follow-ups/agenda.ts';

const now = '2026-07-01T22:00:00.000Z';
const data = { opportunityId: 'A', type: 'CALL', scheduledAt: now, notes: '' };
const agenda = agendaReducer([], { kind: 'schedule', id: '1', data });

test('hoy incluye ahora, excluye vencidos y termina a medianoche UTC', () => {
  const at = scheduledAt => period({ ...agenda[0], scheduledAt }, Date.parse(now));
  assert.equal(at('2026-07-01T21:59:59Z'), 'OVERDUE');
  assert.equal(at(now), 'TODAY');
  assert.equal(at('2026-07-02T01:59:59+02:00'), 'TODAY');
  assert.equal(at('2026-07-02T00:00:00Z'), 'UPCOMING');
  assert.equal(new Date(localInput(now)).toISOString(), now);
});

test('se puede editar sin mover la cita a otra oportunidad', () => {
  const edit = changes => agendaReducer(agenda, { kind: 'edit', id: '1', data: { ...data, ...changes } });
  assert.equal(edit({ type: 'EMAIL' })[0].type, 'EMAIL');
  assert.deepEqual(edit({ opportunityId: 'B' }), agenda);
});

test('cerrar cancela solo pendientes de la oportunidad indicada', () => {
  const extra = agendaReducer(agenda, { kind: 'schedule', id: '2', data: { ...data, opportunityId: 'B' } });
  const result = agendaReducer(extra, { kind: 'closeOpportunity', opportunityId: 'A' });
  assert.deepEqual(result.map(x => x.status), ['CANCELLED', 'PENDING']);
  assert.deepEqual(agendaReducer(result, { kind: 'complete', id: '1', at: now }), result);
});

test('completar registra la fecha y protege el historial', () => {
  const done = agendaReducer(agenda, { kind: 'complete', id: '1', at: now });
  assert.equal(done[0].completedAt, now);
  assert.equal(period(done[0], Date.parse(now)), 'COMPLETED');
  assert.deepEqual(agendaReducer(done, { kind: 'cancel', id: '1' }), done);
  assert.deepEqual(agendaReducer(done, { kind: 'closeOpportunity', opportunityId: 'A' }), done);
  assert.deepEqual(agendaReducer(done, { kind: 'edit', id: '1', data: { ...data, notes: 'x' } }), done);
});
