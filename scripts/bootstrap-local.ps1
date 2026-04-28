$ErrorActionPreference = "Stop"

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
}

docker compose up -d
npx prisma generate
npx prisma migrate deploy
npm run seed:api-client
node scripts/import-villages.js
