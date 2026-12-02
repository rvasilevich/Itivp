const assert = require('node:assert/strict');
const app = require('../server');

let server;
let baseUrl;
let cookie = '';

function storeSessionCookie(response) {
  const setCookies = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : [response.headers.get('set-cookie')].filter(Boolean);

  for (const setCookie of setCookies) {
    const pair = setCookie.split(';')[0];
    if (pair.startsWith('demo_session=')) {
      cookie = pair;
    }
  }
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (cookie) {
    headers.Cookie = cookie;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    redirect: 'manual',
    ...options,
    headers,
  });

  storeSessionCookie(response);
  return response;
}

async function readText(response) {
  return response.text();
}

function extractCsrf(html) {
  const match = html.match(/name="_csrf" value="([0-9a-f]{64})"/);
  assert.ok(match, 'CSRF-токен должен присутствовать в форме');
  return match[1];
}

async function login() {
  const response = await request('/login?auth=1&next=%2Fadd');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/add');

  const addPage = await request('/add');
  assert.equal(addPage.status, 200);
  return extractCsrf(await readText(addPage));
}

function formBody(fields) {
  return new URLSearchParams(fields).toString();
}

function validFields(token, overrides = {}) {
  return {
    _csrf: token,
    name: 'Проверочный Сотрудник',
    position: 'QA-инженер',
    department: 'Отдел качества',
    rating: '7.5',
    reviewDate: '2026-11-05',
    email: 'check@example.com',
    comment: 'Автоматическая проверка',
    ...overrides,
  };
}

async function postForm(token, overrides = {}) {
  return request('/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody(validFields(token, overrides)),
  });
}

async function main() {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const home = await request('/');
  assert.equal(home.status, 200);
  assert.equal(home.headers.get('x-powered-by'), null);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(home.headers.get('x-frame-options'), 'DENY');
  assert.equal(home.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(home.headers.get('cache-control'), 'no-store');
  const csp = home.headers.get('content-security-policy');
  assert.match(csp, /default-src 'self'/);
  assert.ok(!csp.includes("'unsafe-inline'"), 'CSP не должен разрешать inline-стили и скрипты');

  const item = await request('/item/1');
  assert.equal(item.status, 200);
  assert.match(await readText(item), /Анна Смирнова/);

  assert.equal((await request('/no-such-page')).status, 404);
  assert.equal((await request('/item/999')).status, 404);
  assert.equal((await request('/item/0x10')).status, 404);
  assert.equal((await request('/item/0001')).status, 404);
  assert.equal((await request('/%2e%2e/server.js')).status, 404);
  assert.equal((await request('/.git/config')).status, 404);

  const guestAdd = await request('/add');
  assert.equal(guestAdd.status, 302);
  assert.equal(guestAdd.headers.get('location'), '/login?next=%2Fadd');

  const malformedCookie = await fetch(`${baseUrl}/`, {
    headers: { Cookie: 'demo_session=%E0%A4%A' },
    redirect: 'manual',
  });
  assert.equal(malformedCookie.status, 200);

  const openRedirects = [
    '/login?auth=1&next=%2F%2Fevil.com',
    '/login?auth=1&next=%2F%5Cevil.com',
    '/login?auth=1&next=%2F%255Cevil.com',
    '/login?auth=1&next=https%3A%2F%2Fevil.com',
    '/login?auth=1&next=%2Flogin%3Fauth%3D1',
  ];

  for (const path of openRedirects) {
    const response = await request(path);
    assert.equal(response.status, 302);
    const location = response.headers.get('location');
    assert.ok(!location.includes('evil.com'), `Open redirect через ${path}`);
    assert.equal(new URL(location, baseUrl).origin, baseUrl);
  }

  const firstToken = await login();
  assert.match(firstToken, /^[0-9a-f]{64}$/);

  const noCsrf = await request('/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody(validFields('')),
  });
  assert.equal(noCsrf.status, 403);

  const repeatedCsrf = await request('/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `${formBody(validFields(firstToken))}&_csrf=${firstToken}`,
  });
  assert.equal(repeatedCsrf.status, 403);

  cookie = '';
  const secondToken = await login();
  assert.notEqual(firstToken, secondToken);

  const crossSession = await postForm(firstToken);
  assert.equal(crossSession.status, 403);

  const added = await postForm(secondToken);
  assert.equal(added.status, 302);
  assert.match(added.headers.get('location'), /^\/\?added=\d+$/);

  const xss = await postForm(secondToken, {
    name: "<script>alert('xss')</script>",
    comment: '<img src=x onerror=alert(1)>',
  });
  assert.equal(xss.status, 302);

  const xssItem = await request('/item/7');
  assert.equal(xssItem.status, 200);
  const xssHtml = await readText(xssItem);
  assert.ok(!xssHtml.includes("<script>alert('xss')</script>"));
  assert.ok(!xssHtml.includes('<img src=x onerror='));
  assert.ok(xssHtml.includes('&lt;script&gt;'));

  const badDate = await postForm(secondToken, { reviewDate: '9999-01-01' });
  assert.equal(badDate.status, 400);
  assert.match(await readText(badDate), /год от 2000 до 2100/);

  const tooLarge = await request('/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody(validFields(secondToken, { name: 'a'.repeat(12000) })),
  });
  assert.equal(tooLarge.status, 413);
  assert.match(await readText(tooLarge), /Запрос слишком большой/);

  const badJson = await request('/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(badJson.status, 400);
  assert.match(await readText(badJson), /Некорректный запрос/);

  const logoutWithoutCsrf = await request('/logout', { method: 'POST' });
  assert.equal(logoutWithoutCsrf.status, 403);

  const logout = await request('/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formBody({ _csrf: secondToken }),
  });
  assert.equal(logout.status, 302);

  const addAfterLogout = await request('/add');
  assert.equal(addAfterLogout.status, 302);

  const rateToken = await login();
  let lastAddStatus = 0;
  for (let index = 0; index < 21; index += 1) {
    const response = await postForm(rateToken, { name: `Нагрузка ${index}` });
    lastAddStatus = response.status;
  }
  assert.equal(lastAddStatus, 429);

  let lastLoginStatus = 0;
  for (let index = 0; index < 31; index += 1) {
    const response = await request('/login?auth=1&next=%2F');
    lastLoginStatus = response.status;
  }
  assert.equal(lastLoginStatus, 429);

  assert.equal((await request('/')).status, 200);

  const serverError = await request('/error-demo');
  assert.equal(serverError.status, 500);
  const serverErrorHtml = await readText(serverError);
  assert.match(serverErrorHtml, /Внутренняя ошибка сервера/);
  assert.ok(!serverErrorHtml.includes('Демонстрационная ошибка'));

  console.log('Security check: все проверки пройдены.');
}

main()
  .then(() => {
    server.close();
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    server?.close();
    process.exit(1);
  });
