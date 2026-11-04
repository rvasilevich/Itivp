import { useEffect, useMemo, useState } from 'react';
import useEmployees from '../hooks/useEmployees';
import { listDepartments, normalizeDepartment } from '../lib/analytics';
import { formatRating } from '../lib/format';
import { IconPlus, IconSearch } from '../lib/icons';
import EmployeeFormDrawer from '../components/EmployeeFormDrawer';
import EmployeeTable from '../components/EmployeeTable';
import ConfirmModal from '../components/ui/ConfirmModal';
import LoadError from '../components/ui/LoadError';
import { useToast } from '../components/ui/Toast';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'rating-desc', label: 'KPI: по убыванию' },
  { value: 'rating-asc', label: 'KPI: по возрастанию' },
  { value: 'name-asc', label: 'ФИО: А → Я' },
  { value: 'name-desc', label: 'ФИО: Я → А' },
  { value: 'department-asc', label: 'Отдел: А → Я' },
  { value: 'reviewDate-desc', label: 'Дата оценки: новые' },
];

// EmployeesPage — глобальный список сотрудников: фильтры, сортировка,
// плотная таблица и пагинация.
export default function EmployeesPage() {
  const [query, setQuery] = useState('');

  const { employees, isLoading, isSearching, error, retry, create, update, remove } = useEmployees({ search: query });
  const toast = useToast();

  const [department, setDepartment] = useState('all');
  const [sort, setSort] = useState('rating-desc');
  const [page, setPage] = useState(1);
  const [formState, setFormState] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  // Список отделов — из текущих данных
  const departments = useMemo(() => listDepartments(employees), [employees]);

  // Поиск выполняется на сервере (useEmployees({ search: query })), поэтому
  // здесь фильтруем только по отделу — выбранному в выпадающем списке.
  const filtered = useMemo(() => {
    if (department === 'all') return employees;

    return employees.filter((employee) => normalizeDepartment(employee.department) === department);
  }, [employees, department]);

  // Сортировка
  const sorted = useMemo(() => {
    const list = [...filtered];

    switch (sort) {
      case 'rating-asc':
        return list.sort((a, b) => Number(a.rating ?? 0) - Number(b.rating ?? 0));
      case 'name-asc':
        return list.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ru'));
      case 'name-desc':
        return list.sort((a, b) => (b.name ?? '').localeCompare(a.name ?? '', 'ru'));
      case 'department-asc':
        return list.sort((a, b) => (a.department ?? '').localeCompare(b.department ?? '', 'ru'));
      case 'reviewDate-desc':
        return list.sort((a, b) => new Date(b.reviewDate ?? 0) - new Date(a.reviewDate ?? 0));
      case 'rating-desc':
      default:
        return list.sort((a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0));
    }
  }, [filtered, sort]);

  // Пагинация
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const summary = useMemo(() => {
    const total = sorted.length;
    const average = total
      ? sorted.reduce((sum, employee) => sum + Number(employee.rating ?? 0), 0) / total
      : 0;
    const strong = sorted.filter((employee) => Number(employee.rating) >= 8).length;
    const attention = sorted.filter((employee) => Number(employee.rating) < 7).length;
    const departmentsCount = new Set(sorted.map((employee) => normalizeDepartment(employee.department)).filter(Boolean)).size;

    return { total, average, strong, attention, departmentsCount };
  }, [sorted]);

  // При смене фильтров возвращаемся на первую страницу
  useEffect(() => {
    setPage(1);
  }, [query, department, sort]);

  const handleCreate = async (payload) => {
    setIsBusy(true);

    try {
      await create(payload);

      setFormState(null);

      toast.success(`Сотрудник ${payload.name} добавлен`);
    } catch (error) {
      toast.error(error.message || 'Не удалось добавить сотрудника');
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdate = async (payload) => {
    setIsBusy(true);

    try {
      await update(formState.employee.id, payload);

      setFormState(null);

      toast.success('Изменения сохранены');
    } catch (error) {
      toast.error(error.message || 'Не удалось сохранить изменения');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    setIsBusy(true);

    try {
      await remove(deleting.id);

      toast.success(`Сотрудник ${deleting.name} удалён`);

      setDeleting(null);
    } catch (error) {
      toast.error(error.message || 'Не удалось удалить сотрудника');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="page-stack">
      {/* ---------- Ошибка загрузки ---------- */}
      {error && <LoadError message={error} onRetry={retry} />}

      <div className="panel">
        {/* ---------- Панель фильтров ---------- */}
        <div className="filter-bar">
          <div className="filter-field filter-field-grow">
            <label className="field-label" htmlFor="filter-search">
              Поиск
            </label>
            <div style={{ position: 'relative' }}>
              <span
                aria-hidden="true"
                style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', display: 'flex' }}
              >
                <IconSearch width={14} height={14} />
              </span>
              <input
                id="filter-search"
                className="field"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ФИО, должность или email"
                style={{ paddingLeft: 28, paddingRight: isSearching ? 44 : undefined }}
              />
              {isSearching && (
                <span
                  role="status"
                  aria-live="polite"
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', fontSize: 12 }}
                >
                  Поиск…
                </span>
              )}
            </div>
          </div>

          <div className="filter-field">
            <label className="field-label" htmlFor="filter-department">
              Отдел
            </label>
            <select
              id="filter-department"
              className="field"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            >
              <option value="all">Все отделы</option>
              {departments.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label className="field-label" htmlFor="filter-sort">
              Сортировка
            </label>
            <select id="filter-sort" className="field" value={sort} onChange={(event) => setSort(event.target.value)}>
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button type="button" className="btn btn-primary" onClick={() => setFormState({ mode: 'create' })}>
            <IconPlus width={14} height={14} />
            <span>Добавить</span>
          </button>
        </div>

        {/* ---------- Таблица ---------- */}
        <EmployeeTable
          employees={pageItems}
          isLoading={isLoading}
          columns="global"
          emptyText="Сотрудники не найдены. Измените условия фильтра."
          onEdit={(employee) => setFormState({ mode: 'edit', employee })}
          onDelete={(employee) => setDeleting(employee)}
        />

        {/* ---------- Пагинация ---------- */}
        {!isLoading && sorted.length > 0 && (
          <div className="pagination">
            <span>
              Показано {pageItems.length} из {sorted.length}
            </span>
            <div className="pagination-controls">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
              >
                Назад
              </button>
              <span className="pagination-page">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={currentPage === totalPages}
              >
                Вперёд
              </button>
            </div>
          </div>
        )}
      </div>

      {!isLoading && sorted.length > 0 && (
        <section className="panel list-summary" aria-label="Сводка по выборке">
          <div className="list-summary-item">
            <span className="list-summary-label">Средний KPI выборки</span>
            <strong className="list-summary-value">{formatRating(summary.average)}</strong>
            <span className="list-summary-hint">{summary.total} сотрудников</span>
          </div>
          <div className="list-summary-item">
            <span className="list-summary-label">Сильные результаты</span>
            <strong className="list-summary-value">{summary.strong}</strong>
            <span className="list-summary-hint">KPI ≥ 8.0</span>
          </div>
          <div className="list-summary-item">
            <span className="list-summary-label">Зона внимания</span>
            <strong className="list-summary-value">{summary.attention}</strong>
            <span className="list-summary-hint">KPI ниже 7.0</span>
          </div>
          <div className="list-summary-item">
            <span className="list-summary-label">Отделов в выборке</span>
            <strong className="list-summary-value">{summary.departmentsCount}</strong>
            <span className="list-summary-hint">по текущему фильтру</span>
          </div>
        </section>
      )}

      {formState && (
        <EmployeeFormDrawer
          mode={formState.mode}
          employee={formState.employee}
          isSaving={isBusy}
          onClose={() => setFormState(null)}
          onSubmit={formState.mode === 'edit' ? handleUpdate : handleCreate}
        />
      )}

      {deleting && (
        <ConfirmModal
          title="Удаление сотрудника"
          message={`Удалить «${deleting.name}»? Действие необратимо — запись будет удалена из базы данных.`}
          isBusy={isBusy}
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
