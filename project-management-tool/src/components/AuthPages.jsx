import { useState } from 'react';
import {
  Layers,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import { loginUser, registerUser } from '../utils/auth';
import './AuthPages.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthShell({ children }) {
  return (
    <div className="auth-page">
      <aside className="auth-brand" aria-label="TaskFlow overview">
        <div className="auth-brand__top">
          <div className="auth-brand__logo-row">
            <div className="auth-brand__logo" aria-hidden="true">
              <Layers size={22} strokeWidth={2.2} />
            </div>
            <div>
              <span className="auth-brand__name">TaskFlow</span>
              <span className="auth-brand__tag">Workspace</span>
            </div>
          </div>

          <div className="auth-brand__copy">
            <h1 className="auth-brand__headline">
              Organize projects, sprints, and tasks in one clear workspace.
            </h1>
            <p className="auth-brand__desc">
              Plan deliverables, track progress across Kanban columns, and keep
              every team milestone moving on schedule.
            </p>
          </div>
        </div>

        <ul className="auth-brand__highlights">
          <li>
            <CheckCircle2 size={17} />
            <span>Interactive Kanban board with instant status updates</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span>Real-time project health and task completion metrics</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span>Secure JWT-authenticated workspace sessions</span>
          </li>
        </ul>
      </aside>

      <main className="auth-main">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}

export function LoginPage({ onAuthSuccess, onSwitchToRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const data = await loginUser({
        email: email.trim().toLowerCase(),
        password,
      });
      onAuthSuccess(data);
    } catch (error) {
      setSubmitError(error.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-card__header">
        <h2 className="auth-card__title">Welcome back</h2>
        <p className="auth-card__subtitle">
          Sign in to your TaskFlow workspace to continue.
        </p>
      </div>

      {submitError && (
        <div className="auth-alert" role="alert">
          <AlertCircle size={16} />
          <span>{submitError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="login-email" className="auth-label">
            Email Address
          </label>
          <div className={`auth-input-wrap ${fieldErrors.email ? 'auth-input-wrap--error' : ''}`}>
            <Mail size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className="auth-input"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                if (submitError) setSubmitError('');
              }}
              disabled={isSubmitting}
            />
          </div>
          {fieldErrors.email && <p className="auth-error">{fieldErrors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="login-password" className="auth-label">
            Password
          </label>
          <div className={`auth-input-wrap ${fieldErrors.password ? 'auth-input-wrap--error' : ''}`}>
            <Lock size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="auth-input auth-input--password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                if (submitError) setSubmitError('');
              }}
              disabled={isSubmitting}
            />
            <button
              type="button"
              className="auth-toggle-pw"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              disabled={isSubmitting}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.password && <p className="auth-error">{fieldErrors.password}</p>}
        </div>

        <button
          type="submit"
          className="auth-submit-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="auth-spinner" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Login</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="auth-footer">
        Don&apos;t have an account?{' '}
        <button
          type="button"
          className="auth-switch-btn"
          onClick={onSwitchToRegister}
          disabled={isSubmitting}
        >
          Create Account
        </button>
      </p>
    </AuthShell>
  );
}

export function RegisterPage({ onAuthSuccess, onSwitchToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = 'Full name is required.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const data = await registerUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      onAuthSuccess(data);
    } catch (error) {
      setSubmitError(error.message || 'Unable to create account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-card__header">
        <h2 className="auth-card__title">Create your account</h2>
        <p className="auth-card__subtitle">
          Set up your TaskFlow profile to start managing projects.
        </p>
      </div>

      {submitError && (
        <div className="auth-alert" role="alert">
          <AlertCircle size={16} />
          <span>{submitError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="register-name" className="auth-label">
            Full Name
          </label>
          <div className={`auth-input-wrap ${fieldErrors.name ? 'auth-input-wrap--error' : ''}`}>
            <User size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              className="auth-input"
              placeholder="Jane Doe"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                if (submitError) setSubmitError('');
              }}
              disabled={isSubmitting}
            />
          </div>
          {fieldErrors.name && <p className="auth-error">{fieldErrors.name}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-email" className="auth-label">
            Email Address
          </label>
          <div className={`auth-input-wrap ${fieldErrors.email ? 'auth-input-wrap--error' : ''}`}>
            <Mail size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="register-email"
              type="email"
              autoComplete="email"
              className="auth-input"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                if (submitError) setSubmitError('');
              }}
              disabled={isSubmitting}
            />
          </div>
          {fieldErrors.email && <p className="auth-error">{fieldErrors.email}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-password" className="auth-label">
            Password
          </label>
          <div className={`auth-input-wrap ${fieldErrors.password ? 'auth-input-wrap--error' : ''}`}>
            <Lock size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="auth-input auth-input--password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                if (submitError) setSubmitError('');
              }}
              disabled={isSubmitting}
            />
            <button
              type="button"
              className="auth-toggle-pw"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              disabled={isSubmitting}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.password && <p className="auth-error">{fieldErrors.password}</p>}
        </div>

        <div className="auth-field">
          <label htmlFor="register-confirm-password" className="auth-label">
            Confirm Password
          </label>
          <div
            className={`auth-input-wrap ${fieldErrors.confirmPassword ? 'auth-input-wrap--error' : ''}`}
          >
            <Lock size={16} className="auth-input-icon" aria-hidden="true" />
            <input
              id="register-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="auth-input auth-input--password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
                if (submitError) setSubmitError('');
              }}
              disabled={isSubmitting}
            />
            <button
              type="button"
              className="auth-toggle-pw"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              disabled={isSubmitting}
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {fieldErrors.confirmPassword && (
            <p className="auth-error">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          className="auth-submit-btn"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 size={16} className="auth-spinner" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Create Account</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account?{' '}
        <button
          type="button"
          className="auth-switch-btn"
          onClick={onSwitchToLogin}
          disabled={isSubmitting}
        >
          Login
        </button>
      </p>
    </AuthShell>
  );
}
