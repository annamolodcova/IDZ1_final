import { useState } from 'react';

export default function AuthScreen({ onLogin, storageWarning }) {
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setFormError(null);
    setBusy(true);
    try {
      const result = await onLogin({ email: fields.get('email'), password: fields.get('password') });
      if (!result.ok) setFormError(result.error);
    } catch {
      setFormError('Не удалось войти. Попробуйте ещё раз.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <header className="auth-head">
          <h1 className="auth-title">Карьерный дневник</h1>
          <p className="auth-subtitle">
            Вакансии, дедлайны тестовых и этапы собеседований — в одном месте
          </p>
        </header>

        {storageWarning && <p className="warning-banner" role="status">{storageWarning}</p>}
        {formError && <p className="warning-banner" role="alert">{formError}</p>}

        <form className="auth-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="auth-email">Почта</label>
            <input id="auth-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Пароль</label>
            <input id="auth-password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button type="submit" className="btn btn-primary auth-submit" disabled={busy || Boolean(storageWarning)}>
            {busy ? 'Подождите…' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
}
