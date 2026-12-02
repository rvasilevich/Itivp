// Логирует метод, URL, статус ответа и фактическое время выполнения запроса.
function requestLogger(req, res, next) {
  const startedAt = process.hrtime.bigint();
  const startedAtIso = new Date().toISOString();
  const safeUrl = String(req.originalUrl || '').replace(/[\u0000-\u001f\u007f]/g, '?');

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    console.log(
      `[${startedAtIso}] ${req.method} ${safeUrl} -> ${res.statusCode} (${durationMs.toFixed(1)} ms)`,
    );
  });

  next();
}

module.exports = requestLogger;
