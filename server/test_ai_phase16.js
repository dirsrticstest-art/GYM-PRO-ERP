const http = require('http');
function req(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const r = http.request('http://localhost:5000' + path, { method, headers }, (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve({ success: false }); } });
    });
    r.on('error', reject); if (body) r.write(JSON.stringify(body)); r.end();
  });
}

const results = { passed: 0, failed: 0, total: 0 };
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log('  ✅ ' + name); } else { results.failed++; console.log('  ❌ ' + name); } }).catch(() => { results.failed++; console.log('  ❌ ' + name); }); }

async function run() {
  console.log('\n🔍 PHASE 16 — AI & SMART AUTOMATION TESTS\n');
  const login = await req('POST', '/api/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, null);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  const token = login.accessToken;

  await test('AI Dashboard', async () => { const r = await req('GET', '/api/ai/dashboard', null, token); return r.success && typeof r.data.healthScore === 'number'; });
  await test('Health score in range', async () => { const r = await req('GET', '/api/ai/dashboard', null, token); return r.data.healthScore >= 0 && r.data.healthScore <= 100; });
  await test('Revenue forecast', async () => { const r = await req('GET', '/api/ai/dashboard', null, token); return r.data.revenueForecast && r.data.revenueForecast.length > 0; });
  await test('Recommendations generated', async () => { const r = await req('GET', '/api/ai/dashboard', null, token); return r.data.recommendations && r.data.recommendations.length > 0; });
  await test('Membership predictions', async () => { const r = await req('GET', '/api/ai/membership-predictions', null, token); return r.success; });
  await test('Inventory forecast', async () => { const r = await req('GET', '/api/ai/inventory-forecast', null, token); return r.success; });
  await test('Churn analysis', async () => { const r = await req('GET', '/api/ai/churn-analysis', null, token); return r.success && r.summary; });
  await test('Smart recommendations', async () => { const r = await req('GET', '/api/ai/recommendations', null, token); return r.success && r.data.recommendations.length > 0; });
  await test('Cross-sell suggestions', async () => { const r = await req('GET', '/api/ai/recommendations', null, token); return r.data.crossSellSuggestions && r.data.crossSellSuggestions.length > 0; });
  await test('Upgrade suggestions', async () => { const r = await req('GET', '/api/ai/recommendations', null, token); return r.data.upgradeSuggestions && r.data.upgradeSuggestions.length > 0; });

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch(console.error);
