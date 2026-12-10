const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

// Ensure data directory exists
const dbDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = process.env.DB_PATH 
  ? path.resolve(__dirname, '../../', process.env.DB_PATH)
  : path.join(dbDir, 'nexamart.db');

const db = new Database(dbPath);

// Enable foreign keys and Write-Ahead Logging for speed and durability
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

// Initialize database schema and run safe migrations
function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      category_name TEXT NOT NULL,
      price REAL NOT NULL,
      original_price REAL,
      rating REAL NOT NULL DEFAULT 4.5,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      image TEXT NOT NULL,
      description TEXT NOT NULL,
      badge TEXT,
      in_stock INTEGER NOT NULL DEFAULT 1,
      stock_quantity INTEGER NOT NULL DEFAULT 50,
      features TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      shipping_fee REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone_number TEXT,
      shipping_address TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      zip_code TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'upi',
      status TEXT NOT NULL DEFAULT 'Processing',
      tracking_status TEXT NOT NULL DEFAULT 'Order Placed',
      estimated_delivery TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      item_total REAL NOT NULL,
      image TEXT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
  `);

  // Safe schema migrations for existing database files
  runMigrations();

  // Populate or update product catalog (32+ items in INR) and demo users
  seedData();
}

function runMigrations() {
  const ordersColumns = db.prepare("PRAGMA table_info(orders)").all().map(c => c.name);
  if (!ordersColumns.includes('phone_number')) {
    try { db.exec("ALTER TABLE orders ADD COLUMN phone_number TEXT;"); } catch {}
  }
  if (!ordersColumns.includes('tracking_status')) {
    try { db.exec("ALTER TABLE orders ADD COLUMN tracking_status TEXT NOT NULL DEFAULT 'Order Placed';"); } catch {}
  }
  if (!ordersColumns.includes('estimated_delivery')) {
    try { db.exec("ALTER TABLE orders ADD COLUMN estimated_delivery TEXT;"); } catch {}
  }

  const productsColumns = db.prepare("PRAGMA table_info(products)").all().map(c => c.name);
  if (!productsColumns.includes('stock_quantity')) {
    try { db.exec("ALTER TABLE products ADD COLUMN stock_quantity INTEGER NOT NULL DEFAULT 50;"); } catch {}
  }
}

// 32 Curated Products across 4 Categories with realistic INR pricing
const CATALOG_PRODUCTS = [
  // ==================== ELECTRONICS (8 PRODUCTS) ====================
  {
    id: 'prod-elec-1',
    name: 'AeroPulse Wireless ANC Headphones with 45h Battery',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 4999,
    originalPrice: 7999,
    rating: 4.9,
    reviewsCount: 1840,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80',
    description: 'Active hybrid noise cancellation with 40mm titanium drivers, ultra-soft protein leather ear cushions, environmental mic for crystal-clear calls, and Type-C fast charging.',
    badge: 'Deal of the Day',
    inStock: 1,
    stockQuantity: 45,
    features: JSON.stringify(['Active Noise Cancellation (up to 35dB)', '45 Hours Playtime', 'Bluetooth 5.3 Multi-point', 'Ultra-low Latency Gaming Mode'])
  },
  {
    id: 'prod-elec-2',
    name: 'LumixPro Ultra 4K Smart Android TV Projector',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 34999,
    originalPrice: 49999,
    rating: 4.8,
    reviewsCount: 680,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80',
    description: 'Cinematic 4K UHD home theatre projection with 2800 ANSI Lumens, built-in Dolby Atmos certified speakers, auto-focus, electric keystone, and Android TV with OTT apps.',
    badge: 'Save ₹15,000',
    inStock: 1,
    stockQuantity: 20,
    features: JSON.stringify(['True 4K UHD (3840 x 2160)', '2800 ANSI Lumens High Brightness', 'Dual 15W Harman Kardon Audio', 'Auto-Focus & Keystone Correction'])
  },
  {
    id: 'prod-elec-3',
    name: 'Chronos Horizon AMOLED Smartwatch with Bluetooth Calling',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 2999,
    originalPrice: 4999,
    rating: 4.7,
    reviewsCount: 1420,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80',
    description: '1.43-inch Always-On Super AMOLED display, premium metallic unibody, real-time SpO2 and heart-rate tracking, 110+ sports modes, and 10-day battery endurance.',
    badge: 'Trending',
    inStock: 1,
    stockQuantity: 60,
    features: JSON.stringify(['1.43" Super AMOLED Always-on Display', 'Bluetooth Calling with Built-in Mic & Speaker', '24/7 SpO2 & Heart Rate Tracking', 'IP68 Water & Dust Resistant'])
  },
  {
    id: 'prod-elec-4',
    name: 'Apex Mechanical RGB Gaming Keyboard (Hot-Swappable)',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 3499,
    originalPrice: 5499,
    rating: 4.8,
    reviewsCount: 712,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=700&q=80',
    description: 'Hot-swappable custom red linear switches, CNC machined aluminum top frame, sound-dampening silicone foam, per-key RGB backlighting, and braided detachable Type-C cable.',
    badge: 'Popular',
    inStock: 1,
    stockQuantity: 35,
    features: JSON.stringify(['Hot-Swappable Linear Red Switches', 'CNC Anodized Aluminum Top Plate', 'Double-shot PBT Keycaps', 'Per-Key Dynamic RGB Backlight'])
  },
  {
    id: 'prod-elec-5',
    name: 'SonicBlast 60W Bluetooth Soundbar with Wired Subwoofer',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 4299,
    originalPrice: 7999,
    rating: 4.7,
    reviewsCount: 890,
    image: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=700&q=80',
    description: 'Room-filling 60W RMS sound output powered by dual full-range drivers and a deep bass subwoofer. Features Optical, HDMI ARC, AUX, and Bluetooth 5.3 inputs.',
    badge: '46% OFF',
    inStock: 1,
    stockQuantity: 30,
    features: JSON.stringify(['60W Peak Audio Output', 'HDMI ARC, Optical & Bluetooth 5.3', 'Dedicated EQ Modes (Movies, Music, News)', 'Wireless Remote Included'])
  },
  {
    id: 'prod-elec-6',
    name: 'UltraFast 20,000mAh 65W Power Bank with Power Delivery',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 1899,
    originalPrice: 3299,
    rating: 4.8,
    reviewsCount: 1650,
    image: 'https://images.unsplash.com/photo-1609592424109-dd9892f1b177?auto=format&fit=crop&w=700&q=80',
    description: 'Heavy duty 20000mAh lithium-polymer power bank capable of charging laptops, tablets, and phones at blazing 65W PD speeds. Equipped with digital LED battery percentage indicator.',
    badge: 'Bestseller',
    inStock: 1,
    stockQuantity: 80,
    features: JSON.stringify(['65W PD Ultra-Fast Charging for Laptops', 'Triple Output Ports (2x Type-C, 1x USB-A)', 'Digital LED Real-time Battery Indicator', '12-Layer Advanced Circuit Protection'])
  },
  {
    id: 'prod-elec-7',
    name: 'HyperGlide Wireless Ergonomic Optical Mouse',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 1299,
    originalPrice: 2199,
    rating: 4.6,
    reviewsCount: 940,
    image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=700&q=80',
    description: 'Natural hand-contoured ergonomic design preventing wrist strain during long work sessions. Silent clicks, adjustable DPI up to 4000, and dual-mode (Bluetooth + 2.4GHz dongle).',
    badge: 'Top Rated',
    inStock: 1,
    stockQuantity: 55,
    features: JSON.stringify(['Ergonomic Wrist-Comfort Design', 'Dual Mode: Bluetooth 5.2 + 2.4GHz', 'Silent Mechanical Micro-switches', 'Up to 18-Month Battery Life'])
  },
  {
    id: 'prod-elec-8',
    name: 'NexaCam 2K 360° Smart Home Wi-Fi Security Camera',
    category: 'electronics',
    categoryName: 'Electronics',
    price: 2499,
    originalPrice: 4499,
    rating: 4.7,
    reviewsCount: 1120,
    image: 'https://images.unsplash.com/photo-1557862921-37829c790f19?auto=format&fit=crop&w=700&q=80',
    description: 'Crystal-clear 2K 1296p resolution with 360-degree pan-tilt coverage, AI human motion detection, enhanced infrared night vision, two-way audio talk, and cloud/microSD storage.',
    badge: 'Smart Pick',
    inStock: 1,
    stockQuantity: 40,
    features: JSON.stringify(['2K 1296p Ultra HD Resolution', '360° Panoramic Pan & Tilt Coverage', 'AI Human Motion Detection & Alerts', 'Two-Way Audio with Built-in Speaker'])
  },

  // ==================== FASHION (8 PRODUCTS) ====================
  {
    id: 'prod-fash-1',
    name: 'Pure Khadi Linen Casual Mandarin Collar Shirt',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 1299,
    originalPrice: 2499,
    rating: 4.8,
    reviewsCount: 890,
    image: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=700&q=80',
    description: 'Crafted from breathable 100% natural khadi linen fabric. Features modern mandarin collar, tailored slim fit, coconut shell buttons, and garment-washed softness for tropical comfort.',
    badge: 'Deal of the Day',
    inStock: 1,
    stockQuantity: 50,
    features: JSON.stringify(['100% Handspun Khadi Linen', 'Mandarin Band Collar Silhouette', 'Breathable & Sweat-Absorbent', 'Eco-friendly Coconut Buttons'])
  },
  {
    id: 'prod-fash-2',
    name: 'Artisan Vegetable-Tanned Genuine Leather Laptop Bag',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 2999,
    originalPrice: 4999,
    rating: 4.9,
    reviewsCount: 1240,
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80',
    description: 'Full-grain vegetable-tanned genuine leather messenger bag with padded 15.6-inch laptop compartment, antique brass hardware, organized pen/card slots, and adjustable shoulder strap.',
    badge: 'Bestseller',
    inStock: 1,
    stockQuantity: 30,
    features: JSON.stringify(['100% Genuine Full-Grain Leather', 'Padded Sleeve for up to 15.6" Laptop', 'Solid Brass Anti-Rust Buckles', 'Reinforced Heavy-Duty Stitching'])
  },
  {
    id: 'prod-fash-3',
    name: 'CloudStrider Eco-Knit Lightweight Running Shoes',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 1999,
    originalPrice: 3499,
    rating: 4.7,
    reviewsCount: 1530,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80',
    description: 'Ultra-lightweight running sneakers with responsive high-rebound EVA foam sole. Breathable engineered mesh upper prevents heat buildup during jogging or daily commutes.',
    badge: 'Trending',
    inStock: 1,
    stockQuantity: 65,
    features: JSON.stringify(['Rebound Cushioning EVA Midsole', 'Breathable Seamless Engineered Mesh', 'Anti-Slip Grippy Rubber Outsole', 'Orthotic Arch Support Insole'])
  },
  {
    id: 'prod-fash-4',
    name: 'Polarized UV400 Titanium Aviator Sunglasses',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 999,
    originalPrice: 1999,
    rating: 4.6,
    reviewsCount: 810,
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=700&q=80',
    description: 'Aerospace-grade featherlight titanium alloy frame with scratch-resistant polarized TAC lenses. Blocks 100% harmful UVA/UVB rays and eliminates road glare.',
    badge: '50% OFF',
    inStock: 1,
    stockQuantity: 70,
    features: JSON.stringify(['100% UV400 Polarized Protection', 'Ultra-Lightweight Titanium Frame', 'Anti-Reflective Hydrophobic Coating', 'Protective Hard Case & Cleaning Cloth Included'])
  },
  {
    id: 'prod-fash-5',
    name: 'Banarasi Art Silk Jacquard Woven Festive Saree',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 2499,
    originalPrice: 4999,
    rating: 4.9,
    reviewsCount: 970,
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=700&q=80',
    description: 'Rich royal Banarasi art silk woven with intricate golden zari floral motifs, broad contrasting pallu, and unstitched blouse piece. Perfect for festive celebrations, weddings, and rituals.',
    badge: 'Festive Pick',
    inStock: 1,
    stockQuantity: 40,
    features: JSON.stringify(['Traditional Intricate Zari Weave', 'Rich Grand Border & Heavy Pallu', 'Includes 0.8m Matching Blouse Piece', 'Luxurious Silk Feel & Drape'])
  },
  {
    id: 'prod-fash-6',
    name: 'Tailored Slim Fit Stretch Denim Indigo Jeans',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 1499,
    originalPrice: 2799,
    rating: 4.7,
    reviewsCount: 1140,
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=700&q=80',
    description: 'Premium stretchable denim cotton blend offering all-day flexibility and shape retention. Finished with classic five-pocket styling, sturdy YKK brass zip fly, and rich deep indigo wash.',
    badge: 'Popular',
    inStock: 1,
    stockQuantity: 55,
    features: JSON.stringify(['98% Cotton with 2% Elastane Stretch', 'Classic 5-Pocket Western Styling', 'Durable YKK Metal Zipper', 'Fade-Resistant Deep Indigo Wash'])
  },
  {
    id: 'prod-fash-7',
    name: 'Artisan Embroidered Cotton Kurta & Pajama Set',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 1799,
    originalPrice: 3299,
    rating: 4.8,
    reviewsCount: 760,
    image: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=700&q=80',
    description: '100% combed breathable cotton with subtle thread embroidery along the placket and mandarin collar. Includes comfortable drawstring pajama for festive and ethnic occasions.',
    badge: 'Ethnic Special',
    inStock: 1,
    stockQuantity: 45,
    features: JSON.stringify(['100% Breathable Fine Combed Cotton', 'Elegant Lucknowi Inspired Thread Work', 'Includes Comfortable Drawstring Bottoms', 'Machine Washable & Color Fast'])
  },
  {
    id: 'prod-fash-8',
    name: 'WeatherShield Breathable Windcheater Jacket',
    category: 'fashion',
    categoryName: 'Fashion',
    price: 1699,
    originalPrice: 2999,
    rating: 4.6,
    reviewsCount: 680,
    image: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=700&q=80',
    description: 'Windproof and water-repellent micro-poly shell with soft mesh inner lining, concealable hood, zippered side pockets, and elasticated cuffs for biking and active travel.',
    badge: '43% OFF',
    inStock: 1,
    stockQuantity: 50,
    features: JSON.stringify(['Water-Repellent DWR Coated Fabric', 'Concealable Protective Rain Hood', 'Breathable Interior Mesh Lining', 'Reflective Night-Safety Accents'])
  },

  // ==================== HOME & KITCHEN (8 PRODUCTS) ====================
  {
    id: 'prod-home-1',
    name: 'BaristaTouch 15-Bar Stainless Steel Espresso Machine',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 14999,
    originalPrice: 22999,
    rating: 4.9,
    reviewsCount: 890,
    image: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=700&q=80',
    description: 'Authentic 15-bar Italian pressure pump with rapid thermo-block heating system ready in 40 seconds. Includes high-pressure stainless micro-foam steam wand for lattes and cappuccinos.',
    badge: 'Deal of the Day',
    inStock: 1,
    stockQuantity: 25,
    features: JSON.stringify(['15-Bar High Pressure Italian Pump', 'Commercial Micro-foam Steam Wand', 'Dual Temperature Control Thermostats', '1.5L Removable Transparent Water Tank'])
  },
  {
    id: 'prod-home-2',
    name: 'Enameled Cast Iron Dutch Oven & Biryani Pot (6.5 L)',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 3499,
    originalPrice: 5999,
    rating: 4.9,
    reviewsCount: 1640,
    image: 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=700&q=80',
    description: 'Heavy duty enameled cast iron delivering superior heat retention and uniform distribution. Perfect for slow-cooked curries, dum biryani, sourdough baking, and roasts.',
    badge: 'Bestseller',
    inStock: 1,
    stockQuantity: 40,
    features: JSON.stringify(['Heavy Cast Iron Core (Oven Safe to 260°C)', 'Glossy Non-Reactive Enamel Coating', 'Self-Basting Spikes on Tight-Fitting Lid', 'Suitable for Induction, Gas & Ceramic'])
  },
  {
    id: 'prod-home-3',
    name: 'PureAir H13 True HEPA Smart Room Air Purifier',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 7999,
    originalPrice: 12999,
    rating: 4.8,
    reviewsCount: 780,
    image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=700&q=80',
    description: 'Medical-grade H13 True HEPA filtration capturing 99.97% of airborne PM2.5 pollutants, smoke, dust, and allergens. Features real-time AQI colour ring, whisper-quiet sleep mode, and smart timer.',
    badge: 'Top Rated',
    inStock: 1,
    stockQuantity: 30,
    features: JSON.stringify(['H13 True HEPA + Activated Carbon Filter', 'Effective Coverage up to 450 Sq. Ft.', 'Real-time Laser PM2.5 Air Sensor', 'Ultra-Quiet 24dB Sleep Mode'])
  },
  {
    id: 'prod-home-4',
    name: 'Handcrafted Ceramic Dinner Set (16 Pieces Microwave Safe)',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 2299,
    originalPrice: 3999,
    rating: 4.7,
    reviewsCount: 520,
    image: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=700&q=80',
    description: 'Artisan studio stoneware finished in matte reactive glaze. Includes 4 dinner plates, 4 quarter plates, 4 curry bowls, and 4 mugs. 100% lead-free, microwave, and dishwasher safe.',
    badge: 'Popular',
    inStock: 1,
    stockQuantity: 40,
    features: JSON.stringify(['16-Piece Complete Dining Service for 4', 'Lead-Free & Cadmium-Free Stoneware', 'Microwave, Oven & Dishwasher Safe', 'Scratch-Resistant Matte Artisan Finish'])
  },
  {
    id: 'prod-home-5',
    name: 'QuickGrind 750W Heavy Duty Mixer Grinder with 3 Jars',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 2899,
    originalPrice: 4599,
    rating: 4.8,
    reviewsCount: 1410,
    image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=700&q=80',
    description: '100% pure copper wound 750-watt motor designed for tough Indian grinding: idli batter, turmeric, roasted spices, and chutneys. Equipped with 3 stainless steel jars with flow breakers.',
    badge: 'Kitchen Must-Have',
    inStock: 1,
    stockQuantity: 50,
    features: JSON.stringify(['750W 100% Copper Winding Motor', '3 Food-Grade Stainless Steel Jars', 'Hardened Stainless Steel Grinding Blades', 'Overload Protection Tripper Switch'])
  },
  {
    id: 'prod-home-6',
    name: 'InstaCook 4.5L Digital Touch Electric Air Fryer',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 4499,
    originalPrice: 7999,
    rating: 4.8,
    reviewsCount: 920,
    image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=700&q=80',
    description: 'Rapid 360-degree air circulation technology that fries samosas, chicken tikka, and french fries with up to 85% less oil. Digital touchscreen with 8 preset one-touch cooking modes.',
    badge: '44% OFF',
    inStock: 1,
    stockQuantity: 35,
    features: JSON.stringify(['Rapid 360° Air Crisp Vortex Heating', '8 Pre-Set Digital One-Touch Menus', 'Non-Stick Dishwasher Safe Detachable Basket', 'Auto Shut-Off & Overheat Protection'])
  },
  {
    id: 'prod-home-7',
    name: 'Copper Infused Insulated Stainless Steel Water Bottle (1L)',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 799,
    originalPrice: 1499,
    rating: 4.7,
    reviewsCount: 1350,
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80',
    description: 'Double-walled vacuum insulated bottle with internal copper layer. Keeps water steaming hot for 18 hours or ice cold for 24 hours. BPA-free food-grade 18/8 stainless steel with leak-proof cap.',
    badge: 'Trending',
    inStock: 1,
    stockQuantity: 90,
    features: JSON.stringify(['Double-Wall Vacuum Insulation with Copper Layer', '24 Hours Cold / 18 Hours Hot Retention', 'BPA-Free Food Grade 18/8 Stainless Steel', '100% Sweat-Proof & Leak-Proof Cap'])
  },
  {
    id: 'prod-home-8',
    name: 'EcoAroma Essential Oil Ultrasonic Cool Mist Diffuser',
    category: 'home-kitchen',
    categoryName: 'Home & Kitchen',
    price: 1199,
    originalPrice: 1999,
    rating: 4.6,
    reviewsCount: 640,
    image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=700&q=80',
    description: '500ml capacity ultrasonic aromatherapy humidifier with natural wood grain finish, 7 soothing LED ambient colors, 4 timer settings, and automatic waterless shutoff for relaxing sleep.',
    badge: 'Home Spa',
    inStock: 1,
    stockQuantity: 45,
    features: JSON.stringify(['500ml Large Water Capacity (10h Runtime)', 'Whisper Quiet Ultrasonic Vibration (20dB)', '7 Color Ambient Mood Lighting', 'Automatic Waterless Safety Shut-off'])
  },

  // ==================== BOOKS (8 PRODUCTS) ====================
  {
    id: 'prod-book-1',
    name: 'Modern Indian Architecture & Sustainable Living (Hardcover)',
    category: 'books',
    categoryName: 'Books',
    price: 799,
    originalPrice: 1299,
    rating: 4.9,
    reviewsCount: 710,
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=700&q=80',
    description: 'A lavish collector edition examining iconic contemporary Indian architectural structures, eco-vernacular techniques, courtyard climatology, and mindful urban spaces.',
    badge: 'Hardcover',
    inStock: 1,
    stockQuantity: 40,
    features: JSON.stringify(['Premium Clothbound Hardcover Edition', 'Over 350 Full-Color Photographs & Blueprints', 'Foreword by Renowned Indian Architects', 'Archival Quality Acid-Free Paper'])
  },
  {
    id: 'prod-book-2',
    name: 'The Quantum Mind: AI, Consciousness & Future Frontiers',
    category: 'books',
    categoryName: 'Books',
    price: 499,
    originalPrice: 799,
    rating: 4.8,
    reviewsCount: 1850,
    image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80',
    description: 'An exhilarating exploration of quantum computation, neural interfaces, artificial general intelligence, and the evolutionary next century of human consciousness.',
    badge: '#1 Bestseller',
    inStock: 1,
    stockQuantity: 75,
    features: JSON.stringify(['International Bestseller', 'Includes Detailed Explanatory Diagrams', 'Paperback 368 Pages', 'Glossary of Quantum & Neural Concepts'])
  },
  {
    id: 'prod-book-3',
    name: 'Flavours of India: Science of Regional Gastronomy',
    category: 'books',
    categoryName: 'Books',
    price: 649,
    originalPrice: 999,
    rating: 4.9,
    reviewsCount: 940,
    image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=700&q=80',
    description: 'Deconstructs the chemistry of spice roasting, tadka oil infusion, fermentation mechanics, and umami balances across Kerala, Kashmir, Bengal, and Gujarat culinary traditions.',
    badge: 'Award Winner',
    inStock: 1,
    stockQuantity: 50,
    features: JSON.stringify(['Over 120 Authentic Master Recipes', 'Molecular Culinary Breakdown of Spices', 'Step-by-Step Color Photography', 'Smyth-Sewn Lie-Flat Kitchen Binding'])
  },
  {
    id: 'prod-book-4',
    name: 'Deep Focus: Mastering High Productivity in a Distracted World',
    category: 'books',
    categoryName: 'Books',
    price: 399,
    originalPrice: 599,
    rating: 4.7,
    reviewsCount: 2410,
    image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=700&q=80',
    description: 'Actionable cognitive protocols, attention management rituals, and digital detox strategies to produce elite-level creative output in modern high-distraction environments.',
    badge: 'Popular',
    inStock: 1,
    stockQuantity: 90,
    features: JSON.stringify(['Evidence-Backed Attention Frameworks', 'Includes Printable Habit Checklists', 'Practical Time-Blocking Templates', 'Compact Travel Friendly Format'])
  },
  {
    id: 'prod-book-5',
    name: 'The Psychology of Money: Timeless Lessons on Wealth',
    category: 'books',
    categoryName: 'Books',
    price: 349,
    originalPrice: 499,
    rating: 4.9,
    reviewsCount: 4890,
    image: 'https://images.unsplash.com/photo-1592496431122-2349e0fbc666?auto=format&fit=crop&w=700&q=80',
    description: '19 short stories exploring the strange ways people think about money and teaching how to make better sense of life, ego, investment risk, and true personal freedom.',
    badge: 'Bestseller',
    inStock: 1,
    stockQuantity: 120,
    features: JSON.stringify(['Global Multi-Million Copy Bestseller', 'Accessible Non-Technical Prose', 'Practical Lessons on Long-Term Wealth', 'Paperback Edition 256 Pages'])
  },
  {
    id: 'prod-book-6',
    name: 'India Unbound: From Independence to the Information Age',
    category: 'books',
    categoryName: 'Books',
    price: 449,
    originalPrice: 699,
    rating: 4.8,
    reviewsCount: 1320,
    image: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=700&q=80',
    description: 'A riveting narrative tracing the economic transformation of modern India from British colonial aftermath, the license raj era, through the 1991 reforms to becoming a global tech powerhouse.',
    badge: 'Classic Read',
    inStock: 1,
    stockQuantity: 60,
    features: JSON.stringify(['Acclaimed Modern Indian History', 'Comprehensive Economic Analysis', 'Engaging Biographical Profiles', 'Paperback 432 Pages'])
  },
  {
    id: 'prod-book-7',
    name: 'Atomic Habits: Proven Framework to Build Good Habits',
    category: 'books',
    categoryName: 'Books',
    price: 499,
    originalPrice: 799,
    rating: 4.9,
    reviewsCount: 5600,
    image: 'https://images.unsplash.com/photo-1532012164546-f432f2e3edd4?auto=format&fit=crop&w=700&q=80',
    description: 'Transform your life with small 1% daily increments. A world-renowned guide explaining how cues, cravings, responses, and rewards reshape human behavior permanently.',
    badge: 'Top Rated',
    inStock: 1,
    stockQuantity: 100,
    features: JSON.stringify(['Over 15 Million Copies Sold Worldwide', 'The Four Laws of Behavior Change', 'Includes Habit Loop Diagrams', 'Paperback 320 Pages'])
  },
  {
    id: 'prod-book-8',
    name: 'Wings of Fire: An Autobiography of Dr. A.P.J. Abdul Kalam',
    category: 'books',
    categoryName: 'Books',
    price: 299,
    originalPrice: 450,
    rating: 4.9,
    reviewsCount: 6800,
    image: 'https://images.unsplash.com/photo-1495640388908-05fa85288e61?auto=format&fit=crop&w=700&q=80',
    description: 'The deeply inspiring journey of a boy from Rameswaram who rose through dedication and scientific perseverance to lead India’s space and missile programs, and become the People’s President.',
    badge: 'Inspiring Icon',
    inStock: 1,
    stockQuantity: 150,
    features: JSON.stringify(['Legendary Autobiography of Dr. Kalam', 'Chronicles ISRO & DRDO Milestones', 'Inspiring Lessons for Students & Youth', 'Includes Archival Photographs'])
  }
];

function seedData() {
  const upsertProduct = db.prepare(`
    INSERT INTO products (
      id, name, category, category_name, price, original_price, 
      rating, reviews_count, image, description, badge, in_stock, stock_quantity, features
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      category = excluded.category,
      category_name = excluded.category_name,
      price = excluded.price,
      original_price = excluded.original_price,
      rating = excluded.rating,
      reviews_count = excluded.reviews_count,
      image = excluded.image,
      description = excluded.description,
      badge = excluded.badge,
      in_stock = excluded.in_stock,
      stock_quantity = excluded.stock_quantity,
      features = excluded.features;
  `);

  const upsertMany = db.transaction((products) => {
    for (const p of products) {
      upsertProduct.run(
        p.id, p.name, p.category, p.categoryName, p.price, p.originalPrice,
        p.rating, p.reviewsCount, p.image, p.description, p.badge, p.inStock,
        p.stockQuantity, p.features
      );
    }
  });

  upsertMany(CATALOG_PRODUCTS);

  // Seed Indian Demo Customer: Aarav Sharma
  const demoEmail = 'aarav.sharma@example.com';
  const existingAarav = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail);
  if (!existingAarav) {
    const hash = bcrypt.hashSync('password123', 10);
    db.prepare(`
      INSERT INTO users (full_name, email, password_hash)
      VALUES (?, ?, ?)
    `).run('Aarav Sharma', demoEmail, hash);
  }

  // Also maintain Alex demo user if someone was testing with it
  const alexEmail = 'alex.m@example.com';
  const existingAlex = db.prepare('SELECT id FROM users WHERE email = ?').get(alexEmail);
  if (!existingAlex) {
    const hash = bcrypt.hashSync('password123', 10);
    db.prepare(`
      INSERT INTO users (full_name, email, password_hash)
      VALUES (?, ?, ?)
    `).run('Aarav Sharma', alexEmail, hash);
  }
}

// Initialize on module load
initSchema();

module.exports = db;
