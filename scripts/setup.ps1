Write-Host "GymERP Pro - Setup Script" -ForegroundColor Cyan
Write-Host "=========================" -ForegroundColor Cyan

Write-Host "Installing server dependencies..." -ForegroundColor Yellow
Set-Location -LiteralPath "$PSScriptRoot\..\server"
npm install

Write-Host "Generating Prisma client..." -ForegroundColor Yellow
npx prisma generate

Write-Host "Running migrations..." -ForegroundColor Yellow
npx prisma migrate dev --name init

Write-Host "Seeding database..." -ForegroundColor Yellow
npx tsx prisma/seed.ts

Write-Host "Installing client dependencies..." -ForegroundColor Yellow
Set-Location -LiteralPath "$PSScriptRoot\..\client"
npm install

Write-Host "Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "To run the project:" -ForegroundColor Cyan
Write-Host "  Terminal 1: cd server && npm run dev" -ForegroundColor White
Write-Host "  Terminal 2: cd client && npm run dev" -ForegroundColor White
