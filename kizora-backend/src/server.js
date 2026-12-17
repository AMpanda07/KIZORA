const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const streamRoutes = require('./routes/stream.routes');
const animeRoutes = require('./routes/anime.routes');
const providerRoutes = require('./routes/provider.routes');

// Load environment variables
dotenv.config();

// Stateless catalog initialization
connectDB();

const app = express();

// ─── Security Middleware ─────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// ─── CORS ────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5176',
  'http://localhost:5178',
  'http://localhost:5182',
  'http://localhost:5183',
  'http://localhost:5185',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5176',
  'http://127.0.0.1:5178',
  'http://127.0.0.1:5182',
  'http://127.0.0.1:5183',
  'http://127.0.0.1:5185',
  'https://kizora-zeta.vercel.app'
];
if (process.env.FRONTEND_URL) {
  const envOrigins = process.env.FRONTEND_URL.split(',').map(o => o.trim());
  allowedOrigins.push(...envOrigins);
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. curl, Render health checks)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) return callback(null, true);
    callback(new Error(`CORS: origin '${origin}' not allowed`));
  },
  credentials: true
}));

// ─── Body Parsing ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));

// ─── Health Endpoint ─────────────────────────────────────────────────────────
// Must respond even if DB or providers are down — used by Render for liveness
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'KIZORA API',
    timestamp: new Date().toISOString()
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);      // /api/auth/*
app.use('/api/stream',    streamRoutes);    // /api/stream/video/:episodeId
app.use('/api/anime',     animeRoutes);     // /api/anime (MongoDB catalog)
app.use('/api/provider',  providerRoutes);  // /api/provider/* (stream resolver)

// ─── API Root ─────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    service: 'KIZORA API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ─── Global Error Handler ────────────────────────────────────────────────────
// Keeps stack traces out of responses — the Express default handler leaks them
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({ message: 'Invalid JSON in request body' });
  }
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error('[ERROR]', err);
  const isProd = process.env.NODE_ENV === 'production';
  res.status(status).json({ message: status >= 500 || isProd ? 'Internal server error' : err.message });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0'; // Required for Render — do not change to localhost

const server = app.listen(PORT, HOST, () => {
  console.log(`[SERVER] KIZORA API running on ${HOST}:${PORT} (${process.env.NODE_ENV || 'development'})`);
});

// ─── Export for Vercel Serverless ───────────────────────────────────────────────
// Vercel's @vercel/node expects module.exports = app
module.exports = app;

// ─── Start Server (only when run directly, not when imported by Vercel) ─────────
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  const HOST = '0.0.0.0'; // Required for Render — do not change to localhost

  const server = app.listen(PORT, HOST, () => {
    console.log(`[SERVER] KIZORA API running on ${HOST}:${PORT} (${process.env.NODE_ENV || 'development'})`);
  });

  // ─── Graceful Shutdown ────────────────────────────────────────────────────────
  // Render sends SIGTERM before replacing/restarting the instance
  const shutdown = (signal) => {
    console.log(`[SERVER] ${signal} received — shutting down gracefully`);
    server.close(() => {
      console.log('[SERVER] HTTP server closed');
      process.exit(0);
    });

    // Force exit if graceful shutdown takes longer than 10 s
    setTimeout(() => {
      console.warn('[SERVER] Shutdown timeout exceeded — forcing exit');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  // ─── Unhandled Rejection / Exception Logging ────────────────────────────────
  process.on('unhandledRejection', (reason, promise) => {
    console.error('[UNHANDLED REJECTION]', reason);
  });
  process.on('uncaughtException', (err) => {
    console.error('[UNCAUGHT EXCEPTION]', err);
  });
}
