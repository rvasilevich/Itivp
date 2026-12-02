const CLIENT_ERROR_TITLES = {
  400: 'Некорректный запрос',
  403: 'Доступ запрещён',
  405: 'Метод не разрешён',
  413: 'Запрос слишком большой',
  429: 'Слишком много запросов',
};

// Middleware 404: срабатывает, если ни один маршрут не обработал запрос.
function notFound(req, res) {
  res.set('Cache-Control', 'no-store');
  res.status(404).render('404', {
    title: 'Страница не найдена',
    message: 'Запрошенная страница не существует или была перемещена.',
    path: req.originalUrl,
  });
}

function clientErrorMessage(err, status) {
  if (status === 403 || status === 429 || status === 405) {
    return err.message || CLIENT_ERROR_TITLES[status];
  }
  if (status === 413) {
    return 'Размер отправленных данных превышает допустимый лимит.';
  }
  if (status === 400) {
    return 'Сервер не смог разобрать запрос. Проверьте отправленные данные и повторите попытку.';
  }
  return 'Запрос не может быть обработан.';
}

// Error-handling middleware отличается сигнатурой из четырёх параметров.
function errorHandler(err, req, res, next) {
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500;

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    console.error(err.stack || err);
  }

  if (res.headersSent) {
    return next(err);
  }

  res.set('Cache-Control', 'no-store');

  if (status === 404) {
    return res.status(404).render('404', {
      title: 'Страница не найдена',
      message: err.message || 'Запрошенная страница не найдена.',
      path: req.originalUrl,
    });
  }

  if (status >= 500) {
    return res.status(500).render('500', {
      title: 'Ошибка сервера',
      message: 'При обработке запроса произошла непредвиденная ошибка.',
      details: process.env.SHOW_ERROR_DETAILS === '1' ? err.message : null,
    });
  }

  return res.status(status).render('error', {
    title: CLIENT_ERROR_TITLES[status] || 'Ошибка запроса',
    status,
    message: clientErrorMessage(err, status),
  });
}

module.exports = { notFound, errorHandler };
