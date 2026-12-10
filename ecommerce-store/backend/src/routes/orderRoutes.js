const express = require('express');
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');
const { validateOrder } = require('../middleware/validate');

const router = express.Router();

// Helper to generate professional Indian marketplace order number
function generateOrderNumber() {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(100 + Math.random() * 900);
  return `NEXA-IN-${timestamp}${random}`;
}

// Helper to compute realistic estimated delivery date in Indian context (3-4 days from creation)
function calculateEstimatedDelivery(fromDate = new Date()) {
  const deliveryDate = new Date(fromDate);
  deliveryDate.setDate(deliveryDate.getDate() + 4);
  return deliveryDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

// Helper to construct simulated delivery tracking timeline
function buildTrackingTimeline(order) {
  const createdAt = new Date(order.created_at || Date.now());
  
  // Format stage timestamps
  const placedTime = createdAt.toLocaleDateString('en-IN', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const confirmedDate = new Date(createdAt.getTime() + 25 * 60 * 1000);
  const confirmedTime = confirmedDate.toLocaleDateString('en-IN', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const shippedDate = new Date(createdAt.getTime() + 18 * 60 * 60 * 1000);
  const shippedTime = shippedDate.toLocaleDateString('en-IN', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const status = (order.tracking_status || 'Order Confirmed').toLowerCase();

  let activeIndex = 2; // Default to Order Confirmed
  if (status.includes('placed')) activeIndex = 1;
  else if (status.includes('confirmed') || status.includes('processing')) activeIndex = 2;
  else if (status.includes('shipped') || status.includes('transit')) activeIndex = 3;
  else if (status.includes('out')) activeIndex = 4;
  else if (status.includes('delivered')) activeIndex = 5;

  const stages = [
    {
      step: 1,
      title: 'Order Placed',
      description: 'Your order was successfully recorded and submitted for verification.',
      status: activeIndex >= 1 ? (activeIndex === 1 ? 'current' : 'completed') : 'pending',
      timestamp: placedTime
    },
    {
      step: 2,
      title: 'Order Confirmed',
      description: 'Payment verified and item inventory reserved at our nearest fulfillment centre.',
      status: activeIndex >= 2 ? (activeIndex === 2 ? 'current' : 'completed') : 'pending',
      timestamp: activeIndex >= 2 ? confirmedTime : null
    },
    {
      step: 3,
      title: 'Shipped',
      description: 'Package packed, quality-checked, and handed over to express delivery courier.',
      status: activeIndex >= 3 ? (activeIndex === 3 ? 'current' : 'completed') : 'pending',
      timestamp: activeIndex >= 3 ? shippedTime : 'Expected by tomorrow'
    },
    {
      step: 4,
      title: 'Out for Delivery',
      description: 'Courier partner is out on route with your package.',
      status: activeIndex >= 4 ? (activeIndex === 4 ? 'current' : 'completed') : 'pending',
      timestamp: activeIndex >= 4 ? 'In transit' : 'Pending dispatch'
    },
    {
      step: 5,
      title: 'Delivered',
      description: 'Package delivered safely to your doorstep.',
      status: activeIndex >= 5 ? 'completed' : 'pending',
      timestamp: activeIndex >= 5 ? 'Delivered' : `Estimated by ${order.estimated_delivery || '4 days'}`
    }
  ];

  return {
    currentStep: activeIndex,
    currentStatus: stages[activeIndex - 1].title,
    stages,
    estimatedDelivery: order.estimated_delivery || calculateEstimatedDelivery(createdAt),
    isSimulatedNotice: 'Note: This is a simulated demo delivery workflow for CodeAlpha internship project verification.'
  };
}

// POST /api/orders - Transactional order placement with server-side price & stock verification
router.post('/', authenticateToken, validateOrder, (req, res, next) => {
  try {
    const {
      items,
      discountPercent = 0,
      discountAmount = 0,
      fullName,
      email,
      phoneNumber,
      shippingAddress,
      city,
      state,
      zipCode,
      pinCode,
      paymentMethod = 'upi'
    } = req.body;

    const effectivePin = (pinCode || zipCode || '').toString().trim();
    const effectivePhone = (phoneNumber || '9876543210').toString().trim();
    const customerName = (fullName || req.user.fullName || 'Customer').trim();
    const customerEmail = (email || req.user.email || '').trim();

    // SERVER-SIDE PRICING & STOCK CALCULATION:
    // Look up real database prices for each requested product ID rather than trusting client totals
    const preparedProductQuery = db.prepare('SELECT id, name, price, in_stock, stock_quantity, image FROM products WHERE id = ?');
    const updateStockStmt = db.prepare('UPDATE products SET stock_quantity = MAX(0, stock_quantity - ?) WHERE id = ?');

    const verifiedItems = [];
    let serverSubtotal = 0;

    for (const item of items) {
      const product = preparedProductQuery.get(String(item.id));
      if (!product) {
        return res.status(400).json({
          success: false,
          message: `Product with ID '${item.id}' does not exist in our catalog.`
        });
      }

      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);

      if (!product.in_stock || (product.stock_quantity !== undefined && product.stock_quantity < qty)) {
        return res.status(400).json({
          success: false,
          message: `Item "${product.name}" is currently out of stock or requested quantity exceeds available stock.`
        });
      }

      const unitPrice = Number(product.price);
      const lineTotal = unitPrice * qty;
      serverSubtotal += lineTotal;

      verifiedItems.push({
        id: product.id,
        name: product.name,
        price: unitPrice,
        quantity: qty,
        itemTotal: lineTotal,
        image: product.image || item.image || ''
      });
    }

    // Server-calculated discount
    let verifiedDiscount = 0;
    if (Number(discountPercent) > 0) {
      verifiedDiscount = Math.round((serverSubtotal * Math.min(50, Number(discountPercent))) / 100);
    } else if (Number(discountAmount) > 0) {
      verifiedDiscount = Math.min(Number(discountAmount), Math.round(serverSubtotal * 0.5));
    }

    // Server-calculated shipping: Free if subtotal >= ₹999, else flat ₹99
    const taxableBase = Math.max(0, serverSubtotal - verifiedDiscount);
    const serverShipping = taxableBase >= 999 || taxableBase === 0 ? 0 : 99;

    // Server-calculated GST tax (standard 18% in INR)
    const serverTax = Math.round(taxableBase * 0.18);
    const serverTotal = taxableBase + serverShipping + serverTax;

    const orderNumber = generateOrderNumber();
    const estimatedDelivery = calculateEstimatedDelivery();

    const insertOrderStmt = db.prepare(`
      INSERT INTO orders (
        order_number, user_id, subtotal, discount_amount, shipping_fee, tax_amount, total_amount,
        full_name, email, phone_number, shipping_address, city, state, zip_code, payment_method, 
        status, tracking_status, estimated_delivery
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertItemStmt = db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, product_name, unit_price, quantity, item_total, image
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    // Execute within an atomic database transaction
    const executeOrderTransaction = db.transaction(() => {
      const orderResult = insertOrderStmt.run(
        orderNumber,
        req.user.id,
        serverSubtotal,
        verifiedDiscount,
        serverShipping,
        serverTax,
        serverTotal,
        customerName,
        customerEmail,
        effectivePhone,
        shippingAddress.trim(),
        city.trim(),
        state.trim(),
        effectivePin,
        paymentMethod,
        'Processing',
        'Order Placed',
        estimatedDelivery
      );

      const orderId = orderResult.lastInsertRowid;

      for (const item of verifiedItems) {
        insertItemStmt.run(
          orderId,
          item.id,
          item.name,
          item.price,
          item.quantity,
          item.itemTotal,
          item.image
        );
        // Decrement inventory safely
        updateStockStmt.run(item.quantity, item.id);
      }

      return orderId;
    });

    const newOrderId = executeOrderTransaction();

    // Fetch the persisted order
    const createdOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(newOrderId);
    const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(newOrderId);

    return res.status(201).json({
      success: true,
      message: 'Order successfully placed and recorded to SQLite.',
      order: {
        id: createdOrder.id,
        orderNumber: createdOrder.order_number,
        userId: createdOrder.user_id,
        subtotal: createdOrder.subtotal,
        discountAmount: createdOrder.discount_amount,
        shippingFee: createdOrder.shipping_fee,
        taxAmount: createdOrder.tax_amount,
        totalAmount: createdOrder.total_amount,
        fullName: createdOrder.full_name,
        email: createdOrder.email,
        phoneNumber: createdOrder.phone_number,
        shippingAddress: createdOrder.shipping_address,
        city: createdOrder.city,
        state: createdOrder.state,
        pinCode: createdOrder.zip_code,
        paymentMethod: createdOrder.payment_method,
        status: createdOrder.status,
        trackingStatus: createdOrder.tracking_status,
        estimatedDelivery: createdOrder.estimated_delivery,
        createdAt: createdOrder.created_at,
        items: orderItems.map(it => ({
          id: it.id,
          productId: it.product_id,
          name: it.product_name,
          price: it.unit_price,
          quantity: it.quantity,
          itemTotal: it.item_total,
          image: it.image
        })),
        trackingTimeline: buildTrackingTimeline(createdOrder)
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders - Get authenticated user's order history
router.get('/', authenticateToken, (req, res, next) => {
  try {
    const orders = db.prepare(`
      SELECT * FROM orders 
      WHERE user_id = ? 
      ORDER BY created_at DESC
    `).all(req.user.id);

    const getItemsStmt = db.prepare(`
      SELECT * FROM order_items 
      WHERE order_id = ?
    `);

    const fullOrders = orders.map((ord) => {
      const items = getItemsStmt.all(ord.id);
      return {
        id: ord.id,
        orderNumber: ord.order_number,
        subtotal: ord.subtotal,
        discountAmount: ord.discount_amount,
        shippingFee: ord.shipping_fee,
        taxAmount: ord.tax_amount,
        totalAmount: ord.total_amount,
        fullName: ord.full_name,
        email: ord.email,
        phoneNumber: ord.phone_number,
        shippingAddress: ord.shipping_address,
        city: ord.city,
        state: ord.state,
        pinCode: ord.zip_code,
        paymentMethod: ord.payment_method,
        status: ord.status,
        trackingStatus: ord.tracking_status,
        estimatedDelivery: ord.estimated_delivery,
        createdAt: ord.created_at,
        items: items.map(it => ({
          id: it.id,
          productId: it.product_id,
          name: it.product_name,
          price: it.unit_price,
          quantity: it.quantity,
          itemTotal: it.item_total,
          image: it.image
        })),
        trackingTimeline: buildTrackingTimeline(ord)
      };
    });

    return res.json({
      success: true,
      count: fullOrders.length,
      orders: fullOrders
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id/track - Dedicated order tracking endpoint with user isolation
router.get('/:id/track', authenticateToken, (req, res, next) => {
  try {
    const order = db.prepare(`
      SELECT * FROM orders 
      WHERE (id = ? OR order_number = ?) AND user_id = ?
    `).get(req.params.id, req.params.id, req.user.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order tracking details not found or access denied.'
      });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    const tracking = buildTrackingTimeline(order);

    return res.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.order_number,
        status: order.status,
        trackingStatus: order.tracking_status,
        estimatedDelivery: order.estimated_delivery,
        totalAmount: order.total_amount,
        createdAt: order.created_at,
        paymentMethod: order.payment_method,
        fullName: order.full_name,
        phoneNumber: order.phone_number,
        shippingAddress: order.shipping_address,
        city: order.city,
        state: order.state,
        pinCode: order.zip_code,
        carrier: 'BlueDart Express Priority',
        items: items.map(it => ({
          id: it.id,
          productId: it.product_id,
          name: it.product_name,
          price: it.unit_price,
          quantity: it.quantity,
          itemTotal: it.item_total,
          image: it.image
        }))
      },
      tracking
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/:id - Get specific order by ID or order_number
router.get('/:id', authenticateToken, (req, res, next) => {
  try {
    const order = db.prepare(`
      SELECT * FROM orders 
      WHERE (id = ? OR order_number = ?) AND user_id = ?
    `).get(req.params.id, req.params.id, req.user.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found or access denied.'
      });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

    return res.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.order_number,
        subtotal: order.subtotal,
        discountAmount: order.discount_amount,
        shippingFee: order.shipping_fee,
        taxAmount: order.tax_amount,
        totalAmount: order.total_amount,
        fullName: order.full_name,
        email: order.email,
        phoneNumber: order.phone_number,
        shippingAddress: order.shipping_address,
        city: order.city,
        state: order.state,
        pinCode: order.zip_code,
        paymentMethod: order.payment_method,
        status: order.status,
        trackingStatus: order.tracking_status,
        estimatedDelivery: order.estimated_delivery,
        createdAt: order.created_at,
        items: items.map(it => ({
          id: it.id,
          productId: it.product_id,
          name: it.product_name,
          price: it.unit_price,
          quantity: it.quantity,
          itemTotal: it.item_total,
          image: it.image
        })),
        trackingTimeline: buildTrackingTimeline(order)
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
