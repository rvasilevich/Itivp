import { IconEdit, IconTrash } from '../lib/icons';
import { formatDate, formatRating, formatRatingBadge, initials, ratingTone, toneClass } from '../lib/format';
import { SkeletonTable } from './ui/Skeletons';

// EmployeeTable — плотная таблица данных (Data Grid) вместо карточек.
// Используется и на странице «Сотрудники», и на странице конкретного отдела.
//
// columns: 'global' — с колонкой «Отдел», 'department' — без неё.
export default function EmployeeTable({
  employees = [],
  isLoading = false,
  columns = 'global',
  emptyText = 'Сотрудники не найдены',
  onEdit,
  onDelete,
  showActions = true,
}) {
  const columnCount = columns === 'global' ? 7 : 6;

  if (isLoading) {
    return <SkeletonTable rows={6} columns={columnCount} />;
  }

  if (employees.length === 0) {
    return <p className="empty-state">{emptyText}</p>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table" data-testid="employees-table">
      <thead>
        <tr>
          <th>Сотрудник</th>
          <th>Должность</th>
          <th>Email</th>
          {columns === 'global' && <th>Отдел</th>}
          <th>KPI</th>
          <th>Последняя оценка</th>
          {showActions && <th style={{ textAlign: 'right' }}>Действия</th>}
        </tr>
      </thead>
      <tbody>
        {employees.map((employee) => {
          const tone = ratingTone(employee.rating);

          return (
            <tr key={employee.id} data-testid={`employee-row-${employee.id}`}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="avatar" aria-hidden="true">
                    {initials(employee.name)}
                  </span>
                  <span style={{ fontWeight: 500 }}>{employee.name}</span>
                </div>
              </td>
              <td className="text-muted">{employee.position || '—'}</td>
              <td className="text-muted">{employee.email || '—'}</td>
              {columns === 'global' && <td className="text-muted">{employee.department || '—'}</td>}
              <td className="num">
                <span className={toneClass(tone)} title={`KPI ${formatRating(employee.rating)}`}>
                  {formatRatingBadge(employee.rating)}
                </span>
              </td>
              <td className="text-muted">{formatDate(employee.reviewDate)}</td>
              {showActions && (
                <td>
                  {/* Иконки действий появляются при наведении на строку */}
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEdit?.(employee)}
                      aria-label={`Редактировать ${employee.name}`}
                      title="Редактировать"
                    >
                      <IconEdit />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => onDelete?.(employee)}
                      aria-label={`Удалить ${employee.name}`}
                      title="Удалить"
                    >
                      <IconTrash />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          );
        })}
        </tbody>
      </table>
    </div>
  );
}
