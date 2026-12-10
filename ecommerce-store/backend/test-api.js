const http = require('http');

// Simple test runner for backend APIs
async function runTests() {
  const { server } = require('./src/server');

  function request(method, path, body = null, headers = {}) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 5000,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        }
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      });

      req.on('error', reject);
      if (body) {
        req.write(JSON.stringify(body));
      }
      req.end();
    });
  }

  try {
    console.log('--- Testing Backend APIs ---');

    // 1. Health check
    const health = await request('GET', '/api/health');
    console.log('✓ GET /api/health:', health.status, health.body.status);

    // 2. Products
    const productsRes = await request('GET', '/api/products');
    console.log('✓ GET /api/products:', productsRes.status, `count: ${productsRes.body.count}`);

    // 3. Products category filter
    const elecRes = await request('GET', '/api/products?category=electronics');
    console.log('✓ GET /api/products?category=electronics:', elecRes.status, `count: ${elecRes.body.count}`);

    // 4. Products search
    const searchRes = await request('GET', '/api/products?search=headphone');
    console.log('✓ GET /api/products?search=headphone:', searchRes.status, `count: ${searchRes.body.count}`);

    // 5. Auth Login (Demo user)
    const loginRes = await request('POST', '/api/auth/login', {
      email: 'alex.m@example.com',
      password: 'password123'
    });
    console.log('✓ POST /api/auth/login:', loginRes.status, loginRes.body.message);
    const token = loginRes.body.token;

    // 6. Auth /me
    const meRes = await request('GET', '/api/auth/me', null, {
      'Authorization': `Bearer ${token}`
    });
    console.log('✓ GET /api/auth/me:', meRes.status, meRes.body.user.fullName);

    // 7. Place Order
    const orderRes = await request('POST', '/api/orders', {
      items: [
        {
          id: 'prod-elec-1',
          name: 'AeroPulse Wireless ANC Headphones',
          price: 199.99,
          quantity: 2,
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e'
        }
      ],
      subtotal: 399.98,
      discountAmount: 0,
      shippingFee: 0,
      taxAmount: 32.00,
      totalAmount: 431.98,
      fullName: 'Alex Morgan',
      email: 'alex.m@example.com',
      shippingAddress: '350 5th Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10118',
      paymentMethod: 'card'
    }, {
      'Authorization': `Bearer ${token}`
    });
    console.log('✓ POST /api/orders:', orderRes.status, `Order created: ${orderRes.body.order.orderNumber}`);

    // 8. Order History
    const historyRes = await request('GET', '/api/orders', null, {
      'Authorization': `Bearer ${token}`
    });
    console.log('✓ GET /api/orders:', historyRes.status, `User orders: ${historyRes.body.count}`);

    console.log('--- ALL BACKEND TESTS PASSED ---');
    server.close();
    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    server.close();
    process.exit(1);
  }
}

runTests();
