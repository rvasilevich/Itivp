const path = require('node:path');
const express = require('express');

const { employees, nextEmployeeId } = require('./data/employees');
const requestLogger = require('./middleware/requestLogger');
const securityHeaders = require('./middleware/securityHeaders');
const rateLimit = require('./middleware/rateLimit');
const {
  sessionAuth,
  requireAuth,
  requireCsrf,
  destroySession,
  safeNext,
} = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
const configuredPort = Number(process.env.PORT);
const PORT = Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort <= 65535
  ? configuredPort
  : 3000;
const GUEST = { id: null, name: 'Гость', role: 'guest' };
const MAX_EMPLOYEES = 500;

const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Слишком много попыток входа. Подождите минуту и повторите.',
});

const addLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Слишком много запросов на добавление. Подождите минуту и повторите.',
});

const errorDemoLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Слишком много демонстрационных ошибок. Подождите минуту.',
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');

app.locals.appName = 'Штат';
app.locals.formatRating = (value) => Number(value).toFixed(1);
app.locals.formatDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};
app.locals.ratingTone = (rating) => {
  if (rating >= 8) return 'high';
  if (rating >= 6) return 'medium';
  return 'low';
};
app.locals.ratingLabel = (rating) => {
  if (rating >= 8) return 'Высокая эффективность';
  if (rating >= 6) return 'Стабильный результат';
  return 'Требует внимания';
};

// 1. Защитные заголовки и логирование каждого запроса.
app.use(securityHeaders);
app.use(requestLogger);

// 2. Значение по умолчанию, чтобы шаблоны ошибок работали до авторизации.
app.use((req, res, next) => {
  res.locals.currentUser = GUEST;
  res.locals.csrfToken = '';
  res.locals.currentPath = req.path;
  res.locals.employeeCount = employees.length;
  next();
});

// 3. Статика подключается до маршрутов и до проверки авторизации.
app.use(express.static(path.join(__dirname, 'public')));

// 4. Встроенные middleware Express для разбора тела запроса.
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));

// 5. Ограничение частоты попыток входа.
app.use((req, res, next) => {
  if (req.query.auth === '1') {
    return loginLimiter(req, res, next);
  }
  return next();
});

// 6. Имитация авторизации на основе сессии в памяти.
app.use(sessionAuth);

function parseEmployeeId(rawValue) {
  const value = String(rawValue ?? '');
  if (!/^[1-9]\d{0,9}$/.test(value)) {
    return null;
  }
  return Number(value);
}

function cleanText(value) {
  return typeof value === 'string'
    ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim()
    : '';
}

function getDirectoryOptions() {
  const uniqueSorted = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'ru'));

  return {
    positions: uniqueSorted(employees.map((employee) => employee.position)),
    departments: uniqueSorted(employees.map((employee) => employee.department)),
  };
}

function validateEmployee(body, options) {
  const form = {
    name: cleanText(body.name),
    position: cleanText(body.position),
    department: cleanText(body.department),
    rating: cleanText(body.rating),
    reviewDate: cleanText(body.reviewDate),
    email: cleanText(body.email),
    comment: cleanText(body.comment),
  };

  const errors = [];
  const ratingText = form.rating.replace(',', '.');
  const rating = Number(ratingText);

  if (form.name.length < 2 || form.name.length > 100) {
    errors.push('Укажите ФИО сотрудника (от 2 до 100 символов).');
  }
  if (!form.position) {
    errors.push('Выберите должность из списка.');
  } else if (!options.positions.includes(form.position)) {
    errors.push('Должность должна быть выбрана из предложенного списка.');
  }
  if (!form.department) {
    errors.push('Выберите отдел из списка.');
  } else if (!options.departments.includes(form.department)) {
    errors.push('Отдел должен быть выбран из предложенного списка.');
  }
  if (
    !/^\d{1,2}(?:[.,]\d{1,2})?$/.test(form.rating)
    || !Number.isFinite(rating)
    || rating < 1
    || rating > 10
  ) {
    errors.push('Оценка должна быть числом от 1 до 10 (не более двух знаков после запятой).');
  }
  const reviewYear = Number(form.reviewDate.slice(0, 4));
  if (!isValidDate(form.reviewDate) || reviewYear < 2000 || reviewYear > 2100) {
    errors.push('Укажите корректную дату оценки в формате ГГГГ-ММ-ДД (год от 2000 до 2100).');
  }
  if (form.email.length > 120) {
    errors.push('Адрес электронной почты слишком длинный.');
  } else if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    errors.push('Укажите корректный адрес электронной почты.');
  }
  if (form.comment.length > 500) {
    errors.push('Комментарий не должен превышать 500 символов.');
  }

  return { form, errors, rating: Math.round(rating * 10) / 10 };
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function emptyEmployeeForm() {
  return {
    name: '',
    position: '',
    department: '',
    rating: '8',
    reviewDate: new Date().toISOString().slice(0, 10),
    email: '',
    comment: '',
  };
}

