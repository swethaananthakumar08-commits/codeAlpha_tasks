import React, { useState, useEffect } from 'react';
import { ArrowRightIcon, TruckIcon, ShieldIcon, RefreshIcon, HeadphonesIcon } from '../common/Icons';
import './HeroBanner.css';

const HERO_SLIDES = [
  {
    id: 1,
    tag: 'GREAT INDIAN FESTIVE SALE • UP TO 50% OFF',
    title: 'Next-Gen Smart Living & Premium Tech',
    subtitle: 'Upgrade your daily routine with noise-cancelling audio, 4K home entertainment, and ultra-durable smart wearables with pan-India delivery.',
    ctaText: 'Shop Electronics',
    categoryTarget: 'electronics',
    promoCode: 'FESTIVE20',
    bgGradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #0f172a 100%)',
    accentColor: '#818cf8',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    highlightBadge: 'Special 50% OFF'
  },
  {
    id: 2,
    tag: 'FESTIVE ETHNIC & MODERN ARRIVALS',
    title: 'Elevate Your Wardrobe with Handcrafted Elegance',
    subtitle: 'From pure Banarasi silk sarees and Khadi linen shirts to artisan leather wallets and lightweight sneakers.',
    ctaText: 'Explore Fashion',
    categoryTarget: 'fashion',
    promoCode: 'FESTIVE20',
    bgGradient: 'linear-gradient(135deg, #3b0764 0%, #4c1d95 40%, #1e1b4b 100%)',
    accentColor: '#c084fc',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=800&q=80',
    highlightBadge: 'Festive Pick'
  },
  {
    id: 3,
    tag: 'MODERN INDIAN KITCHEN & HOME',
    title: 'Transform Everyday Cooking into Culinary Art',
    subtitle: 'Tri-ply stainless steel cookware, smart 15-bar espresso makers, and HEPA air purifiers for healthy Indian homes.',
    ctaText: 'Discover Home & Kitchen',
    categoryTarget: 'home-kitchen',
    promoCode: 'FESTIVE20',
    bgGradient: 'linear-gradient(135deg, #134e4a 0%, #065f46 40%, #0f172a 100%)',
    accentColor: '#34d399',
    image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
    highlightBadge: 'Chef Approved'
  }
];

export default function HeroBanner({ onSelectCategory }) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const slide = HERO_SLIDES[currentSlideIndex];

  const handleCtaClick = (catTarget) => {
    onSelectCategory(catTarget);
    const elem = document.getElementById('products-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="nexamart-hero-section">
      <div className="hero-banner-wrapper" style={{ background: slide.bgGradient }}>
        
        {/* Subtle grid pattern background */}
        <div className="hero-grid-pattern"></div>

        <div className="hero-content-container">
          
          {/* Left Column: Text & Actions */}
          <div className="hero-text-col">
            <div className="hero-tag-pill">
              <span className="pulse-dot"></span>
              <span>{slide.tag}</span>
            </div>

            <h1 className="hero-headline">{slide.title}</h1>
            <p className="hero-description">{slide.subtitle}</p>

            <div className="hero-action-row">
              <button 
                type="button" 
                className="hero-primary-cta"
                onClick={() => handleCtaClick(slide.categoryTarget)}
              >
                <span>{slide.ctaText}</span>
                <ArrowRightIcon size={18} />
              </button>

              <button 
                type="button" 
                className="hero-secondary-cta"
                onClick={() => handleCtaClick('all')}
              >
                View All Deals
              </button>
            </div>

            {/* Promo Code Box */}
            <div className="hero-promo-badge">
              <span className="promo-label">Use Coupon Code:</span>
              <span className="promo-key">{slide.promoCode}</span>
              <span className="promo-disc">for 20% Instant Discount</span>
            </div>
          </div>

          {/* Right Column: Hero Visual Feature */}
          <div className="hero-visual-col">
            <div className="hero-image-card">
              <img 
                src={slide.image} 
                alt={slide.title} 
                className="hero-main-img" 
                loading="eager"
              />
              <div className="floating-badge top-right">
                <span className="floating-badge-icon">⚡</span>
                <div>
                  <div className="badge-sub">Limited Offer</div>
                  <div className="badge-main">{slide.highlightBadge}</div>
                </div>
              </div>

              <div className="floating-badge bottom-left">
                <span className="floating-badge-icon">⭐</span>
                <div>
                  <div className="badge-sub">Customer Rating</div>
                  <div className="badge-main">4.9 / 5.0 (2,400+ Reviews)</div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Slide Indicators / Navigation dots */}
        <div className="hero-slide-dots">
          {HERO_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`slide-dot ${idx === currentSlideIndex ? 'active' : ''}`}
              onClick={() => setCurrentSlideIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>

      </div>

      {/* Trust Badges Strip */}
      <div className="trust-badges-bar">
        <div className="trust-badges-container">
          <div className="trust-badge-item">
            <div className="trust-icon-box">
              <TruckIcon size={22} />
            </div>
            <div className="trust-text">
              <h4>Free Express Delivery</h4>
              <p>On all qualifying orders over ₹999</p>
            </div>
          </div>

          <div className="trust-badge-item">
            <div className="trust-icon-box">
              <ShieldIcon size={22} />
            </div>
            <div className="trust-text">
              <h4>100% Secure Checkout</h4>
              <p>256-bit SSL encrypted protection</p>
            </div>
          </div>

          <div className="trust-badge-item">
            <div className="trust-icon-box">
              <RefreshIcon size={22} />
            </div>
            <div className="trust-text">
              <h4>30-Day Easy Returns</h4>
              <p>Hassle-free money-back guarantee</p>
            </div>
          </div>

          <div className="trust-badge-item">
            <div className="trust-icon-box">
              <HeadphonesIcon size={22} />
            </div>
            <div className="trust-text">
              <h4>24/7 Dedicated Support</h4>
              <p>Instant expert assistance anytime</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
