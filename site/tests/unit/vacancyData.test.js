import test from 'node:test';
import assert from 'node:assert/strict';
import { fromVacancyRow, vacancyFields } from '../../src/lib/vacancyData.js';
import { parseImportFile } from '../../src/lib/exportImport.js';

test('вакансия сохраняет статус и дату при преобразовании в серверную запись и обратно', () => {
  const fields = vacancyFields({
    company: ' Учебная компания ',
    position: 'Стажёр',
    status: 'test',
    testDeadline: '2026-12-15',
  });
  assert.equal(fields.company, 'Учебная компания');
  assert.equal(fields.next_interview_at, null);
  const vacancy = fromVacancyRow({ ...fields, id: 'test-id' });
  assert.equal(vacancy.status, 'test');
  assert.equal(vacancy.testDeadline, '2026-12-15');
});

test('без компании или должности вакансия отклоняется', () => {
  assert.throws(() => vacancyFields({ company: ' ', position: 'Стажёр' }), /компанию и должность/);
  assert.throws(() => vacancyFields({ company: 'Компания' }), /компанию и должность/);
});

test('импорт с одной неполной записью отклоняет весь файл', () => {
  const result = parseImportFile(JSON.stringify({
    vacancies: [{ company: 'Компания', position: 'Стажёр' }, { company: 'Неполная запись' }],
  }));
  assert.equal(result.ok, false);
});
