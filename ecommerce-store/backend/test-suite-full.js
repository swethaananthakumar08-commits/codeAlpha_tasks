const http = require('http');
const db = require('./src/config/db');

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path,
      method,
      headers
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTestSuite() {
  console.log('====================================================');
  console.log('       NEXAMART COMPREHENSIVE BACKEND TEST SUITE     ');
  console.log('====================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  function assert(condition, message) {
    totalTests++;
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passedTests++;
    } else {
      console.error(`  [FAIL] ${message}`);
      process.exitCode = 1;
    }
  }

  try {
    // TEST 1: Health Check
    console.log('TEST GROUP 1: Server Health & Status');
    const health = await request('GET', '/api/health');
    assert(health.status === 200, 'Health endpoint returns HTTP 200');
    assert(health.body.status === 'ok', 'Health status is "ok"');

    // TEST 2: Products API (SQLite Queries & 32+ Catalogue)
    console.log('\nTEST GROUP 2: Products API (32 Products & Indian Catalog)');
    const allProducts = await request('GET', '/api/products');
    assert(allProducts.status === 200, 'GET /api/products returns HTTP 200');
    assert(allProducts.body.count >= 32, `GET /api/products returns full catalogue of at least 32 products (received: ${allProducts.body.count})`);
    assert(Array.isArray(allProducts.body.products[0].features), 'Features field is properly parsed as JSON array');

    // Category filtering (8 products per category)
    const books = await request('GET', '/api/products?category=books');
    assert(books.status === 200, 'GET /api/products?category=books returns HTTP 200');
    assert(books.body.count === 8, `Category filtering returns exact count of 8 books (received: ${books.body.count})`);
    assert(books.body.products.every(p => p.category === 'books'), 'All returned products belong to "books" category');

    const electronics = await request('GET', '/api/products?category=electronics');
    assert(electronics.body.count === 8, `Electronics category contains 8 products (received: ${electronics.body.count})`);

    const fashion = await request('GET', '/api/products?category=fashion');
    assert(fashion.body.count === 8, `Fashion category contains 8 products (received: ${fashion.body.count})`);

    const homeKitchen = await request('GET', '/api/products?category=home-kitchen');
    assert(homeKitchen.body.count === 8, `Home & Kitchen category contains 8 products (received: ${homeKitchen.body.count})`);

    // Deals API endpoint test
    const dealsRes = await request('GET', '/api/products/deals');
    assert(dealsRes.status === 200, 'GET /api/products/deals returns HTTP 200');
    assert(dealsRes.body.count > 0, `Today's Deals endpoint returns active discounted products (count: ${dealsRes.body.count})`);

    // Search filtering
    const searchRes = await request('GET', '/api/products?search=espresso');
    assert(searchRes.status === 200, 'GET /api/products?search=espresso returns HTTP 200');
    assert(searchRes.body.count >= 1 && searchRes.body.products[0].name.includes('Espresso'), 'Search finds "BaristaTouch 15-Bar Stainless Steel Espresso Machine"');

    // Price sorting
    const sortedRes = await request('GET', '/api/products?sort=price-low');
    const prices = sortedRes.body.products.map(p => p.price);
    const isSorted = prices.every((val, i, arr) => !i || arr[i - 1] <= val);
    assert(isSorted, 'GET /api/products?sort=price-low correctly sorts ascending by price in INR');

    // TEST 3: User Registration & Password Hashing
    console.log('\nTEST GROUP 3: User Registration & Bcrypt Hashing');
    const uniqueEmail = `priya_patel_${Date.now()}@example.com`;
    const regRes = await request('POST', '/api/auth/register', {
      fullName: 'Priya Patel',
      email: uniqueEmail,
      password: 'securePassword456'
    });
    assert(regRes.status === 201, 'POST /api/auth/register returns HTTP 201 Created');
    assert(Boolean(regRes.body.token), 'Registration immediately returns a valid JWT token');
    assert(regRes.body.user.email === uniqueEmail, 'Registered user email matches input');

    // Verify user in SQLite has hashed password, not plaintext!
    const dbUser = db.prepare("SELECT password_hash FROM users WHERE email = ?").get(uniqueEmail);
    assert(Boolean(dbUser), 'User record was committed to SQLite database');
    assert(dbUser.password_hash !== 'securePassword456', 'Password is NOT stored in plain text');
    assert(dbUser.password_hash.startsWith('$2'), 'Password hash is verified bcrypt salt hash');

    // Prevent duplicate registration
    const dupRes = await request('POST', '/api/auth/register', {
      fullName: 'Duplicate Tester',
      email: uniqueEmail,
      password: 'anotherPassword'
    });
    assert(dupRes.status === 409, 'Duplicate registration rejected with HTTP 409 Conflict');

    // TEST 4: Login & Authentication
    console.log('\nTEST GROUP 4: Login & JWT Authentication');
    const loginGood = await request('POST', '/api/auth/login', {
      email: uniqueEmail,
      password: 'securePassword456'
    });
    assert(loginGood.status === 200, 'Login with correct credentials returns HTTP 200');
    assert(Boolean(loginGood.body.token), 'Login returns JWT token');
    const userAToken = loginGood.body.token;

    // Login with bad password
    const loginBad = await request('POST', '/api/auth/login', {
      email: uniqueEmail,
      password: 'wrongPassword'
    });
    assert(loginBad.status === 401, 'Login with incorrect password returns HTTP 401 Unauthorized');

    // Profile verification via JWT
    const meRes = await request('GET', '/api/auth/me', null, userAToken);
    assert(meRes.status === 200, 'GET /api/auth/me with Bearer token returns HTTP 200');
    assert(meRes.body.user.email === uniqueEmail, 'Profile payload matches authenticated user');

    // Demo Indian Account Login
    const demoLogin = await request('POST', '/api/auth/login', {
      email: 'aarav.sharma@example.com',
      password: 'password123'
    });
    assert(demoLogin.status === 200, 'Indian Demo Account (aarav.sharma@example.com) logs in successfully');
    assert(demoLogin.body.user.fullName === 'Aarav Sharma', 'Demo user name is "Aarav Sharma"');

    // TEST 5: Order Placement with Server-Side Pricing & Indian Address Validation
    console.log('\nTEST GROUP 5: Indian Order Placement & Server-Side Pricing');
    const orderPayload = {
      items: [
        {
          id: 'prod-elec-3',
          name: 'Chronos Horizon AMOLED Smartwatch',
          quantity: 1
        },
        {
          id: 'prod-book-1',
          name: 'Modern Indian Architecture & Sustainable Living',
          quantity: 2
        }
      ],
      discountPercent: 10,
      fullName: 'Priya Patel',
      email: uniqueEmail,
      phoneNumber: '9876543210',
      shippingAddress: '402 Sunrise Heights, M.G. Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560001',
      paymentMethod: 'upi'
    };

    const placeOrderRes = await request('POST', '/api/orders', orderPayload, userAToken);
    assert(placeOrderRes.status === 201, 'POST /api/orders returns HTTP 201 Created');
    assert(placeOrderRes.body.order.orderNumber.startsWith('NEXA-IN-'), 'Generates valid NEXA-IN-XXXXXX Indian order number');
    
    // Server-side calculation verification:
    // prod-elec-3: ₹2,999 * 1 = ₹2,999
    // prod-book-1: ₹799 * 2 = ₹1,598
    // Subtotal: ₹4,597
    // 10% Discount: ₹460
    // Taxable: ₹4,137
    // Shipping: ₹0 (since >= ₹999)
    // 18% GST Tax: ₹745
    // Grand Total: ₹4,882
    const createdOrder = placeOrderRes.body.order;
    assert(createdOrder.subtotal === 4597, `Server accurately calculated subtotal from SQLite: ₹${createdOrder.subtotal}`);
    assert(createdOrder.discountAmount === 460, `Server accurately calculated 10% discount: ₹${createdOrder.discountAmount}`);
    assert(createdOrder.shippingFee === 0, 'Server applied free shipping for order > ₹999');
    assert(createdOrder.taxAmount === 745, `Server accurately calculated 18% GST: ₹${createdOrder.taxAmount}`);
    assert(createdOrder.totalAmount === 4882, `Server accurately calculated grand total: ₹${createdOrder.totalAmount}`);

    const placedOrderId = createdOrder.id;

    // Verify row directly in SQLite
    const sqliteOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(placedOrderId);
    assert(Boolean(sqliteOrder), 'Order row exists in SQLite "orders" table');
    assert(sqliteOrder.total_amount === 4882, 'Total amount saved correctly in SQLite in INR');
    assert(sqliteOrder.phone_number === '9876543210', '10-digit Indian phone number recorded');
    assert(sqliteOrder.zip_code === '560001', '6-digit Indian PIN code recorded');

    // TEST 6: Order Tracking Endpoint
    console.log('\nTEST GROUP 6: Order Tracking & Timeline');
    const trackRes = await request('GET', `/api/orders/${placedOrderId}/track`, null, userAToken);
    assert(trackRes.status === 200, 'GET /api/orders/:id/track returns HTTP 200');
    assert(Array.isArray(trackRes.body.tracking.stages), 'Returns 5-step delivery tracking stages');
    assert(trackRes.body.tracking.stages.length === 5, 'Contains 5 delivery timeline milestones');
    assert(Boolean(trackRes.body.tracking.estimatedDelivery), 'Provides estimated delivery date');

    // TEST 7: User Isolation & Cross-Account Security
    console.log('\nTEST GROUP 7: User Order Isolation (Security)');
    // Register User B
    const userBEmail = `raj_malhotra_${Date.now()}@example.com`;
    const regB = await request('POST', '/api/auth/register', {
      fullName: 'Raj Malhotra',
      email: userBEmail,
      password: 'passwordRaj123'
    });
    const userBToken = regB.body.token;

    // User A fetches their orders
    const userAOrders = await request('GET', '/api/orders', null, userAToken);
    assert(userAOrders.status === 200, 'User A can fetch their order history');
    assert(userAOrders.body.orders.some(o => o.id === placedOrderId), 'User A sees their newly placed order');

    // User B fetches their orders (must be empty!)
    const userBOrders = await request('GET', '/api/orders', null, userBToken);
    assert(userBOrders.status === 200, 'User B can fetch their order history');
    assert(userBOrders.body.count === 0, 'User B has 0 orders (does NOT see User A\'s orders)');

    // User B attempts to access User A's order by ID directly
    const crossAccess = await request('GET', `/api/orders/${placedOrderId}`, null, userBToken);
    assert(crossAccess.status === 404, 'User B blocked from accessing User A\'s order by ID (HTTP 404)');

    // User B attempts to track User A's order
    const crossTrack = await request('GET', `/api/orders/${placedOrderId}/track`, null, userBToken);
    assert(crossTrack.status === 404, 'User B blocked from tracking User A\'s order (HTTP 404)');

    // Unauthenticated request rejected
    const unauthOrders = await request('GET', '/api/orders', null, null);
    assert(unauthOrders.status === 401, 'Unauthenticated order history request returns HTTP 401');

    console.log('\n====================================================');
    console.log(`TEST SUMMARY: ${passedTests} / ${totalTests} assertions passed (${Math.round(passedTests/totalTests*100)}%)`);
    console.log('====================================================\n');

    process.exit(passedTests === totalTests ? 0 : 1);
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runTestSuite();
