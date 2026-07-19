@echo off
cd /d "C:\Users\Ahmed\OneDrive\Documents\New OpenCode Project\server"

start /B npx tsx src/index.ts
timeout /t 8 /nobreak >nul

echo Running tests...
npx tsx test_procurement_phase11.js

taskkill /f /im node.exe 2>nul
