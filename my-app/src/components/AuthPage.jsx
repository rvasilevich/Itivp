import { useState } from 'react';
import { loginUser, registerUser } from '../api';
import { saveSession } from '../session';

// Первая страница приложения: вход и регистрация (ЛР №6, аутентификация).
// После успеха JWT + пользователь сохраняются в localStorage (src/session.js),
// а App открывает интерфейс по роли: admin — управление и аналитика,
// user — свой профиль и общий чат.
export default function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError(null);
    setPasswordConfirm('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register') {
      if (password.length < 6) {
        setError('Пароль должен содержать не менее 6 символов');
        return;
      }
      if (password !== passwordConfirm) {
        setError('Пароли не совпадают');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      let session;
      if (mode === 'login') {
        ({ data: session } = await loginUser({ email, password }));
      } else {
        // Регистрация не выдаёт токен — сразу автоматически выполняем вход
        await registerUser({ email, password });
        ({ data: session } = await loginUser({ email, password }));
      }
      saveSession(session);
      onAuth(session.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-brand">
          <span className="auth-mark">КПЭ</span>
          <span className="auth-brand-text">кадровый контур</span>
        </div>

        <div className="auth-aside-body">
          <p className="eyebrow eyebrow--light">Внутренняя система оценки</p>
          <h1 className="auth-title">Оценка эффективности сотрудников</h1>
          <p className="auth-lead">
            KPI, обратная связь 360° и рейтинги подразделений в одном рабочем
            контуре. Без таблиц в почте и ручных сводок.
          </p>
        </div>

        <div className="auth-aside-foot">
          <span>2026 · HR-аналитика</span>
          <span>Доступ по корпоративной учётной записи</span>
        </div>
      </aside>

      <section className="auth-card">
        <header className="auth-card-head">
          <p className="eyebrow">Личный кабинет</p>
          <h2>Вход в систему</h2>
          <p className="auth-subtitle">
            Войдите или зарегистрируйтесь, чтобы продолжить
          </p>
        </header>

        <div className="auth-tabs" role="group" aria-label="Режим доступа">
          <button
            type="button"
            className={`auth-tab${mode === 'login' ? ' is-active' : ''}`}
            aria-pressed={mode === 'login'}
            onClick={() => switchMode('login')}
          >
            Вход
          </button>
          <button
            type="button"
            className={`auth-tab${mode === 'register' ? ' is-active' : ''}`}
            aria-pressed={mode === 'register'}
            onClick={() => switchMode('register')}
          >
            Регистрация
          </button>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form className="auth-fields" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="field-label">Email</span>
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </label>

          <label className="auth-field">
            <span className="field-label">Пароль</span>
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {mode === 'register' && (
            <label className="auth-field">
              <span className="field-label">Повтор пароля</span>
              <input
                type="password"
                placeholder="Повторите пароль"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                required
                autoComplete="new-password"
              />
            </label>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
            {isSubmitting
              ? 'Подождите…'
              : mode === 'login'
                ? 'Войти'
                : 'Зарегистрироваться'}
          </button>
        </form>

        <p className="auth-hint">
          Демонстрационный доступ: <code>admin@example.com</code> / <code>Admin123!</code>.
          Обычный пользователь увидит только профиль и общий чат.
        </p>
      </section>
    </div>
  );
}
