@echo off
cd /d "C:\Users\Ahmed\OneDrive\Documents\New OpenCode Project\server"
start /B cmd /c npx tsx src/index.ts > NUL 2>&1
ping -n 10 127.0.0.1 > NUL
npx tsx test_accounting_phase12.js
taskkill /f /im node.exe > NUL 2>&1
