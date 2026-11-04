import { NavLink } from 'react-router-dom';
import { IconBuilding, IconChat, IconDashboard, IconLogout, IconUser, IconUsers } from '../../lib/icons';
import { initials } from '../../lib/format';
import { isAdmin } from '../../lib/permissions';

// Sidebar — фиксированная панель навигации 232px.
//
// Пункты зависят от роли (ЛР №3 «JWT + RBAC»):
//   admin — дашборд, сотрудники, отделы, чат, профиль;
//   user  — чат и профиль (список сотрудников и аналитика закрыты).
export default function Sidebar({ user, onLogout }) {
  const admin = isAdmin(user);
  const now = new Date();
  const quarter = Math.floor(now.getMonth() / 3) + 1;

  const navItems = [
    { to: '/', label: 'Дашборд', icon: IconDashboard, end: true, adminOnly: true },
    { to: '/employees', label: 'Сотрудники', icon: IconUsers, adminOnly: true },
    { to: '/departments', label: 'Отделы', icon: IconBuilding, adminOnly: true },
    { to: '/chat', label: 'Чат', icon: IconChat, adminOnly: false },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-logo" aria-hidden="true">
          КПЭ
        </span>
        <div className="sidebar-brand-copy">
          <div className="sidebar-title">Кадровый контур</div>
          <div className="sidebar-subtitle">KPI · 360°</div>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Основная навигация">
        <p className="sidebar-section">Рабочие разделы</p>

        {navItems
          .filter((item) => admin || !item.adminOnly)
          .map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`}
              >
                <Icon />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

        <NavLink
          to="/profile"
          className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}`}
        >
          <IconUser />
          <span>Профиль</span>
        </NavLink>
      </nav>

      <div className="sidebar-note">
        <span className="sidebar-note-label">Период оценки</span>
        <strong>{quarter} квартал {now.getFullYear()}</strong>
        <span className="sidebar-note-meta">Цикл 360° · до конца квартала</span>
      </div>

      {/* Профиль пользователя и выход — внизу сайдбара */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {initials(user?.email || 'user')}
          </span>
          <div className="sidebar-user-info">
            <div className="sidebar-user-email">{user?.email}</div>
            <div className="sidebar-user-role">{admin ? 'Администратор' : 'Сотрудник'}</div>
          </div>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout} data-testid="logout-button">
          <IconLogout width={14} height={14} />
          <span>Выйти</span>
        </button>
      </div>
    </aside>
  );
}
