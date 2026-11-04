import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AuthPage from './components/AuthPage';
import Profile from './components/Profile';
import ChatRoom from './components/ChatRoom';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/layout/Sidebar';
import { ToastProvider } from './components/ui/Toast';
import DashboardPage from './pages/DashboardPage';
import DepartmentsPage from './pages/DepartmentsPage';
import DepartmentPage from './pages/DepartmentPage';
import EmployeesPage from './pages/EmployeesPage';
import { fetchProfile } from './api';
import { clearSession, getStoredUser, getToken } from './session';
import { homePathFor, isAdmin } from './lib/permissions';

const PAGE_META = {
  '/': ['Дашборд', 'Сводка по эффективности и динамике оценок'],
  '/employees': ['Сотрудники', 'Штат, должности и результаты последней оценки'],
  '/departments': ['Отделы', 'Структура подразделений и средний KPI'],
  '/profile': ['Профиль', 'Учётная запись и параметры доступа'],
  '/chat': ['Чат', 'Рабочие каналы и обмен сообщениями'],
};

function metaFor(pathname) {
  if (pathname.startsWith('/departments/')) {
    return ['Отдел', 'Сотрудники и показатели подразделения'];
  }

  return PAGE_META[pathname] ?? ['KPI 360', ''];
}

function todayLabel() {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

function AuthCheck() {
  return (
    <div className="auth-shell auth-shell--boot">
      <div className="boot-panel" role="status">
        <span className="boot-mark">КПЭ</span>
        <p>Проверка авторизации…</p>
      </div>
    </div>
  );
}

function AppShell({ user, onLogout, onProfileUpdate }) {
  const location = useLocation();
  const [title, subtitle] = metaFor(location.pathname);
  const admin = isAdmin(user);

  useEffect(() => {
    document.title = `${title} · KPI 360`;
  }, [title]);

  const guard = (element) => (
    <ProtectedRoute user={user}>{element}</ProtectedRoute>
  );

  return (
    <div className="app-shell">
      <Sidebar user={user} onLogout={onLogout} />

      <div className="content">
        <header className="topbar">
          <div className="topbar-heading">
            <p className="eyebrow">KPI · 360°</p>
            <h1 className="topbar-title">{title}</h1>
            {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
          </div>

          <div className="topbar-actions">
            <span className="topbar-date" title="Текущая дата">
              {todayLabel()}
            </span>
            <span className={`topbar-user${admin ? ' is-admin' : ''}`}>
              {admin ? 'админ' : 'пользователь'} · {user.email}
            </span>
          </div>
        </header>

        <main className="page-body">
          <Routes>
            <Route path="/" element={guard(<DashboardPage />)} />
            <Route path="/employees" element={guard(<EmployeesPage />)} />
            <Route path="/departments" element={guard(<DepartmentsPage />)} />
            <Route path="/departments/:departmentName" element={guard(<DepartmentPage />)} />
            <Route
              path="/profile"
              element={
                <Profile
                  onProfileUpdate={onProfileUpdate}
                  onUnauthorized={onLogout}
                />
              }
            />
            <Route path="/chat" element={<ChatRoom />} />
            <Route path="*" element={<Navigate to={homePathFor(user)} replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppRoot() {
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return undefined;

    const controller = new AbortController();

    (async () => {
      try {
        const { data } = await fetchProfile({ signal: controller.signal });
        if (controller.signal.aborted) return;
        setUser(data);
      } catch (err) {
        if (err?.isCanceled || controller.signal.aborted) return;

        if (err.status === 401) {
          clearSession();
        } else {
          const stored = getStoredUser();
          if (stored) setUser(stored);
          else clearSession();
        }
      } finally {
        if (!controller.signal.aborted) setIsChecking(false);
      }
    })();

    return () => controller.abort();
  }, []);

  const handleAuth = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const handleProfileUpdate = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  if (isChecking) return <AuthCheck />;

  if (!user) {
    return <AuthPage onAuth={handleAuth} />;
  }

  return (
    <ToastProvider>
      <AppShell user={user} onLogout={handleLogout} onProfileUpdate={handleProfileUpdate} />
    </ToastProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoot />
    </BrowserRouter>
  );
}
