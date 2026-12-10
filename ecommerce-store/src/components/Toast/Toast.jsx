import React, { useEffect } from 'react';
import { CheckIcon, CloseIcon } from '../common/Icons';
import './Toast.css';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className={`nexamart-toast ${toast.type || 'info'}`} role="alert">
      <div className="toast-icon-wrapper">
        <CheckIcon size={16} />
      </div>

      {toast.image && (
        <img src={toast.image} alt="" className="toast-thumbnail" />
      )}

      <div className="toast-text-box">
        <h5 className="toast-title">{toast.title || 'Cart Updated'}</h5>
        <p className="toast-message">{toast.message}</p>
      </div>

      <button 
        type="button" 
        className="toast-close-btn" 
        onClick={onClose}
        aria-label="Dismiss notification"
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
}
