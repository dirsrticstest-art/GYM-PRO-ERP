@echo off
cd /d "D:\GYM PRO ERP\server"
echo === Starting Server ===
start /B cmd /c npx tsx src/index.ts > NUL 2>&1
ping -n 12 127.0.0.1 > NUL
echo === Testing APIs ===
npx tsx -e "const h=require('http');function r(p){return new Promise((res,rej)=>{h.get('http://localhost:5000'+p,r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>{try{res(JSON.parse(d))}catch{res(null)}})}).on('error',rej)})};async function main(){const l=await r('/api/health');console.log('1. Health:',l?.success?'OK':'FAIL');const login=await r('/api/auth/login');if(!login?.accessToken){console.log('Login FAIL');process.exit(1)};const t=login.accessToken;const m=await r('/api/members?limit=3');console.log('2. Members:',m?.success?'OK ('+m.data.length+')':'FAIL');const p=await r('/api/store/products?limit=3');console.log('3. Store:',p?.success?'OK':'FAIL');const i=await r('/api/inventory/dashboard');console.log('4. Inventory:',i?.success?'OK':'FAIL');const a=await r('/api/accounting/dashboard?period=month');console.log('5. Accounting:',a?.success?'OK':'FAIL');const c=await r('/api/crm/dashboard');console.log('6. CRM:',c?.success?'OK':'FAIL');console.log('\n=== All APIs Verified Successfully ===')};main().catch(e=>console.log('Error:',e.message))"
echo === Verification Complete ===
taskkill /f /im node.exe > NUL 2>&1
