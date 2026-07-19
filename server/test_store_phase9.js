const http = require('http');

const BASE = 'http://localhost:5000/api';
let token = '';
let results = { passed: 0, failed: 0, total: 0 };
let createdProductId = '';
let createdCustomerId = '';
let createdSaleId = '';
let productId = '';

function request(method, path, body = null, auth = true) {
  return new Promise((resolve, reject) => {
    const url = BASE + path;
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers['Authorization'] = `Bearer ${token}`;
    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ success: false, raw: data }); }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function test(name, fn) {
  results.total++;
  return fn().then((ok) => {
    if (ok) { results.passed++; console.log(`  ✅ ${name}`); }
    else { results.failed++; console.log(`  ❌ ${name}`); }
  }).catch((e) => {
    results.failed++;
    console.log(`  ❌ ${name}: ${e.message}`);
  });
}

async function run() {
  console.log('\n🔍 PHASE 9 — STORE & POS TESTS\n');

  // Login
  const login = await request('POST', '/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, false);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  token = login.accessToken;
  console.log('✅ Logged in\n');

  // Get a product for testing
  const prods = await request('GET', '/store/products?limit=20');
  if (prods.data && prods.data.length > 0) productId = prods.data[0].id;

  // ─── PRODUCTS ─────────────────────────────────
  console.log('─── Products ───');
  await test('List products', async () => {
    const r = await request('GET', '/store/products?limit=5');
    return r.success && r.data && r.data.length > 0 && r.pagination;
  });

  await test('Search products', async () => {
    const r = await request('GET', '/store/products?search=BCAA');
    return r.success && r.data.length > 0;
  });

  await test('Get product by ID', async () => {
    if (!productId) return false;
    const r = await request('GET', `/store/products/${productId}`);
    return r.success && r.data.id === productId;
  });

  await test('Create product', async () => {
    const r = await request('POST', '/store/products', {
      sku: 'TEST-SKU-001', name: 'Test Protein', price: 49.99, stock: 100, minStock: 10, unit: 'piece'
    });
    if (r.success) createdProductId = r.data.id;
    return r.success && r.data.sku === 'TEST-SKU-001';
  });

  await test('Update product', async () => {
    if (!createdProductId) return false;
    const r = await request('PUT', `/store/products/${createdProductId}`, { price: 59.99 });
    return r.success && r.data.price === 59.99;
  });

  await test('Delete product', async () => {
    if (!createdProductId) return false;
    const r = await request('DELETE', `/store/products/${createdProductId}`);
    return r.success && r.message;
  });

  // ─── CATEGORIES ───────────────────────────────
  console.log('\n─── Categories ───');
  await test('List categories', async () => {
    const r = await request('GET', '/store/categories');
    return r.success && r.data && r.data.length > 0;
  });

  await test('Create category', async () => {
    const r = await request('POST', '/store/categories', { name: 'Test Category', sortOrder: 1 });
    if (r.success) createdProductId = r.data.id;
    return r.success && r.data.name === 'Test Category';
  });

  // ─── BRANDS ───────────────────────────────────
  console.log('\n─── Brands ───');
  await test('List brands', async () => {
    const r = await request('GET', '/store/brands');
    return r.success && r.data && r.data.length > 0;
  });

  await test('Create brand', async () => {
    const r = await request('POST', '/store/brands', { name: 'Test Brand', description: 'Test' });
    return r.success && r.data.name === 'Test Brand';
  });

  // ─── POS SEARCH ───────────────────────────────
  console.log('\n─── POS Search ───');
  await test('POS search products', async () => {
    const r = await request('GET', '/store/products/search?q=protein');
    return r.success && r.data && r.data.length > 0;
  });

  await test('POS search customers', async () => {
    const r = await request('GET', '/store/customers/search?q=john');
    return r.success;
  });

  // ─── CHECKOUT ─────────────────────────────────
  console.log('\n─── Checkout ───');
  await test('POS checkout with cash', async () => {
    if (!productId) return false;
    const r = await request('POST', '/store/checkout', {
      items: [{ productId, quantity: 1, price: 34.99 }],
      payments: [{ method: 'CASH', amount: 39.89 }],
      discount: 0,
      notes: 'Test sale'
    });
    if (r.success) createdSaleId = r.data.id;
    return r.success && r.data.invoiceNo && r.data.grandTotal > 0;
  });

  await test('Checkout validates stock', async () => {
    const r = await request('POST', '/store/checkout', {
      items: [{ productId: 'nonexistent', quantity: 1, price: 10 }],
      payments: [{ method: 'CASH', amount: 10 }]
    });
    return !r.success && r.message;
  });

  // ─── SALES ────────────────────────────────────
  console.log('\n─── Sales ───');
  await test('List sales', async () => {
    const r = await request('GET', '/store/sales?limit=5');
    return r.success && r.data && r.data.length > 0 && r.pagination;
  });

  await test('Get sale by ID', async () => {
    if (!createdSaleId) return false;
    const r = await request('GET', `/store/sales/${createdSaleId}`);
    return r.success && r.data.id === createdSaleId;
  });

  await test('Filter sales by status', async () => {
    const r = await request('GET', '/store/sales?status=COMPLETED');
    return r.success && r.data.length > 0;
  });

  // ─── REFUND ───────────────────────────────────
  console.log('\n─── Refunds ───');
  await test('Refund a sale', async () => {
    if (!createdSaleId) return false;
    const r = await request('POST', `/store/sales/${createdSaleId}/refund`, { amount: 39.89, reason: 'Test refund' });
    return r.success && r.message;
  });

  await test('Cannot refund again', async () => {
    if (!createdSaleId) return false;
    const r = await request('POST', `/store/sales/${createdSaleId}/refund`, { amount: 10 });
    return !r.success;
  });

  // ─── CUSTOMERS ────────────────────────────────
  console.log('\n─── Customers ───');
  await test('List customers', async () => {
    const r = await request('GET', '/store/customers?limit=5');
    return r.success && r.data && r.pagination;
  });

  await test('Create customer', async () => {
    const r = await request('POST', '/store/customers', {
      firstName: 'Test', lastName: 'User', email: 'test-user@test.com', phone: '555-0100'
    });
    if (r.success) createdCustomerId = r.data.id;
    return r.success && r.data.code && r.data.firstName === 'Test';
  });

  await test('Get customer by ID', async () => {
    if (!createdCustomerId) return false;
    const r = await request('GET', `/store/customers/${createdCustomerId}`);
    return r.success && r.data.id === createdCustomerId;
  });

  await test('Update customer', async () => {
    if (!createdCustomerId) return false;
    const r = await request('PUT', `/store/customers/${createdCustomerId}`, { firstName: 'Updated' });
    return r.success && r.data.firstName === 'Updated';
  });

  await test('Delete customer', async () => {
    if (!createdCustomerId) return false;
    const r = await request('DELETE', `/store/customers/${createdCustomerId}`);
    return r.success;
  });

  // ─── DASHBOARD ────────────────────────────────
  console.log('\n─── Dashboard ───');
  await test('Dashboard stats', async () => {
    const r = await request('GET', '/store/dashboard?period=today');
    return r.success && r.data && typeof r.data.revenue === 'number';
  });

  await test('Dashboard stats - week', async () => {
    const r = await request('GET', '/store/dashboard?period=week');
    return r.success;
  });

  await test('Dashboard stats - month', async () => {
    const r = await request('GET', '/store/dashboard?period=month');
    return r.success;
  });

  await test('Sales chart', async () => {
    const r = await request('GET', '/store/sales-chart?period=month');
    return r.success;
  });

  // ─── RESULTS ──────────────────────────────────
  console.log(`\n📊 Results: ${results.passed}/${results.total} passed, ${results.failed} failed\n`);
  process.exit(results.failed > 0 ? 1 : 0);
}

run().catch((e) => { console.error('Test error:', e); process.exit(1); });
