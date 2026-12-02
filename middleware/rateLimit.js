const MAX_BUCKETS = 10000;

// Простой in-memory rate limiter для защиты от перебора и флуда.
function rateLimit({ windowMs, max, message }) {
  const buckets = new Map();
  let requests = 0;

  return function limiter(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';

    requests += 1;
    if (requests % 200 === 0 || buckets.size > MAX_BUCKETS) {
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= now || buckets.size > MAX_BUCKETS) {
          buckets.delete(bucketKey);
        }
      }
    }

    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    const remaining = Math.max(0, max - bucket.count);
    res.set('X-RateLimit-Limit', String(max));
    res.set('X-RateLimit-Remaining', String(remaining));

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      const error = new Error(message);
      error.status = 429;
      return next(error);
    }

    return next();
  };
}

module.exports = rateLimit;
