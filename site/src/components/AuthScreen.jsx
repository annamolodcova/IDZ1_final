import { useState } from 'react';

export default function AuthScreen({ onLogin, onRegister, storageWarning }) {
  const [registering, setRegistering] = useState(false);
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const switchMode = (value) => {
    setRegistering(value);
    setFormError(null);
    setMessage(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setFormError(null);
    setMessage(null);
    setBusy(true);
    try {
      const action = registering ? onRegister : onLogin;
      const result = await action({ email: fields.get('email'), password: fields.get('password') });
      if (!result.ok) setFormError(result.error);
      if (result.message) setMessage(result.message);
    } catch {
      setFormError(registering
        ? 'Не удалось зарегистрироваться. Попробуйте ещё раз.'
        : 'Не удалось войти. Попробуйте ещё раз.');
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

        <div className="segmented-control auth-modes" role="group" aria-label="Действие с аккаунтом">
          <button
            type="button"
            className={`segment ${registering ? '' : 'segment-active'}`}
            aria-pressed={!registering}
            disabled={busy}
            onClick={() => switchMode(false)}
          >
            Вход
          </button>
          <button
            type="button"
            className={`segment ${registering ? 'segment-active' : ''}`}
            aria-pressed={registering}
            disabled={busy}
            onClick={() => switchMode(true)}
          >
            Регистрация
          </button>
        </div>
        {storageWarning && <p className="warning-banner" role="status">{storageWarning}</p>}
        {formError && <p className="warning-banner" role="alert">{formError}</p>}
        {message && <p className="field-hint" role="status">{message}</p>}

        <form className="auth-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="auth-email">Почта</label>
            <input id="auth-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="auth-password">Пароль</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined}
              aria-describedby={registering ? 'auth-password-hint' : undefined}
              required
            />
            {registering && <p id="auth-password-hint" className="field-hint">От 8 символов.</p>}
          </div>
          <button type="submit" className="btn btn-primary auth-submit" disabled={busy || Boolean(storageWarning)}>
            {busy ? 'Подождите…' : registering ? 'Создать аккаунт' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
}
