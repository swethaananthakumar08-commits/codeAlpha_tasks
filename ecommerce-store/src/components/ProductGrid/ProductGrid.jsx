import React, { useState, useMemo } from 'react';
import ProductCard from '../ProductCard/ProductCard';
import { CloseIcon, ChevronDownIcon } from '../common/Icons';
import './ProductGrid.css';

export default function ProductGrid({
  products,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onClearSearch,
  onAddToCart,
  onQuickView,
  wishlist,
  onToggleWishlist,
  loading = false
}) {
  const [sortBy, setSortBy] = useState('featured');

  // Filter products by category and search query
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Category filter
    if (selectedCategory && selectedCategory !== 'all') {
      result = result.filter((p) => p.category === selectedCategory);
    }

    // Search query filter (search across name, description, category, and features)
    if (searchQuery && searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((p) => {
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          (p.features && p.features.some((f) => f.toLowerCase().includes(q)))
        );
      });
    }

    // Sorting
    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'reviews':
        result.sort((a, b) => b.reviewsCount - a.reviewsCount);
        break;
      default:
        // 'featured' keeps curated order
        break;
    }

    return result;
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Department counts
  const categoryCounts = useMemo(() => {
    const counts = {
      all: products.length,
      electronics: 0,
      fashion: 0,
      'home-kitchen': 0,
      books: 0
    };
    products.forEach((p) => {
      if (counts[p.category] !== undefined) {
        counts[p.category]++;
      }
    });
    return counts;
  }, [products]);

  const categories = [
    { id: 'all', label: 'All Products', count: categoryCounts.all },
    { id: 'electronics', label: 'Electronics', count: categoryCounts.electronics },
    { id: 'fashion', label: 'Fashion', count: categoryCounts.fashion },
    { id: 'home-kitchen', label: 'Home & Kitchen', count: categoryCounts['home-kitchen'] },
    { id: 'books', label: 'Books', count: categoryCounts.books }
  ];

  return (
    <section className="nexamart-products-section" id="products-section" aria-label="Featured Products">
      <div className="section-container">
        
        {/* Section Header */}
        <div className="products-section-header">
          <div>
            <div className="section-pill-tag">CURATED CATALOG</div>
            <h2 className="section-title">
              {searchQuery ? `Search Results for "${searchQuery}"` : 'Featured Products'}
            </h2>
            <p className="section-subtitle">
              Hand-selected top rated essentials backed by 30-day money-back guarantee
            </p>
          </div>

          {/* Active Search & Filter Indicators */}
          {(searchQuery || selectedCategory !== 'all') && (
            <div className="active-filter-chips">
              {searchQuery && (
                <div className="filter-chip">
                  <span>Keyword: "{searchQuery}"</span>
                  <button type="button" onClick={onClearSearch} aria-label="Remove search filter">
                    <CloseIcon size={14} />
                  </button>
                </div>
              )}
              {selectedCategory !== 'all' && (
                <div className="filter-chip">
                  <span>Department: {categories.find(c => c.id === selectedCategory)?.label}</span>
                  <button type="button" onClick={() => onSelectCategory('all')} aria-label="Reset category">
                    <CloseIcon size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Filter & Sort Controls Bar */}
        <div className="products-controls-bar">
          
          {/* Department Filter Tabs */}
          <div className="category-filter-tabs">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`filter-tab-btn ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => onSelectCategory(cat.id)}
              >
                <span>{cat.label}</span>
                <span className="tab-count">{cat.count}</span>
              </button>
            ))}
          </div>

          {/* Sort Dropdown & Product Count */}
          <div className="sort-controls-group">
            <span className="results-count-text">
              Showing <strong>{filteredProducts.length}</strong> {filteredProducts.length === 1 ? 'item' : 'items'}
            </span>

            <div className="sort-dropdown-box">
              <label htmlFor="product-sort-select" className="sort-label">Sort by:</label>
              <div className="sort-select-wrapper">
                <select
                  id="product-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Featured / Recommended</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="reviews">Most Reviewed</option>
                </select>
                <ChevronDownIcon size={14} className="sort-caret" />
              </div>
            </div>
          </div>

        </div>

        {/* Products Grid or Empty State */}
        {loading ? (
          <div className="products-grid">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="deal-card-skeleton" style={{ padding: 16 }}>
                <div className="skeleton-media"></div>
                <div className="skeleton-line full"></div>
                <div className="skeleton-line half"></div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="products-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
                isWishlisted={wishlist.some((item) => item.id === product.id)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        ) : (
          <div className="products-empty-state">
            <div className="empty-state-icon-box">🔍</div>
            <h3>No products found</h3>
            <p>
              We couldn't find any items matching your current filters. Try searching for other keywords like "headphones", "jacket", "espresso", or select another department.
            </p>
            <div className="empty-actions-row">
              <button
                type="button"
                className="reset-filters-btn"
                onClick={() => {
                  onClearSearch();
                  onSelectCategory('all');
                }}
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
