import React, { useState } from 'react';
import { 
  CloseIcon, 
  StarIcon, 
  CartIcon, 
  CheckIcon, 
  PlusIcon, 
  MinusIcon, 
  TruckIcon, 
  ShieldIcon 
} from '../common/Icons';
import { formatINR } from '../../utils/formatCurrency';
import './ProductModal.css';

export default function ProductModal({ product, isOpen, onClose, onAddToCart }) {
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  if (!isOpen || !product) return null;

  const handleAdd = () => {
    onAddToCart(product, quantity);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 1200);
  };

  const discountPercent = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) 
    : 0;

  return (
    <div className="product-modal-backdrop" onClick={onClose}>
      <div 
        className="product-modal-dialog" 
        onClick={(e) => e.stopPropagation()} 
        role="dialog" 
        aria-modal="true"
      >
        <button 
          type="button" 
          className="modal-close-btn" 
          onClick={onClose}
          aria-label="Close modal"
        >
          <CloseIcon size={20} />
        </button>

        <div className="product-modal-grid">
          {/* Left Media */}
          <div className="modal-media-col">
            <div className="modal-image-wrapper">
              <img 
                src={product.image} 
                alt={product.name} 
                onError={(e) => {
                  e.target.src = 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80';
                }}
              />
              {product.badge && (
                <span className="modal-badge">{product.badge}</span>
              )}
            </div>
          </div>

          {/* Right Product Info */}
          <div className="modal-info-col">
            <span className="modal-category">{product.categoryName}</span>
            <h2 className="modal-title">{product.name}</h2>

            <div className="modal-rating-row">
              <div className="modal-stars">
                {[1, 2, 3, 4, 5].map((i) => (
                  <StarIcon 
                    key={i} 
                    size={16} 
                    filled={i <= Math.floor(product.rating)} 
                  />
                ))}
              </div>
              <span className="modal-rating-val">{product.rating.toFixed(1)}</span>
              <span className="modal-reviews-count">({product.reviewsCount.toLocaleString()} Verified Reviews)</span>
            </div>

            <div className="modal-price-box">
              <span className="modal-price">{formatINR(product.price)}</span>
              {product.originalPrice && (
                <span className="modal-original-price">{formatINR(product.originalPrice)}</span>
              )}
              {discountPercent > 0 && (
                <span className="modal-discount-pill">Save {discountPercent}%</span>
              )}
            </div>

            <p className="modal-description">{product.description}</p>

            {product.features && product.features.length > 0 && (
              <div className="modal-features-section">
                <h4>Key Highlights:</h4>
                <ul className="modal-features-list">
                  {product.features.map((feat, idx) => (
                    <li key={idx}>
                      <CheckIcon size={14} className="feature-check" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quantity Selector and Add to Cart */}
            <div className="modal-actions-area">
              <div className="modal-qty-control">
                <button 
                  type="button" 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  <MinusIcon size={14} />
                </button>
                <span className="qty-number">{quantity}</span>
                <button 
                  type="button" 
                  onClick={() => setQuantity(quantity + 1)}
                  aria-label="Increase quantity"
                >
                  <PlusIcon size={14} />
                </button>
              </div>

              <button 
                type="button" 
                className={`modal-add-btn ${isAdded ? 'added' : ''}`}
                onClick={handleAdd}
              >
                {isAdded ? (
                  <>
                    <CheckIcon size={18} />
                    <span>Added {quantity} to Cart!</span>
                  </>
                ) : (
                  <>
                    <CartIcon size={18} />
                    <span>Add {quantity > 1 ? `(${quantity}) ` : ''}to Cart • {formatINR(product.price * quantity)}</span>
                  </>
                )}
              </button>
            </div>

            {/* Guarantee Row */}
            <div className="modal-trust-row">
              <div className="trust-pill">
                <TruckIcon size={16} />
                <span>Fast Express Delivery Available</span>
              </div>
              <div className="trust-pill">
                <ShieldIcon size={16} />
                <span>30-Day Money Back Guarantee</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
