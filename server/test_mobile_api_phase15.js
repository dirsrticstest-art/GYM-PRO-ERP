const http = require('http');

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const req = http.request('http://localhost:5000' + path, { method, headers }, (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve({ success: false }); } });
    });
    req.on('error', reject); if (body) req.write(JSON.stringify(body)); req.end();
  });
}

const results = { passed: 0, failed: 0, total: 0 };
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log('  ✅ ' + name); } else { results.failed++; console.log('  ❌ ' + name); } }).catch((e) => { results.failed++; console.log('  ❌ ' + name); }); }

async function run() {
  console.log('\n🔍 PHASE 15 — MOBILE API PLATFORM TESTS\n');

  // Test v1 router exists
  const health = await request('GET', '/api/v1/health', null, null);
  if (!health.success) { console.log('❌ v1 API not available'); process.exit(1); }
  console.log('✅ v1 API root available\n');

  const login = await request('POST', '/api/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, null);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  const token = login.accessToken;

  // Test v1 endpoints
  console.log('─── v1 Auth ───');
  await test('v1 Auth login', async () => { const r = await request('POST', '/api/v1/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, null); return r.success && r.accessToken; });
  await test('v1 Auth me', async () => { const r = await request('GET', '/api/v1/auth/me', null, token); return r.success && r.data; });

  console.log('\n─── v1 Dashboard ───');
  await test('v1 Dashboard summary', async () => { const r = await request('GET', '/api/v1/dashboard/summary', null, token); return r.success; });

  console.log('\n─── v1 Members ───');
  await test('v1 List members', async () => { const r = await request('GET', '/api/v1/members?limit=3', null, token); return r.success && r.data; });

  console.log('\n─── v1 Memberships ───');
  await test('v1 List plans', async () => { const r = await request('GET', '/api/v1/memberships/plans', null, token); return r.success; });

  console.log('\n─── v1 Attendance ───');
  await test('v1 Attendance stats', async () => { const r = await request('GET', '/api/v1/attendance/stats', null, token); return r.success; });

  console.log('\n─── v1 Trainers ───');
  await test('v1 List trainers', async () => { const r = await request('GET', '/api/v1/trainers?limit=3', null, token); return r.success; });

  console.log('\n─── v1 Classes ───');
  await test('v1 List classes', async () => { const r = await request('GET', '/api/v1/classes?limit=3', null, token); return r.success; });

  console.log('\n─── v1 Store ───');
  await test('v1 Store products', async () => { const r = await request('GET', '/api/v1/store/products?limit=3', null, token); return r.success; });

  console.log('\n─── v1 Inventory ───');
  await test('v1 Inventory dashboard', async () => { const r = await request('GET', '/api/v1/inventory/dashboard', null, token); return r.success; });

  console.log('\n─── v1 Procurement ───');
  await test('v1 Procurement dashboard', async () => { const r = await request('GET', '/api/v1/procurement/dashboard', null, token); return r.success; });

  console.log('\n─── v1 Accounting ───');
  await test('v1 Accounting dashboard', async () => { const r = await request('GET', '/api/v1/accounting/dashboard?period=month', null, token); return r.success && typeof r.data.todayRevenue === 'number'; });

  console.log('\n─── v1 CRM ───');
  await test('v1 CRM dashboard', async () => { const r = await request('GET', '/api/v1/crm/dashboard', null, token); return r.success; });

  console.log('\n─── v1 Shop ───');
  await test('v1 Shop products', async () => { const r = await request('GET', '/api/v1/shop/products?limit=3', null, null); return r.success && r.data; });

  console.log('\n─── Notifications ───');
  await test('Notifications list', async () => { const r = await request('GET', '/api/v1/notifications', null, token); return r.success; });
  await test('Notifications unread count', async () => { const r = await request('GET', '/api/v1/notifications/unread-count', null, token); return r.success && typeof r.data.count === 'number'; });

  console.log('\n─── Uploads ───');
  await test('Upload endpoint accessible', async () => { const r = await request('POST', '/api/v1/uploads', null, token); return !r.success; });

  console.log('\n─── Swagger Docs ───');
  const swagger = await new Promise((resolve) => {
    http.get('http://localhost:5000/api/docs/', (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => resolve(d.includes('swagger') || d.includes('openapi')));
    }).on('error', () => resolve(false));
  });
  await test('Swagger docs available', async () => swagger);

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch(console.error);
