import { Navigate, useLocation } from 'react-router-dom';
import { canAccess, homePathFor } from '../lib/permissions';

// ProtectedRoute — доступ к маршруту по роли (ЛР №3 «JWT + RBAC»).
//
// Если маршрут закрыт для текущей роли — редирект на «домашнюю» страницу
// (админ → дашборд, обычный пользователь → профиль) с replace, чтобы
// кнопка «Назад» не возвращала на запрещённый маршрут.
export default function ProtectedRoute({ user, children }) {
  const location = useLocation();

  if (!canAccess(user, location.pathname)) {
    return <Navigate to={homePathFor(user)} replace />;
  }

  return children;
}
