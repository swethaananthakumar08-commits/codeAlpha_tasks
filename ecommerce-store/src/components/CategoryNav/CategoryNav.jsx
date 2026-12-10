import React from 'react';
import { MenuIcon, TagIcon } from '../common/Icons';
import './CategoryNav.css';

export default function CategoryNav({
  selectedCategory,
  onSelectCategory,
  onSelectDeals,
  onSelectBestsellers
}) {
  const categories = [
    { id: 'all', label: 'All Products', icon: '🌟' },
    { id: 'electronics', label: 'Electronics', icon: '⚡' },
    { id: 'fashion', label: 'Fashion', icon: '✨' },
    { id: 'home-kitchen', label: 'Home & Kitchen', icon: '☕' },
    { id: 'books', label: 'Books', icon: '📚' }
  ];

  const handleNavClick = (catId) => {
    onSelectCategory(catId);
    const elem = document.getElementById('products-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="category-subnav" aria-label="Category Navigation">
      <div className="category-subnav-container">
        
        {/* Main Category pills */}
        <div className="category-pills-list">
          <button 
            type="button" 
            className={`category-pill all-departments-btn ${selectedCategory === 'all' ? 'active' : ''}`}
            onClick={() => handleNavClick('all')}
          >
            <MenuIcon size={16} />
            <span>All Departments</span>
          </button>

          {categories.slice(1).map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => handleNavClick(cat.id)}
            >
              <span className="cat-icon">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}

          <div className="category-separator"></div>

          {/* Quick promotion pills */}
          <button 
            type="button" 
            className="category-pill promo-pill deals-pill"
            onClick={onSelectDeals}
          >
            <TagIcon size={15} />
            <span>Today's Deals</span>
            <span className="pill-badge hot">HOT</span>
          </button>

          <button 
            type="button" 
            className="category-pill promo-pill"
            onClick={onSelectBestsellers}
          >
            <span>⭐ Best Sellers</span>
          </button>
        </div>

        {/* Right perk highlight */}
        <div className="subnav-right-perk">
          <span className="perk-tag">NexaPrime</span>
          <span className="perk-text">Free 2-Day Delivery on 10M+ Items</span>
        </div>

      </div>
    </nav>
  );
}
