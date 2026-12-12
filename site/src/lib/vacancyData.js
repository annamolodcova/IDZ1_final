import { normalizeVacancy } from './storage.js';

export function vacancyFields(input) {
  const vacancy = normalizeVacancy(input);
  if (!vacancy) throw new Error('Укажите компанию и должность.');
  return {
    company: vacancy.company,
    position: vacancy.position,
    status: vacancy.status,
    test_deadline: vacancy.testDeadline,
    next_interview_at: vacancy.nextInterviewAt,
    link: vacancy.link,
    notes: vacancy.notes,
  };
}

export function fromVacancyRow(row) {
  return {
    id: row.id,
    company: row.company,
    position: row.position,
    status: row.status,
    testDeadline: row.test_deadline,
    nextInterviewAt: row.next_interview_at,
    link: row.link,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
