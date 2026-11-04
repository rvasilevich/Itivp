import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { IconAlert, IconCheck, IconClose } from '../../lib/icons';

// Контекст тостов: ошибки в углу экрана (вместо «плашек» в потоке страницы).
const ToastContext = createContext(null);

const TOAST_TIMEOUT_MS = 4000;
const TOAST_LIMIT = 4;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));

    const timer = timersRef.current.get(id);

    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (type, text) => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;

      setToasts((prev) => [...prev, { id, type, text }].slice(-TOAST_LIMIT));

      timersRef.current.set(
        id,
        setTimeout(() => dismiss(id), TOAST_TIMEOUT_MS),
      );
    },
    [dismiss],
  );

  // Очищаем таймеры при размонтировании, чтобы не было утечек
  useEffect(() => {
    const timers = timersRef.current;

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({
      success: (text) => push('success', text),
      error: (text) => push('error', text),
      info: (text) => push('info', text),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" role="region" aria-live="polite" aria-label="Уведомления">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast toast-${toast.type}`} data-testid="toast">
              <span aria-hidden="true">
                {toast.type === 'success' ? <IconCheck /> : toast.type === 'error' ? <IconAlert /> : null}
              </span>
              <span style={{ flex: 1 }}>{toast.text}</span>
              <button type="button" className="icon-btn" onClick={() => dismiss(toast.id)} aria-label="Закрыть уведомление">
                <IconClose width={14} height={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

// Хук доступа к тостам. Вне провайдера возвращаем no-op, чтобы компонент
// не падал в тестах, где обёртка не подключена.
export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    return { success: () => {}, error: () => {}, info: () => {} };
  }

  return context;
}
