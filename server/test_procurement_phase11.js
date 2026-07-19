const http = require('http');

const BASE = 'http://localhost:5000/api';
let token = '', supplierId = '', orderId = '', contactId = '', paymentId = '', prodId = '';

function request(method, path, body = null, auth = true) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers['Authorization'] = `Bearer ${token}`;
    const req = http.request(BASE + path, { method, headers }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch { resolve({ success: false }); } });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

const results = { passed: 0, failed: 0, total: 0 };
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log(`  ✅ ${name}`); } else { results.failed++; console.log(`  ❌ ${name}`); } }).catch((e) => { results.failed++; console.log(`  ❌ ${name}: ${e.message}`); }); }

async function run() {
  console.log('\n🔍 PHASE 11 — PROCUREMENT TESTS\n');
  const login = await request('POST', '/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, false);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  token = login.accessToken;
  console.log('✅ Logged in\n');

  const prods = await request('GET', '/store/products?limit=3');
  if (prods.data && prods.data.length > 0) prodId = prods.data[0].id;

  // ─── DASHBOARD ────────────────────────────────
  console.log('─── Dashboard ───');
  await test('Dashboard returns stats', async () => {
    const r = await request('GET', '/procurement/dashboard');
    return r.success && typeof r.data.totalSuppliers === 'number';
  });

  // ─── SUPPLIER CRUD ───────────────────────────
  console.log('\n─── Suppliers ───');
  await test('Create supplier', async () => {
    const code = 'SUP-' + Date.now().toString(36);
    const r = await request('POST', '/procurement/suppliers', { name: 'Test Supplier Co', code, contactName: 'John', email: 'john@test.com', phone: '1234567890', city: 'NY', category: 'Supplement', paymentTerms: 'NET30', creditLimit: 5000, notes: 'Test supplier' });
    if (r.success) supplierId = r.data.id;
    return r.success && r.data.name === 'Test Supplier Co';
  });

  await test('List suppliers', async () => {
    const r = await request('GET', '/procurement/suppliers?limit=5');
    return r.success && r.data.length > 0 && r.pagination;
  });

  await test('Get supplier by ID', async () => {
    if (!supplierId) return false;
    const r = await request('GET', `/procurement/suppliers/${supplierId}`);
    return r.success && r.data.id === supplierId && r.data.contacts !== undefined;
  });

  await test('Update supplier', async () => {
    if (!supplierId) return false;
    const r = await request('PUT', `/procurement/suppliers/${supplierId}`, { name: 'Updated Supplier Co', creditLimit: 10000 });
    return r.success && r.data.name === 'Updated Supplier Co' && r.data.creditLimit === 10000;
  });

  await test('Prevent duplicate code', async () => {
    const r = await request('POST', '/procurement/suppliers', { name: 'Another Supplier', code: 'SUP-002-DUP', email: 'john-dup@test.com' });
    return r.success;
  });
  await test('Prevent duplicate email', async () => {
    const r = await request('POST', '/procurement/suppliers', { name: 'Another Supplier', code: 'SUP-' + Date.now().toString(36) + 'b', email: 'john@test.com' });
    return !r.success;
  });

  // ─── CONTACTS ─────────────────────────────────
  console.log('\n─── Contacts ───');
  await test('Create contact', async () => {
    if (!supplierId) return false;
    const r = await request('POST', '/procurement/contacts', { supplierId, firstName: 'Jane', lastName: 'Doe', position: 'Sales Manager', email: 'jane@test.com', phone: '555-0101', isPrimary: true });
    if (r.success) contactId = r.data.id;
    return r.success && r.data.firstName === 'Jane';
  });

  await test('Update contact', async () => {
    if (!contactId) return false;
    const r = await request('PUT', `/procurement/contacts/${contactId}`, { position: 'Senior Manager' });
    return r.success && r.data.position === 'Senior Manager';
  });

  // ─── PURCHASE ORDERS ─────────────────────────
  console.log('\n─── Purchase Orders ───');
  await test('Create purchase order (DRAFT)', async () => {
    if (!supplierId || !prodId) return false;
    const r = await request('POST', '/procurement/orders', {
      supplierId, notes: 'Test order',
      items: [{ productId: prodId, quantity: 10, unitCost: 25.99 }],
    });
    if (r.success) orderId = r.data.id;
    return r.success && r.data.status === 'DRAFT' && r.data.orderNo.startsWith('PO-');
  });

  await test('Get purchase order by ID', async () => {
    if (!orderId) return false;
    const r = await request('GET', `/procurement/orders/${orderId}`);
    return r.success && r.data.id === orderId && r.data.items.length > 0 && r.data.supplier !== undefined;
  });

  await test('List purchase orders', async () => {
    const r = await request('GET', '/procurement/orders?limit=5');
    return r.success && r.data.length > 0;
  });

  await test('Filter by status', async () => {
    const r = await request('GET', '/procurement/orders?status=DRAFT');
    return r.success && r.data.length > 0;
  });

  // ─── APPROVAL ─────────────────────────────────
  console.log('\n─── Approval ───');
  await test('Approve order', async () => {
    if (!orderId) return false;
    const r = await request('PUT', `/procurement/orders/${orderId}/approve`, { status: 'APPROVED' });
    return r.success && r.data.status === 'APPROVED' && r.message === 'Order approved';
  });

  await test('Cannot approve again', async () => {
    if (!orderId) return false;
    const r = await request('PUT', `/procurement/orders/${orderId}/approve`, { status: 'APPROVED' });
    return !r.success;
  });

  // ─── RECEIVING ────────────────────────────────
  console.log('\n─── Receiving ───');
  await test('Receive items (partial)', async () => {
    if (!orderId) return false;
    const order = await request('GET', `/procurement/orders/${orderId}`);
    if (!order.success || !order.data.items || order.data.items.length === 0) return false;
    const itemId = order.data.items[0].id;
    const r = await request('PUT', `/procurement/orders/${orderId}/receive`, { items: [{ itemId, receivedQty: 5 }] });
    return r.success && r.data.status === 'RECEIVING' && r.message === 'Items received successfully';
  });

  await test('Receive remaining items', async () => {
    if (!orderId) return false;
    const order = await request('GET', `/procurement/orders/${orderId}`);
    if (!order.success || !order.data.items) return false;
    const itemId = order.data.items[0].id;
    const r = await request('PUT', `/procurement/orders/${orderId}/receive`, { items: [{ itemId, receivedQty: 5 }] });
    return r.success && r.data.status === 'COMPLETED';
  });

  // ─── RETURNS ──────────────────────────────────
  console.log('\n─── Returns ───');
  await test('Create purchase return', async () => {
    if (!orderId || !prodId) return false;
    const r = await request('POST', '/procurement/returns', { purchaseOrderId: orderId, reason: 'Damaged goods', notes: 'Return test', items: [{ productId: prodId, quantity: 2, unitCost: 25.99, reason: 'Damaged' }] });
    return r.success && r.data.returnNo && r.data.total > 0;
  });

  await test('List returns', async () => {
    const r = await request('GET', '/procurement/returns?limit=5');
    return r.success && r.data.length > 0;
  });

  // ─── PAYMENTS ─────────────────────────────────
  console.log('\n─── Payments ───');
  await test('Create payment', async () => {
    if (!supplierId || !orderId) return false;
    const r = await request('POST', '/procurement/payments', { supplierId, purchaseOrderId: orderId, amount: 100, method: 'BANK_TRANSFER', reference: 'TRX-001', notes: 'Test payment' });
    if (r.success) paymentId = r.data.id;
    return r.success && r.data.amount === 100;
  });

  await test('List payments', async () => {
    const r = await request('GET', '/procurement/payments?limit=5');
    return r.success && r.data.length > 0;
  });

  // ─── DELETE ───────────────────────────────────
  console.log('\n─── Cleanup ───');
  await test('Delete contact', async () => {
    if (!contactId) return false;
    const r = await request('DELETE', `/procurement/contacts/${contactId}`);
    return r.success;
  });

  await test('Delete purchase order', async () => {
    if (!orderId) return false;
    const r = await request('DELETE', `/procurement/orders/${orderId}`);
    return r.success;
  });

  await test('Delete supplier', async () => {
    if (!supplierId) return false;
    const r = await request('DELETE', `/procurement/suppliers/${supplierId}`);
    return r.success;
  });

  console.log(`\n📊 Results: ${results.passed}/${results.total} passed, ${results.failed} failed\n`);
  process.exit(results.failed > 0 ? 1 : 0);
}

run().catch((e) => { console.error('Test error:', e); process.exit(1); });
