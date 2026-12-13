const path = require('path');
const dotenv = require('dotenv');

// Load environment variables before importing database or route modules.
dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const express = require('express');
const cors = require('cors');
const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');

const app = express();

const PORT = Number(process.env.PORT) || 5001;
const ALLOWED_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: ALLOWED_ORIGIN,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'TaskFlow API is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);

// 404 handler for unknown routes.
app.use((req, res) => {
  res.status(404).json({
    error: 'API route not found.',
  });
});

// Centralized error handler — never leaks stack traces or secrets.
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON request payload.',
    });
  }

  const statusCode =
    Number.isInteger(err && err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : Number.isInteger(err && err.status) && err.status >= 400 && err.status < 600
        ? err.status
        : 500;

  if (statusCode >= 500) {
    console.error('[Server] Unhandled server error:', err && err.message ? err.message : err);
    return res.status(500).json({
      error: 'Internal server error.',
    });
  }

  return res.status(statusCode).json({
    error: err && err.message ? err.message : 'Request could not be processed.',
  });
});

function startServer() {
  try {
    db.initializeDatabase();

    const server = app.listen(PORT, () => {
      console.log(`TaskFlow API server listening on http://localhost:${PORT}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`[Server] Port ${PORT} is already in use.`);
      } else if (error.code === 'EACCES') {
        console.error(`[Server] Insufficient privileges to bind to port ${PORT}.`);
      } else {
        console.error('[Server] Startup error:', error.message);
      }
      process.exit(1);
    });

    return server;
  } catch (error) {
    console.error(
      '[Server] Failed to initialize database or start server:',
      error && error.message ? error.message : error
    );
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
