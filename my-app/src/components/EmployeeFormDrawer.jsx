import { useEffect, useState } from 'react';
import Drawer from './ui/Drawer';

const EMPTY_FORM = {
  name: '',
  position: '',
  department: '',
  rating: '',
  reviewDate: '',
  email: '',
};

// EmployeeFormDrawer — форма добавления/редактирования сотрудника.
// Убрана с главного экрана (по ТЗ) и открывается в Drawer справа.
export default function EmployeeFormDrawer({ mode = 'create', employee, onSubmit, onClose, isSaving = false }) {
  const isEdit = mode === 'edit';
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState(null);

  // Заполняем форму данными редактируемого сотрудника
  useEffect(() => {
    if (isEdit && employee) {
      setForm({
        name: employee.name ?? '',
        position: employee.position ?? '',
        department: employee.department ?? '',
        rating: employee.rating ?? '',
        reviewDate: employee.reviewDate ?? '',
        email: employee.email ?? '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [isEdit, employee]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const name = form.name.trim();
    const rating = Number(form.rating);

    if (name === '') {
      setError('Укажите ФИО сотрудника.');
      return;
    }

    if (form.rating === '' || !Number.isFinite(rating) || rating < 1 || rating > 10) {
      setError('Укажите оценку эффективности от 1 до 10.');
      return;
    }

    setError(null);

    onSubmit({
      name,
      position: form.position.trim(),
      department: form.department.trim(),
      rating,
      reviewDate: form.reviewDate || null,
      email: form.email.trim(),
    });
  };

  return (
    <Drawer
      title={isEdit ? 'Редактировать сотрудника' : 'Новый сотрудник'}
      subtitle={isEdit ? employee?.name : 'Заполните данные оценки эффективности'}
      onClose={onClose}
      testId="employee-form-drawer"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={isSaving}>
            Отмена
          </button>
          <button type="submit" form="employee-form" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Сохранение…' : isEdit ? 'Сохранить' : 'Добавить'}
          </button>
        </>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="toast toast-error" style={{ marginBottom: 14 }} role="alert">
            {error}
          </div>
        )}

        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <label className="field-label" htmlFor="emp-name">
              ФИО
            </label>
            <input
              id="emp-name"
              className="field"
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Иванов Иван"
              autoFocus
            />
          </div>

          <div>
            <label className="field-label" htmlFor="emp-position">
              Должность
            </label>
            <input
              id="emp-position"
              className="field"
              type="text"
              name="position"
              value={form.position}
              onChange={handleChange}
              placeholder="Senior-разработчик"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="emp-department">
              Отдел
            </label>
            <input
              id="emp-department"
              className="field"
              type="text"
              name="department"
              value={form.department}
              onChange={handleChange}
              placeholder="IT"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="emp-email">
              Email
            </label>
            <input
              id="emp-email"
              className="field"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="ivanov@company.ru"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="field-label" htmlFor="emp-rating">
                Оценка (1–10)
              </label>
              <input
                id="emp-rating"
                className="field"
                type="number"
                name="rating"
                min="1"
                max="10"
                step="0.1"
                value={form.rating}
                onChange={handleChange}
                placeholder="8.5"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="emp-date">
                Дата оценки
              </label>
              <input
                id="emp-date"
                className="field"
                type="date"
                name="reviewDate"
                value={form.reviewDate ?? ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>
      </form>
    </Drawer>
  );
}
