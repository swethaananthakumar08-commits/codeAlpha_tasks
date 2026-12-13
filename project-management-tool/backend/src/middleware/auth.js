const path = require('path');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

/**
 * Express authentication middleware that verifies a Bearer JWT token
 * and attaches the authenticated user's ID to `req.user`.
 */
function authenticateToken(req, res, next) {
  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret || typeof jwtSecret !== 'string' || !jwtSecret.trim()) {
      console.error('[AuthMiddleware] JWT_SECRET environment variable is not configured.');
      return res.status(500).json({
        error: 'Authentication service is not properly configured.',
      });
    }

    const authHeader = req.headers && req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') {
      return res.status(401).json({
        error: 'Authentication required. Missing Authorization header.',
      });
    }

    const match = authHeader.trim().match(/^Bearer\s+(\S+)$/i);
    if (!match) {
      return res.status(401).json({
        error: 'Authentication required. Invalid Authorization header format.',
      });
    }

    const token = match[1];
    const decoded = jwt.verify(token, jwtSecret);

    const userId =
      decoded && typeof decoded === 'object'
        ? (decoded.id ?? decoded.userId ?? decoded.sub)
        : undefined;

    if (userId === undefined || userId === null || userId === '') {
      return res.status(401).json({
        error: 'Invalid authentication token payload.',
      });
    }

    req.user = { id: userId };
    return next();
  } catch (error) {
    if (error && error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Authentication token has expired.',
      });
    }

    if (
      error &&
      (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError')
    ) {
      return res.status(401).json({
        error: 'Invalid authentication token.',
      });
    }

    console.error('[AuthMiddleware] Unexpected authentication error.');
    return res.status(401).json({
      error: 'Authentication failed.',
    });
  }
}

module.exports = authenticateToken;
