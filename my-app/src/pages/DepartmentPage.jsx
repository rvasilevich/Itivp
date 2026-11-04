import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import useEmployees from '../hooks/useEmployees';
import { averageRating, normalizeDepartment } from '../lib/analytics';
import { formatRating, ratingTone, toneClass } from '../lib/format';
import { IconArrowLeft, IconPlus } from '../lib/icons';
import EmployeeFormDrawer from '../components/EmployeeFormDrawer';
import EmployeeTable from '../components/EmployeeTable';
import ConfirmModal from '../components/ui/ConfirmModal';
import LoadError from '../components/ui/LoadError';
import { useToast } from '../components/ui/Toast';

// DepartmentPage — страница конкретного отдела: шапка со средним KPI
// и плотная таблица сотрудников отдела.
export default function DepartmentPage() {
  const { departmentName } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { employees, isLoading, error, retry, create, update, remove } = useEmployees();

  const [formState, setFormState] = useState(null); // { mode, employee }
  const [deleting, setDeleting] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const name = decodeURIComponent(departmentName ?? '');
  const target = normalizeDepartment(name);

  // Сотрудники отдела (сравнение без учёта регистра и лишних пробелов)
  const members = useMemo(
    () => employees.filter((employee) => normalizeDepartment(employee.department) === target),
    [employees, target],
  );

  const average = useMemo(() => averageRating(members), [members]);

  const handleCreate = async (payload) => {
    setIsBusy(true);

    try {
      // Отдел берём из URL, чтобы не дать ввести другой отдел в форме
      await create({ ...payload, department: name });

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

      {/* ---------- Хедер отдела ---------- */}
      <div className="panel">
        <div className="panel-header" style={{ padding: '14px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="icon-btn" onClick={() => navigate('/departments')} aria-label="Назад к списку отделов">
              <IconArrowLeft />
            </button>
            <div>
              <h1 className="panel-title" style={{ fontSize: 16 }}>
                {name}
              </h1>
              <p className="panel-subtitle">
                {members.length} {members.length === 1 ? 'сотрудник' : 'сотрудников'} · средний KPI{' '}
                <span className={toneClass(ratingTone(average))}>★ {formatRating(average)}</span>
              </p>
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={() => setFormState({ mode: 'create' })}>
            <IconPlus width={14} height={14} />
            <span>Добавить сотрудника</span>
          </button>
        </div>

        {/* ---------- Таблица сотрудников отдела ---------- */}
        <EmployeeTable
          employees={members}
          isLoading={isLoading}
          columns="department"
          emptyText="В этом отделе пока нет сотрудников"
          onEdit={(employee) => setFormState({ mode: 'edit', employee })}
          onDelete={(employee) => setDeleting(employee)}
        />
      </div>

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
