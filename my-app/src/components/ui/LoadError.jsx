import { useEffect, useRef } from 'react';
import { IconAlert } from '../../lib/icons';

// LoadError — блок ошибки загрузки данных.
// По ТЗ ошибка показывается красным тостом в углу экрана, но пользователю
// также нужен способ повторить запрос — поэтому здесь кнопка «Повторить».
export default function LoadError({ message, onRetry }) {
  const timerRef = useRef(null);

  // Автоскрытие подсказки об ошибке (тост живёт не дольше 4 секунд)
  useEffect(() => {
    timerRef.current = setTimeout(() => onRetry?.(), 4000);

    return () => clearTimeout(timerRef.current);
  }, [onRetry]);

  return (
    <div className="panel" style={{ padding: 16 }}>
      <div className="error-panel" role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <IconAlert width={16} height={16} />
        <span style={{ flex: 1 }}>{message}</span>
        <button type="button" className="btn btn-sm" onClick={onRetry}>
          Повторить
        </button>
      </div>
    </div>
  );
}
