import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar/Navbar';
import CategoryNav from './components/CategoryNav/CategoryNav';
import HeroBanner from './components/HeroBanner/HeroBanner';
import TodaysDeals from './components/TodaysDeals/TodaysDeals';
import CategoryCards from './components/CategoryCards/CategoryCards';
import ProductGrid from './components/ProductGrid/ProductGrid';
import CartDrawer from './components/CartDrawer/CartDrawer';
import ProductModal from './components/ProductModal/ProductModal';
import CheckoutModal from './components/CheckoutModal/CheckoutModal';
import OrderTrackingModal from './components/OrderTrackingModal/OrderTrackingModal';
import AuthModal from './components/AuthModal/AuthModal';
import OrdersModal from './components/OrdersModal/OrdersModal';
import Toast from './components/Toast/Toast';
import Footer from './components/Footer/Footer';
import ErrorBoundary from './components/common/ErrorBoundary';
import { PRODUCTS } from './data/products';
import { StarIcon } from './components/common/Icons';
import { 
  getProducts, 
  getDeals,
  getStoredUser, 
  clearStoredAuth, 
  getCurrentUser,
  getStoredCart,
  setStoredCart,
  clearStoredCart
} from './services/api';
import './App.css';

function parseTrackingFromLocation() {
  try {
    const pathMatch = window.location.pathname.match(/^\/track(?:\/([^/]+))?\/?$/i);
    if (pathMatch) {
      return {
        isTracking: true,
        orderNumber: pathMatch[1] ? decodeURIComponent(pathMatch[1]) : null
      };
    }
    const params = new URLSearchParams(window.location.search);
    if (params.has('track')) {
      return {
        isTracking: true,
        orderNumber: params.get('track') || null
      };
    }
  } catch {
    // Ignore malformed URLs
  }
  return { isTracking: false, orderNumber: null };
}

