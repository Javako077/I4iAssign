const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const applicationRoutes = require('./routes/applicationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const PORT = process.env.PORT || 5000;

function createApp({ autoConnectDb = true } = {}) {
  const app = express();

  const defaultOrigins = [
    'http://localhost:5173',
    'https://frontend-flame-eight-85.vercel.app',
  ];
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowedOrigins = [...new Set([...envOrigins, ...defaultOrigins])];

  app.use(
    cors({
      origin(origin, callback) {
        const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (!origin || allowedOrigins.includes(normalizedOrigin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      message: 'AI Application Sorter API is running.',
    });
  });

  app.get('/api/health', async (req, res) => {
    if (autoConnectDb && mongoose.connection.readyState !== 1) {
      try {
        await connectDB();
      } catch (err) {
        console.error('[Health] DB connection error:', err.message);
      }
    }

    const dbReady = mongoose.connection.readyState === 1;
    res.status(dbReady ? 200 : 503).json({
      status: dbReady ? 'ok' : 'degraded',
      database: dbReady ? 'connected' : 'disconnected',
      aiConfigured:
        Boolean(process.env.GEMINI_API_KEY) &&
        process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here',
    });
  });

  // Ensure MongoDB is connected in serverless environments (e.g., Vercel)
  if (autoConnectDb) {
    app.use('/api/applications', async (req, res, next) => {
      try {
        await connectDB();
        return next();
      } catch (err) {
        console.error('[DB] Connection failed:', err.message);
        return res.status(503).json({
          message: 'Database is currently unavailable. Please try again shortly.',
        });
      }
    });
  }

  app.use('/api/applications', applicationRoutes);
  app.use('/api/applications', aiRoutes);
  app.use('/api/applications', reviewRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp({ autoConnectDb: true });

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      const aiReady =
        Boolean(process.env.GEMINI_API_KEY) &&
        process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here';
      console.log(
        `Gemini AI configured: ${aiReady ? 'Yes' : 'No (set GEMINI_API_KEY in backend/.env)'}`
      );
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

// Default export must be a function/Express app for Vercel serverless runtime
app.createApp = createApp;
module.exports = app;
