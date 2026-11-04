import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useEmployees from '../hooks/useEmployees';
import { buildDepartmentStats } from '../lib/analytics';
import { formatRating, initials, ratingTone, toneClass } from '../lib/format';
import { IconBuilding } from '../lib/icons';
import { SkeletonBlock } from '../components/ui/Skeletons';
import LoadError from '../components/ui/LoadError';

// DepartmentsPage — сетка карточек отделов.
// Клик по карточке ведёт на страницу конкретного отдела.
export default function DepartmentsPage() {
  const { employees, isLoading, error, retry } = useEmployees();
  const navigate = useNavigate();

  const departments = useMemo(() => buildDepartmentStats(employees), [employees]);

  const summary = useMemo(() => {
    const total = employees.length;
    const average = total
      ? employees.reduce((sum, employee) => sum + Number(employee.rating ?? 0), 0) / total
      : 0;
    const best = departments.reduce(
      (top, department) => (!top || department.average > top.average ? department : top),
      null,
    );

    return { total, average, best };
  }, [employees, departments]);

  if (error) {
    return <LoadError message={error} onRetry={retry} />;
  }

  if (isLoading) {
    return (
      <div className="dept-grid">
        {Array.from({ length: 6 }, (_, index) => (
          <div className="dept-card" key={index}>
            <SkeletonBlock width="50%" height={14} />
            <SkeletonBlock width="70%" height={10} style={{ marginTop: 10 }} />
            <SkeletonBlock width="40%" height={22} style={{ marginTop: 12 }} />
          </div>
        ))}
      </div>
    );
  }

  if (departments.length === 0) {
    return (
      <div className="panel">
        <p className="empty-state">Отделы не найдены. Добавьте сотрудников с указанием отдела.</p>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="dept-grid">
        {departments.map((department) => (
        <button
          type="button"
          key={department.name}
          className="dept-card"
          onClick={() => navigate(`/departments/${encodeURIComponent(department.name)}`)}
          data-testid={`department-card-${department.name}`}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="avatar" aria-hidden="true">
              <IconBuilding width={14} height={14} />
            </span>
            <span className="dept-card-title">{department.name}</span>
          </div>

          <div className="dept-card-meta">
            {department.count} {department.count === 1 ? 'сотрудник' : 'сотрудников'}
          </div>

          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={toneClass(ratingTone(department.average))}>★ {formatRating(department.average)}</span>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>средний KPI</span>
          </div>

          {/* Мини-аватарки 3-х топовых сотрудников отдела */}
          {department.top.length > 0 && (
            <div className="dept-card-avatars">
              {department.top.map((employee) => (
                <span className="avatar avatar-sm" key={employee.id} title={`${employee.name} — ${formatRating(employee.rating)}`}>
                  {initials(employee.name)}
                </span>
              ))}
            </div>
          )}
          </button>
        ))}
      </div>

      <div className="dept-summary">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Средний KPI по отделам</h2>
              <p className="panel-subtitle">Сортировка по убыванию среднего балла</p>
            </div>
            <span className="section-stamp">шкала 1–10</span>
          </div>

          <div className="bar-list">
            {[...departments]
              .sort((a, b) => b.average - a.average)
              .map((department) => (
                <div className="bar-row" key={department.name}>
                  <span className="bar-label">{department.name}</span>
                  <span className="bar-track">
                    <span
                      className="bar-fill"
                      style={{ width: `${Math.max(0, Math.min(100, (Number(department.average) / 10) * 100))}%` }}
                    />
                  </span>
                  <span className="bar-value">{formatRating(department.average)}</span>
                </div>
              ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Структура</h2>
              <p className="panel-subtitle">Сводка по текущему составу</p>
            </div>
          </div>

          <dl className="summary-facts">
            <div>
              <dt>Отделов</dt>
              <dd>{departments.length}</dd>
            </div>
            <div>
              <dt>Сотрудников</dt>
              <dd>{summary.total}</dd>
            </div>
            <div>
              <dt>Средний KPI</dt>
              <dd>{formatRating(summary.average)}</dd>
            </div>
            <div>
              <dt>Лидер</dt>
              <dd>{summary.best?.name || '—'}</dd>
            </div>
          </dl>

          <p className="summary-note">
            Средний балл считается по последней оценке каждого сотрудника.
            Отделы без сотрудников не попадают в выборку.
          </p>
        </section>
      </div>
    </div>
  );
}