export default function App() {
  // Category & Search Filters
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Products from SQLite Backend (initialized with 32-item synchronized catalog)
  const [products, setProducts] = useState(PRODUCTS);
  const [productsLoading, setProductsLoading] = useState(false);

  // Today's Deals from SQLite Backend
  const [deals, setDeals] = useState([]);
  const [dealsLoading, setDealsLoading] = useState(false);

  // Authentication State
  const [user, setUser] = useState(() => getStoredUser());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(() => parseTrackingFromLocation().isTracking);
  const [trackingOrderId, setTrackingOrderId] = useState(() => parseTrackingFromLocation().orderNumber);

  // Shopping Cart State (strictly isolated per user account, starts empty for new users)
  const [cart, setCart] = useState(() => {
    const currentUser = getStoredUser();
    return getStoredCart(currentUser?.id);
  });

  // Wishlist State
  const [wishlist, setWishlist] = useState([]);

  // Modal & Drawer State
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [checkoutData, setCheckoutData] = useState(null);
  const [discountPercent, setDiscountPercent] = useState(0);

  // Toast Notification State
  const [toast, setToast] = useState(null);

  // Sync cart to localStorage whenever cart or user changes
  useEffect(() => {
    setStoredCart(user?.id, cart);
  }, [cart, user]);

  // Verify stored session on initial mount
  useEffect(() => {
    async function verifyAuth() {
      if (getStoredUser()) {
        try {
          const profile = await getCurrentUser();
          setUser(profile);
        } catch {
          // If token expired, clear invalid session
          clearStoredAuth();
          setUser(null);
          setCart(getStoredCart('guest'));
        }
      }
    }
    verifyAuth();
  }, []);

  // Fetch Today's Deals from backend
  useEffect(() => {
    let isCancelled = false;

    async function loadDeals() {
      setDealsLoading(true);
      try {
        const fetchedDeals = await getDeals();
        if (!isCancelled && fetchedDeals && fetchedDeals.length > 0) {
          setDeals(fetchedDeals);
        }
      } catch (err) {
        console.warn('Backend deals fetch notice:', err.message);
        // Fallback filter from local catalog
        if (!isCancelled) {
          const localDeals = PRODUCTS.filter(p => 
            (p.originalPrice && p.originalPrice > p.price) || 
            (p.badge && (p.badge.includes('%') || p.badge.includes('Deal') || p.badge.includes('Save')))
          );
          setDeals(localDeals);
        }
      } finally {
        if (!isCancelled) setDealsLoading(false);
      }
    }

    loadDeals();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Fetch products from backend whenever category or search query changes
  useEffect(() => {
    let isCancelled = false;

    async function loadProducts() {
      setProductsLoading(true);
      try {
        const fetched = await getProducts({
          category: selectedCategory,
          search: searchQuery
        });
        if (!isCancelled && fetched && fetched.length > 0) {
          setProducts(fetched);
        }
      } catch (err) {
        console.warn('Backend products fetch notice (using fallback):', err.message);
        // Fallback to client-side data
        let local = [...PRODUCTS];
        if (selectedCategory && selectedCategory !== 'all') {
          local = local.filter(p => p.category === selectedCategory);
        }
        if (searchQuery && searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          local = local.filter(p => 
            p.name.toLowerCase().includes(q) || 
            p.description.toLowerCase().includes(q) ||
            p.categoryName.toLowerCase().includes(q)
          );
        }
        if (!isCancelled) setProducts(local);
      } finally {
        if (!isCancelled) setProductsLoading(false);
      }
    }

    loadProducts();

    return () => {
      isCancelled = true;
    };
  }, [selectedCategory, searchQuery]);

  // Cart Calculations
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  // Add product to cart (deliberate user action only)
  const handleAddToCart = (product, quantityToAdd = 1) => {
    setCart((prevCart) => {
      const existingItemIndex = prevCart.findIndex((item) => item.id === product.id);
      if (existingItemIndex > -1) {
        const updated = [...prevCart];
        updated[existingItemIndex] = {
          ...updated[existingItemIndex],
          quantity: updated[existingItemIndex].quantity + quantityToAdd
        };
        return updated;
      } else {
        return [...prevCart, { ...product, quantity: quantityToAdd }];
      }
    });

    // Trigger feedback Toast
    setToast({
      title: 'Added to Bag',
      message: `${quantityToAdd}× "${product.name}" added to your cart.`,
      image: product.image,
      type: 'success'
    });
  };

  // Update item quantity
  const handleUpdateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  // Remove item from cart
  const handleRemoveFromCart = (productId) => {
    const itemToRemove = cart.find((i) => i.id === productId);
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
    if (itemToRemove) {
      setToast({
        title: 'Removed from Cart',
        message: `"${itemToRemove.name}" has been removed.`,
        type: 'info'
      });
    }
  };

  // Clear entire cart
  const handleClearCart = () => {
    setCart([]);
    clearStoredCart(user?.id);
    setDiscountPercent(0);
    setToast({
      title: 'Cart Cleared',
      message: 'All items removed from your shopping cart.',
      type: 'info'
    });
  };

  // Wishlist toggle
  const handleToggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        setToast({
          title: 'Removed from Wishlist',
          message: `"${product.name}" removed from favorites.`,
          type: 'info'
        });
        return prev.filter((item) => item.id !== product.id);
      } else {
        setToast({
          title: 'Saved to Wishlist',
          message: `"${product.name}" added to your favorites.`,
          image: product.image,
          type: 'success'
        });
        return [...prev, product];
      }
    });
  };

  // Apply Coupon
  const handleApplyCoupon = (percent) => {
    setDiscountPercent(percent);
    setToast({
      title: 'Coupon Activated!',
      message: `${percent}% festive discount has been applied to your order.`,
      type: 'success'
    });
  };

  // Auth Handlers (switches cart cleanly between accounts)
  const handleAuthSuccess = (authenticatedUser, successMessage) => {
    setUser(authenticatedUser);
    // Load that specific authenticated user's cart (or empty if new user)
    const userCart = getStoredCart(authenticatedUser.id);
    setCart(userCart);
    setToast({
      title: 'Welcome',
      message: successMessage || `Logged in as ${authenticatedUser.fullName}`,
      type: 'success'
    });
  };

  const handleSignOut = () => {
    clearStoredAuth();
    setUser(null);
    // Switch to guest cart
    setCart(getStoredCart('guest'));
    setToast({
      title: 'Signed Out',
      message: 'You have been logged out of NexaMart.',
      type: 'info'
    });
  };

  // Checkout flow
  const handleProceedToCheckout = (summary) => {
    setIsCartOpen(false);
    setCheckoutData(summary);
  };

  const handleOrderComplete = () => {
    setCart([]);
    clearStoredCart(user?.id);
    setDiscountPercent(0);
    setToast({
      title: 'Order Placed!',
      message: 'Your order was successfully recorded to SQLite database.',
      type: 'success'
    });
  };

  // Order Tracking modal open/close/sync handlers (URL synced for direct refresh)
  const handleOpenTrack = (orderNumber = null) => {
    const cleanOrder = orderNumber ? String(orderNumber).trim() : null;
    setTrackingOrderId(cleanOrder);
    setIsTrackingModalOpen(true);
    const targetPath = cleanOrder ? `/track/${encodeURIComponent(cleanOrder)}` : '/track';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ track: cleanOrder }, '', targetPath);
    }
  };

  const handleSelectTrackedOrder = (orderNumber) => {
    const cleanOrder = orderNumber ? String(orderNumber).trim() : null;
    setTrackingOrderId(cleanOrder);
    if (cleanOrder) {
      const targetPath = `/track/${encodeURIComponent(cleanOrder)}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({ track: cleanOrder }, '', targetPath);
      }
    }
  };

  const handleCloseTrack = () => {
    setIsTrackingModalOpen(false);
    if (window.location.pathname.startsWith('/track') || new URLSearchParams(window.location.search).has('track')) {
      window.history.pushState({}, '', '/');
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseTrackingFromLocation();
      setIsTrackingModalOpen(parsed.isTracking);
      setTrackingOrderId(parsed.orderNumber);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Navigation helpers
  const handleResetHome = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDeals = () => {
    const elem = document.getElementById('todays-deals-section');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectBestsellers = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    const elem = document.getElementById('products-section');
    if (elem) elem.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="nexamart-app">
      {/* 1. Primary Top Navbar */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => setIsCartOpen(true)}
        wishlistCount={wishlist.length}
        onResetHome={handleResetHome}
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenOrders={() => setIsOrdersModalOpen(true)}
        onOpenTrack={() => handleOpenTrack()}
        onSignOut={handleSignOut}
      />

      {/* 2. Secondary Department / Category Bar */}
      <CategoryNav
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onSelectDeals={handleSelectDeals}
        onSelectBestsellers={handleSelectBestsellers}
      />

      <main className="main-content">
        {/* 3. Shopping Hero Banner with Festive Offers */}
        <HeroBanner onSelectCategory={setSelectedCategory} />

        {/* 4. Shop by Category Cards */}
        <CategoryCards
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* 5. Dedicated Today's Deals Section (Fixed from SQLite Backend) */}
        <TodaysDeals
          deals={deals}
          loading={dealsLoading}
          onAddToCart={handleAddToCart}
          onQuickView={setQuickViewProduct}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
        />

        {/* 6. Flash Promotion Ribbon */}
        <div className="promo-ticker-strip">
          <div className="promo-ticker-inner">
            <span className="ticker-highlight">FESTIVE OFFER</span>
            <span>⚡ Use coupon code <strong>FESTIVE20</strong> at checkout for 20% OFF sitewide! Free express delivery on orders over ₹999.</span>
            <button 
              type="button" 
              className="ticker-cta-btn"
              onClick={() => {
                const elem = document.getElementById('products-section');
                if (elem) elem.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Shop All Products
            </button>
          </div>
        </div>

        {/* 7. Catalog / Featured Products Grid with Search, Categories & Multi-Sorting */}
        <ProductGrid
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onClearSearch={() => setSearchQuery('')}
          onAddToCart={handleAddToCart}
          onQuickView={setQuickViewProduct}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          loading={productsLoading}
        />

        {/* 8. Verified Customer Reviews / Testimonials (Indian Customer Community Voices) */}
        <section className="testimonials-section">
          <div className="testimonials-container">
            <div className="testimonials-header">
              <div className="testimonials-tag">COMMUNITY VOICES</div>
              <h2 className="testimonials-title">Trusted by Over 250,000+ Shoppers Across India</h2>
              <p className="testimonials-subtitle">See why customers choose NexaMart for authentic premium products and fast delivery</p>
            </div>

            <div className="testimonials-grid">
              <div className="testimonial-card">
                <div className="testimonial-stars">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <StarIcon key={i} size={15} filled />
                  ))}
                </div>
                <p className="testimonial-quote">
                  "The AeroPulse wireless headphones arrived in pristine condition within 24 hours in Mumbai. Noise cancellation is astonishingly good and the unboxing felt ultra-luxurious."
                </p>
                <div className="testimonial-author-row">
                  <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80" alt="Priya S." className="author-avatar" />
                  <div>
                    <h5 className="author-name">Priya Sharma</h5>
                    <p className="author-badge">✓ Verified Buyer • Mumbai</p>
                  </div>
                </div>
              </div>

              <div className="testimonial-card">
                <div className="testimonial-stars">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <StarIcon key={i} size={15} filled />
                  ))}
                </div>
                <p className="testimonial-quote">
                  "The pure Khadi linen shirt and Banarasi saree are tailored to perfection. Genuine products, accurate sizing, and the BlueDart tracking was spot-on."
                </p>
                <div className="testimonial-author-row">
                  <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80" alt="Rajesh P." className="author-avatar" />
                  <div>
                    <h5 className="author-name">Rajesh Patel</h5>
                    <p className="author-badge">✓ Verified Buyer • Ahmedabad</p>
                  </div>
                </div>
              </div>

              <div className="testimonial-card">
                <div className="testimonial-stars">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <StarIcon key={i} size={15} filled />
                  ))}
                </div>
                <p className="testimonial-quote">
                  "The BaristaTouch 15-Bar espresso machine completely elevated my morning coffee routine. Intuitive controls, durable build, and brews rich crema every single day."
                </p>
                <div className="testimonial-author-row">
                  <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80" alt="Ananya I." className="author-avatar" />
                  <div>
                    <h5 className="author-name">Ananya Iyer</h5>
                    <p className="author-badge">✓ Verified Buyer • Bengaluru</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 9. Comprehensive Marketplace Footer */}
      <Footer 
        onSelectCategory={setSelectedCategory}
        onResetHome={handleResetHome}
        onOpenTrack={() => handleOpenTrack()}
      />

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onProceedToCheckout={handleProceedToCheckout}
        discountPercent={discountPercent}
        onApplyCoupon={handleApplyCoupon}
      />

      {/* Quick View Product Modal */}
      <ProductModal
        product={quickViewProduct}
        isOpen={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Secure Indian Checkout Modal */}
      <CheckoutModal
        isOpen={Boolean(checkoutData)}
        onClose={() => setCheckoutData(null)}
        checkoutData={checkoutData}
        onOrderComplete={handleOrderComplete}
        user={user}
        onRequireAuth={() => setIsAuthModalOpen(true)}
        onOpenTrack={handleOpenTrack}
      />

      {/* 5-Stage Visual Order Tracking Modal */}
      <ErrorBoundary onRecover={handleCloseTrack}>
        <OrderTrackingModal
          isOpen={isTrackingModalOpen}
          onClose={handleCloseTrack}
          initialOrderId={trackingOrderId}
          user={user}
          onRequireAuth={() => setIsAuthModalOpen(true)}
          onOpenOrders={() => {
            handleCloseTrack();
            setIsOrdersModalOpen(true);
          }}
          onSelectOrder={handleSelectTrackedOrder}
        />
      </ErrorBoundary>

      {/* User Authentication Modal (Login / Register) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* User Orders History Modal */}
      <OrdersModal
        isOpen={isOrdersModalOpen}
        onClose={() => setIsOrdersModalOpen(false)}
        user={user}
        onRequireAuth={() => setIsAuthModalOpen(true)}
        onOpenTrack={handleOpenTrack}
      />

      {/* Floating Action Feedback Toast */}
      <Toast
        toast={toast}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
