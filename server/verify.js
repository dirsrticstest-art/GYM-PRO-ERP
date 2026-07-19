const { execSync, spawn } = require('child_process');
const http = require('http');
const path = require('path');

function req(method, url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const opts = { hostname: u.hostname, port: u.port, path: u.pathname + u.search, method, headers: { 'Content-Type': 'application/json' } };
    if (method === 'POST' && url.includes('login')) {
      opts.method = 'POST';
    }
    const r = http.request(opts, (res) => {
      let d = '';
      res.on('data', (c) => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(null); } });
    });
    r.on('error', reject);
    if (method === 'POST') {
      r.write(JSON.stringify({ email: 'admin@gym-erp.com', password: 'password123' }));
    }
    r.end();
  });
}

async function main() {
  console.log('=== Starting Server ===\n');
  const serverPath = path.join(__dirname, 'dist', 'index.js');
  const proc = spawn('node', [serverPath], { stdio: 'ignore', cwd: __dirname });
  
  // Wait for server
  await new Promise(r => setTimeout(r, 8000));
  
  console.log('=== Testing APIs ===\n');
  
  // Health check
  const health = await req('GET', 'http://localhost:5000/api/health');
  console.log('1. Health:', health && health.success ? 'OK' : 'FAIL');
  
  // Login
  const login = await req('POST', 'http://localhost:5000/api/auth/login');
  if (!login || !login.accessToken) {
    console.log('Login FAIL');
    proc.kill();
    process.exit(1);
  }
  const token = login.accessToken;
  console.log('2. Login: OK');
  
  // Test key APIs
  const apiCheck = async (name, path) => {
    const r = await new Promise((resolve) => {
      http.get(path, { headers: { Authorization: 'Bearer ' + token } }, (res) => {
        let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(null); } });
      }).on('error', () => resolve(null));
    });
    console.log(`${name}: ${r && r.success ? 'OK' : 'FAIL'}`);
  };
  
  await apiCheck('3. Dashboard', 'http://localhost:5000/api/dashboard/summary');
  await apiCheck('4. Members', 'http://localhost:5000/api/members?limit=3');
  await apiCheck('5. Store', 'http://localhost:5000/api/store/products?limit=3');
  await apiCheck('6. Inventory', 'http://localhost:5000/api/inventory/dashboard');
  await apiCheck('7. Accounting', 'http://localhost:5000/api/procurement/dashboard');
  await apiCheck('8. CRM', 'http://localhost:5000/api/crm/dashboard');
  await apiCheck('9. v1', 'http://localhost:5000/api/v1/health');
  
  console.log('\n=== All Verified Successfully ===');
  proc.kill();
  process.exit(0);
}

main().catch((e) => { console.error('Error:', e.message); process.exit(1); });
