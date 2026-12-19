import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transition, shouldExpire } from '../src/features/quotes/quotes.ts';

const now = Date.parse('2026-07-01T10:00:00Z');
const draft = { id: '1', opportunityId: 'A', amount: 10, currency: 'EUR', status: 'DRAFT',
  notes: '', sentAt: null, expiresAt: null };
const sent = transition(draft, 'send', 'NEW', false, now).quote;

test('enviar avanza solo las dos primeras etapas y no permite reenviar', () => {
  for (const stage of ['NEW', 'CONTACTED', 'PROPOSAL_SENT', 'NEGOTIATION']) {
    const result = transition(draft, 'send', stage, false, now);
    assert.equal(result.quote.status, 'SENT');
    assert.equal(result.stage, stage === 'NEGOTIATION' ? stage : 'PROPOSAL_SENT');
    assert.equal(transition(sent, 'send', stage, false, now), null);
  }
  assert.equal(transition(draft, 'send', 'LOST', false, now), null);
});

test('aceptar gana la oportunidad solo una vez y exige envío', () => {
  const result = transition(sent, 'accept', 'PROPOSAL_SENT', false, now);
  assert.equal(result.stage, 'WON');
  assert.equal(result.quote.status, 'ACCEPTED');
  assert.equal(transition(sent, 'accept', 'PROPOSAL_SENT', true, now), null);
  assert.equal(transition(draft, 'accept', 'NEW', false, now), null);
  assert.equal(transition(sent, 'accept', 'WON', false, now), null);
});

test('el rechazo no cierra la oportunidad ni permite aceptar el mismo presupuesto', () => {
  const result = transition(sent, 'reject', 'NEGOTIATION', false, now);
  assert.equal(result.stage, 'NEGOTIATION');
  assert.equal(result.quote.status, 'REJECTED');
  assert.equal(transition(result.quote, 'accept', result.stage, false, now), null);
});

test('no se acepta en el instante de vencimiento ni se envía un borrador vencido', () => {
  const expiresAt = new Date(now).toISOString();
  const due = { ...sent, expiresAt };
  assert.equal(transition(due, 'accept', 'NEGOTIATION', false, now), null);
  assert.equal(shouldExpire(due, now), true);
  assert.equal(shouldExpire(due, now - 1), false);
  assert.equal(transition({ ...draft, expiresAt }, 'send', 'NEW', false, now + 1), null);
});
