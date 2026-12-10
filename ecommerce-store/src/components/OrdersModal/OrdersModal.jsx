import React, { useState, useEffect } from 'react';
import { CloseIcon, TruckIcon } from '../common/Icons';
import { getUserOrders } from '../../services/api';
import { formatINR } from '../../utils/formatCurrency';
import './OrdersModal.css';

export default function OrdersModal({ isOpen, onClose, user, onRequireAuth, onOpenTrack }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !user) return;

    let isMounted = true;
    getUserOrders()
      .then((data) => {
        if (isMounted) {
          setOrders(data || []);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.message || 'Failed to load order history.');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, user]);

  if (!isOpen) return null;

  const loading = Boolean(user) && orders === null && !error;
  const ordersList = orders || [];

  return (
    <div className="orders-modal-backdrop" onClick={onClose}>
      <div 
        className="orders-modal-card" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true"
      >
        <button 
          type="button" 
          className="orders-close-btn" 
          onClick={onClose}
          aria-label="Close"
        >
          <CloseIcon size={20} />
        </button>

        <div className="orders-header">
          <div className="orders-icon-circle">
            <TruckIcon size={22} />
          </div>
          <div>
            <h2>Your Order History</h2>
            <p>
              {user ? `Orders placed by ${user.fullName} (${user.email})` : 'Please sign in to view your orders'}
            </p>
          </div>
        </div>

        {!user ? (
          <div className="orders-auth-prompt">
            <p>You need to be logged in to view your saved order history.</p>
            <button 
              type="button" 
              className="orders-signin-btn"
              onClick={() => {
                onClose();
                onRequireAuth();
              }}
            >
              Sign In to Your Account
            </button>
          </div>
        ) : loading ? (
          <div className="orders-loading">
            <div className="orders-spinner"></div>
            <span>Fetching your orders from database...</span>
          </div>
        ) : error ? (
          <div className="orders-error-banner">
            <span>{error}</span>
          </div>
        ) : ordersList.length === 0 ? (
          <div className="orders-empty-state">
            <div className="empty-package-icon">📦</div>
            <h3>No orders yet</h3>
            <p>You haven't placed any orders yet. Discover our premium picks and daily deals!</p>
            <button type="button" className="start-shopping-btn" onClick={onClose}>
              Explore NexaMart Catalog
            </button>
          </div>
        ) : (
          <div className="orders-list-scroll">
            {ordersList.map((order) => (
              <div key={order.id} className="order-history-card">
                <div className="order-card-header">
                  <div>
                    <span className="order-ref-badge">{order.orderNumber}</span>
                    <span className="order-date-text">
                      Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="order-header-actions">
                    <button 
                      type="button" 
                      className="order-track-btn"
                      onClick={() => {
                        onClose();
                        onOpenTrack?.(order.orderNumber);
                      }}
                    >
                      🚚 Track Order
                    </button>
                    <div className="order-status-pill processing">
                      <span className="status-dot"></span>
                      <span>{order.status || 'Order Placed'}</span>
                    </div>
                  </div>
                </div>

                <div className="order-items-table">
                  {order.items && order.items.map((item) => (
                    <div key={item.id} className="order-item-row">
                      <div className="order-item-media">
                        <img 
                          src={item.image || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=120&q=80'} 
                          alt={item.name} 
                        />
                      </div>
                      <div className="order-item-info">
                        <div className="order-item-name">{item.name}</div>
                        <div className="order-item-qty">Qty: {item.quantity} × {formatINR(item.price)}</div>
                      </div>
                      <div className="order-item-amount">
                        {formatINR(item.itemTotal)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="order-card-footer">
                  <div className="order-shipping-summary">
                    <span>Delivering to: <strong>{order.shippingAddress}, {order.city}, {order.state} - {order.pinCode || order.zipCode}</strong></span>
                  </div>
                  <div className="order-total-summary">
                    <span className="total-label">Total Amount:</span>
                    <span className="total-value">{formatINR(order.totalAmount)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
