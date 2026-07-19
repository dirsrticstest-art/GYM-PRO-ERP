const http = require('http');
const BASE = 'http://localhost:5000/api';
let token = '', leadId = '', followUpId = '', ticketId = '', campaignId = '', segmentId = '';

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
function test(name, fn) { results.total++; return fn().then((ok) => { if (ok) { results.passed++; console.log('  ✅ ' + name); } else { results.failed++; console.log('  ❌ ' + name); } }).catch((e) => { results.failed++; console.log('  ❌ ' + name); }); }

async function run() {
  console.log('\n🔍 PHASE 13 — CRM TESTS\n');
  const login = await request('POST', '/auth/login', { email: 'admin@gym-erp.com', password: 'password123' }, false);
  if (!login.accessToken) { console.log('❌ Login failed'); process.exit(1); }
  token = login.accessToken;
  console.log('✅ Logged in\n');

  console.log('─── Dashboard & Analytics ───');
  await test('Dashboard', async () => { const r = await request('GET', '/crm/dashboard', null, true); return r.success && typeof r.data.totalMembers === 'number'; });
  await test('Analytics', async () => { const r = await request('GET', '/crm/analytics', null, true); return r.success && typeof r.data.retentionRate === 'number'; });

  console.log('\n─── Leads ───');
  await test('Create lead', async () => { const r = await request('POST', '/crm/leads', { firstName: 'John', lastName: 'Doe', email: 'john@lead.com', phone: '555-0100', source: 'WEBSITE', notes: 'Interested in membership' }, true); if (r.success) leadId = r.data.id; return r.success && r.data.source === 'WEBSITE'; });
  await test('List leads', async () => { const r = await request('GET', '/crm/leads?limit=5', null, true); return r.success && r.data.length > 0; });
  await test('Get lead', async () => { if (!leadId) return false; const r = await request('GET', '/crm/leads/' + leadId, null, true); return r.success && r.data.id === leadId; });
  await test('Update lead', async () => { if (!leadId) return false; const r = await request('PUT', '/crm/leads/' + leadId, { status: 'CONTACTED' }, true); return r.success && r.data.status === 'CONTACTED'; });
  await test('Filter leads by status', async () => { const r = await request('GET', '/crm/leads?status=CONTACTED', null, true); return r.success && r.data.length > 0; });

  console.log('\n─── Follow-ups ───');
  await test('Create follow-up', async () => { const r = await request('POST', '/crm/follow-ups', { leadId, title: 'Call John', type: 'CALL', priority: 'HIGH', dueAt: '2026-08-01T10:00:00Z', description: 'Follow up on membership interest' }, true); if (r.success) followUpId = r.data.id; return r.success && r.data.title === 'Call John'; });
  await test('List follow-ups', async () => { const r = await request('GET', '/crm/follow-ups?limit=5', null, true); return r.success && r.data.length > 0; });
  await test('Complete follow-up', async () => { if (!followUpId) return false; const r = await request('PUT', '/crm/follow-ups/' + followUpId, { status: 'COMPLETED' }, true); return r.success && r.data.status === 'COMPLETED'; });
  await test('Delete follow-up', async () => { if (!followUpId) return false; const r = await request('DELETE', '/crm/follow-ups/' + followUpId, null, true); return r.success; });

  console.log('\n─── Tickets ───');
  await test('Create ticket', async () => { const r = await request('POST', '/crm/tickets', { subject: 'Broken equipment', category: 'COMPLAINT', priority: 'HIGH', description: 'Treadmill in zone A is broken' }, true); if (r.success) ticketId = r.data.id; return r.success && r.data.status === 'OPEN'; });
  await test('List tickets', async () => { const r = await request('GET', '/crm/tickets?limit=5', null, true); return r.success && r.data.length > 0; });
  await test('Update ticket status', async () => { if (!ticketId) return false; const r = await request('PUT', '/crm/tickets/' + ticketId, { status: 'IN_PROGRESS', assignedToId: null }, true); return r.success && r.data.status === 'IN_PROGRESS'; });
  await test('Resolve ticket', async () => { if (!ticketId) return false; const r = await request('PUT', '/crm/tickets/' + ticketId, { status: 'RESOLVED' }, true); return r.success && r.data.status === 'RESOLVED'; });
  await test('Filter tickets by priority', async () => { const r = await request('GET', '/crm/tickets?priority=HIGH', null, true); return r.success; });

  console.log('\n─── Campaigns ───');
  await test('Create campaign', async () => { const r = await request('POST', '/crm/campaigns', { name: 'Summer Promotion', type: 'EMAIL', subject: 'Summer Sale!', content: 'Get 20% off...', notes: 'Q3 campaign' }, true); if (r.success) campaignId = r.data.id; return r.success && r.data.name === 'Summer Promotion'; });
  await test('List campaigns', async () => { const r = await request('GET', '/crm/campaigns', null, true); return r.success && r.data.length > 0; });
  await test('Update campaign', async () => { if (!campaignId) return false; const r = await request('PUT', '/crm/campaigns/' + campaignId, { status: 'ACTIVE' }, true); return r.success && r.data.status === 'ACTIVE'; });
  await test('Delete campaign', async () => { if (!campaignId) return false; const r = await request('DELETE', '/crm/campaigns/' + campaignId, null, true); return r.success; });

  console.log('\n─── Segments ───');
  await test('Create segment', async () => { const r = await request('POST', '/crm/segments', { name: 'Active Members', description: 'Members with active status', criteria: 'status=ACTIVE' }, true); if (r.success) segmentId = r.data.id; return r.success && r.data.name === 'Active Members'; });
  await test('List segments', async () => { const r = await request('GET', '/crm/segments', null, true); return r.success && r.data.length > 0; });
  await test('Delete segment', async () => { if (!segmentId) return false; const r = await request('DELETE', '/crm/segments/' + segmentId, null, true); return r.success; });

  console.log('\n📊 Results: ' + results.passed + '/' + results.total + ' passed, ' + results.failed + ' failed\n');
  process.exit(results.failed > 0 ? 1 : 0);
}
run().catch((e) => { console.error('Test error:', e); process.exit(1); });
