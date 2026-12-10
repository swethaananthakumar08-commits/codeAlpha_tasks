import React, { useState } from 'react';
import { CloseIcon, CheckIcon, ShieldIcon, TruckIcon } from '../common/Icons';
import { createOrder } from '../../services/api';
import { formatINR } from '../../utils/formatCurrency';
import './CheckoutModal.css';

export default function CheckoutModal({
  isOpen,
  onClose,
  checkoutData,
  onOrderComplete,
  user,
  onRequireAuth,
  onOpenTrack
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [error, setError] = useState('');
  const [formData, setFormData] = useState(() => ({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: '9876543210',
    address: 'Flat 402, Lotus Residency, MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    zip: '560001',
    paymentMethod: 'upi',
    upiId: 'aarav@okaxis',
    cardNumber: '4242 •••• •••• 1234'
  }));

  const effectiveFullName = formData.fullName || user?.fullName || 'Aarav Sharma';
  const effectiveEmail = formData.email || user?.email || 'aarav.sharma@example.com';

  if (!isOpen || !checkoutData) return null;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('Please sign in to place and save your order to your account.');
      return;
    }

    // Client validation for PIN code and 10-digit mobile
    const cleanPin = (formData.zip || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      setError('Please enter a valid 6-digit Indian PIN code (e.g. 560001 or 400001).');
      return;
    }

    const cleanPhone = (formData.phone || '').trim();
    if (!/^(?:\+91|0)?[6-9]\d{9}$/.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number (e.g. 9876543210).');
      return;
    }

    setIsProcessing(true);

    try {
      const orderPayload = {
        items: checkoutData.items.map((it) => ({
          id: it.id,
          name: it.name,
          price: it.price,
          quantity: it.quantity,
          image: it.image
        })),
        subtotal: checkoutData.subtotal,
        discountAmount: checkoutData.discountAmount || 0,
        shippingFee: checkoutData.shippingFee || 0,
        taxAmount: checkoutData.estimatedTax || 0,
        totalAmount: checkoutData.grandTotal,
        fullName: effectiveFullName,
        email: effectiveEmail,
        phoneNumber: cleanPhone,
        shippingAddress: formData.address,
        city: formData.city,
        state: formData.state,
        zipCode: cleanPin,
        paymentMethod: formData.paymentMethod
      };

      const placedOrder = await createOrder(orderPayload);
      setOrderId(placedOrder.orderNumber);
      setEstimatedDelivery(placedOrder.estimatedDelivery || '3-5 Business Days');
      setIsProcessing(false);
      setOrderConfirmed(true);
      onOrderComplete();
    } catch (err) {
      setIsProcessing(false);
      setError(err.message || 'Failed to process order. Please try again.');
    }
  };

  const handleModalClose = () => {
    setOrderConfirmed(false);
    setError('');
    onClose();
  };

  return (
    <div className="checkout-modal-backdrop" onClick={handleModalClose}>
      <div 
        className="checkout-modal-dialog" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true"
      >
        <button 
          type="button" 
          className="checkout-close-btn" 
          onClick={handleModalClose}
          aria-label="Close checkout"
        >
          <CloseIcon size={20} />
        </button>

        {!orderConfirmed ? (
          <div className="checkout-content">
            <div className="checkout-header">
              <div className="checkout-logo-mark">₹</div>
              <div>
                <h2>Secure Indian Checkout</h2>
                <p>Complete your order with verified SQLite server-side pricing & stock decrement</p>
              </div>
            </div>

            {!user && (
              <div className="checkout-auth-banner">
                <div>
                  <strong>Not signed in?</strong> Sign in with demo user <em>aarav.sharma@example.com</em> to persist this order.
                </div>
                <button 
                  type="button" 
                  className="checkout-login-trigger-btn"
                  onClick={onRequireAuth}
                >
                  Sign In / Register
                </button>
              </div>
            )}

            {error && (
              <div className="checkout-error-banner" role="alert">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className="checkout-grid">
              
              {/* Left Column: Shipping & Payment details */}
              <div className="checkout-form-col">
                <div className="checkout-section-box">
                  <h3>1. Indian Delivery Address</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Full Name</label>
                      <input 
                        type="text" 
                        value={effectiveFullName} 
                        onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                        placeholder="e.g. Aarav Sharma"
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        value={effectiveEmail} 
                        onChange={(e) => setFormData({...formData, email: e.target.value})}
                        placeholder="e.g. aarav.sharma@example.com"
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>10-Digit Mobile Number (+91)</label>
                      <input 
                        type="tel" 
                        value={formData.phone} 
                        onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        placeholder="e.g. 9876543210"
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label>6-Digit PIN Code</label>
                      <input 
                        type="text" 
                        value={formData.zip} 
                        onChange={(e) => setFormData({...formData, zip: e.target.value})}
                        placeholder="e.g. 560001 or 400001"
                        maxLength={6}
                        required 
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Street Address / Flat / Society</label>
                    <input 
                      type="text" 
                      value={formData.address} 
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                      placeholder="e.g. Flat 402, Lotus Residency, MG Road"
                      required 
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>City</label>
                      <input 
                        type="text" 
                        value={formData.city} 
                        onChange={(e) => setFormData({...formData, city: e.target.value})}
                        placeholder="e.g. Bengaluru, Mumbai, Delhi"
                        required 
                      />
                    </div>
                    <div className="form-group">
                      <label>State</label>
                      <input 
                        type="text" 
                        value={formData.state} 
                        onChange={(e) => setFormData({...formData, state: e.target.value})}
                        placeholder="e.g. Karnataka, Maharashtra"
                        required 
                      />
                    </div>
                  </div>
                </div>

                <div className="checkout-section-box">
                  <h3>2. Payment Method (Demo Simulation)</h3>
                  <div className="simulated-payment-disclaimer">
                    <ShieldIcon size={14} />
                    <span>Demo Mode: Payment options are simulated for CodeAlpha evaluation. No real cards or UPI accounts are charged.</span>
                  </div>

                  <div className="payment-options-row">
                    <button 
                      type="button" 
                      className={`payment-option ${formData.paymentMethod === 'upi' ? 'active' : ''}`}
                      onClick={() => setFormData({...formData, paymentMethod: 'upi'})}
                    >
                      ⚡ UPI (GPay / PhonePe / Paytm)
                    </button>
                    <button 
                      type="button" 
                      className={`payment-option ${formData.paymentMethod === 'card' ? 'active' : ''}`}
                      onClick={() => setFormData({...formData, paymentMethod: 'card'})}
                    >
                      💳 Credit / Debit / RuPay
                    </button>
                    <button 
                      type="button" 
                      className={`payment-option ${formData.paymentMethod === 'cod' ? 'active' : ''}`}
                      onClick={() => setFormData({...formData, paymentMethod: 'cod'})}
                    >
                      💵 Cash on Delivery (COD)
                    </button>
                  </div>

                  {formData.paymentMethod === 'upi' && (
                    <div className="form-group payment-detail-box">
                      <label>Simulated Virtual Payment Address (VPA / UPI ID)</label>
                      <input 
                        type="text" 
                        value={formData.upiId} 
                        onChange={(e) => setFormData({...formData, upiId: e.target.value})}
                        placeholder="e.g. aarav@okaxis or username@paytm"
                      />
                      <span className="field-hint">Instant demo verification via simulated UPI gateway</span>
                    </div>
                  )}

                  {formData.paymentMethod === 'card' && (
                    <div className="form-row payment-detail-box">
                      <div className="form-group" style={{ flex: 2 }}>
                        <label>Card Number (Demo RuPay / Visa)</label>
                        <input type="text" value={formData.cardNumber} readOnly />
                      </div>
                      <div className="form-group">
                        <label>Expiry Date</label>
                        <input type="text" value="08/29" readOnly />
                      </div>
                    </div>
                  )}

                  {formData.paymentMethod === 'cod' && (
                    <div className="cod-info-box">
                      <p>✓ Pay with cash or UPI at the doorstep when BlueDart delivers your package.</p>
                    </div>
                  )}
                </div>

              </div>

              {/* Right Column: Order Summary */}
              <div className="checkout-summary-col">
                <div className="summary-card">
                  <h3>Order Summary</h3>
                  <div className="summary-items-scroll">
                    {checkoutData.items.map((item) => (
                      <div key={item.id} className="summary-item-line">
                        <span className="summary-item-name">
                          {item.quantity}× {item.name}
                        </span>
                        <span className="summary-item-price">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="summary-pricing-list">
                    <div className="pricing-row">
                      <span>Subtotal</span>
                      <span>{formatINR(checkoutData.subtotal)}</span>
                    </div>
                    {checkoutData.discountAmount > 0 && (
                      <div className="pricing-row discount">
                        <span>Festive Discount</span>
                        <span>-{formatINR(checkoutData.discountAmount)}</span>
                      </div>
                    )}
                    <div className="pricing-row">
                      <span>Shipping</span>
                      <span>{checkoutData.shippingFee === 0 ? 'FREE' : formatINR(checkoutData.shippingFee)}</span>
                    </div>
                    <div className="pricing-row">
                      <span>GST (18%)</span>
                      <span>{formatINR(checkoutData.estimatedTax)}</span>
                    </div>
                    <div className="pricing-divider"></div>
                    <div className="pricing-row grand-total">
                      <span>Total Amount</span>
                      <span>{formatINR(checkoutData.grandTotal)}</span>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="place-order-btn"
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <span className="btn-spinner">Saving Order to SQLite...</span>
                    ) : (
                      <span>Place Order ({formatINR(checkoutData.grandTotal)})</span>
                    )}
                  </button>

                  <div className="checkout-safe-badge">
                    <ShieldIcon size={16} />
                    <span>Real SQLite transaction: Pricing & stock validated on server</span>
                  </div>

                </div>
              </div>

            </form>
          </div>
        ) : (
          /* Order Confirmation View */
          <div className="order-success-view">
            <div className="success-icon-badge">
              <CheckIcon size={36} />
            </div>
            <h2>Order Placed Successfully!</h2>
            <p className="order-id-label">Persisted Order Reference: <strong>{orderId}</strong></p>
            <p className="order-instructions">
              Your order has been recorded into the SQLite database. A confirmation has been registered for <strong>{effectiveEmail}</strong>.
            </p>

            <div className="delivery-estimate-card">
              <TruckIcon size={24} className="estimate-truck" />
              <div>
                <h4>Estimated Delivery</h4>
                <p>Arriving by <strong>{estimatedDelivery || '3-5 Business Days'}</strong> via BlueDart Express (Demo Estimate)</p>
              </div>
            </div>

            <div className="order-success-actions">
              <button 
                type="button" 
                className="track-now-success-btn"
                onClick={() => {
                  handleModalClose();
                  onOpenTrack?.(orderId);
                }}
              >
                🚚 Track This Delivery
              </button>
              <button 
                type="button" 
                className="continue-after-order-btn" 
                onClick={handleModalClose}
              >
                Back to NexaMart Marketplace
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
