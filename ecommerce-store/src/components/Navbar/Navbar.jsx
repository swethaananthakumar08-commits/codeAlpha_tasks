import React, { useState } from 'react';
import Logo from '../common/Logo';
import { 
  SearchIcon, 
  CartIcon, 
  UserIcon, 
  HeartIcon, 
  LocationIcon, 
  CloseIcon, 
  MenuIcon,
  ChevronDownIcon 
} from '../common/Icons';
import { formatINR } from '../../utils/formatCurrency';
import './Navbar.css';

export default function Navbar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  cartCount,
  cartSubtotal,
  onOpenCart,
  wishlistCount = 0,
  onResetHome,
  user,
  onOpenAuth,
  onOpenOrders,
  onOpenTrack,
  onSignOut
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery || '');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onSearchChange(localSearch);
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    onSearchChange('');
  };

  const handleCategorySelect = (cat) => {
    onCategoryChange(cat);
    setMobileMenuOpen(false);
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="nexamart-header">
      {/* Top Announcement Bar */}
      <div className="top-announcement-bar">
        <div className="announcement-content">
          <span className="announcement-badge">FESTIVE SALE</span>
          <p className="announcement-text">
            Get an extra <strong>20% OFF</strong> today with code <span className="promo-code">FESTIVE20</span> • Free Express Shipping on orders ₹999+
          </p>
          <div className="announcement-links">
            <a href="#support" onClick={(e) => { e.preventDefault(); alert("NexaMart 24/7 Support: support@nexamart.in | 1800-123-NEXA"); }}>Help & Contact</a>
            <span className="divider">|</span>
            <a href="#track" onClick={(e) => { e.preventDefault(); onOpenTrack?.(); }}>Track Delivery</a>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="main-navbar">
        <div className="navbar-container">
          
          {/* Mobile Hamburger Button */}
          <button 
            type="button" 
            className="mobile-menu-toggle" 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
          </button>

          {/* Logo */}
          <div className="navbar-brand">
            <Logo onClick={onResetHome} />
          </div>

          {/* Delivery Location Widget (Desktop) */}
          <div className="deliver-location">
            <LocationIcon className="loc-icon" size={18} />
            <div className="loc-text">
              <span className="loc-sub">Deliver to</span>
              <span className="loc-main">Mumbai 400001</span>
            </div>
          </div>

          {/* Search Bar */}
          <form className="navbar-search" onSubmit={handleSearchSubmit}>
            <div className="search-category-dropdown">
              <select 
                value={selectedCategory} 
                onChange={(e) => handleCategorySelect(e.target.value)}
                aria-label="Filter category"
              >
                <option value="all">All Departments</option>
                <option value="electronics">Electronics</option>
                <option value="fashion">Fashion</option>
                <option value="home-kitchen">Home & Kitchen</option>
                <option value="books">Books</option>
              </select>
              <ChevronDownIcon size={14} className="dropdown-caret" />
            </div>

            <div className="search-input-wrapper">
              <input 
                type="text" 
                placeholder="Search 32+ products, electronics, fashion, books..." 
                value={localSearch}
                onChange={(e) => {
                  setLocalSearch(e.target.value);
                  onSearchChange(e.target.value);
                }}
                aria-label="Search NexaMart"
              />
              {localSearch && (
                <button 
                  type="button" 
                  className="search-clear-btn" 
                  onClick={handleClearSearch}
                  aria-label="Clear search input"
                >
                  <CloseIcon size={16} />
                </button>
              )}
            </div>

            <button type="submit" className="search-submit-btn" aria-label="Search">
              <SearchIcon size={18} />
            </button>
          </form>

          {/* User & Cart Actions */}
          <div className="navbar-actions">
            
            {/* Account dropdown button */}
            <div className="action-item account-menu-container">
              <button 
                type="button" 
                className="action-btn account-btn"
                onClick={() => {
                  if (!user) {
                    onOpenAuth();
                  } else {
                    setAccountDropdownOpen(!accountDropdownOpen);
                  }
                }}
                aria-expanded={accountDropdownOpen}
                aria-label="User account menu"
              >
                <UserIcon size={22} className="action-icon" />
                <div className="action-text-group">
                  <span className="action-subtext">
                    {user ? `Hello, ${user.fullName.split(' ')[0]}` : 'Hello, Sign In'}
                  </span>
                  <span className="action-maintext">
                    Account & Lists <ChevronDownIcon size={12} />
                  </span>
                </div>
              </button>

              {user && accountDropdownOpen && (
                <div className="account-dropdown-menu">
                  <div className="account-user-card">
                    <div className="user-avatar">{user.fullName ? user.fullName[0].toUpperCase() : 'U'}</div>
                    <div>
                      <p className="user-name">{user.fullName}</p>
                      <p className="user-email">{user.email}</p>
                    </div>
                  </div>
                  <div className="dropdown-divider"></div>
                  <ul className="dropdown-links">
                    <li>
                      <button type="button" onClick={() => { onOpenOrders(); setAccountDropdownOpen(false); }}>
                        📦 Your Orders
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => { onOpenTrack?.(); setAccountDropdownOpen(false); }}>
                        🚚 Track Delivery
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => { alert(`Viewing Wishlist & Saved Items (${wishlistCount})`); setAccountDropdownOpen(false); }}>
                        ❤️ Wishlist ({wishlistCount})
                      </button>
                    </li>
                  </ul>
                  <div className="dropdown-divider"></div>
                  <button 
                    type="button" 
                    className="signout-btn" 
                    onClick={() => { onSignOut(); setAccountDropdownOpen(false); }}
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Wishlist */}
            <button 
              type="button" 
              className="action-btn wishlist-btn"
              onClick={() => alert(`Your Wishlist contains ${wishlistCount} item${wishlistCount === 1 ? '' : 's'}`)}
              title="Saved items"
              aria-label="Wishlist"
            >
              <div className="icon-with-badge">
                <HeartIcon size={22} />
                {wishlistCount > 0 && <span className="badge wishlist-badge">{wishlistCount}</span>}
              </div>
              <div className="action-text-group hide-on-tablet">
                <span className="action-subtext">Favorites</span>
                <span className="action-maintext">Wishlist</span>
              </div>
            </button>

            {/* Shopping Cart Button */}
            <button 
              type="button" 
              className="action-btn cart-btn"
              onClick={onOpenCart}
              aria-label={`Shopping cart with ${cartCount} items`}
            >
              <div className="icon-with-badge cart-icon-box">
                <CartIcon size={24} />
                <span className={`badge cart-badge ${cartCount > 0 ? 'has-items' : ''}`}>
                  {cartCount}
                </span>
              </div>
              <div className="action-text-group cart-text-group">
                <span className="action-subtext">Cart</span>
                <span className="action-maintext">{formatINR(cartSubtotal)}</span>
              </div>
            </button>

          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="mobile-drawer-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <Logo size="small" onClick={() => { onResetHome(); setMobileMenuOpen(false); }} />
              <button 
                type="button" 
                className="close-drawer-btn" 
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <CloseIcon size={22} />
              </button>
            </div>

            <div className="mobile-drawer-content">
              {user ? (
                <div className="mobile-user-profile">
                  <div className="user-avatar">{user.fullName ? user.fullName[0].toUpperCase() : 'U'}</div>
                  <div style={{ flex: 1 }}>
                    <div className="user-greeting">Signed in as</div>
                    <div className="user-name">{user.fullName}</div>
                  </div>
                  <button 
                    type="button" 
                    className="mobile-signout-btn"
                    onClick={() => { onSignOut(); setMobileMenuOpen(false); }}
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="mobile-signin-prompt">
                  <button 
                    type="button" 
                    className="mobile-auth-cta"
                    onClick={() => { onOpenAuth(); setMobileMenuOpen(false); }}
                  >
                    <UserIcon size={18} />
                    <span>Sign In / Register</span>
                  </button>
                </div>
              )}

              <div className="mobile-section-title">Shop by Category</div>
              <ul className="mobile-category-list">
                <li>
                  <button 
                    className={selectedCategory === 'all' ? 'active' : ''} 
                    onClick={() => handleCategorySelect('all')}
                  >
                    <span>🌟 All Products</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={selectedCategory === 'electronics' ? 'active' : ''} 
                    onClick={() => handleCategorySelect('electronics')}
                  >
                    <span>⚡ Electronics</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={selectedCategory === 'fashion' ? 'active' : ''} 
                    onClick={() => handleCategorySelect('fashion')}
                  >
                    <span>✨ Fashion</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={selectedCategory === 'home-kitchen' ? 'active' : ''} 
                    onClick={() => handleCategorySelect('home-kitchen')}
                  >
                    <span>☕ Home & Kitchen</span>
                  </button>
                </li>
                <li>
                  <button 
                    className={selectedCategory === 'books' ? 'active' : ''} 
                    onClick={() => handleCategorySelect('books')}
                  >
                    <span>📚 Books</span>
                  </button>
                </li>
              </ul>

              <div className="mobile-section-title">Quick Links</div>
              <ul className="mobile-quick-links">
                <li><button onClick={() => { onOpenCart(); setMobileMenuOpen(false); }}>🛒 Shopping Cart ({cartCount})</button></li>
                <li><button onClick={() => { onOpenOrders(); setMobileMenuOpen(false); }}>📦 Your Orders</button></li>
                <li><button onClick={() => { onOpenTrack?.(); setMobileMenuOpen(false); }}>🚚 Track Delivery</button></li>
                <li><button onClick={() => alert("NexaMart 24/7 Support: support@nexamart.in")}>💬 Help & Customer Support</button></li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
