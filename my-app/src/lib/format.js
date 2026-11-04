// Форматирование значений для UI.
// Единое место, чтобы «8.50», «8.5» и «—» не разъезжались между таблицами,
// карточками дашборда и графиками.

// Число с одним знаком после запятой: 8.5, 10.0 → «10»
export const formatRating = (value) => {
  const num = Number(value);

  if (!Number.isFinite(num)) return '—';

  return num.toFixed(1);
};

// KPI-бейдж: «★ 8.5». Цвет зависит от порога (см. ratingTone).
export const formatRatingBadge = (value) => `★ ${formatRating(value)}`;

// Тон бейджа по значению KPI:
//   >= 8 — зелёный (хорошо), >= 6 — жёлтый, < 6 — красный.
export const ratingTone = (value) => {
  const num = Number(value);

  if (!Number.isFinite(num)) return 'neutral';
  if (num >= 8) return 'good';
  if (num >= 6) return 'warn';
  return 'bad';
};

// Классы бейджа по тону
export const toneClass = (tone) => `badge badge-${tone}`;

// Дата в компактном формате «12.03.2025»
export const formatDate = (value) => {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  const pad = (n) => String(n).padStart(2, '0');

  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
};

// Инициалы для аватарки: «Иванов Иван» → «ИИ»
export const initials = (name = '') =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';

// Проценты: 0.423 → «42%»
export const formatPercent = (value, digits = 0) => {
  const num = Number(value);

  if (!Number.isFinite(num)) return '—';

  return `${(num * 100).toFixed(digits)}%`;
};
