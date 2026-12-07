import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeWorkedTime } from '../src/utils/timeRecords.ts';

function punch(id, type, timestamp, date = new Date(timestamp).toISOString().slice(0, 10)) {
  return {
    id,
    staffId: 'professor-1',
    staffName: 'Professor Teste',
    date,
    time: '00:00:00',
    timestamp,
    type,
    location: 'Academia',
  };
}

test('soma turnos completos e deixa a entrada sem saída como pendente', () => {
  const records = [
    punch('e1', 'ENTRADA', Date.parse('2026-06-10T11:07:00Z'), '2026-06-10'),
    punch('s1', 'SAIDA', Date.parse('2026-06-10T15:02:00Z'), '2026-06-10'),
    punch('e2', 'ENTRADA', Date.parse('2026-06-10T16:00:00Z'), '2026-06-10'),
    punch('s2', 'SAIDA', Date.parse('2026-06-10T20:30:00Z'), '2026-06-10'),
    punch('e3', 'ENTRADA', Date.parse('2026-06-10T22:00:00Z'), '2026-06-10'),
  ];

  const summary = summarizeWorkedTime(records, '2026-06');
  assert.equal(summary.minutes, 505);
  assert.equal(summary.pending?.id, 'e3');
});

test('divide corretamente um turno que cruza a virada do mês em horário de São Paulo', () => {
  const records = [
    punch('e1', 'ENTRADA', Date.parse('2026-02-01T02:00:00Z'), '2026-01-31'), // 23:00 em São Paulo
    punch('s1', 'SAIDA', Date.parse('2026-02-01T04:00:00Z'), '2026-02-01'), // 01:00 em São Paulo
  ];

  assert.equal(summarizeWorkedTime(records, '2026-01').minutes, 60);
  assert.equal(summarizeWorkedTime(records, '2026-02').minutes, 60);
  assert.equal(summarizeWorkedTime(records).minutes, 120);
});

test('descarta segundos uma única vez, mantendo a tela e o CSV com o mesmo total', () => {
  const records = [
    punch('e1', 'ENTRADA', Date.parse('2026-06-10T11:00:00Z'), '2026-06-10'),
    punch('s1', 'SAIDA', Date.parse('2026-06-10T11:00:40Z'), '2026-06-10'),
    punch('e2', 'ENTRADA', Date.parse('2026-06-10T12:00:00Z'), '2026-06-10'),
    punch('s2', 'SAIDA', Date.parse('2026-06-10T12:00:40Z'), '2026-06-10'),
  ];

  assert.equal(summarizeWorkedTime(records, '2026-06').minutes, 1);
});

test('não soma saída sem entrada nem entrada que ainda está aberta', () => {
  const records = [
    punch('s1', 'SAIDA', Date.parse('2026-06-10T15:00:00Z'), '2026-06-10'),
    punch('e1', 'ENTRADA', Date.parse('2026-06-10T16:00:00Z'), '2026-06-10'),
  ];

  const summary = summarizeWorkedTime(records, '2026-06');
  assert.equal(summary.minutes, 0);
  assert.equal(summary.pending?.id, 'e1');
});

test('rejeita mês inválido', () => {
  assert.throws(() => summarizeWorkedTime([], '2026-13'), RangeError);
});
