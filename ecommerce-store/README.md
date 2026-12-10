# NexaMart — Full-Stack Indian E-Commerce Marketplace

A comprehensive, production-grade Indian e-commerce marketplace built with **React**, **Vite**, **Pure CSS**, **Node.js**, **Express.js**, and **SQLite** (`better-sqlite3`). Developed as part of the **CodeAlpha Full-Stack Development Internship** submission.

---

## 🌟 Key Features & Indian Localisation

### 1. Indian Localisation
- **Currency**: Indian Rupee (`₹`) displayed throughout the application with `en-IN` numbering format (lakhs & crores separation, e.g. `₹1,29,999` or `₹1,499`). Zero references to USD (`$`).
- **Location & Shipping**: Default delivery location set to Mumbai (`400001`). Free Express Shipping on orders over `₹999` (standard `₹99`).
- **Indian Customer Experience**: Demo user seeded as **Aarav Sharma** (`aarav.sharma@example.com` / `password123`) with addresses in Bengaluru (`560001`) and Mumbai (`400001`).
- **Input Validation**: Strict validation for 6-digit Indian PIN codes (`/^[1-9][0-9]{5}$/`) and 10-digit Indian mobile numbers (`/^(?:\+91|0)?[6-9]\d{9}$/`).
- **Simulated Payment Options**:
  1. ⚡ **UPI**: Instant simulated payment via Google Pay, PhonePe, Paytm, or BHIM VPAs.
  2. 💳 **Credit / Debit / RuPay**: Simulated RuPay, Visa, and MasterCard payments.
  3. 💵 **Cash on Delivery (COD)**: Doorstep cash or UPI settlement upon delivery.
  *Note: All payments are simulated in demo mode for evaluation; no actual bank credentials or charges are processed.*

### 2. Today's Deals Section (Fixed & Live)
- Real products fetched directly from the SQLite database with active discounts (`original_price > price`).
- Displays product images, strikethrough original price, discounted price in ₹, discount percentage badges (e.g. `-50% OFF`), and direct "Add to Cart" / "Grab Deal" buttons.
- Real-time animated urgency countdown timer ("Deals End In: 08h : 24m : 16s").
- Works seamlessly for both logged-in users and guests.

### 3. Shopping Cart & User Isolation (Default Cart Fixed)
- **Zero Pre-population**: Carts initially start completely empty (`[]`) for new users and guests.
- **Strict User Isolation**: Cart data is saved in `localStorage` uniquely keyed by user ID (`nexamart_cart_${userId}` vs `nexamart_cart_guest`), ensuring zero cross-user cart leakage upon login or logout.
- **Cart Features**: Quantity increment and decrement, individual item removal, cart clearing, coupon code activation (`FESTIVE20` / `NEXA20` for 20% discount), 18% GST tax calculation, free express delivery progress bar, and empty-cart illustration with "Continue Shopping" button.

### 4. Expanded 32-Product Catalogue
- **32 Unique Products** persisted in SQLite across 4 balanced departments:
  - ⚡ **Electronics (8 products)**: ANC headphones, 4K projector, smartwatches, mechanical keyboards, gaming mice, noise-cancelling earbuds, smart home hubs, portable power banks.
  - ✨ **Fashion (8 products)**: Banarasi silk sarees, pure Khadi linen shirts, leather messenger bags, aviator sunglasses, merino wool trench coats, sneakers, leather wallets, formal trousers.
  - ☕ **Home & Kitchen (8 products)**: 15-Bar espresso machines, tri-ply stainless steel cookware, cast iron Dutch ovens, chef knife sets, air fryers, HEPA air purifiers, electric kettles, mixer grinders.
  - 📚 **Books (8 products)**: The Psychology of Money, Atomic Habits, Sapiens, Deep Work, Ikigai, Clean Code, Wings of Fire, Thinking Fast and Slow.
- Realistic Indian retail prices ranging from `₹299` to `₹34,999`.

### 5. 5-Stage Visual Order Tracking Experience
- Visual 5-stage shipment delivery progress timeline:
  1. **Order Placed** — Order submitted and payment verified.
  2. **Order Confirmed** — Order verified and packaged by fulfillment center.
  3. **Shipped** — Picked up by BlueDart Express Priority.
  4. **Out for Delivery** — Out for doorstep delivery.
  5. **Delivered** — Handed over to recipient.
