const http = require('http');
const BASE = 'http://localhost:5000/api';
let token = '', incomeId = '', expenseId = '', payrollId = '', cashBoxId = '', bankId = '';

function request(method, path, body, auth) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && token) headers['Authorization'] = 'Bearer ' + token;
    const req = http.request(BASE + path, { method, headers }, (res) => {
      let d = ''; res.on('data', (c) => d += c); res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve({ success: false }); } });
    });
    req.on('error', reject); if (body) req.write(JSON.stringify(body)); req.end();
  });
}

const results = { passed: 0, failed: 0, total: 0 };
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log('  ✅ ' + name); } else { results.failed++; console.log('  ❌ ' + name); } }).catch((e) => { results.failed++; console.log('  ❌ ' + name + ': ' + e.message); }); }

async function run() {
  console.log('\n🔍 PHASE 12 — ACCOUNTING TESTS\n');
  const login = await request('POST', '/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, false);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  token = login.accessToken;
  console.log('✅ Logged in\n');

  console.log('─── Dashboard ───');
  await test('Dashboard', async () => { const r = await request('GET', '/accounting/dashboard?period=month', null, true); return r.success && typeof r.data.todayRevenue === 'number'; });
  await test('Profit & Loss', async () => { const r = await request('GET', '/accounting/profit-loss?period=month', null, true); return r.success && typeof r.data.netProfit === 'number'; });
  await test('Expense Report', async () => { const r = await request('GET', '/accounting/expense-report?period=month', null, true); return r.success; });

  console.log('\n─── Income ───');
  await test('Create income', async () => { const r = await request('POST', '/accounting/income', { category: 'SALES', amount: 500, description: 'Test income', receivedFrom: 'Client A', method: 'CASH' }, true); if (r.success) incomeId = r.data.id; return r.success && r.data.amount === 500; });
  await test('List income', async () => { const r = await request('GET', '/accounting/income?limit=5', null, true); return r.success && r.data.length > 0; });
  await test('Get income', async () => { if (!incomeId) return false; const r = await request('GET', '/accounting/income/' + incomeId, null, true); return r.success && r.data.id === incomeId; });
  await test('Update income', async () => { if (!incomeId) return false; const r = await request('PUT', '/accounting/income/' + incomeId, { amount: 600 }, true); return r.success && r.data.amount === 600; });
  await test('Delete income', async () => { if (!incomeId) return false; const r = await request('DELETE', '/accounting/income/' + incomeId, null, true); return r.success; });

  console.log('\n─── Expenses ───');
  await test('Create expense', async () => { const r = await request('POST', '/accounting/expenses', { category: 'UTILITIES', amount: 200, description: 'Electric bill', paidTo: 'Utility Co', method: 'CASH' }, true); if (r.success) expenseId = r.data.id; return r.success && r.data.amount === 200; });
  await test('List expenses', async () => { const r = await request('GET', '/accounting/expenses?limit=5', null, true); return r.success && r.data.length > 0; });
  await test('Get expense', async () => { if (!expenseId) return false; const r = await request('GET', '/accounting/expenses/' + expenseId, null, true); return r.success && r.data.id === expenseId; });
  await test('Update expense', async () => { if (!expenseId) return false; const r = await request('PUT', '/accounting/expenses/' + expenseId, { amount: 250 }, true); return r.success && r.data.amount === 250; });
  await test('Delete expense', async () => { if (!expenseId) return false; const r = await request('DELETE', '/accounting/expenses/' + expenseId, null, true); return r.success; });

  console.log('\n─── Payroll ───');
  await test('List payroll', async () => { const r = await request('GET', '/accounting/payroll?limit=5', null, true); return r.success; });

  console.log('\n─── Cash Box ───');
  await test('Open cash box', async () => { const r = await request('POST', '/accounting/cash-boxes', { openingBalance: 1000 }, true); if (r.success) cashBoxId = r.data.id; return r.success && r.data.status === 'OPEN'; });
  await test('Cash transaction IN', async () => { if (!cashBoxId) return false; const r = await request('POST', '/accounting/cash-transactions', { cashBoxId, type: 'IN', amount: 500, category: 'SALES', notes: 'Cash sale' }, true); return r.success; });
  await test('Cash transaction OUT', async () => { if (!cashBoxId) return false; const r = await request('POST', '/accounting/cash-transactions', { cashBoxId, type: 'OUT', amount: 200, category: 'EXPENSE', notes: 'Paid bill' }, true); return r.success; });
  await test('Close cash box', async () => { if (!cashBoxId) return false; const r = await request('PUT', '/accounting/cash-boxes/' + cashBoxId + '/close', { notes: 'End of day' }, true); return r.success && r.data.status === 'CLOSED' && r.data.closingBalance === 1300; });

  console.log('\n─── Bank Accounts ───');
  await test('Create bank account', async () => { const accNo = 'ACC-' + Date.now().toString(36).toUpperCase(); const r = await request('POST', '/accounting/bank-accounts', { name: 'Test Account', accountNo: accNo, bankName: 'Test Bank' }, true); if (r.success) bankId = r.data.id; return r.success && r.data.bankName === 'Test Bank'; });
  await test('List bank accounts', async () => { const r = await request('GET', '/accounting/bank-accounts', null, true); return r.success && r.data.length > 0; });
  await test('Bank deposit', async () => { if (!bankId) return false; const r = await request('POST', '/accounting/bank-transactions', { accountId: bankId, type: 'DEPOSIT', amount: 5000, description: 'Initial deposit' }, true); return r.success && r.data.balanceAfter === 5000; });
  await test('Bank withdrawal', async () => { if (!bankId) return false; const r = await request('POST', '/accounting/bank-transactions', { accountId: bankId, type: 'WITHDRAWAL', amount: 1000, description: 'ATM' }, true); return r.success && r.data.balanceAfter === 4000; });
  await test('Prevent over-withdrawal', async () => { if (!bankId) return false; const r = await request('POST', '/accounting/bank-transactions', { accountId: bankId, type: 'WITHDRAWAL', amount: 99999, description: 'Overdraw' }, true); return !r.success; });
  await test('List bank transactions', async () => { const r = await request('GET', '/accounting/bank-transactions?limit=5', null, true); return r.success; });
  await test('Delete bank account', async () => { if (!bankId) return false; const r = await request('DELETE', '/accounting/bank-accounts/' + bankId, null, true); return r.success; });

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch((e) => { console.error('Test error:', e); process.exit(1); });
