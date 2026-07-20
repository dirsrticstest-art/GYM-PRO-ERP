const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

const serverPath = path.join(__dirname, 'dist', 'index.js');
const proc = spawn('node', [serverPath], { stdio: 'ignore', cwd: __dirname });

function req(method, url, token, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const opts = { hostname: u.hostname, port: u.port, path: u.pathname + u.search, method, headers: { 'Content-Type': 'application/json' } };
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    const r = http.request(opts, (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(null); } });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

async function main() {
  await new Promise(r => setTimeout(r, 8000));
  console.log('=== AI Tests ===\n');

  // Login
  const login = await req('POST', 'http://localhost:5000/api/auth/login', null, { email: 'admin@gym-erp.com', password: 'password123' });
  if (!login || !login.accessToken) { console.log('Login FAIL'); proc.kill(); process.exit(1); }
  const t = login.accessToken;
  console.log('✅ Logged in\n');

  let passed = 0, failed = 0;
  const tests = [
    ['AI Dashboard', '/api/ai/dashboard'],
    ['Health Score', '/api/ai/dashboard'],
    ['Revenue Forecast', '/api/ai/dashboard'],
    ['Membership Predictions', '/api/ai/membership-predictions'],
    ['Inventory Forecast', '/api/ai/inventory-forecast'],
    ['Churn Analysis', '/api/ai/churn-analysis'],
    ['Smart Recommendations', '/api/ai/recommendations'],
  ];

  for (const [name, path] of tests) {
    const r = await req('GET', 'http://localhost:5000' + path, t);
    const ok = r && r.success;
    if (ok) passed++; else failed++;
    console.log(`  ${ok ? '✅' : '❌'} ${name}`);
  }

  // Extra checks
  const dash = await req('GET', 'http://localhost:5000/api/ai/dashboard', t);
  if (dash && dash.data && dash.data.healthScore >= 0 && dash.data.healthScore <= 100) { passed++; console.log('  ✅ Health Score Range (0-100)'); } else { failed++; console.log('  ❌ Health Score Range'); }
  if (dash && dash.data.recommendations && dash.data.recommendations.length > 0) { passed++; console.log('  ✅ Recommendations Generated'); } else { failed++; console.log('  ❌ Recommendations Generated'); }
  if (dash && dash.data.revenueForecast && dash.data.revenueForecast.length > 0) { passed++; console.log('  ✅ Revenue Forecast Data'); } else { failed++; console.log('  ❌ Revenue Forecast Data'); }

  const recs = await req('GET', 'http://localhost:5000/api/ai/recommendations', t);
  if (recs && recs.data && recs.data.crossSellSuggestions) { passed++; console.log('  ✅ Cross-sell Suggestions'); } else { failed++; console.log('  ❌ Cross-sell Suggestions'); }
  if (recs && recs.data && recs.data.upgradeSuggestions) { passed++; console.log('  ✅ Upgrade Suggestions'); } else { failed++; console.log('  ❌ Upgrade Suggestions'); }

  console.log(`\n📊 Results: ${passed}/${passed + failed} passed, ${failed} failed\n`);
  proc.kill();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error(e); proc.kill(); process.exit(1); });