- Displays order reference number (`NEXA-IN-XXXXXX`), timestamps for completed stages, current stage highlight, delivery address, carrier details, product images, and estimated delivery date clearly labelled as a demo estimate.
- User isolation: Users can only view and track orders belonging to their authenticated account (`HTTP 404` for unauthorized order lookups).

### 6. Robust Backend Architecture & Security
- **Server-Side Pricing**: Grand totals, discounts, shipping fees, and 18% GST are calculated directly on the server from SQLite database prices, preventing client-side price manipulation.
- **Stock Validation**: Stock levels are validated and atomically decremented within SQLite transactions.
- **Secure Authentication**: Passwords hashed with `bcryptjs` salt rounds (10 rounds); authorization via 7-day signed JWT tokens.
- **Automated Verification**: Comprehensive 52-assertion test suite passing 100%.

---

## 🏗️ Architecture & Project Structure

```
ecommerce-store/
├── backend/                                   # Express.js REST API
│   ├── data/
│   │   └── nexamart.db                        # SQLite database file (WAL mode, 32 products)
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                          # SQLite schema, migrations & 32-product seed
│   │   ├── middleware/
│   │   │   ├── auth.js                        # JWT Bearer verification middleware
│   │   │   └── validate.js                    # PIN code, mobile & order payload validation
│   │   ├── routes/
│   │   │   ├── authRoutes.js                  # Register, Login, /me profile endpoints
│   │   │   ├── productRoutes.js               # Products, categories, search, sort & /deals
│   │   │   └── orderRoutes.js                 # Transactional orders & /:id/track timeline
│   │   └── server.js                          # Express app, CORS, error handling
│   ├── .env                                   # Backend environment variables
│   ├── .env.example                           # Template with placeholders
│   ├── test-suite-full.js                     # Comprehensive 52-assertion test suite
│   └── package.json                           # Backend dependencies
│
├── src/                                       # React 19 Frontend
│   ├── components/
│   │   ├── AuthModal/                         # Sign In / Register modal with Indian demo fill
│   │   ├── CartDrawer/                        # Isolated slide-over cart with INR pricing
│   │   ├── CategoryCards/                     # 4 Department cards (Electronics, Fashion, Home, Books)
│   │   ├── CategoryNav/                       # Secondary category navigation bar & deal anchors
│   │   ├── CheckoutModal/                     # Indian address & simulated payment checkout
│   │   ├── common/                            # Reusable SVG Icons & Logo
│   │   ├── Footer/                            # BKC Mumbai contact, policy links & payment badges
│   │   ├── HeroBanner/                        # Indian festive promotion banner (FESTIVE20)
│   │   ├── Navbar/                            # Top bar with Mumbai 400001 & live cart INR total
│   │   ├── OrdersModal/                       # User order history with "Track Order" triggers
│   │   ├── OrderTrackingModal/                # Visual 5-stage shipment timeline modal
│   │   ├── ProductCard/                       # Product card with ₹ pricing & quick-view trigger
│   │   ├── ProductGrid/                       # Filterable, searchable & sortable catalog grid
│   │   ├── ProductModal/                      # Quick-view dialog with feature highlights
│   │   ├── TodaysDeals/                       # Dedicated Today's Deals section with live timer
│   │   └── Toast/                             # Action notification toast
│   ├── data/
│   │   ├── categories.js                      # Department definitions & metadata
│   │   └── products.js                        # Synchronized 32-product fallback dataset
│   ├── services/
│   │   └── api.js                             # API client, cart isolation & token storage
│   ├── utils/
│   │   └── formatCurrency.js                  # Indian Rupee (₹) en-IN formatter
│   ├── App.jsx                                # Central state, isolation & modals
│   ├── App.css                                # Layout & section styles
│   └── index.css                              # Design tokens & CSS reset
├── package.json                               # Frontend scripts & test shortcuts
└── vite.config.js                             # Vite configuration with API proxy
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** v18.0.0 or higher
- **npm** v9.0.0 or higher

### 1. Installation

Install frontend dependencies:
```bash
cd ecommerce-store
npm install
```

Install backend dependencies:
```bash
cd backend
npm install
cd ..
```

---

### 2. Environment Variables

The backend includes a pre-configured `.env` file inside `backend/.env`:
```env
PORT=5000
JWT_SECRET=nexamart_secure_jwt_secret_token_2026_production
DB_PATH=./data/nexamart.db
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```
*(A `.env.example` file is provided as a clean reference without secrets).*

---

### 3. Running the Application

You can run both servers simultaneously using separate terminal windows:

#### Terminal 1 — Start the Express Backend:
```bash
cd ecommerce-store/backend
node src/server.js
```
*Backend runs at **`http://localhost:5000`**.*

