const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const router = express.Router();

const SALT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8;
const TOKEN_EXPIRY = '24h';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || typeof secret !== 'string' || !secret.trim()) {
    return null;
  }
  return secret;
}

function signAuthToken(userId, secret) {
  return jwt.sign({ id: userId }, secret, { expiresIn: TOKEN_EXPIRY });
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * POST /register
 * Creates a new user account and returns safe user info plus a signed JWT.
 */
router.post('/register', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || !email || !password) {
      return res.status(400).json({
        error: 'Name, email, and password are required.',
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        error: 'Please provide a valid email address.',
      });
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      });
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      console.error('[AuthRoutes] JWT_SECRET is not configured.');
      return res.status(500).json({
        error: 'Authentication service is not properly configured.',
      });
    }

    const existingUser = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(email);

    if (existingUser) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const insertResult = db
      .prepare('INSERT INTO users (name, email, password) VALUES (?, ?, ?)')
      .run(name, email, hashedPassword);

    const newUserId = Number(insertResult.lastInsertRowid);
    const token = signAuthToken(newUserId, jwtSecret);

    return res.status(201).json({
      user: {
        id: newUserId,
        name,
      },
      token,
    });
  } catch (error) {
    if (error && error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({
        error: 'An account with this email already exists.',
      });
    }

    console.error('[AuthRoutes] Registration error:', error.message);
    return res.status(500).json({
      error: 'Unable to complete registration. Please try again later.',
    });
  }
});

/**
 * POST /login
 * Authenticates an existing user and returns safe user info plus a signed JWT.
 */
router.post('/login', async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required.',
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        error: 'Please provide a valid email address.',
      });
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      console.error('[AuthRoutes] JWT_SECRET is not configured.');
      return res.status(500).json({
        error: 'Authentication service is not properly configured.',
      });
    }

    const user = db
      .prepare('SELECT id, name, password FROM users WHERE email = ?')
      .get(email);

    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid email or password.',
      });
    }

    const token = signAuthToken(user.id, jwtSecret);

    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
      },
      token,
    });
  } catch (error) {
    console.error('[AuthRoutes] Login error:', error.message);
    return res.status(500).json({
      error: 'Unable to sign in. Please try again later.',
    });
  }
});

/**
 * GET /me
 * Returns the currently authenticated user's profile (excluding password).
 */
router.get('/me', authenticateToken, (req, res) => {
  try {
    const user = db
      .prepare('SELECT id, name, email, created_at FROM users WHERE id = ?')
      .get(req.user.id);

    if (!user) {
      return res.status(404).json({
        error: 'User not found.',
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    console.error('[AuthRoutes] Profile lookup error:', error.message);
    return res.status(500).json({
      error: 'Unable to retrieve user profile.',
    });
  }
});

module.exports = router;
