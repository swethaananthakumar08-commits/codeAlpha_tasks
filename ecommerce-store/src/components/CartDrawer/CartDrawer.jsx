import React, { useState } from 'react';
import { 
  CloseIcon, 
  TrashIcon, 
  PlusIcon, 
  MinusIcon, 
  CartIcon, 
  ArrowRightIcon, 
  CheckIcon,
  TruckIcon
} from '../common/Icons';
import { formatINR } from '../../utils/formatCurrency';
import './CartDrawer.css';

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
  discountPercent = 0,
  onApplyCoupon
}) {
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  if (!isOpen) return null;

  // Calculate pricing
  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const totalItemCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  // Free shipping threshold (₹999)
  const freeShippingThreshold = 999.00;
  const isFreeShipping = subtotal >= freeShippingThreshold || subtotal === 0;
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const shippingProgress = Math.min(100, (subtotal / freeShippingThreshold) * 100);
  const shippingFee = subtotal === 0 ? 0 : (isFreeShipping ? 0 : 99.00);

  // Discount
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const estimatedTax = Math.round(taxableAmount * 0.18);
  const grandTotal = taxableAmount + shippingFee + estimatedTax;

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase();
    if (!cleanCode) return;

    if (cleanCode === 'FESTIVE20' || cleanCode === 'NEXA20') {
      onApplyCoupon(20);
      setCouponSuccess(`Coupon ${cleanCode} applied! 20% discount granted.`);
      setCouponError('');
    } else if (cleanCode === 'FESTIVE25') {
      onApplyCoupon(25);
      setCouponSuccess('Coupon FESTIVE25 applied! 25% discount granted.');
      setCouponError('');
    } else {
      setCouponError('Invalid coupon. Try FESTIVE20 for 20% off.');
      setCouponSuccess('');
    }
  };

  return (
    <div className="cart-drawer-backdrop" onClick={onClose}>
      <aside 
        className="cart-drawer-panel" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true" 
        aria-label="Shopping Cart"
      >
        
        {/* Drawer Header */}
        <div className="cart-drawer-header">
          <div className="cart-header-title">
            <CartIcon size={22} className="cart-header-icon" />
            <h2>Your Shopping Cart</h2>
            <span className="cart-header-count">({totalItemCount})</span>
          </div>

          <button 
            type="button" 
            className="cart-close-btn" 
            onClick={onClose}
            aria-label="Close cart"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        {/* Free Shipping Progress Indicator */}
        <div className="shipping-progress-banner">
          <div className="shipping-message">
            <TruckIcon size={18} className="truck-icon" />
            {isFreeShipping && subtotal > 0 ? (
              <span>🎉 You have qualified for <strong>FREE Express Shipping</strong>!</span>
            ) : subtotal > 0 ? (
              <span>Add <strong>{formatINR(amountToFreeShipping)}</strong> more for <strong>FREE Shipping</strong></span>
            ) : (
              <span>Free express shipping on all orders over ₹999</span>
            )}
          </div>
          <div className="progress-bar-track">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${shippingProgress}%` }}
            ></div>
          </div>
        </div>

        {/* Cart Items List */}
        <div className="cart-items-container">
          {cartItems.length > 0 ? (
            <div className="cart-items-list">
              {cartItems.map((item) => (
                <div key={item.id} className="cart-item-row">
                  
                  <div className="cart-item-image-box">
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=300&q=80';
                      }}
                    />
                  </div>

                  <div className="cart-item-details">
                    <div className="cart-item-top">
                      <span className="cart-item-category">{item.categoryName}</span>
                      <button 
                        type="button" 
                        className="cart-item-remove-btn" 
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.name} from cart`}
                        title="Remove item"
                      >
                        <TrashIcon size={16} />
                      </button>
                    </div>

                    <h4 className="cart-item-name">{item.name}</h4>

                    <div className="cart-item-bottom">
                      <div className="cart-quantity-selector">
                        <button 
                          type="button" 
                          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <MinusIcon size={12} />
                        </button>
                        <span className="quantity-value">{item.quantity}</span>
                        <button 
                          type="button" 
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <PlusIcon size={12} />
                        </button>
                      </div>

                      <div className="cart-item-pricing">
                        <span className="cart-item-total">{formatINR(item.price * item.quantity)}</span>
                        {item.quantity > 1 && (
                          <span className="cart-item-unit">({formatINR(item.price)} each)</span>
                        )}
                      </div>
                    </div>

                  </div>

                </div>
              ))}

              <div className="clear-cart-row">
                <button 
                  type="button" 
                  className="clear-cart-btn" 
                  onClick={onClearCart}
                >
                  <TrashIcon size={14} />
                  <span>Clear Entire Cart</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="cart-empty-state">
              <div className="empty-cart-graphic">🛒</div>
              <h3>Your cart is empty</h3>
              <p>Looks like you haven't added anything yet. Discover our premium picks and daily deals!</p>
              <button 
                type="button" 
                className="cart-start-shopping-btn"
                onClick={onClose}
              >
                Start Shopping Now
              </button>
            </div>
          )}
        </div>

        {/* Drawer Footer with Calculations and Checkout */}
        {cartItems.length > 0 && (
          <div className="cart-drawer-footer">
            
            {/* Promo Code Input */}
            <form className="cart-coupon-form" onSubmit={handleApplyCoupon}>
              <div className="coupon-input-group">
                <input
                  type="text"
                  placeholder="Promo code (try NEXA20)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  aria-label="Promo or discount code"
                />
                <button type="submit" className="coupon-apply-btn">Apply</button>
              </div>
              {couponSuccess && <p className="coupon-message success">{couponSuccess}</p>}
              {couponError && <p className="coupon-message error">{couponError}</p>}
            </form>

            {/* Price Calculations */}
            <div className="order-summary-breakdown">
              <div className="summary-line">
                <span>Subtotal ({totalItemCount} {totalItemCount === 1 ? 'item' : 'items'})</span>
                <span className="summary-val">{formatINR(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="summary-line discount-line">
                  <span>Festive Discount ({discountPercent}%)</span>
                  <span className="summary-val">-{formatINR(discountAmount)}</span>
                </div>
              )}

              <div className="summary-line">
                <span>Estimated Shipping</span>
                <span className="summary-val">
                  {shippingFee === 0 ? <strong className="free-text">FREE</strong> : formatINR(shippingFee)}
                </span>
              </div>

              <div className="summary-line">
                <span>GST Tax (18%)</span>
                <span className="summary-val">{formatINR(estimatedTax)}</span>
              </div>

              <div className="summary-divider"></div>

              <div className="summary-line total-line">
                <span>Order Total</span>
                <span className="total-val">{formatINR(grandTotal)}</span>
              </div>
            </div>

            {/* Checkout Action */}
            <button 
              type="button" 
              className="proceed-checkout-btn"
              onClick={() => onProceedToCheckout({
                items: cartItems,
                subtotal,
                discountAmount,
                shippingFee,
                estimatedTax,
                grandTotal
              })}
            >
              <span>Proceed to Checkout</span>
              <ArrowRightIcon size={18} />
            </button>

            <div className="guaranteed-safe-text">
              <CheckIcon size={14} className="safe-check" />
              <span>Safe & 256-Bit SSL Encrypted Checkout</span>
            </div>

          </div>
        )}

      </aside>
    </div>
  );
}
