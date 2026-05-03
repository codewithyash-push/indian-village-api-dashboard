# Indian Village Backend

Production-oriented Node.js, Prisma, and PostgreSQL backend for ingesting Census-style Indian village directory spreadsheets and serving normalized REST APIs.

## Structure

- `api/` Express application bootstrap.
- `middleware/` Authentication, rate limiting, request context, and error handling.
- `prisma/` Prisma schema.
- `routes/` Versioned REST endpoints.
- `scripts/` Import entrypoints and failed-row logs.
- `services/` Database, import, autocomplete, and response services.
- `public/` Client dashboard served by the API.

## Quick Start

```bash
cp .env.example .env
npm install
docker compose up -d
npx prisma generate
npx prisma migrate dev --name init
npm run seed:api-client
node scripts/import-villages.js
node api/server.js
```

## Environment

- `DATABASE_URL`: PostgreSQL connection string used by Prisma.
- `REDIS_URL`: Redis or Upstash Redis connection string for daily API-key rate limiting.
- `JWT_SECRET`: Reserved for future token-based extensions.
- `IMPORT_SOURCE_DIR`: Default folder for village workbooks.

## Local Infra

```bash
docker compose up -d
```

This starts:

- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`

Suggested `.env` values for local Docker:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/indian_villages?schema=public"
REDIS_URL="redis://localhost:6379"
```

## Seed an API Client

```bash
npm run seed:api-client
```

Optional arguments:

```bash
node scripts/seed-api-client.js "Internal Dashboard" "ivk_custom_key" "ivs_custom_secret"
```

The script prints the generated `X-API-Key` and `X-API-Secret` so you can call the API immediately.

## One-Command Local Bootstrap

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\bootstrap-local.ps1
```

This will:

- start PostgreSQL and Redis
- generate Prisma client
- apply migrations
- seed an API client
- import the bundled village source files

## Smoke Test

```bash
npm run smoke:test -- http://localhost:3000 your_api_key_here
```

## API

- `GET /health`
- `GET /v1/states`
- `GET /v1/states/:id/districts`
- `GET /v1/districts/:id/subdistricts`
- `GET /v1/subdistricts/:id/villages?page=1&limit=20`
- `GET /v1/autocomplete?q=kochi&hierarchyLevel=village&limit=10`
- `GET /v1/client/dashboard`
- `GET /v1/admin/dashboard`

Every `/v1` request requires `X-API-Key`. Non-GET requests additionally validate `X-API-Secret` when the client has a stored secret hash.

## Dashboard

Start the API and open `http://localhost:3000`. Enter a seeded `X-API-Key` to view:

- Daily API usage and remaining quota
- State, district, sub-district, and village coverage
- Recent API logs
- A built-in endpoint tester

## Architecture Notes

- Node.js and Express provide the REST runtime.
- PostgreSQL stores normalized country, state, district, sub-district, village, client, access, and API log tables.
- Prisma owns schema and migrations.
- Redis powers distributed daily rate limiting.
- Static dashboard assets are served from Express and can be moved to Vite/React when a separate frontend deployment is needed.
