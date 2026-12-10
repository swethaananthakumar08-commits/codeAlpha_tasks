import React from 'react';

/**
 * Prevents uncaught rendering exceptions in child views from crashing
 * the entire application into a white screen.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected display error occurred.'
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('NexaMart UI ErrorBoundary caught error:', error, errorInfo);
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onRecover) {
      this.props.onRecover();
    } else if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '50vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px',
          textAlign: 'center',
          fontFamily: 'inherit'
        }}>
          <div style={{ fontSize: '42px', marginBottom: '12px' }}>⚠️</div>
          <h2 style={{ margin: '0 0 8px', color: '#0f172a' }}>Something went wrong displaying this view</h2>
          <p style={{ margin: '0 0 20px', color: '#64748b', maxWidth: '460px' }}>
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            style={{
              background: '#4f46e5',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Return to NexaMart Storefront
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
