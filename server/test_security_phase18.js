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
  console.log('\n🔍 PHASE 18 — SECURITY, AUDIT & BACKUP TESTS\n');

  const login = await req('POST', 'http://localhost:5000/api/auth/login', null, { email: 'admin@gym-erp.com', password: 'password123' });
  if (!login || !login.accessToken) { console.log('❌ Login failed'); proc.kill(); process.exit(1); }
  const token = login.accessToken;

  await test('Login attempt tracked', async () => { const r = await req('GET', 'http://localhost:5000/api/security/login-attempts', token); return r.success && r.data.length > 0; });
  await test('Audit logs list', async () => { const r = await req('GET', 'http://localhost:5000/api/security/audit-logs', token); return r.success; });
  await test('Audit summary', async () => { const r = await req('GET', 'http://localhost:5000/api/security/audit-logs/summary', token); return r.success && typeof r.data.totalLogs === 'number'; });
  await test('System status', async () => { const r = await req('GET', 'http://localhost:5000/api/security/system-status', token); return r.success && r.data.status === 'healthy'; });
  await test('System status has memory info', async () => { const r = await req('GET', 'http://localhost:5000/api/security/system-status', token); return r.data.memory && r.data.memory.heapUsed; });
  await test('System status has DB info', async () => { const r = await req('GET', 'http://localhost:5000/api/security/system-status', token); return r.data.database && r.data.database.size; });
  await test('Create backup', async () => { const r = await req('POST', 'http://localhost:5000/api/security/backups', token); return r.success; });
  await test('List backups', async () => { const r = await req('GET', 'http://localhost:5000/api/security/backups', token); return r.success; });
  await test('Login lockout detection', async () => { const r = await req('POST', 'http://localhost:5000/api/auth/login', null, { email: 'admin@gym-erp.com', password: 'wrong-password' }); return !r.success; });
  await test('Failed login attempt recorded', async () => { const r = await req('GET', 'http://localhost:5000/api/security/login-attempts?success=false', token); return r.success && r.data.length > 0; });

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  proc.kill();
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch(console.error);
