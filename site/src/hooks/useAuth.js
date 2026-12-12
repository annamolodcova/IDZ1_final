import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

function profile(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.name || user.email || 'Профиль',
    createdAt: user.created_at,
  };
}

export function useAuth() {
  const [user, setUser] = useState(undefined);
  const [warning, setWarning] = useState(null);

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(profile(session?.user));
    });
    return () => subscription.unsubscribe();
  }, []);

  const login = async ({ email, password }) => {
    if (!supabase) return { ok: false, error: 'Подключение к Supabase не настроено.' };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      return {
        ok: false,
        error: error.code === 'invalid_credentials'
          ? 'Проверьте почту и пароль.'
          : 'Не удалось войти. Попробуйте ещё раз.',
      };
    }
    setWarning(null);
    return { ok: true };
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    setWarning(error ? 'Не удалось выйти. Попробуйте ещё раз.' : null);
  };

  const rename = async (name) => {
    const trimmed = name.trim();
    if (!trimmed) return { ok: false, error: 'Введите имя.' };
    const { error } = await supabase.auth.updateUser({ data: { name: trimmed } });
    return error ? { ok: false, error: 'Не удалось сохранить имя.' } : { ok: true };
  };

  return {
    user,
    status: !supabase || user === null ? 'guest' : user ? 'authenticated' : 'loading',
    warning: supabase ? warning : 'Подключение к Supabase не настроено.',
    login,
    logout,
    rename,
  };
}
