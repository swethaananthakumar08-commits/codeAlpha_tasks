import React, { useState, useEffect, useCallback } from 'react';
import { CloseIcon, TruckIcon, CheckIcon, SearchIcon } from '../common/Icons';
import { trackOrder, getUserOrders } from '../../services/api';
import { formatINR } from '../../utils/formatCurrency';
import './OrderTrackingModal.css';

export default function OrderTrackingModal({
  isOpen,
  onClose,
  initialOrderId = null,
  user,
  onRequireAuth,
  onOpenOrders,
  onSelectOrder
}) {
  const [orderIdInput, setOrderIdInput] = useState(initialOrderId || '');
  const [trackingData, setTrackingData] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTrackingDetails = useCallback(async (idToSearch) => {
    const cleanId = String(idToSearch ?? orderIdInput).trim();
    if (!cleanId) return;

    setLoading(true);
    setError('');

    try {
      const data = await trackOrder(cleanId);
      setTrackingData(data);
      onSelectOrder?.(data?.order?.orderNumber || cleanId);
    } catch (err) {
      setError(err.message || `No order tracking record found for "${cleanId}".`);
      setTrackingData(null);
    } finally {
      setLoading(false);
    }
  }, [orderIdInput, onSelectOrder]);

  // Load tracking data whenever modal opens or initialOrderId / user changes
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;

    async function initializeTracking() {
      if (user) {
        setLoading(true);
        setError('');
        try {
          const orders = await getUserOrders();
          if (isCancelled) return;
          setRecentOrders(Array.isArray(orders) ? orders : []);

          const targetId = initialOrderId || (orders && orders.length > 0 ? orders[0].orderNumber : null);
          if (targetId) {
            setOrderIdInput(String(targetId));
            const data = await trackOrder(targetId);
            if (!isCancelled) {
              setTrackingData(data);
              setLoading(false);
            }
          } else {
            if (!isCancelled) {
              setTrackingData(null);
              setLoading(false);
            }
          }
        } catch (err) {
          if (isCancelled) return;
          if (initialOrderId) {
            setOrderIdInput(String(initialOrderId));
            try {
              const data = await trackOrder(initialOrderId);
              if (!isCancelled) {
                setTrackingData(data);
                setError('');
                setLoading(false);
              }
            } catch (trackErr) {
              if (!isCancelled) {
                setError(trackErr.message || `No tracking found for "${initialOrderId}".`);
                setTrackingData(null);
                setLoading(false);
              }
            }
          } else {
            setError(err.message || 'Unable to load your orders for tracking.');
            setTrackingData(null);
            setLoading(false);
          }
        }
      } else {
        setRecentOrders([]);
        if (initialOrderId) {
          setOrderIdInput(String(initialOrderId));
          setLoading(true);
          setError('');
          try {
            const data = await trackOrder(initialOrderId);
            if (!isCancelled) {
              setTrackingData(data);
              setLoading(false);
            }
          } catch (err) {
            if (!isCancelled) {
              setError(
                err.status === 401
                  ? 'Please sign in to view tracking details for your order.'
                  : err.message || `No tracking found for "${initialOrderId}".`
              );
              setTrackingData(null);
              setLoading(false);
            }
          }
        } else {
          setTrackingData(null);
          setError('Please sign in to view and track your orders.');
          setLoading(false);
        }
      }
    }

    initializeTracking();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, initialOrderId, user]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTrackingDetails(orderIdInput);
  };

  const handleSelectRecent = (ordNum) => {
    setOrderIdInput(ordNum);
    fetchTrackingDetails(ordNum);
  };

  if (!isOpen) return null;

  const order = trackingData?.order || null;
  const tracking = trackingData?.tracking || null;
  const stages = Array.isArray(tracking?.stages) ? tracking.stages : [];
  const items = Array.isArray(order?.items) ? order.items : [];
  const currentStatus = tracking?.currentStatus || order?.trackingStatus || order?.status || 'Order Placed';
  const estimatedDelivery = tracking?.estimatedDelivery || order?.estimatedDelivery || '3-5 Business Days';

  return (
    <div className="tracking-modal-backdrop" onClick={onClose}>
      <div 
        className="tracking-modal-dialog" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true"
        aria-label="Order Tracking"
      >
        <button 
          type="button" 
          className="tracking-close-btn" 
          onClick={onClose}
          aria-label="Close tracking"
        >
          <CloseIcon size={20} />
        </button>

        {/* Header */}
        <div className="tracking-header">
          <div className="tracking-header-icon-box">
            <TruckIcon size={24} />
          </div>
          <div>
            <h2>Track Your NexaMart Delivery</h2>
            <p>Live 5-stage shipment progress backed by SQLite order persistence</p>
          </div>
        </div>

        {/* Search Order Bar */}
        <form className="tracking-search-form" onSubmit={handleSearchSubmit}>
          <div className="tracking-search-wrapper">
            <SearchIcon size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="Enter Order Reference (e.g. NEXA-IN-123456)..." 
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              aria-label="Order Reference Number"
            />
            <button type="submit" className="tracking-search-btn" disabled={loading}>
              {loading ? 'Searching...' : 'Track'}
            </button>
          </div>
        </form>

        {/* Recent Orders Quick Select Pills */}
        {recentOrders.length > 0 && (
          <div className="recent-orders-pills">
            <span className="pills-label">Your Recent Orders:</span>
            <div className="pills-scroll">
              {recentOrders.slice(0, 4).map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  className={`order-pill ${orderIdInput === ord.orderNumber ? 'active' : ''}`}
                  onClick={() => handleSelectRecent(ord.orderNumber)}
                >
                  <span>{ord.orderNumber}</span>
                  <span className="pill-amount">({formatINR(ord.totalAmount)})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Content area */}
        {error && (
          <div className="tracking-error-card" role="alert">
            <p>{error}</p>
            {!user ? (
              <button 
                type="button" 
                className="tracking-login-btn"
                onClick={() => {
                  onClose();
                  onRequireAuth();
                }}
              >
                Sign In to View Your Orders
              </button>
            ) : (
              <div className="tracking-actions-bar" style={{ justifyContent: 'center', marginTop: '14px' }}>
                {onOpenOrders && (
                  <button
                    type="button"
                    className="tracking-secondary-btn"
                    onClick={() => {
                      onClose();
                      onOpenOrders();
                    }}
                  >
                    Back to Orders
                  </button>
                )}
                <button
                  type="button"
                  className="tracking-primary-btn"
                  onClick={onClose}
                >
                  Continue Shopping
                </button>
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="tracking-loading-state">
            <div className="tracking-spinner"></div>
            <p>Retrieving shipment timeline from database...</p>
          </div>
        )}

        {!loading && !error && !order && (
          <div className="tracking-loading-state">
            <p style={{ color: '#475569', marginBottom: '16px' }}>
              You have not placed any orders yet, or no order reference was selected.
            </p>
            <button
              type="button"
              className="tracking-primary-btn"
              onClick={onClose}
            >
              Continue Shopping
            </button>
          </div>
        )}

        {order && !loading && (
          <div className="tracking-details-scroll">
            
            {/* Order Overview Summary Card */}
            <div className="tracking-overview-card">
              <div className="overview-row-primary">
                <div>
                  <span className="overview-ref-label">Order Reference:</span>
                  <span className="overview-ref-val">{order.orderNumber}</span>
                </div>
                <div className="overview-status-pill">
                  <span className="status-ping"></span>
                  <span>{currentStatus}</span>
                </div>
              </div>

              <div className="overview-grid">
                <div className="overview-item">
                  <span className="overview-label">Order Placed Date:</span>
                  <span className="overview-value">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })
                      : 'Recently placed'}
                  </span>
                </div>

                <div className="overview-item">
                  <span className="overview-label">Payment Method:</span>
                  <span className="overview-value payment-tag">
                    {order.paymentMethod?.toUpperCase() === 'COD' 
                      ? '💵 Cash on Delivery' 
                      : order.paymentMethod?.toUpperCase() === 'UPI' 
                        ? '📱 UPI (Verified Demo)' 
                        : '💳 Credit / Debit Card'}
                  </span>
                </div>

                <div className="overview-item">
                  <span className="overview-label">Total Amount Paid:</span>
                  <span className="overview-value highlight-amount">
                    {formatINR(order.totalAmount)}
                  </span>
                </div>

                <div className="overview-item">
                  <span className="overview-label">Carrier & Tracking:</span>
                  <span className="overview-value">
                    {order.carrier || 'BlueDart Express Priority'}
                  </span>
                </div>
              </div>

              {/* Estimated Delivery Notice */}
              <div className="tracking-estimate-banner">
                <span className="estimate-clock">🕒</span>
                <div>
                  <strong>Estimated Delivery: {estimatedDelivery}</strong>
                  <span className="demo-disclaimer"> (Demo estimate for CodeAlpha project)</span>
                </div>
              </div>
            </div>

            {/* Visual 5-Stage Delivery Progress Timeline */}
            <div className="timeline-card">
              <h3 className="timeline-title">Delivery Progress Timeline</h3>
              
              <div className="tracking-timeline-flow">
                {stages.map((step, index) => {
                  const isCurrent = step.status === 'current';
                  const isCompleted = step.status === 'completed';
                  const isActiveOrDone = isCompleted || isCurrent;

                  return (
                    <div 
                      key={step.step || index} 
                      className={`timeline-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
                    >
                      <div className="timeline-marker-col">
                        <div className="timeline-marker">
                          {isCompleted ? (
                            <CheckIcon size={14} />
                          ) : (
                            <span className="marker-number">{step.step || index + 1}</span>
                          )}
                        </div>
                        {index < stages.length - 1 && (
                          <div className={`timeline-connector ${isActiveOrDone ? 'completed' : ''}`}></div>
                        )}
                      </div>

                      <div className="timeline-content-col">
                        <div className="step-header-line">
                          <h4 className="step-title">{step.title}</h4>
                          {step.timestamp && (
                            <span className="step-time">{step.timestamp}</span>
                          )}
                        </div>
                        <p className="step-desc">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Delivery Destination & Contact */}
            <div className="tracking-destination-card">
              <h4>Shipping Destination</h4>
              <p className="dest-address">
                <strong>{order.fullName || user?.fullName || 'Customer'}</strong>
                {order.phoneNumber ? ` • Phone: ${order.phoneNumber}` : ''}
                <br />
                {order.shippingAddress}, {order.city}, {order.state} - <strong>{order.pinCode || order.zipCode}</strong>
              </p>
            </div>

            {/* Items Included in this Package */}
            <div className="tracking-items-card">
              <h4>Items in this Delivery ({items.length})</h4>
              <div className="tracking-items-list">
                {items.map((item) => (
                  <div key={item.id} className="tracking-item-row">
                    <img 
                      src={item.image || 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=120&q=80'} 
                      alt={item.name} 
                      className="tracking-item-img"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=120&q=80';
                      }}
                    />
                    <div className="tracking-item-info">
                      <div className="tracking-item-name">{item.name}</div>
                      <div className="tracking-item-qty">
                        Quantity: {item.quantity} × {formatINR(item.price)}
                      </div>
                    </div>
                    <div className="tracking-item-price">
                      {formatINR(item.itemTotal ?? item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="tracking-actions-bar">
              {onOpenOrders && (
                <button 
                  type="button" 
                  className="tracking-secondary-btn"
                  onClick={() => {
                    onClose();
                    onOpenOrders();
                  }}
                >
                  Back to Orders
                </button>
              )}
              <button 
                type="button" 
                className="tracking-primary-btn" 
                onClick={onClose}
              >
                Continue Shopping
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
