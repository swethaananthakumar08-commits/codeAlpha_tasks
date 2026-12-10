import React, { useState, useEffect } from 'react';
import { StarIcon, CartIcon, CheckIcon, EyeIcon, HeartIcon } from '../common/Icons';
import { formatINR } from '../../utils/formatCurrency';
import './TodaysDeals.css';

export default function TodaysDeals({
  deals,
  loading = false,
  onAddToCart,
  onQuickView,
  wishlist = [],
  onToggleWishlist
}) {
  const [addedIds, setAddedIds] = useState({});
  const [timeLeft, setTimeLeft] = useState({ hours: 8, minutes: 24, seconds: 16 });

  // Live countdown timer for deal urgency
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 12, minutes: 0, seconds: 0 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleAdd = (e, product) => {
    e.stopPropagation();
    onAddToCart(product);
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1500);
  };

  const dealProducts = deals && deals.length > 0 ? deals.slice(0, 8) : [];

  return (
    <section className="nexamart-deals-section" id="todays-deals-section" aria-label="Today's Deals">
      <div className="deals-container">
        {/* Deals Section Header */}
        <div className="deals-header-row">
          <div className="deals-title-group">
            <div className="deals-pill-badge">
              <span className="flame-icon">🔥</span>
              <span>LIGHTNING DEALS</span>
            </div>
            <h2 className="deals-heading">Today's Best Festive Deals</h2>
            <p className="deals-subtext">
              Verified SQLite catalogue deals with maximum savings across all departments
            </p>
          </div>

          {/* Deal Countdown Timer */}
          <div className="deals-countdown-box">
            <span className="countdown-label">Deals End In:</span>
            <div className="countdown-timer">
              <span className="time-block">{String(timeLeft.hours).padStart(2, '0')}h</span>
              <span className="time-colon">:</span>
              <span className="time-block">{String(timeLeft.minutes).padStart(2, '0')}m</span>
              <span className="time-colon">:</span>
              <span className="time-block">{String(timeLeft.seconds).padStart(2, '0')}s</span>
            </div>
          </div>
        </div>

        {/* Deals Cards Grid */}
        {loading ? (
          <div className="deals-loading-grid">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="deal-card-skeleton">
                <div className="skeleton-media"></div>
                <div className="skeleton-line full"></div>
                <div className="skeleton-line half"></div>
              </div>
            ))}
          </div>
        ) : dealProducts.length > 0 ? (
          <div className="deals-grid">
            {dealProducts.map((product) => {
              const isWishlisted = wishlist.some((item) => item.id === product.id);
              const isAdded = Boolean(addedIds[product.id]);
              const discountPct = product.discountPercent || (product.originalPrice 
                ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                : 0);

              return (
                <div 
                  key={product.id} 
                  className="deal-card"
                  onClick={() => onQuickView(product)}
                >
                  {/* Media Wrapper */}
                  <div className="deal-media-wrapper">
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      className="deal-image" 
                      loading="lazy"
                      onError={(e) => {
                        e.target.src = 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80';
                      }}
                    />

                    {/* Floating Deal Badge */}
                    <div className="deal-badge-tag">
                      {product.badge || (discountPct > 0 ? `${discountPct}% OFF` : 'Special Deal')}
                    </div>

                    {discountPct > 0 && (
                      <div className="deal-discount-ribbon">
                        -{discountPct}%
                      </div>
                    )}

                    {/* Floating Actions */}
                    <div className="deal-floating-actions">
                      <button 
                        type="button" 
                        className={`deal-icon-btn ${isWishlisted ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(product);
                        }}
                        title={isWishlisted ? "Saved in Wishlist" : "Save to Wishlist"}
                        aria-label="Wishlist"
                      >
                        <HeartIcon size={16} filled={isWishlisted} />
                      </button>
                      <button 
                        type="button" 
                        className="deal-icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickView(product);
                        }}
                        title="Quick View Details"
                        aria-label="Quick View"
                      >
                        <EyeIcon size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Body Info */}
                  <div className="deal-body">
                    <span className="deal-cat-name">{product.categoryName}</span>
                    <h3 className="deal-name" title={product.name}>
                      {product.name}
                    </h3>

                    {/* Rating */}
                    <div className="deal-rating-row">
                      <div className="deal-stars">
                        {[1, 2, 3, 4, 5].map((i) => (
                          <StarIcon 
                            key={i} 
                            size={13} 
                            filled={i <= Math.floor(product.rating)} 
                          />
                        ))}
                      </div>
                      <span className="deal-rating-score">{product.rating.toFixed(1)}</span>
                      <span className="deal-reviews-count">({product.reviewsCount.toLocaleString()})</span>
                    </div>

                    {/* Pricing in INR */}
                    <div className="deal-price-row">
                      <div className="deal-price-stack">
                        <span className="deal-current-price">{formatINR(product.price)}</span>
                        {product.originalPrice && (
                          <span className="deal-original-price">{formatINR(product.originalPrice)}</span>
                        )}
                      </div>
                      {discountPct > 0 && (
                        <span className="deal-save-badge">Save {discountPct}%</span>
                      )}
                    </div>

                    {/* Add to Cart CTA */}
                    <button 
                      type="button" 
                      className={`deal-add-cart-btn ${isAdded ? 'added' : ''}`}
                      onClick={(e) => handleAdd(e, product)}
                      aria-label={`Add ${product.name} to Cart`}
                    >
                      {isAdded ? (
                        <>
                          <CheckIcon size={16} />
                          <span>Added to Cart!</span>
                        </>
                      ) : (
                        <>
                          <CartIcon size={16} />
                          <span>Grab Deal</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="deals-empty-box">
            <p>No active lightning deals at this moment. Please check back shortly!</p>
          </div>
        )}
      </div>
    </section>
  );
}
