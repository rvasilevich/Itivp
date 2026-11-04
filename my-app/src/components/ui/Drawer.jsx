import { useEffect } from 'react';
import { IconClose } from '../../lib/icons';

// Drawer — форма, выезжающая справа. Форма добавления/редактирования
// сотрудника убрана с главного экрана (по ТЗ) и открывается по кнопке.
export default function Drawer({ title, subtitle, onClose, children, footer, testId }) {
  // Закрытие по Escape — стандартное поведение для overlay-панелей
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      onMouseDown={(event) => {
        // Закрываем только по клику мимо панели (не по клику внутри формы)
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="drawer">
        <div className="drawer-header">
          <div>
            <h2 className="panel-title">{title}</h2>
            {subtitle && <p className="panel-subtitle">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <IconClose />
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-footer">{footer}</div>}
      </div>
    </div>
  );
}
