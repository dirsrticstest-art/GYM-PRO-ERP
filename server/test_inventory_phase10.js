const http = require('http');

const BASE = 'http://localhost:5000/api';
let token = '';
let results = { passed: 0, failed: 0, total: 0 };
let whId = '', zoneId = '', shelfId = '', prodId = '', invId = '';

function request(method, path, body = null, auth = true) {
  return new Promise((resolve, reject) => {
    const url = BASE + path;
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers['Authorization'] = `Bearer ${token}`;
    const req = http.request(url, { method, headers }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch { resolve({ success: false, raw: data }); } });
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
  }).catch((e) => { results.failed++; console.log(`  ❌ ${name}: ${e.message}`); });
}

async function run() {
  console.log('\n🔍 PHASE 10 — INVENTORY & WAREHOUSE TESTS\n');

  const login = await request('POST', '/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, false);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  token = login.accessToken;
  console.log('✅ Logged in\n');

  const prods = await request('GET', '/store/products?limit=5');
  if (prods.data && prods.data.length > 0) prodId = prods.data[0].id;
  console.log(`Using product: ${prodId}`);

  // ─── DASHBOARD ────────────────────────────────
  console.log('─── Dashboard ───');
  await test('Dashboard returns stats', async () => {
    const r = await request('GET', '/inventory/dashboard');
    return r.success && typeof r.data.totalProducts === 'number';
  });

  // ─── WAREHOUSE CRUD ──────────────────────────
  console.log('\n─── Warehouses ───');
  await test('Create warehouse', async () => {
    const r = await request('POST', '/inventory/warehouses', { name: 'Test Warehouse', code: 'TWH-01', description: 'Testing', city: 'NY', capacity: 5000 });
    if (r.success) whId = r.data.id;
    return r.success && r.data.name === 'Test Warehouse';
  });

  await test('List warehouses', async () => {
    const r = await request('GET', '/inventory/warehouses?limit=10');
    return r.success && r.data.length > 0 && r.pagination;
  });

  await test('Get warehouse by ID', async () => {
    if (!whId) return false;
    const r = await request('GET', `/inventory/warehouses/${whId}`);
    return r.success && r.data.id === whId && r.data.zones !== undefined;
  });

  await test('Update warehouse', async () => {
    if (!whId) return false;
    const r = await request('PUT', `/inventory/warehouses/${whId}`, { name: 'Updated Warehouse' });
    return r.success && r.data.name === 'Updated Warehouse';
  });

  // ─── ZONES ────────────────────────────────────
  console.log('\n─── Zones ───');
  await test('Create zone', async () => {
    if (!whId) return false;
    const r = await request('POST', '/inventory/zones', { warehouseId: whId, name: 'Zone A', description: 'Storage zone A', capacity: 2000 });
    if (r.success) zoneId = r.data.id;
    return r.success && r.data.name === 'Zone A';
  });

  await test('Update zone', async () => {
    if (!zoneId) return false;
    const r = await request('PUT', `/inventory/zones/${zoneId}`, { name: 'Zone A Updated' });
    return r.success && r.data.name === 'Zone A Updated';
  });

  // ─── SHELVES ──────────────────────────────────
  console.log('\n─── Shelves ───');
  await test('Create shelf', async () => {
    if (!zoneId) return false;
    const r = await request('POST', '/inventory/shelves', { zoneId, name: 'Shelf A1', code: 'A1', capacity: 100 });
    if (r.success) shelfId = r.data.id;
    return r.success && r.data.name === 'Shelf A1';
  });

  await test('Update shelf', async () => {
    if (!shelfId) return false;
    const r = await request('PUT', `/inventory/shelves/${shelfId}`, { name: 'Shelf A1 Updated' });
    return r.success && r.data.name === 'Shelf A1 Updated';
  });

  // ─── INVENTORY ────────────────────────────────
  console.log('\n─── Inventory ───');
  await test('List inventory items', async () => {
    const r = await request('GET', '/inventory/items?limit=5');
    if (r.data && r.data.length > 0) invId = r.data[0].id;
    return r.success && r.data && r.pagination;
  });

  await test('Get inventory item by ID', async () => {
    if (!invId) return false;
    const r = await request('GET', `/inventory/items/${invId}`);
    return r.success && r.data.id === invId;
  });

  await test('Update inventory settings', async () => {
    if (!invId) return false;
    const r = await request('PUT', `/inventory/items/${invId}`, { minStock: 10, safetyStock: 5, reorderPoint: 15 });
    return r.success && r.data.minStock === 10;
  });

  await test('Filter low stock items', async () => {
    const r = await request('GET', '/inventory/items?lowStock=true');
    return r.success;
  });

  // ─── STOCK MOVEMENTS ─────────────────────────
  console.log('\n─── Stock Movements ───');
  await test('Stock In', async () => {
    if (!prodId) return false;
    const r = await request('POST', '/inventory/stock-in', { productId: prodId, warehouseId: whId, quantity: 50, unitCost: 15.99, batchNo: 'BATCH-001', expiresAt: '2027-12-31', notes: 'Initial stock' });
    return r.success && r.data.quantity >= 50;
  });

  await test('Stock Out', async () => {
    if (!prodId) return false;
    const r = await request('POST', '/inventory/stock-out', { productId: prodId, warehouseId: whId, quantity: 10, reason: 'SALE', notes: 'Sold items' });
    return r.success && r.message;
  });

  await test('Prevent over-stock-out', async () => {
    if (!prodId) return false;
    const r = await request('POST', '/inventory/stock-out', { productId: prodId, warehouseId: whId, quantity: 99999 });
    return !r.success && r.message;
  });

  await test('Adjust stock', async () => {
    if (!prodId) return false;
    const r = await request('POST', '/inventory/adjust', { productId: prodId, warehouseId: whId, newQuantity: 100, reason: 'COUNT', notes: 'Physical count' });
    return r.success && r.data.afterQty === 100;
  });

  // ─── MOVEMENTS ────────────────────────────────
  console.log('\n─── Movements ───');
  await test('List movements', async () => {
    const r = await request('GET', '/inventory/movements?limit=10');
    return r.success && r.data && r.data.length > 0 && r.pagination;
  });

  await test('Filter movements by type', async () => {
    const r = await request('GET', '/inventory/movements?type=STOCK_IN');
    return r.success;
  });

  // ─── TRANSFERS ────────────────────────────────
  console.log('\n─── Transfers ───');
  await test('Create warehouse transfer', async () => {
    if (!whId || !prodId) return false;
    const wh2 = await request('POST', '/inventory/warehouses', { name: 'Secondary WH', code: 'TWH-02', city: 'LA', capacity: 3000 });
    if (!wh2.success) return false;
    const r = await request('POST', '/inventory/transfers', { productId: prodId, quantity: 20, fromWarehouseId: whId, toWarehouseId: wh2.data.id, notes: 'Test transfer' });
    return r.success && r.data.transferNo && r.data.status === 'COMPLETED';
  });

  await test('List transfers', async () => {
    const r = await request('GET', '/inventory/transfers?limit=5');
    return r.success && r.data && r.data.length > 0;
  });

  await test('Get transfer by ID', async () => {
    const r = await request('GET', '/inventory/transfers?limit=1');
    if (!r.data || r.data.length === 0) return false;
    const detail = await request('GET', `/inventory/transfers/${r.data[0].id}`);
    return detail.success;
  });

  // ─── DELETE ───────────────────────────────────
  console.log('\n─── Cleanup ───');
  await test('Delete shelf', async () => {
    if (!shelfId) return false;
    const r = await request('DELETE', `/inventory/shelves/${shelfId}`);
    return r.success;
  });

  await test('Delete zone', async () => {
    if (!zoneId) return false;
    const r = await request('DELETE', `/inventory/zones/${zoneId}`);
    return r.success;
  });

  await test('Delete warehouse', async () => {
    if (!whId) return false;
    const r = await request('DELETE', `/inventory/warehouses/${whId}`);
    return r.success;
  });

  console.log(`\n📊 Results: ${results.passed}/${results.total} passed, ${results.failed} failed\n`);
  process.exit(results.failed > 0 ? 1 : 0);
}

run().catch((e) => { console.error('Test error:', e); process.exit(1); });
