import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchProfile, updateProfile } from '../api';
import { patchStoredUser } from '../session';
import { initials } from '../lib/format';

const formatDateTime = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

// Профиль текущего пользователя (доступен только после аутентификации):
// — GET /profile с состояниями «загрузка / ошибка» и кнопкой «Повторить»;
//   AbortController отменяет запрос при размонтировании;
// — редактирование своих данных (email, новый пароль) через PUT /profile
//   с сохранением в БД; 401 (просроченный токен) → onUnauthorized → разлогин.
export default function Profile({ onProfileUpdate, onUnauthorized }) {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);
  const [form, setForm] = useState({ email: '', password: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const noticeTimerRef = useRef(null);

  const showNotice = useCallback((type, text) => {
    setNotice({ type, text });
    clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), 4000);
  }, []);

  useEffect(() => () => clearTimeout(noticeTimerRef.current), []);

  // ---------- GET /profile при монтировании / по кнопке «Повторить» ----------
  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      // Состояния загрузки/ошибки обновляем внутри эффекта запроса к API.
      // oxlint-disable-next-line react/set-state-in-effect
      setIsLoading(true);
      setError(null);
      try {
        const { data } = await fetchProfile({ signal: controller.signal });
        if (controller.signal.aborted) return;
        setProfile(data);
        setForm({ email: data.email, password: '' });
      } catch (err) {
        if (err?.isCanceled || controller.signal.aborted) return;
        if (err.status === 401) {
          onUnauthorized?.(); // токен недействителен — разлогин
          return;
        }
        setError(err.message || 'Не удалось загрузить профиль');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    })();

    return () => controller.abort();
  }, [retryToken, onUnauthorized]);

  // ---------- PUT /profile: сохранение своих данных в БД ----------
  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = form.email.trim();

    if (!email) {
      showNotice('error', 'Укажите email.');
      return;
    }
    if (form.password && form.password.length < 6) {
      showNotice('error', 'Новый пароль должен содержать не менее 6 символов.');
      return;
    }

    const payload = { email };
    if (form.password) payload.password = form.password;

    setIsSaving(true);
    try {
      const { data } = await updateProfile(payload);
      setProfile(data);
      setForm({ email: data.email, password: '' });
      patchStoredUser(data); // обновляем копию пользователя в localStorage
      onProfileUpdate?.(data);
      showNotice('success', 'Данные сохранены в БД.');
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized?.();
        return;
      }
      showNotice('error', `Не удалось сохранить изменения: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // ---------- Состояния загрузки / ошибки ----------
  if (isLoading) {
    return (
      <div className="page-stack">
        <div className="panel profile-loading" role="status">
          <span className="skeleton" style={{ width: 180, height: 12 }} />
          <span className="muted-loader">Загрузка профиля с сервера…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-panel" role="alert">
        <strong>Не удалось загрузить профиль</strong>
        <span>{error}</span>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setRetryToken((t) => t + 1)}
        >
          Повторить
        </button>
      </div>
    );
  }

  if (!profile) return null;

  // ---------- Отрисовка профиля и формы ----------
  return (
    <div className="page-stack">
      {notice && (
        <div className={`toast toast-${notice.type} toast--inline`} role="status">
          {notice.text}
        </div>
      )}

      <div className="profile-grid">
        <section className="panel profile-card">
          <header className="profile-header">
            <span className="avatar avatar-lg" aria-hidden="true">
              {initials(profile.email)}
            </span>
            <div className="profile-header-copy">
              <p className="eyebrow">Учётная запись</p>
              <h1>Мой профиль</h1>
              <p className="profile-email">{profile.email}</p>
            </div>
            <span className={`badge ${profile.role === 'admin' ? 'badge-good' : 'badge-neutral'}`}>
              {profile.role === 'admin' ? 'админ' : 'пользователь'}
            </span>
          </header>

          <dl className="profile-facts">
            <div>
              <dt>Идентификатор</dt>
              <dd>#{profile.id}</dd>
            </div>
            <div>
              <dt>Роль</dt>
              <dd>{profile.role === 'admin' ? 'Администратор' : 'Сотрудник'}</dd>
            </div>
            <div>
              <dt>Создана</dt>
              <dd>{formatDateTime(profile.createdAt)}</dd>
            </div>
            <div>
              <dt>Изменена</dt>
              <dd>{formatDateTime(profile.updatedAt)}</dd>
            </div>
          </dl>

          <p className="profile-hint">
            Роль назначается администратором и не редактируется из личного кабинета.
            Пароль меняется только по вашему действию.
          </p>
        </section>

        <form className="panel profile-form" onSubmit={handleSubmit}>
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Личные данные</h2>
              <p className="panel-subtitle">Изменения сохраняются в базе данных</p>
            </div>
          </div>

          <div className="form-stack">
            <label className="field-group">
              <span className="field-label">Email</span>
              <input
                type="email"
                name="email"
                placeholder="Email *"
                value={form.email}
                onChange={handleChange}
                required
              />
            </label>

            <label className="field-group">
              <span className="field-label">Новый пароль</span>
              <input
                type="password"
                name="password"
                placeholder="Новый пароль (необязательно, ≥ 6 символов)"
                value={form.password}
                onChange={handleChange}
                autoComplete="new-password"
              />
              <span className="field-note">
                Оставьте пустым, чтобы сохранить текущий пароль.
              </span>
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? 'Сохранение…' : 'Сохранить'}
            </button>
            {form.password && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setForm((prev) => ({ ...prev, password: '' }))}
              >
                Не менять пароль
              </button>
            )}
          </div>
        </form>
      </div>

      <section className="panel profile-notes">
        <div className="profile-note">
          <span className="profile-note-index">01</span>
          <h2>Права доступа</h2>
          <p>
            {profile.role === 'admin'
              ? 'Администратор управляет сотрудниками и отделами, видит дашборд и аналитику.'
              : 'Сотрудник видит свой профиль и общий рабочий чат.'}
          </p>
        </div>
        <div className="profile-note">
          <span className="profile-note-index">02</span>
          <h2>Смена пароля</h2>
          <p>Новый пароль применяется сразу после сохранения. Минимум — 6 символов.</p>
        </div>
        <div className="profile-note">
          <span className="profile-note-index">03</span>
          <h2>Сессия</h2>
          <p>Вход действителен до нажатия «Выйти» или истечения срока токена.</p>
        </div>
      </section>
    </div>
  );
}
