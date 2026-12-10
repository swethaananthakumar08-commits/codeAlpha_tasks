import React, { useState } from 'react';
import { CloseIcon, ShieldIcon } from '../common/Icons';
import { loginUser, registerUser } from '../../services/api';
import './AuthModal.css';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const response = await loginUser({ email, password });
        onAuthSuccess(response.user, 'Logged in successfully! Welcome back.');
      } else {
        const response = await registerUser({ fullName, email, password });
        onAuthSuccess(response.user, 'Account created! Welcome to NexaMart.');
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setMode('login');
    setEmail('aarav.sharma@example.com');
    setPassword('password123');
    setError('');
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
  };

  return (
    <div className="auth-modal-backdrop" onClick={onClose}>
      <div 
        className="auth-modal-card" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true"
      >
        <button 
          type="button" 
          className="auth-close-btn" 
          onClick={onClose}
          aria-label="Close"
        >
          <CloseIcon size={20} />
        </button>

        <div className="auth-header">
          <div className="auth-logo-badge">N</div>
          <h2>{mode === 'login' ? 'Sign In to NexaMart' : 'Create an Account'}</h2>
          <p>
            {mode === 'login' 
              ? 'Access your orders, wishlist, and exclusive member discounts' 
              : 'Join NexaMart for expedited checkout and order tracking'}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="auth-tabs">
          <button 
            type="button" 
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button 
            type="button" 
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="auth-error-banner" role="alert">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'register' && (
            <div className="auth-form-group">
              <label htmlFor="reg-name">Full Name</label>
              <input
                id="reg-name"
                type="text"
                placeholder="e.g. Alex Morgan"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
              />
            </div>
          )}

          <div className="auth-form-group">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-form-group">
            <label htmlFor="auth-pass">Password</label>
            <input
              id="auth-pass"
              type="password"
              placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button 
            type="submit" 
            className="auth-submit-btn" 
            disabled={loading}
          >
            {loading ? (
              <span>Please wait...</span>
            ) : mode === 'login' ? (
              <span>Sign In</span>
            ) : (
              <span>Create Free Account</span>
            )}
          </button>
        </form>

        {/* Demo Account Quick-Fill */}
        <div className="demo-credentials-box">
          <div className="demo-text">
            <strong>Testing?</strong> Use Indian demo account:
            <code>aarav.sharma@example.com</code> / <code>password123</code>
          </div>
          <button 
            type="button" 
            className="demo-fill-btn" 
            onClick={handleFillDemo}
          >
            Fill Demo
          </button>
        </div>

        <div className="auth-footer-note">
          <ShieldIcon size={14} />
          <span>Passwords are encrypted using bcrypt salt hashing</span>
        </div>
      </div>
    </div>
  );
}
