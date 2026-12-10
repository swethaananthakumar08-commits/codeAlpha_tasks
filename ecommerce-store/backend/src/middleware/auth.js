const jwt = require('jsonwebtoken');
const db = require('../config/db');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') 
    ? authHeader.split(' ')[1] 
    : null;

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'Access denied. No authentication token provided.' 
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'nexamart_default_secure_secret_2026';
    const decoded = jwt.verify(token, secret);

    // Verify user exists in SQLite
    const user = db.prepare('SELECT id, full_name, email, created_at FROM users WHERE id = ?').get(decoded.id);
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid session. User not found.' 
      });
    }

    req.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      createdAt: user.created_at
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Session expired. Please log in again.' 
      });
    }
    return res.status(403).json({ 
      success: false, 
      message: 'Invalid authentication token.' 
    });
  }
}

module.exports = authenticateToken;
