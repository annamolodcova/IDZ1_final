import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { fromVacancyRow, vacancyFields } from '../lib/vacancyData.js';
import { createSampleVacancies } from '../lib/sampleData.js';

function result({ data, error }) {
  if (error) throw error;
  return data;
}

async function listVacancies(userId) {
  const vacancies = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const rows = result(await supabase.from('vacancies').select()
      .eq('user_id', userId).order('id').range(start, start + size - 1));
    vacancies.push(...rows.map(fromVacancyRow));
    if (rows.length < size) return vacancies;
  }
}

export function useVacancies(userId) {
  const [vacancies, setVacancies] = useState([]);
  const [loadStatus, setLoadStatus] = useState('loading');
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    listVacancies(userId).then(
      (records) => {
        if (!active) return;
        setVacancies(records);
        setLoadStatus('ready');
      },
      () => {
        if (active) setLoadStatus('error');
      },
    );
    return () => { active = false; };
  }, [userId, revision]);

  const retry = () => {
    setLoadStatus('loading');
    setRevision((value) => value + 1);
  };

  const write = async (request, apply) => {
    if (pending.current || loadStatus !== 'ready') return false;
    pending.current = true;
    setBusy(true);
    try {
      const data = await request();
      apply(data);
      return data ?? true;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const insert = async (input, original) => write(async () => {
    const restore = original ? { id: original.id, created_at: original.createdAt } : {};
    const row = result(await supabase.from('vacancies')
      .insert({ ...vacancyFields(input), ...restore, user_id: userId }).select().single());
    return fromVacancyRow(row);
  }, (vacancy) => setVacancies((list) => [...list, vacancy]));

  const update = (id, input) => write(async () => {
    const row = result(await supabase.from('vacancies')
      .update({ ...vacancyFields(input), updated_at: new Date().toISOString() })
      .eq('user_id', userId).eq('id', id).select().single());
    return fromVacancyRow(row);
  }, (vacancy) => setVacancies((list) => list.map((item) => item.id === id ? vacancy : item)));

  const remove = (id) => write(async () => {
    result(await supabase.from('vacancies').delete().eq('user_id', userId).eq('id', id).select('id').single());
  }, () => setVacancies((list) => list.filter((item) => item.id !== id)));

  const importList = (list) => write(async () => {
    result(await supabase.rpc('replace_my_vacancies', { entries: list.map(vacancyFields) }));
  }, retry);

  const loadSamples = () => write(async () => {
    const entries = createSampleVacancies().map((entry) => ({ ...vacancyFields(entry), user_id: userId }));
    const rows = result(await supabase.from('vacancies').insert(entries).select());
    return rows.map(fromVacancyRow);
  }, (records) => setVacancies((list) => [...list, ...records]));

  return {
    vacancies, busy, loadStatus, retry,
    addVacancy: insert, updateVacancy: update, removeVacancy: remove,
    restoreVacancy: (vacancy) => insert(vacancy, vacancy), importVacancies: importList, loadSamples,
  };
}
