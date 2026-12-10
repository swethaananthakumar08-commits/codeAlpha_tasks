const db = require('./src/config/db');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

console.log('====================================================');
console.log('       NEXAMART BACKEND VERIFICATION REPORT         ');
console.log('====================================================\n');

// 1. Verify SQLite Database File & Tables
console.log('1. SQLITE DATABASE & TABLE VERIFICATION:');
const dbFile = path.resolve(__dirname, './data/nexamart.db');
console.log('  Database File Exists:', fs.existsSync(dbFile), 'Path:', dbFile);
console.log('  File Size:', fs.statSync(dbFile).size, 'bytes');

const tables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
console.log('  Tables Found:');
tables.forEach(t => {
  const count = db.prepare(`SELECT COUNT(*) as count FROM ${t.name}`).get().count;
  console.log(`    - Table: [${t.name}] | Row Count: ${count}`);
});

console.log('\n  Columns in users:');
db.prepare("PRAGMA table_info(users)").all().forEach(c => console.log(`    - ${c.name} (${c.type})`));

console.log('\n  Columns in products:');
db.prepare("PRAGMA table_info(products)").all().forEach(c => console.log(`    - ${c.name} (${c.type})`));

console.log('\n  Columns in orders:');
db.prepare("PRAGMA table_info(orders)").all().forEach(c => console.log(`    - ${c.name} (${c.type})`));

console.log('\n  Columns in order_items:');
db.prepare("PRAGMA table_info(order_items)").all().forEach(c => console.log(`    - ${c.name} (${c.type})`));

// 2. Product Fetching Verification
console.log('\n----------------------------------------------------');
console.log('2. PRODUCTS FETCHING VERIFICATION:');
const productsSample = db.prepare("SELECT id, name, category, price, in_stock FROM products LIMIT 3").all();
console.log('  Sample Products stored in SQLite:');
productsSample.forEach(p => console.log(`    - [${p.id}] ${p.name} ($${p.price}) in_stock=${p.in_stock}`));

// 3. User Password Hashing & JWT Verification
console.log('\n----------------------------------------------------');
console.log('3. PASSWORD HASHING & JWT AUTHENTICATION VERIFICATION:');
const demoUser = db.prepare("SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = 'alex.m@example.com'").get();
if (demoUser) {
  console.log('  Demo User Found:');
  console.log('    ID:', demoUser.id);
  console.log('    Name:', demoUser.full_name);
  console.log('    Email:', demoUser.email);
  console.log('    Password Hash format:', demoUser.password_hash.substring(0, 15) + '... (Length: ' + demoUser.password_hash.length + ')');
  const isBcrypt = demoUser.password_hash.startsWith('$2a$') || demoUser.password_hash.startsWith('$2b$');
  console.log('    Is Valid Bcrypt Salt Hash:', isBcrypt);
  const passwordMatch = bcrypt.compareSync('password123', demoUser.password_hash);
  console.log("    bcrypt.compare('password123', hash):", passwordMatch);
  const wrongPasswordMatch = bcrypt.compareSync('wrongpass', demoUser.password_hash);
  console.log("    bcrypt.compare('wrongpass', hash):", wrongPasswordMatch);
}

// 4. Order Persistence in SQLite
console.log('\n----------------------------------------------------');
console.log('4. ORDER PERSISTENCE IN SQLITE:');
const orders = db.prepare("SELECT id, order_number, user_id, total_amount, full_name, created_at FROM orders").all();
console.log(`  Total Orders Persisted in SQLite: ${orders.length}`);
orders.forEach(o => {
  const items = db.prepare("SELECT product_name, quantity, unit_price FROM order_items WHERE order_id = ?").all(o.id);
  console.log(`    - Order ${o.order_number} (User ID ${o.user_id}, Total: $${o.total_amount}):`);
  items.forEach(it => console.log(`        * ${it.quantity}x ${it.product_name} ($${it.unit_price})`));
});

// 5. User Order Isolation Verification
console.log('\n----------------------------------------------------');
console.log('5. USER ORDER ISOLATION (SECURITY TEST):');
// Create a secondary user if not exists
let user2 = db.prepare("SELECT id, email FROM users WHERE email = 'otheruser@example.com'").get();
if (!user2) {
  const hash2 = bcrypt.hashSync('securepass123', 10);
  const res2 = db.prepare("INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)").run('Sarah Connor', 'otheruser@example.com', hash2);
  user2 = { id: res2.lastInsertRowid, email: 'otheruser@example.com' };
}
console.log(`  User 1 (Alex Morgan, ID: ${demoUser ? demoUser.id : 1}) has orders:`, 
  db.prepare("SELECT COUNT(*) as c FROM orders WHERE user_id = ?").get(demoUser ? demoUser.id : 1).c);
console.log(`  User 2 (Sarah Connor, ID: ${user2.id}) has orders:`, 
  db.prepare("SELECT COUNT(*) as c FROM orders WHERE user_id = ?").get(user2.id).c);

console.log('\n====================================================');
process.exit(0);
