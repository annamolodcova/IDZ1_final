import { isValidISODate } from './dates.js';

const encoder = new TextEncoder();

function escapeText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[,;]/g, (character) => `\\${character}`);
}

function foldLine(line) {
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (bytes + length > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += length;
  }
  return result;
}

export function buildCalendarFile(vacancy, now = new Date()) {
  const timestamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Career Diary//Vacancy dates//RU', 'CALSCALE:GREGORIAN'];
  const dates = [
    ['deadline', 'Дедлайн тестового', vacancy.testDeadline],
    ['interview', 'Собеседование', vacancy.nextInterviewAt],
  ];
  for (const [kind, label, date] of dates) {
    if (!isValidISODate(date)) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${vacancy.id}-${kind}@career-diary`,
      `DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`,
      `SUMMARY:${escapeText(`${label} · ${vacancy.company} — ${vacancy.position}`)}`,
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(foldLine).join('\r\n');
}