#### Terminal 2 — Start the React Frontend:
```bash
cd ecommerce-store
npm run dev
```
*Frontend runs at **`http://localhost:5173`**.*

---

### 4. Running the Automated Test Suite

Run the comprehensive 52-assertion backend test suite:
```bash
npm run test:api
```

Expected result:
```
====================================================
       NEXAMART COMPREHENSIVE BACKEND TEST SUITE     
====================================================

TEST GROUP 1: Server Health & Status (2/2 passed)
TEST GROUP 2: Products API (32 Products & Indian Catalog) (12/12 passed)
TEST GROUP 3: User Registration & Bcrypt Hashing (7/7 passed)
TEST GROUP 4: Login & JWT Authentication (7/7 passed)
TEST GROUP 5: Indian Order Placement & Server-Side Pricing (11/11 passed)
TEST GROUP 6: Order Tracking & Timeline (4/4 passed)
TEST GROUP 7: User Order Isolation (Security) (7/7 passed)

====================================================
TEST SUMMARY: 52 / 52 assertions passed (100%)
====================================================
```

---

## 🔑 Pre-Seeded Indian Demo Credentials

The database includes a pre-seeded Indian demo customer:
- **Name:** `Aarav Sharma`
- **Email:** `aarav.sharma@example.com`
- **Password:** `password123`
- **Default Delivery:** `Flat 402, Lotus Residency, MG Road, Bengaluru, Karnataka - 560001`
*(Click the **"Fill Demo"** button in the Sign In modal to automatically populate these credentials).*

---

## 📡 Complete REST API Reference

### 1. Authentication Endpoints (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user with `fullName`, `email`, `password` | No |
| `POST` | `/api/auth/login` | Authenticate with `email` and `password`, returns JWT | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | **Yes (Bearer JWT)** |

### 2. Product Endpoints (`/api/products`)
| Method | Endpoint | Description | Query Parameters |
|---|---|---|---|
| `GET` | `/api/products` | Retrieve catalog products | `category`, `search`, `sort`, `deals`, `bestsellers` |
| `GET` | `/api/products/deals` | Retrieve products with active discounts | None |
| `GET` | `/api/products/categories` | Retrieve department counts | None |
| `GET` | `/api/products/:id` | Retrieve single product details by ID | None |

### 3. Order & Tracking Endpoints (`/api/orders`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/orders` | Place a new order with server-side pricing & stock decrement | **Yes (Bearer JWT)** |
| `GET` | `/api/orders` | Retrieve authenticated user's order history | **Yes (Bearer JWT)** |
| `GET` | `/api/orders/:id` | Retrieve single order details (ownership protected) | **Yes (Bearer JWT)** |
| `GET` | `/api/orders/:id/track` | Retrieve 5-stage visual delivery tracking timeline | **Yes (Bearer JWT)** |

---

## 🛡️ Database Schema (SQLite)

- **`users`**: `id`, `full_name`, `email` (UNIQUE), `password_hash` (bcrypt), `created_at`
- **`products`**: `id` (PK), `name`, `category`, `category_name`, `price`, `original_price`, `rating`, `reviews_count`, `image`, `description`, `badge`, `in_stock`, `stock_quantity`, `features` (JSON string), `created_at`
- **`orders`**: `id` (PK), `order_number` (UNIQUE), `user_id` (FK), `subtotal`, `discount_amount`, `shipping_fee`, `tax_amount`, `total_amount`, `full_name`, `email`, `phone_number`, `shipping_address`, `city`, `state`, `zip_code`, `payment_method`, `status`, `tracking_status`, `estimated_delivery`, `created_at`
- **`order_items`**: `id` (PK), `order_id` (FK), `product_id`, `product_name`, `unit_price`, `quantity`, `item_total`, `image`

---

## 🎨 Quality & Verification Standards

- **100% Backend Test Pass Rate**: 52 / 52 test assertions pass.
- **0 Oxlint Warnings & Errors**: Tested across all JavaScript/JSX files with `npx oxlint`.
- **Zero Production Build Errors**: Passes `npm run build` with Vite.
- **End-to-End Browser QA**: Verified with live browser testing for Indian Rupee formatting, empty initial cart, deliberate add-to-cart, user authentication, checkout, and 5-stage order tracking.
