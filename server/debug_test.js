const http = require('http');
const BASE = 'http://localhost:5000/api';

function req(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const r = http.request(BASE + path, { method, headers }, (res) => {
      let d = '';
      res.on('data', (c) => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          console.log(method, path, '->', res.statusCode, j.success ? 'OK' : 'FAIL:' + (j.message || ''));
          resolve(j);
        } catch { console.log(method, path, '->', res.statusCode, 'Bad JSON'); resolve(null); }
      });
    });
    r.on('error', (e) => { console.log(method, path, '-> ERROR:', e.message); reject(e); });
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

async function main() {
  // Login
  const login = await req('POST', '/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, null);
  if (!login || !login.accessToken) { console.log('Login failed'); return; }
  const t = login.accessToken;

  // Test create supplier - simple first
  const r1 = await req('POST', '/procurement/suppliers', { name: 'Debug Supplier', code: 'DBG-01', email: 'dbg@test.com' }, t);
  
  if (r1 && r1.success && r1.data && r1.data.id) {
    const sid = r1.data.id;
    await req('GET', '/procurement/suppliers/' + sid, null, t);
    
    // Create PO
    const prods = await req('GET', '/store/products?limit=1', null, t);
    if (prods && prods.success && prods.data && prods.data[0]) {
      const pid = prods.data[0].id;
      const po = await req('POST', '/procurement/orders', { supplierId: sid, items: [{ productId: pid, quantity: 5, unitCost: 10 }] }, t);
      
      if (po && po.success) {
        const poId = po.data.id;
        
        // Approve
        await req('PUT', '/procurement/orders/' + poId + '/approve', { status: 'APPROVED' }, t);
        
        // Receive
        const poDetail = await req('GET', '/procurement/orders/' + poId, null, t);
        if (poDetail && poDetail.data && poDetail.data.items) {
          const itemId = poDetail.data.items[0].id;
          await req('PUT', '/procurement/orders/' + poId + '/receive', { items: [{ itemId: itemId, receivedQty: 5 }] }, t);
        }
        
        // Return
        await req('POST', '/procurement/returns', { purchaseOrderId: poId, reason: 'Debug', items: [{ productId: pid, quantity: 1, unitCost: 10, reason: 'Test' }] }, t);
        
        // Payment
        await req('POST', '/procurement/payments', { supplierId: sid, purchaseOrderId: poId, amount: 50, method: 'CASH' }, t);
      }
    }
  }
  
  console.log('\nDone');
}

main().catch(console.error);
