const http = require('http');
const BASE = 'http://localhost:5000/api/shop';
let productId = '', customerToken = '', orderId = '';

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const req = http.request(BASE + path, { method, headers }, (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve({ success: false }); } });
    });
    req.on('error', reject); if (body) req.write(JSON.stringify(body)); req.end();
  });
}

const results = { passed: 0, failed: 0, total: 0 };
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log('  ✅ ' + name); } else { results.failed++; console.log('  ❌ ' + name); } }).catch((e) => { results.failed++; console.log('  ❌ ' + name); }); }

async function run() {
  console.log('\n🔍 PHASE 14 — E-COMMERCE TESTS\n');

  console.log('─── Public: Products ───');
  await test('List products', async () => { const r = await request('GET', '/products?limit=5', null, null); if (r.data && r.data.length > 0) productId = r.data[0].id; return r.success && r.data.length > 0; });
  await test('Get product detail', async () => { if (!productId) return false; const r = await request('GET', '/products/' + productId, null, null); return r.success && r.data.id === productId; });
  await test('List categories', async () => { const r = await request('GET', '/products/categories', null, null); return r.success && r.data.length > 0; });
  await test('List brands', async () => { const r = await request('GET', '/products/brands', null, null); return r.success && r.data.length > 0; });
  await test('Search products', async () => { const r = await request('GET', '/products?search=BCAA', null, null); return r.success; });

  console.log('\n─── Customer Auth ───');
  const testEmail = 'test' + Date.now() + '@shop.com';
  await test('Register customer', async () => { const r = await request('POST', '/auth/register', { firstName: 'Test', lastName: 'User', email: testEmail, password: 'password123', phone: '555-0100' }, null); if (r.success) customerToken = r.data.token; return r.success && r.data.customer.email === testEmail; });
  await test('Login customer', async () => { const r = await request('POST', '/auth/login', { email: testEmail, password: 'password123' }, null); return r.success && r.data.token; });
  await test('Get profile', async () => { if (!customerToken) return false; const r = await request('GET', '/profile', null, customerToken); return r.success && r.data.firstName === 'Test'; });
  await test('Update profile', async () => { if (!customerToken) return false; const r = await request('PUT', '/profile', { firstName: 'Updated' }, customerToken); return r.success && r.data.firstName === 'Updated'; });

  console.log('\n─── Wishlist ───');
  await test('Add to wishlist', async () => { if (!customerToken || !productId) return false; const r = await request('POST', '/wishlist', { productId }, customerToken); return r.success; });
  await test('Get wishlist', async () => { if (!customerToken) return false; const r = await request('GET', '/wishlist', null, customerToken); return r.success && r.data.length > 0; });
  await test('Remove from wishlist', async () => { if (!customerToken || !productId) return false; const r = await request('DELETE', '/wishlist/' + productId, null, customerToken); return r.success; });

  console.log('\n─── Addresses ───');
  await test('Create address', async () => { if (!customerToken) return false; const r = await request('POST', '/addresses', { firstName: 'John', lastName: 'Doe', address: '123 Main St', city: 'NY', label: 'Home', isDefault: true }, customerToken); return r.success && r.data.city === 'NY'; });
  await test('List addresses', async () => { if (!customerToken) return false; const r = await request('GET', '/addresses', null, customerToken); return r.success && r.data.length > 0; });
  await test('Delete address', async () => { if (!customerToken) return false; const list = await request('GET', '/addresses', null, customerToken); if (!list.data || !list.data[0]) return false; const r = await request('DELETE', '/addresses/' + list.data[0].id, null, customerToken); return r.success; });

  console.log('\n─── Orders ───');
  await test('Place order', async () => { if (!customerToken || !productId) return false; const r = await request('POST', '/checkout', { items: [{ productId, quantity: 1 }], shippingAddress: { firstName: 'John', lastName: 'Doe', address: '123 Main St', city: 'NY' }, paymentMethod: 'CASH' }, customerToken); if (r.success) orderId = r.data.id; return r.success && r.data.orderNo.startsWith('ORD-'); });
  await test('List orders', async () => { if (!customerToken) return false; const r = await request('GET', '/orders', null, customerToken); return r.success && r.data.length > 0; });
  await test('Get order detail', async () => { if (!customerToken || !orderId) return false; const r = await request('GET', '/orders/' + orderId, null, customerToken); return r.success && r.data.id === orderId; });

  console.log('\n─── Reviews ───');
  await test('Create review', async () => { if (!customerToken || !productId) return false; const r = await request('POST', '/reviews', { productId, rating: 5, title: 'Great product', comment: 'Excellent quality!' }, customerToken); return r.success && r.data.rating === 5; });

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch((e) => { console.error('Test error:', e); process.exit(1); });
