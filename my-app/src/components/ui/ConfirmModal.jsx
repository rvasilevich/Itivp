import { useEffect, useRef } from 'react';

// ConfirmModal — модалка подтверждения удаления (визуальная и тактильная
// обратная связь перед необратимым действием).
export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Удалить',
  cancelLabel = 'Отмена',
  onConfirm,
  onCancel,
  isBusy = false,
}) {
  const confirmRef = useRef(null);

  // Фокус на кнопке подтверждения — пользователь сразу видит главное действие
  useEffect(() => {
    confirmRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCancel();
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title} data-testid="confirm-modal">
      <div className="modal">
        <div className="modal-header">
          <h2 className="panel-title">{title}</h2>
        </div>
        <div className="modal-body">{message}</div>
        <div className="modal-footer">
          <button type="button" className="btn" onClick={onCancel} disabled={isBusy}>
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isBusy}
            data-testid="confirm-delete"
          >
            {isBusy ? 'Удаление…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
