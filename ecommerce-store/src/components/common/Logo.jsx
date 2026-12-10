import React from 'react';
import './Logo.css';

export default function Logo({ size = 'medium', onClick }) {
  return (
    <div 
      className={`nexamart-logo-container size-${size}`} 
      onClick={onClick}
      role="banner"
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div className="nexamart-logo-mark" aria-hidden="true">
        <span className="logo-spark">N</span>
        <div className="logo-glow"></div>
      </div>
      <div className="nexamart-logo-text">
        <span className="logo-name">
          Nexa<span className="logo-accent">Mart</span>
        </span>
        <span className="logo-tagline">SMART SHOPPING</span>
      </div>
    </div>
  );
}
