import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import useEmployees from '../hooks/useEmployees';
import { buildDepartmentStats, buildKpiSummary, buildLeaderboard, buildMonthlyTrend } from '../lib/analytics';
import { formatRating, initials, ratingTone, toneClass } from '../lib/format';
import { IconTrendUp } from '../lib/icons';
import { SkeletonStatCard } from '../components/ui/Skeletons';
import LoadError from '../components/ui/LoadError';

const RANK_LABELS = ['01', '02', '03'];

// Оси и сетка графиков в цветах бумажной темы
const AXIS_COLOR = '#7c7d73';
const GRID_COLOR = '#ddd8cc';

// Тултип recharts под светлую тему
const tooltipStyle = {
  backgroundColor: '#fffdf8',
  border: '1px solid #d8d3c6',
  borderRadius: 3,
  fontSize: 12,
  color: '#22231f',
  boxShadow: '0 8px 24px rgba(32, 36, 31, 0.08)',
};

export default function DashboardPage() {
  const { employees, isLoading, error, retry } = useEmployees();

  // Агрегаты считаются из списка сотрудников
  const summary = useMemo(() => buildKpiSummary(employees), [employees]);
  const departmentStats = useMemo(() => buildDepartmentStats(employees), [employees]);
  const leaderboard = useMemo(() => buildLeaderboard(employees, 3), [employees]);
  const trend = useMemo(() => buildMonthlyTrend(employees, 6), [employees]);

  const kpiCards = [
    { label: 'Всего сотрудников', value: summary.total, hint: 'в штате', code: '01' },
    { label: 'Средний балл', value: formatRating(summary.average), hint: 'по всем оценкам', code: '02' },
    { label: 'Отличники', value: summary.excellent, hint: 'KPI ≥ 8.0', code: '03' },
    { label: 'Отделов', value: summary.departments, hint: 'в структуре', code: '04' },
  ];

  // Данные для столбчатой диаграммы
  const barData = departmentStats.map((department) => ({
    name: department.name,
    average: department.average ?? 0,
    count: department.count,
  }));

  return (
    <div className="page-stack">
      {/* ---------- Ошибка загрузки (тост в углу + кнопка «Повторить») ---------- */}
      {error && <LoadError message={error} onRetry={retry} />}

      <div className="section-head">
        <div>
          <h2 className="section-title">Сводка</h2>
          <p className="section-subtitle">Ключевые показатели по текущему составу</p>
        </div>
        <span className="section-stamp">Данные на {new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())}</span>
      </div>

      {/* ---------- Верхний ряд: KPI-карточки ---------- */}
      <div className="kpi-grid">
        {isLoading
          ? Array.from({ length: 4 }, (_, index) => <SkeletonStatCard key={index} />)
          : kpiCards.map((card) => (
              <div className="panel kpi-card" key={card.label}>
                <span className="kpi-code" aria-hidden="true">{card.code}</span>
                <div className="kpi-label">{card.label}</div>
                <div className="kpi-value">{card.value}</div>
                <div className="kpi-hint">{card.hint}</div>
              </div>
            ))}
      </div>

      {/* ---------- Графики ---------- */}
      <div className="charts-grid">
        <div className="panel chart-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Средний KPI по отделам</h2>
              <p className="panel-subtitle">Рейтинг отделов по средней оценке</p>
            </div>
          </div>
          <div style={{ height: 260, padding: '12px 8px 4px' }}>
            {isLoading ? (
              <div className="skeleton" style={{ width: '100%', height: '100%' }} />
            ) : barData.length === 0 ? (
              <p className="empty-state">Нет данных для отображения</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke={GRID_COLOR} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: AXIS_COLOR, fontSize: 11 }} axisLine={{ stroke: GRID_COLOR }} tickLine={false} />
                  <YAxis domain={[0, 10]} tick={{ fill: AXIS_COLOR, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(46,90,71,0.06)' }}
                    contentStyle={tooltipStyle}
                    formatter={(value, _name, item) => [formatRating(value), `KPI · ${item.payload.count} чел.`]}
                  />
                  <Bar dataKey="average" fill="#2e5a47" radius={[2, 2, 0, 0]} maxBarSize={42} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="panel chart-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Динамика среднего балла</h2>
              <p className="panel-subtitle">Последние 6 месяцев</p>
            </div>
            <IconTrendUp width={16} height={16} style={{ color: 'var(--muted)' }} />
          </div>
          <div style={{ height: 260, padding: '12px 8px 4px' }}>
            {isLoading ? (
              <div className="skeleton" style={{ width: '100%', height: '100%' }} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 4, right: 8, bottom: 0, left: -18 }}>
                  <CartesianGrid stroke={GRID_COLOR} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: AXIS_COLOR, fontSize: 11 }} axisLine={{ stroke: GRID_COLOR }} tickLine={false} />
                  <YAxis domain={[0, 10]} tick={{ fill: AXIS_COLOR, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, _name, item) => [formatRating(value), `Средний KPI · ${item.payload.count} оценок`]}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.fullLabel ?? label}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#b4762c"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#b4762c', strokeWidth: 0 }}
                    activeDot={{ r: 4 }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* ---------- Leaderboard: топ-3 сотрудника ---------- */}
      <div className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Лучшие сотрудники</h2>
            <p className="panel-subtitle">Топ-3 по оценке эффективности</p>
          </div>
        </div>
        {isLoading ? (
          <div style={{ padding: 16 }}>
            <div className="skeleton" style={{ width: '100%', height: 36, marginBottom: 8 }} />
            <div className="skeleton" style={{ width: '100%', height: 36, marginBottom: 8 }} />
            <div className="skeleton" style={{ width: '100%', height: 36 }} />
          </div>
        ) : leaderboard.length === 0 ? (
          <p className="empty-state">Нет оценок для формирования рейтинга</p>
        ) : (
          leaderboard.map((employee, index) => (
            <div className="leader-row" key={employee.id}>
              <span className="leader-rank" aria-hidden="true">
                {RANK_LABELS[index]}
              </span>
              <span className="avatar" aria-hidden="true">
                {initials(employee.name)}
              </span>
              <span className="leader-name">{employee.name}</span>
              <span className="leader-dept">{employee.department || '—'}</span>
              <span className={toneClass(ratingTone(employee.rating))}>★ {formatRating(employee.rating)}</span>
            </div>
          ))
        )}
      </div>
      {/* ---------- Быстрый переход к отделам ---------- */}
      {!isLoading && departmentStats.length > 0 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Отделы</h2>
            <Link to="/departments" className="btn btn-sm">
              Все отделы
            </Link>
          </div>
          <div className="dept-grid" style={{ padding: 12 }}>
            {departmentStats.slice(0, 4).map((department) => (
              <Link
                key={department.name}
                to={`/departments/${encodeURIComponent(department.name)}`}
                className="dept-card"
                style={{ textDecoration: 'none' }}
              >
                <div className="dept-card-title">{department.name}</div>
                <div className="dept-card-meta">
                  {department.count} чел. · средний KPI{' '}
                  <span className={toneClass(ratingTone(department.average))}>★ {formatRating(department.average)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
