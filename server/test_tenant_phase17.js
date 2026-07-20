const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const proc = spawn('node', [path.join(__dirname, 'dist', 'index.js')], { stdio: 'ignore', cwd: __dirname });

function req(method, url, token, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const opts = { hostname: u.hostname, port: u.port, path: u.pathname + u.search, method, headers: { 'Content-Type': 'application/json' } };
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    const r = http.request(opts, (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(null); } });
    });
    r.on('error', reject); if (body) r.write(JSON.stringify(body)); r.end();
  });
}

const results = { passed: 0, failed: 0, total: 0 };
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log('  ✅ ' + name); } else { results.failed++; console.log('  ❌ ' + name); } }).catch(() => { results.failed++; console.log('  ❌ ' + name); }); }

async function run() {
  await new Promise(r => setTimeout(r, 8000));
  console.log('\n🔍 PHASE 17 — MULTI-TENANT TESTS\n');

  const login = await req('POST', 'http://localhost:5000/api/auth/login', null, { email: 'admin@gym-erp.com', password: 'password123' });
  if (!login || !login.accessToken) { console.log('❌ Login failed'); proc.kill(); process.exit(1); }
  const token = login.accessToken;
  let companyId = '', branchId = '';

  await test('Super Admin Dashboard', async () => { const r = await req('GET', 'http://localhost:5000/api/tenant/super-admin/dashboard', token); return r.success && typeof r.data.totalCompanies === 'number'; });

  await test('Create Company', async () => { const r = await req('POST', 'http://localhost:5000/api/tenant/companies', token, { name: 'Test Corp', code: 'TCORP', slug: 'test-corp', email: 'info@test.com', currency: 'USD', timezone: 'UTC' }); if (r.success) companyId = r.data.id; return r.success && r.data.name === 'Test Corp'; });

  await test('List Companies', async () => { const r = await req('GET', 'http://localhost:5000/api/tenant/companies', token); return r.success && r.data.length > 0; });

  await test('Get Company', async () => { if (!companyId) return false; const r = await req('GET', 'http://localhost:5000/api/tenant/companies/' + companyId, token); return r.success && r.data.id === companyId; });

  await test('Update Company', async () => { if (!companyId) return false; const r = await req('PUT', 'http://localhost:5000/api/tenant/companies/' + companyId, token, { name: 'Updated Corp' }); return r.success && r.data.name === 'Updated Corp'; });

  await test('Create Branch', async () => { if (!companyId) return false; const r = await req('POST', 'http://localhost:5000/api/tenant/branches', token, { companyId, name: 'Downtown', code: 'DT-01', city: 'NY', country: 'US' }); if (r.success) branchId = r.data.id; return r.success && r.data.name === 'Downtown'; });

  await test('List Branches', async () => { if (!companyId) return false; const r = await req('GET', 'http://localhost:5000/api/tenant/branches?companyId=' + companyId, token); return r.success && r.data.length > 0; });

  await test('Get Branch', async () => { if (!branchId) return false; const r = await req('GET', 'http://localhost:5000/api/tenant/branches/' + branchId, token); return r.success && r.data.id === branchId; });

  await test('Update Branch', async () => { if (!branchId) return false; const r = await req('PUT', 'http://localhost:5000/api/tenant/branches/' + branchId, token, { name: 'Uptown' }); return r.success && r.data.name === 'Uptown'; });

  await test('Prevent duplicate branch code in company', async () => { if (!companyId) return false; const r = await req('POST', 'http://localhost:5000/api/tenant/branches', token, { companyId, name: 'Another', code: 'DT-01', city: 'LA' }); return !r.success; });

  await test('Delete Branch', async () => { if (!branchId) return false; const r = await req('DELETE', 'http://localhost:5000/api/tenant/branches/' + branchId, token); return r.success; });

  await test('Delete Company', async () => { if (!companyId) return false; const r = await req('DELETE', 'http://localhost:5000/api/tenant/companies/' + companyId, token); return r.success; });

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  proc.kill();
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch(console.error);
