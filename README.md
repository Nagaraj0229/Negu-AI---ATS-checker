# Negu AI

AI Resume Intelligence Agent. Phase 1 establishes the web/API monorepo, PostgreSQL/Prisma foundation, shared API contracts, and service health checks. Product features are intentionally not implemented yet.

## Requirements

- Node.js 22.12 or newer (see `.nvmrc`; Prisma ORM 7 requires Node 20.19+, 22.12+, or 24+)
- pnpm 11.25.0 (`corepack enable` and `corepack prepare pnpm@11.25.0 --activate`)
- Docker Engine with the Docker Compose plugin

## Local setup with Docker Compose

1. Copy `.env.example` to `.env` and change `POSTGRES_PASSWORD` and the password in `DATABASE_URL` to the same URL-safe local value (or URL-encode special characters in the connection string).
2. Start the services:

   ```bash
   docker compose up --build
   ```

3. Check service health:

   - Frontend: <http://localhost:3000>
   - Frontend health: <http://localhost:3000/api/health>
   - API liveness: <http://localhost:4000/api/health/live>
   - API readiness (includes PostgreSQL): <http://localhost:4000/api/health/ready>

PostgreSQL data is stored in the named `postgres_data` volume. Stop services with `docker compose down`; `docker compose down -v` also removes the local database volume.

## Run apps on the host

1. Start only PostgreSQL with Docker: `docker compose up -d postgres`.
2. Copy `.env.example` to `.env` and set a local password.
3. Install workspace dependencies: `pnpm install`.
4. Generate the Prisma Client and apply the initial foundation schema:

   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

5. Start frontend and backend together with `pnpm dev`, or separately with `pnpm dev:web` and `pnpm dev:api`.

## Useful commands

```bash
pnpm build
pnpm typecheck
pnpm test
pnpm db:validate
pnpm licenses
pnpm licenses:json
```

Review the resolved direct and transitive licenses in `LICENSES.md` and with the license commands before adding or upgrading dependencies. Later-phase document-processing and model dependencies are not installed during Phase 1.

## Phase 1 scope

This foundation includes health endpoints, shared health response contracts, PostgreSQL connectivity, and a small operational `SystemSetting` Prisma model. Authentication, resume upload, OCR, AI agents, ATS analysis, job matching, editing, and resume exports are out of scope until their phases are authorized.

