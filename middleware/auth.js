const { randomBytes, timingSafeEqual } = require('node:crypto');

const COOKIE_NAME = 'demo_session';
const SESSION_TTL_MS = 60 * 60 * 1000;
const MAX_SESSIONS = 500;

// Учебное хранилище сессий в памяти. Для реального проекта нужен Redis или БД.
const sessions = new Map();

function parseCookies(header = '') {
  const cookies = Object.create(null);

  for (const part of String(header).slice(0, 8192).split(';')) {
    if (!part) {
      continue;
    }

    const separator = part.indexOf('=');
    const name = (separator === -1 ? part : part.slice(0, separator)).trim();
    if (!name || name.length > 64) {
      continue;
    }

    const rawValue = separator === -1 ? '' : part.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      // Некорректное процентное кодирование не должно ломать запрос.
      cookies[name] = '';
    }
  }

  return cookies;
}

function pruneSessions(now = Date.now()) {
  for (const [sessionId, session] of sessions) {
    if (now - session.createdAt > SESSION_TTL_MS) {
      sessions.delete(sessionId);
    }
  }
}

function createSession() {
  const now = Date.now();
  pruneSessions(now);

  while (sessions.size >= MAX_SESSIONS) {
    const oldestId = sessions.keys().next().value;
    sessions.delete(oldestId);
  }

  const session = {
    id: randomBytes(32).toString('hex'),
    name: 'Администратор',
    role: 'admin',
    createdAt: now,
    csrfToken: randomBytes(32).toString('hex'),
  };

  sessions.set(session.id, session);
  return session;
}

function getSession(req) {
  const sessionId = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!sessionId) {
    return null;
  }

  const session = sessions.get(sessionId);
  if (!session) {
    return null;
  }

  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(sessionId);
    return null;
  }

  return session;
}

function destroySession(req, res) {
  const sessionId = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (sessionId) {
    sessions.delete(sessionId);
  }
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

// Разрешает только локальные пути и блокирует open redirect, включая
// обходы через обратные слеши и процентное кодирование.
function safeNext(value) {
  if (
    typeof value !== 'string'
    || !value.startsWith('/')
    || value.includes('\\')
    || /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return '/';
  }

  let decoded;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return '/';
  }

  if (
    !decoded.startsWith('/')
    || decoded.startsWith('//')
    || decoded.includes('\\')
    || /[\u0000-\u001f\u007f]/.test(decoded)
  ) {
    return '/';
  }

  try {
    const url = new URL(value, 'http://localhost');
    if (url.origin !== 'http://localhost' || url.pathname === '/login') {
      return '/';
    }

    // Повторный auth=1 в next привёл бы к бесконечному редиректу.
    url.searchParams.delete('auth');
    url.searchParams.delete('next');
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
}

function urlWithoutAuthParams(req) {
  try {
    const url = new URL(req.originalUrl, 'http://localhost');
    url.searchParams.delete('auth');
    url.searchParams.delete('next');
    const path = `${url.pathname}${url.search}`;
    return path === '/login' ? '/' : path;
  } catch {
    return '/';
  }
}

// Имитация авторизации: ?auth=1 создаёт серверную сессию.
// Без сессии пользователь получает роль "Гость".
function sessionAuth(req, res, next) {
  const existingSession = getSession(req);

  if (req.query.auth === '1') {
    if (existingSession) {
      sessions.delete(existingSession.id);
    }

    const session = createSession();
    const cookieOptions = {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_TTL_MS,
    };

    res.cookie(COOKIE_NAME, session.id, cookieOptions);

    const target = req.query.next === undefined
      ? urlWithoutAuthParams(req)
      : safeNext(req.query.next);

    return res.redirect(target);
  }

  const session = existingSession;
  req.session = session;
  req.user = session ?? { id: null, name: 'Гость', role: 'guest' };
  res.locals.currentUser = req.user;
  res.locals.csrfToken = session ? session.csrfToken : '';
  res.set('Cache-Control', 'no-store');
  next();
}

// Защищает маршруты, доступные только авторизованному пользователю.
function requireAuth(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  const target = typeof req.originalUrl === 'string' ? req.originalUrl : '/';
  res.redirect(`/login?next=${encodeURIComponent(target)}`);
}

function tokensEqual(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') {
    return false;
  }

  const receivedBuffer = Buffer.from(received);
  const expectedBuffer = Buffer.from(expected);
  return receivedBuffer.length === expectedBuffer.length
    && timingSafeEqual(receivedBuffer, expectedBuffer);
}

// Проверка CSRF-токена для изменяющих состояние запросов.
function requireCsrf(req, res, next) {
  const received = req.body && req.body._csrf;
  const expected = req.session && req.session.csrfToken;

  if (!tokensEqual(received, expected)) {
    const error = new Error(
      'Сессия устарела или CSRF-токен недействителен. Обновите страницу и повторите действие.',
    );
    error.status = 403;
    return next(error);
  }

  return next();
}

module.exports = {
  sessionAuth,
  requireAuth,
  requireCsrf,
  destroySession,
  safeNext,
};
