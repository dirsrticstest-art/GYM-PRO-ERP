@echo off
cd /d "C:\Users\Ahmed\OneDrive\Documents\New OpenCode Project\server"

echo Starting server...
start /B cmd /c ""%APPDATA%\npm\npx" tsx src/index.ts" > NUL 2>&1

echo Waiting for server...
:loop
ping -n 2 127.0.0.1 > NUL
"%APPDATA%\npm\npx" tsx -e "const h=require('http');h.get('http://localhost:5000/api/health',r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>process.exit(0))}).on('error',()=>process.exit(1))" 2>NUL
if errorlevel 1 goto loop

echo Server ready. Running tests...
"%APPDATA%\npm\npx" tsx test_accounting_phase12.js

echo Done.
taskkill /f /im node.exe > NUL 2>&1
