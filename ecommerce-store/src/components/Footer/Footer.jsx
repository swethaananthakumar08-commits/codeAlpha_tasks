import React, { useState } from 'react';
import Logo from '../common/Logo';
import { ArrowRightIcon, CheckIcon } from '../common/Icons';
import './Footer.css';

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer({ onSelectCategory, onResetHome, onOpenTrack }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
    }
  };

  const handleCategoryClick = (catId) => {
    onSelectCategory(catId);
    const elem = document.getElementById('products-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="nexamart-footer" aria-label="Footer">
      
      {/* Newsletter Signup Row */}
      <div className="footer-newsletter-banner">
        <div className="newsletter-container">
          <div className="newsletter-text">
            <h3>Subscribe to NexaClub & Save 15%</h3>
            <p>Receive exclusive member-only discounts, new arrivals, and seasonal gift guides straight to your inbox.</p>
          </div>

          <form className="newsletter-form" onSubmit={handleSubscribe}>
            {subscribed ? (
              <div className="newsletter-success">
                <CheckIcon size={18} />
                <span>Thank you! Your 15% discount code is <strong>WELCOME15</strong></span>
              </div>
            ) : (
              <div className="newsletter-input-group">
                <input
                  type="email"
                  placeholder="Enter your email address..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  aria-label="Email for newsletter"
                />
                <button type="submit" className="newsletter-btn">
                  <span>Subscribe</span>
                  <ArrowRightIcon size={16} />
                </button>
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="footer-main">
        <div className="footer-container">
          
          {/* Brand Column */}
          <div className="footer-col brand-col">
            <Logo size="small" onClick={onResetHome} />
            <p className="footer-brand-desc">
              NexaMart is a next-generation multi-category marketplace delivering authentic electronics, contemporary fashion, home essentials, and curated books.
            </p>
            <div className="footer-contact-info">
              <p>📍 Bandra Kurla Complex (BKC), Mumbai, Maharashtra 400051</p>
              <p>✉️ support@nexamart.in</p>
              <p>📞 +91 (022) 6789-NEXA / 1800-123-NEXA</p>
            </div>
          </div>

          {/* Shop Departments Column */}
          <div className="footer-col">
            <h4 className="footer-heading">Shop Departments</h4>
            <ul className="footer-links-list">
              <li><button type="button" onClick={() => handleCategoryClick('electronics')}>Electronics & Smart Tech</button></li>
              <li><button type="button" onClick={() => handleCategoryClick('fashion')}>Fashion & Ethnic Wear</button></li>
              <li><button type="button" onClick={() => handleCategoryClick('home-kitchen')}>Home & Indian Kitchen</button></li>
              <li><button type="button" onClick={() => handleCategoryClick('books')}>Books & Literature</button></li>
              <li><button type="button" onClick={() => handleCategoryClick('all')}>Today's Festive Deals</button></li>
              <li><button type="button" onClick={() => alert("Gift cards coming soon!")}>Gift Cards & Vouchers</button></li>
            </ul>
          </div>

          {/* Customer Care Column */}
          <div className="footer-col">
            <h4 className="footer-heading">Customer Care</h4>
            <ul className="footer-links-list">
              <li><button type="button" onClick={() => alert("Help Center: Contact support@nexamart.in")}>Help Center & 24/7 Support</button></li>
              <li><button type="button" onClick={() => onOpenTrack && onOpenTrack()}>Track Delivery Package</button></li>
              <li><button type="button" onClick={() => alert("Hassle-free 30-day money-back guarantee.")}>Returns & Refunds</button></li>
              <li><button type="button" onClick={() => alert("Standard delivery across India: 2-3 business days. Express: 24-48 hours.")}>Pan-India Shipping Policy</button></li>
              <li><button type="button" onClick={() => alert("Best Price Promise: Verified genuine products.")}>100% Authentic Guarantee</button></li>
            </ul>
          </div>

          {/* About NexaMart Column */}
          <div className="footer-col">
            <h4 className="footer-heading">About NexaMart</h4>
            <ul className="footer-links-list">
              <li><button type="button" onClick={() => alert("NexaMart - CodeAlpha Full-Stack Internship Project by Swetha A.")}>About Project & CodeAlpha</button></li>
              <li><button type="button" onClick={() => alert("100% recyclable festive packaging pledge.")}>Sustainability Pledge</button></li>
              <li><button type="button" onClick={() => alert("Careers at NexaMart.")}>Careers & Engineering</button></li>
              <li><button type="button" onClick={() => alert("Press: press@nexamart.in")}>Press & Media Kit</button></li>
              <li><button type="button" onClick={() => alert("Earn rewards with NexaMart Affiliate program.")}>Affiliate Program</button></li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom Legal & Payment Row */}
      <div className="footer-bottom">
        <div className="footer-container bottom-row">
          <p className="copyright-text">
            © {CURRENT_YEAR} NexaMart India. All rights reserved. CodeAlpha Full-Stack Development Internship.
          </p>

          <div className="payment-badges-row">
            <span className="pay-badge">UPI</span>
            <span className="pay-badge">RuPay</span>
            <span className="pay-badge">Visa</span>
            <span className="pay-badge">Mastercard</span>
            <span className="pay-badge">NetBanking</span>
            <span className="pay-badge">Cash on Delivery</span>
          </div>
        </div>
      </div>

    </footer>
  );
}
