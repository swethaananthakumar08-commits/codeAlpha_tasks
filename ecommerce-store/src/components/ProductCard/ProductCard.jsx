import React, { useState } from 'react';
import { StarIcon, CartIcon, CheckIcon, EyeIcon, HeartIcon } from '../common/Icons';
import { formatINR } from '../../utils/formatCurrency';
import './ProductCard.css';

export default function ProductCard({
  product,
  onAddToCart,
  onQuickView,
  isWishlisted = false,
  onToggleWishlist
}) {
  const [isAdded, setIsAdded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const handleAddToCart = (e) => {
    e.stopPropagation();
    onAddToCart(product);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 1600);
  };

  const discountPercent = product.originalPrice 
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) 
    : 0;

  // Render 5 stars based on rating
  const renderStars = () => {
    const stars = [];
    const fullStars = Math.floor(product.rating);
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <StarIcon 
          key={i} 
          size={14} 
          filled={i <= fullStars} 
          className="product-star-icon" 
        />
      );
    }
    return stars;
  };

  return (
    <article className="product-card" onClick={() => onQuickView(product)}>
      
      {/* Product Image Media Container */}
      <div className="product-media-wrapper">
        <img
          src={imageError ? 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80' : product.image}
          alt={product.name}
          className="product-image"
          loading="lazy"
          onError={() => setImageError(true)}
        />

        {/* Top Badges */}
        <div className="product-badges-row">
          {product.badge && (
            <span className="product-badge discount">{product.badge}</span>
          )}
          {discountPercent > 0 && !product.badge?.includes('%') && !product.badge?.includes('$') && (
            <span className="product-badge percent-off">-{discountPercent}%</span>
          )}
        </div>

        {/* Floating Actions on Hover */}
        <div className="product-floating-actions">
          <button 
            type="button" 
            className={`floating-btn wishlist-toggle ${isWishlisted ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            title={isWishlisted ? "Saved" : "Save to wishlist"}
          >
            <HeartIcon size={16} filled={isWishlisted} />
          </button>
          
          <button 
            type="button" 
            className="floating-btn quick-view-btn"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            aria-label="Quick View Details"
            title="Quick View"
          >
            <EyeIcon size={16} />
          </button>
        </div>
      </div>

      {/* Product Information Body */}
      <div className="product-body">
        
        <div className="product-category-row">
          <span className="product-category-tag">{product.categoryName}</span>
          <span className="product-stock-tag in-stock">In Stock</span>
        </div>

        <h3 className="product-title" title={product.name}>
          {product.name}
        </h3>

        {/* Rating Row */}
        <div className="product-rating-row" aria-label={`Rating: ${product.rating} out of 5 stars`}>
          <div className="stars-cluster">
            {renderStars()}
          </div>
          <span className="rating-score">{product.rating.toFixed(1)}</span>
          <span className="reviews-count">({product.reviewsCount.toLocaleString()})</span>
        </div>

        {/* Price Row */}
        <div className="product-price-row">
          <div className="price-stack">
            <span className="current-price">{formatINR(product.price)}</span>
            {product.originalPrice && (
              <span className="original-price">{formatINR(product.originalPrice)}</span>
            )}
          </div>
          {discountPercent > 0 && (
            <span className="savings-label">Save {discountPercent}%</span>
          )}
        </div>

        {/* Add to Cart CTA */}
        <button
          type="button"
          className={`add-to-cart-btn ${isAdded ? 'added' : ''}`}
          onClick={handleAddToCart}
          aria-label={`Add ${product.name} to cart`}
        >
          {isAdded ? (
            <>
              <CheckIcon size={18} />
              <span>Added to Cart!</span>
            </>
          ) : (
            <>
              <CartIcon size={18} />
              <span>Add to Cart</span>
            </>
          )}
        </button>

      </div>
    </article>
  );
}
