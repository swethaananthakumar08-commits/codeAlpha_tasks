import React from 'react';
import { CATEGORIES } from '../../data/categories';
import { ArrowRightIcon } from '../common/Icons';
import './CategoryCards.css';

export default function CategoryCards({ selectedCategory, onSelectCategory }) {
  const handleCardClick = (catId) => {
    onSelectCategory(catId);
    const elem = document.getElementById('products-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="category-cards-section" aria-label="Product Categories">
      <div className="section-container">
        
        <div className="section-header-row">
          <div>
            <div className="section-pill-tag">EXPLORE COLLECTIONS</div>
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">
              Browse thousands of authentic products across our top four departments
            </p>
          </div>
          <button 
            type="button" 
            className="view-all-categories-btn"
            onClick={() => handleCardClick('all')}
          >
            <span>View All Departments</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>

        <div className="category-cards-grid">
          {CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category.id;
            return (
              <div
                key={category.id}
                className={`category-card ${isSelected ? 'active-category' : ''}`}
                onClick={() => handleCardClick(category.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick(category.id);
                  }
                }}
              >
                <div className="category-card-media">
                  <img
                    src={category.image}
                    alt={category.name}
                    className="category-image"
                    loading="lazy"
                    onError={(e) => {
                      e.target.src = 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="category-overlay-gradient"></div>
                  <span className="category-badge">{category.badge}</span>
                  <span className="category-item-count">{category.itemCount}</span>
                </div>

                <div className="category-card-body">
                  <div className="category-title-row">
                    <span className="category-icon-emoji">{category.icon}</span>
                    <h3 className="category-name">{category.name}</h3>
                  </div>
                  <p className="category-desc">{category.description}</p>
                  
                  <div className="category-action-link">
                    <span>Explore Products</span>
                    <ArrowRightIcon size={16} className="arrow-icon" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
