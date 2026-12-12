import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCalendarFile } from '../../src/lib/calendarExport.js';

const vacancy = { id: 'vacancy-1', company: 'Компания, отдел', position: 'Стажёр; аналитика' };

test('выгружает одно событие, если заполнена одна дата', () => {
  const file = buildCalendarFile({ ...vacancy, nextInterviewAt: '2026-12-17' }, new Date('2026-12-12T12:00:00Z'));
  assert.equal((file.match(/BEGIN:VEVENT/g) ?? []).length, 1);
  assert.match(file, /DTSTART;VALUE=DATE:20261217/);
  assert.match(file, /DTSTAMP:20261212T120000Z/);
  assert.match(file.replace(/\r\n /g, ''), /Компания\\, отдел — Стажёр\\; аналитика/);
});

test('два события имеют разные ID, кириллица переносится на границе символов', () => {
  const file = buildCalendarFile({
    ...vacancy,
    company: 'Компания '.repeat(14),
    testDeadline: '2026-12-16',
    nextInterviewAt: '2026-12-17',
  });
  assert.deepEqual([...file.matchAll(/^UID:(.+)\r$/gm)].map((match) => match[1]), [
    'vacancy-1-deadline@career-diary',
    'vacancy-1-interview@career-diary',
  ]);
  for (const line of file.split('\r\n')) {
    assert.ok(Buffer.byteLength(line) <= 75);
    assert.ok(!line.includes('\uFFFD'));
  }
});
