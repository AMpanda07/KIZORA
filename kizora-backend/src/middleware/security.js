/**
 * Strip keys starting with '$' or containing '.' to protect against NoSQL operator injection.
 */
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.')) continue;
    clean[key] = sanitizeObject(value);
  }
  return clean;
}

const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanedQuery = sanitizeObject(req.query);
    Object.keys(req.query).forEach((k) => {
      if (!(k in cleanedQuery)) delete req.query[k];
      else req.query[k] = cleanedQuery[k];
    });
  }
  next();
};

/**
 * Simple sliding-window in-memory rate limiter.
 */
const createRateLimiter = ({ windowMs = 60 * 1000, max = 120, message = 'Too many requests, please try again later.' } = {}) => {
  const hits = new Map();

  // Periodic cleanup so memory stays bounded
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits.entries()) {
      if (now - entry.start > windowMs) hits.delete(ip);
    }
  }, Math.max(windowMs, 30000));
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    if (process.env.NODE_ENV === 'test') return next();
    const key = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const now = Date.now();
    const entry = hits.get(key);

    if (!entry || now - entry.start > windowMs) {
      hits.set(key, { count: 1, start: now });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.start + windowMs - now) / 1000)));
      return res.status(429).json({ success: false, message });
    }
    return next();
  };
};

module.exports = { sanitizeInput, sanitizeObject, createRateLimiter };
