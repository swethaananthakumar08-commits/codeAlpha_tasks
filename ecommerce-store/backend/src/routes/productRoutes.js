const express = require('express');
const db = require('../config/db');

const router = express.Router();

// Helper to format SQLite product row into standard frontend model
function formatProduct(row) {
  if (!row) return null;
  let parsedFeatures = [];
  try {
    parsedFeatures = row.features ? JSON.parse(row.features) : [];
  } catch {
    parsedFeatures = [];
  }

  const price = Number(row.price);
  const originalPrice = row.original_price ? Number(row.original_price) : null;
  const discountPercent = (originalPrice && originalPrice > price)
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  return {
    id: row.id,
    name: row.name,
    category: row.category,
    categoryName: row.category_name,
    price,
    originalPrice,
    discountPercent,
    rating: Number(row.rating),
    reviewsCount: Number(row.reviews_count),
    image: row.image,
    description: row.description,
    badge: row.badge,
    inStock: Boolean(row.in_stock),
    stockQuantity: Number(row.stock_quantity !== undefined ? row.stock_quantity : 50),
    features: parsedFeatures,
    createdAt: row.created_at
  };
}

// GET /api/products
router.get('/', (req, res, next) => {
  try {
    const { category, search, sort, deals, bestsellers } = req.query;

    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    // Category filter
    if (category && category !== 'all') {
      query += ' AND category = ?';
      params.push(category.toLowerCase().trim());
    }

    // Deals filter (Today's Deals: products with genuine discount or deal badge)
    if (deals === 'true' || deals === '1') {
      query += " AND ((original_price IS NOT NULL AND original_price > price) OR badge LIKE '%Deal%' OR badge LIKE '%OFF%' OR badge LIKE '%Save%')";
    }

    // Best Sellers filter
    if (bestsellers === 'true') {
      query += " AND (badge LIKE '%Bestseller%' OR reviews_count >= 1000)";
    }

    // Search query filter
    if (search && search.trim() !== '') {
      const term = `%${search.trim().toLowerCase()}%`;
      query += ' AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category_name) LIKE ? OR LOWER(features) LIKE ?)';
      params.push(term, term, term, term);
    }

    // Sort order
    switch (sort) {
      case 'price-low':
        query += ' ORDER BY price ASC';
        break;
      case 'price-high':
        query += ' ORDER BY price DESC';
        break;
      case 'rating':
        query += ' ORDER BY rating DESC';
        break;
      case 'reviews':
      case 'popularity':
        query += ' ORDER BY reviews_count DESC';
        break;
      default:
        query += ' ORDER BY rowid ASC';
        break;
    }

    const rows = db.prepare(query).all(...params);
    const products = rows.map(formatProduct);

    return res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/deals - Dedicated Today's Deals endpoint
router.get('/deals', (req, res, next) => {
  try {
    const rows = db.prepare(`
      SELECT * FROM products 
      WHERE (original_price IS NOT NULL AND original_price > price) 
         OR badge LIKE '%Deal%' OR badge LIKE '%OFF%' OR badge LIKE '%Save%'
      ORDER BY ((original_price - price) / original_price) DESC
    `).all();

    const products = rows.map(formatProduct);
    return res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/categories
router.get('/categories', (req, res, next) => {
  try {
    const rows = db.prepare(`
      SELECT category, COUNT(*) as count 
      FROM products 
      GROUP BY category
    `).all();

    const counts = { all: 0 };
    let total = 0;
    for (const r of rows) {
      counts[r.category] = r.count;
      total += r.count;
    }
    counts.all = total;

    return res.json({
      success: true,
      counts
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:id
router.get('/:id', (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!row) {
      return res.status(404).json({
        success: false,
        message: `Product with ID '${req.params.id}' was not found.`
      });
    }

    return res.json({
      success: true,
      product: formatProduct(row)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
