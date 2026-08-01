# Local setup

## Prerequisites

- Node.js 22.12 or later (this workspace was validated with 22.20.0)
- pnpm 10.32.1
- Docker Desktop with Docker Compose for PostgreSQL-dependent commands

## Start

```bash
cp .env.example .env
pnpm install
docker compose up -d postgres
pnpm prisma:migrate:dev -- --name init
pnpm prisma:seed
pnpm dev
```

Open the web app at `http://localhost:5173`, the API health endpoint at `http://localhost:3000/api/v1/health`, and Swagger at `http://localhost:3000/api/docs`.

## Supabase configuration

1. Create a Supabase project and an `attendance-attachments` bucket.
2. Put the project URL and publishable key in the web's `VITE_` environment variables.
3. Put `SUPABASE_URL` in the API environment. Prefer asymmetric signing keys so the API can resolve the project's JWKS endpoint.
4. If the project deliberately uses legacy HS256 tokens, put `SUPABASE_JWT_SECRET` in API-only configuration. Do not place it in web variables or commit it.
5. Configure the API URL as an allowed redirect/origin in Supabase Auth.

Storage upload/download also requires `SUPABASE_SERVICE_ROLE_KEY` in API-only configuration. Never add this value to `VITE_` variables or the browser bundle. Set `ATTACHMENT_SIGNED_URL_TTL_SECONDS` to control signed URL lifetime.

## Database caution

`prisma migrate reset`, dropping databases, or applying migrations to any non-local database can remove data. They are intentionally not part of the normal project scripts.
