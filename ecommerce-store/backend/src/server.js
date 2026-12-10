require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Initialize database & tables
require('./config/db');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS configuration
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173'
];

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, or server-to-server)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, true); // Permissive in local dev
  },
  credentials: true
}));

app.use(express.json());

// API health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'NexaMart Backend API', 
    timestamp: new Date().toISOString() 
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

// 404 Not Found handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API endpoint '${req.method} ${req.originalUrl}' not found.`
  });
});

// Global Error Handler
app.use((err, req, res, _next) => {
  console.error('API Error:', err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error occurred.'
  });
});

const server = app.listen(PORT, () => {
  console.log(`🚀 NexaMart Backend server running at http://localhost:${PORT}`);
  console.log(`📁 SQLite Database active at ${process.env.DB_PATH || './data/nexamart.db'}`);
});

module.exports = { app, server };