// Главная страница: список сотрудников и сводная статистика.
app.get('/', (req, res) => {
  const total = employees.length;
  const average = total
    ? employees.reduce((sum, employee) => sum + employee.rating, 0) / total
    : 0;
  const departments = new Set(employees.map((employee) => employee.department)).size;
  const highCount = employees.filter((employee) => employee.rating >= 8).length;

  const addedId = parseEmployeeId(req.query.added);
  const addedEmployee = addedId
    ? employees.find((employee) => employee.id === addedId)
    : null;

  res.render('index', {
    title: 'Сотрудники',
    employees,
    stats: {
      total,
      average: total ? average.toFixed(1) : '—',
      departments,
      highCount,
    },
    addedEmployee,
  });
});

// Детальная страница сотрудника.
app.get('/item/:id', (req, res, next) => {
  const id = parseEmployeeId(req.params.id);
  const employee = id ? employees.find((item) => item.id === id) : null;

  if (!employee) {
    const error = new Error('Сотрудник с указанным ID не найден.');
    error.status = 404;
    return next(error);
  }

  return res.render('item', {
    title: employee.name,
    employee,
  });
});

// Форма добавления доступна только авторизованному пользователю.
app.get('/add', requireAuth, (req, res) => {
  res.render('add', {
    title: 'Новая оценка',
    errors: [],
    form: emptyEmployeeForm(),
    ...getDirectoryOptions(),
  });
});

// POST-обработчик добавления. Данные сохраняются только в массиве в памяти.
app.post('/add', requireAuth, addLimiter, requireCsrf, (req, res, next) => {
  try {
    const options = getDirectoryOptions();
    const { form, errors, rating } = validateEmployee(req.body, options);

    if (employees.length >= MAX_EMPLOYEES) {
      errors.push(`Достигнут лимит записей (${MAX_EMPLOYEES}). Удалите лишние данные или перезапустите сервер.`);
    }

    if (errors.length > 0) {
      return res.status(400).render('add', {
        title: 'Новая оценка',
        errors,
        form,
        ...options,
      });
    }

    const employee = {
      id: nextEmployeeId(),
      name: form.name,
      position: form.position,
      department: form.department,
      rating,
      reviewDate: form.reviewDate,
      email: form.email,
      comment: form.comment,
    };

    employees.unshift(employee);
    return res.redirect(`/?added=${employee.id}`);
  } catch (error) {
    return next(error);
  }
});

// Страница входа: демонстрационный режим авторизации.
app.get('/login', (req, res) => {
  const next = safeNext(req.query.next);
  res.render('login', {
    title: 'Вход',
    next,
    loginHref: `/login?auth=1&next=${encodeURIComponent(next)}`,
  });
});

// Выход изменяет состояние, поэтому доступен только через POST с CSRF-токеном.
app.post('/logout', requireAuth, requireCsrf, (req, res) => {
  destroySession(req, res);
  res.redirect('/');
});

app.get('/logout', (req, res) => {
  res.set('Allow', 'POST');
  res.status(405).render('error', {
    title: 'Метод не разрешён',
    status: 405,
    message: 'Для выхода используйте кнопку в шапке сайта (POST-запрос).',
  });
});

// Маршрут для демонстрации страницы 500 в отчёте.
app.get('/error-demo', errorDemoLimiter, (req, res, next) => {
  next(new Error('Демонстрационная ошибка для проверки обработчика 500.'));
});

// 6. Middleware 404 и централизованный обработчик ошибок.
app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
  });

  server.headersTimeout = 20_000;
  server.requestTimeout = 30_000;

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Порт ${PORT} уже занят. Запустите с другим портом: PORT=3100 npm start`);
      process.exitCode = 1;
      return;
    }
    throw error;
  });
}

module.exports = app;
