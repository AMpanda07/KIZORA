const path = require('path');
const dotenv = require('dotenv');
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env.local'), override: false });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectDB, isDBConnected } = require('./config/db');
const { sanitizeInput, createRateLimiter } = require('./middleware/security');

const authRoutes = require('./routes/auth.routes');
const animeRoutes = require('./routes/anime.routes');
const reviewRoutes = require('./routes/review.routes');
const listRoutes = require('./routes/list.routes');
const discoveryRoutes = require('./routes/discovery.routes');
const scheduleRoutes = require('./routes/schedule.routes');

connectDB();

const app = express();

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
const allowedOrigins = [
  'https://kizora-zeta.vercel.app',
  'http://localhost:5173',
  'http://localhost:5182',
  'http://localhost:6702',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5182',
  'http://127.0.0.1:6702',
];
if (process.env.FRONTEND_URL) {
  const envOrigins = process.env.FRONTEND_URL.split(',').map((o) => o.trim()).filter(Boolean);
  allowedOrigins.push(...envOrigins);
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true,
  })
);

// Body parsing, sanitization, and rate limiting
app.use(express.json({ limit: '1mb' }));
app.use(sanitizeInput);
app.use((req, _res, next) => {
  if (/^\/api\/api(?=\/|$)/i.test(req.url)) {
    req.url = req.url.replace(/^\/api\/api(?=\/|$)/i, '/api');
  }
  next();
});
app.use('/api', createRateLimiter({ windowMs: 60 * 1000, max: 180 }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'KIZORA API',
    database: isDBConnected() ? 'connected' : 'fallback-store',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/discovery', discoveryRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/lists', listRoutes);
app.use('/api/anime', animeRoutes);

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'KIZORA Discovery & Reviews API',
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err, req, res, _next) => {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[ERROR]', err);
  const isProd = process.env.NODE_ENV === 'production';
  return res.status(status).json({
    success: false,
    message: status >= 500 && isProd ? 'Internal server error' : err.message || 'Server error',
  });
});

module.exports = app;

if (require.main === module) {
  const PORT = process.env.PORT || 6701;
  const HOST = '0.0.0.0';
  const server = app.listen(PORT, HOST, () => {
    console.log(`[SERVER] KIZORA API running on ${HOST}:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  const shutdown = (signal) => {
    console.log(`[SERVER] ${signal} received — shutting down gracefully`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
