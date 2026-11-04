// Аналитика KPI Dashboard.
//
// ВАЖНО: отдельных эндпоинтов аналитики на сервере нет (есть только
// GET /employees), поэтому все агрегаты считаются на клиенте из того же
// списка сотрудников. Это осознанное решение: бэкенд не меняется,
// а данные остаются консистентными с таблицей сотрудников.
//
// Модель сотрудника (models/employee.js): name, position, department,
// rating (1..10), reviewDate (DATEONLY), email.

const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

// Нормализация отдела: trim + схлопывание пробелов, чтобы « IT » и «IT»
// считались одним отделом.
export const normalizeDepartment = (value) =>
  String(value ?? '').trim().replace(/\s+/g, ' ');

// Отделы, у которых есть хотя бы один сотрудник, — в алфавитном порядке.
export const listDepartments = (employees = []) => {
  const names = new Set();

  for (const employee of employees) {
    const department = normalizeDepartment(employee.department);

    if (department) names.add(department);
  }

  return [...names].sort((a, b) => a.localeCompare(b, 'ru'));
};

// Средний KPI по массиву сотрудников (без учёта сотрудников без оценки).
export const averageRating = (employees = []) => {
  const rated = employees.filter((employee) => Number.isFinite(Number(employee.rating)));

  if (rated.length === 0) return null;

  const sum = rated.reduce((acc, employee) => acc + Number(employee.rating), 0);

  return Math.round((sum / rated.length) * 10) / 10;
};

// Отдел без оценок — среднее = null («—» в UI), а не 0.
export const departmentAverage = (employees = []) => averageRating(employees);

// Сводка по отделам: кол-во сотрудников, средний KPI, топ-3 сотрудника.
export const buildDepartmentStats = (employees = []) => {
  const groups = new Map();

  for (const employee of employees) {
    const department = normalizeDepartment(employee.department) || 'Без отдела';

    if (!groups.has(department)) groups.set(department, []);

    groups.get(department).push(employee);
  }

  return [...groups.entries()]
    .map(([name, members]) => {
      const rated = members.filter((member) => Number.isFinite(Number(member.rating)));

      const top = [...members]
        .filter((member) => Number.isFinite(Number(member.rating)))
        .sort((a, b) => Number(b.rating) - Number(a.rating))
        .slice(0, 3);

      return {
        name,
        count: members.length,
        ratedCount: rated.length,
        average: averageRating(members),
        top,
      };
    })
    .sort((a, b) => (b.average ?? -1) - (a.average ?? -1) || a.name.localeCompare(b.name, 'ru'));
};

// Топ-N сотрудников по KPI (для Leaderboard).
export const buildLeaderboard = (employees = [], limit = 3) =>
  employees
    .filter((employee) => Number.isFinite(Number(employee.rating)))
    .sort((a, b) => Number(b.rating) - Number(a.rating))
    .slice(0, limit);

// Динамика среднего балла за последние N месяцев.
//
// В БД одна оценка на сотрудника (Employee.rating + Employee.reviewDate),
// поэтому «помесячный» ряд строится так: для каждого месяца берём
// сотрудников, чья дата последней оценки попадает в этот месяц, и
// считаем среднее по ним. Если месяц пуст — значение null (на графике
// будет разрыв, а не выдуманный ноль).
export const buildMonthlyTrend = (employees = [], months = 6) => {
  const now = new Date();
  const buckets = [];

  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({ year: date.getFullYear(), month: date.getMonth(), employees: [] });
  }

  for (const employee of employees) {
    if (!employee.reviewDate) continue;

    const date = new Date(employee.reviewDate);

    if (Number.isNaN(date.getTime())) continue;

    const bucket = buckets.find((item) => item.year === date.getFullYear() && item.month === date.getMonth());

    if (bucket) bucket.employees.push(employee);
  }

  return buckets.map((bucket) => ({
    label: `${MONTHS_SHORT[bucket.month]}`,
    fullLabel: `${MONTHS_SHORT[bucket.month]} ${bucket.year}`,
    value: averageRating(bucket.employees),
    count: bucket.employees.length,
  }));
};

// Четыре KPI-карточки верхнего ряда дашборда.
export const buildKpiSummary = (employees = []) => {
  const rated = employees.filter((employee) => Number.isFinite(Number(employee.rating)));
  const excellent = rated.filter((employee) => Number(employee.rating) >= 8);

  return {
    total: employees.length,
    average: averageRating(employees),
    excellent: excellent.length,
    departments: listDepartments(employees).length,
  };
};
