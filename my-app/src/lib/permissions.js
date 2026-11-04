// Ролевая модель доступа фронтенда (ЛР №3 «JWT + RBAC»).
//
// Роль приходит из JWT: GET /profile возвращает user.role ('user' | 'admin'),
// значение кэшируется в сессии (src/session.js).
//
// Модель повторяет серверную и сохраняет поведение, задокументированное
// в README: обычный пользователь не видит список сотрудников и аналитику
// по ним — только свой профиль и общий чат.
//
//   admin — дашборд с KPI-аналитикой, сотрудники (полный CRUD), отделы,
//           чат, профиль;
//   user  — профиль и чат.
//
// Ограничение скрывает данные в интерфейсе; на сервере `isAdmin`
// закрывает /api/v1/admin/*, а /api/v1/employees остаётся общедоступным
// эндпоинтом (ЛР №2), поэтому RBAC здесь — правило UI, а не защита данных.
export const ROLE_ADMIN = 'admin';

// Маршруты, доступные только администратору.
// Путь проверяется по началу строки, поэтому '/departments/IT'
// также попадает под '/departments'.
export const ADMIN_ONLY_PREFIXES = ['/', '/employees', '/departments'];

// Проверка роли администратора
export const isAdmin = (user) => user?.role === ROLE_ADMIN;

// Может ли пользователь открыть указанный маршрут
export const canAccess = (user, pathname = '/') => {
  if (isAdmin(user)) return true;

  const path = pathname.startsWith('/') ? pathname : `/${pathname}`;

  return !ADMIN_ONLY_PREFIXES.some(
    (prefix) => prefix === '/' ? path === '/' : path.startsWith(prefix),
  );
};

// Стартовая страница после входа и после выхода:
// админу — дашборд, обычному пользователю — его профиль.
export const homePathFor = (user) => (isAdmin(user) ? '/' : '/profile');
