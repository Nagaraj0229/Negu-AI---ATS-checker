# Negu AI

AI Resume Intelligence Agent. The Phase 1 foundation is extended in Phase 2 with account authentication, secure server-side sessions, and an account dashboard. Resume upload, parsing, AI enhancement, ATS scoring, job matching, and exports are still out of scope.

## Requirements

- Node.js 22.12 or newer (see `.nvmrc`; Prisma ORM 7 requires Node 20.19+, 22.12+, or 24+)
- pnpm 11.25.0 (`corepack enable` and `corepack prepare pnpm@11.25.0 --activate`)
- Docker Engine with the Docker Compose plugin

## Local setup with Docker Compose

1. Copy `.env.example` to `.env`. Set a local `POSTGRES_PASSWORD` and match it in `DATABASE_URL`. Replace `JWT_ACCESS_SECRET` and `CSRF_SECRET` with distinct random values of at least 32 characters. Keep `.env` private and untracked.
2. Start the services:

   ```bash
   docker compose up --build
   ```

3. Open the app and API:

   - Frontend: <http://localhost:3000>
   - Frontend health: <http://localhost:3000/api/health>
   - API liveness: <http://localhost:4000/api/health/live>
   - API readiness (includes PostgreSQL): <http://localhost:4000/api/health/ready>
   - API documentation: <http://localhost:4000/api/docs>

PostgreSQL data is stored in the named `postgres_data` volume. Stop services with `docker compose down`; `docker compose down -v` also removes the local database volume.

## Run apps on the host

1. Start only PostgreSQL with Docker: `docker compose up -d postgres`.
2. Copy `.env.example` to `.env`, set a local database password and two distinct authentication secrets of at least 32 characters.
3. Install workspace dependencies: `pnpm install`.
4. Generate the Prisma Client and apply pending additive development migrations:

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

Review the resolved direct and transitive licenses in `LICENSES.md` and with the license commands before adding or upgrading dependencies. AI SDK, Ollama integration and model weights remain unselected and uninstalled until approved Phase 5.

## Phase 2 authentication and dashboard

Authentication endpoints are under `/api/auth`: `GET csrf`, `POST register`, `POST login`, `POST refresh`, `GET me`, `POST logout`, and `POST logout-all`. The API uses Argon2id password hashes, short-lived signed access cookies, random rotating refresh tokens stored only as SHA-256 hashes, database-backed revocation, signed double-submit CSRF protection, CORS origin checks, security headers, DTO validation, and in-memory request throttling. Credentials are never stored in browser storage; access and refresh cookies are HTTP-only, and the browser holds the CSRF value in memory.

Local web pages are `/login`, `/register`, `/dashboard`, and `/profile`. The dashboard deliberately shows empty states and marked future tools; it contains no fabricated resume records or performance statistics. Profile editing, account recovery, resume workflows, OCR, AI agents, ATS analysis, job matching, and exports are not part of Phase 2.

The access cookie is valid for 15 minutes. Refresh sessions last 30 days and rotate on use; a reused revoked refresh token revokes its remaining token family. Logout revokes the active session immediately, and logout-all revokes all user sessions. Development cookies use `SameSite=Lax` without `Secure` on localhost; production sets `Secure`. Deploy web and API on same-site HTTPS origins for cookie behavior.

Registration returns a generic accepted response to reduce email enumeration. Accounts created locally can sign in immediately; email verification and account recovery are not implemented in this phase. Rate limits are process-local and reset when the API restarts, so production multi-instance deployment needs a shared limiter before public exposure.


## Planned AI architecture (Phase 5)

Phase 5 will use the Vercel AI SDK for provider-independent agent orchestration, with `ToolLoopAgent` and explicitly bounded structured workflows. Ollama local inference is the default and only enabled provider by default. Negu AI will call Ollama directly through a provider adapter; Vercel AI Gateway is not required. The NestJS backend owns agent execution, provider/model configuration, authorization, validation, streaming, timeouts and concurrency. Next.js consumes authenticated NestJS endpoints and never calls Ollama directly.

Zod schemas will validate tool inputs, structured model outputs and agent handoffs. Planned workflows include a resume analysis agent, a resume enhancement agent, candidate fact/provenance verification, deterministic ATS analysis tools, and job-description matching. ATS score calculation remains deterministic and category-based; the model may extract or explain evidence but cannot invent scores or candidate facts. Suggestions must link back to source facts and sensitive content changes require explicit human review before they become a saved resume version.

Ollama model selection will be configurable from locally available models. Model names, capabilities, context limits and licenses must be checked before enabling a model; model-weight terms are reviewed separately from SDK and package licenses. Optional cloud adapters, if approved later, remain disabled by default, require explicit user consent for the specific resume data being sent, and never become an automatic fallback. No paid AI key, subscription or gateway is required.

Agent runs will use a bounded PostgreSQL-backed queue with configurable concurrency, maximum tool-loop steps, input/output size limits, per-step and total deadlines, and cancellation. Retry only transient provider failures with bounded backoff; do not retry validation, authorization, consent, or human-approval failures. Stream progress and safe partial results where useful, but validate the final structured output before returning or persisting it. Logs must exclude resume text, credentials and tokens.

No AI SDK/provider packages, AI model files or agent code are installed or implemented in Phase 2. Their licenses and transitive dependencies will be reviewed before Phase 5 implementation.

## Phase 2 visual system

The shared visual language uses electric violet and cobalt accents, dark and light theme tokens, restrained glass surfaces, consistent radii/spacing, and visible keyboard focus. The theme preference is presentation-only and stored locally; authentication credentials and tokens remain in the existing HTTP-only cookie flow. UI primitives are maintained as local source using Radix Slot and class-variance-authority conventions (shadcn/ui is a source pattern, not an added runtime or paid template).

Motion behavior is centralized in `apps/web/src/lib/motion-config.ts` and reusable wrappers in `apps/web/src/components/animation.tsx`. Every decorative animation must respect reduced motion and must not carry essential information. Use the reusable `SceneContainer` for optional, client-only Three.js scenes: scenes load lazily, render only when near the viewport, pause when hidden/offscreen, use a CSS fallback when motion is reduced or WebGL is unavailable, and handle context loss. Keep 3D away from critical form controls and never require WebGL for core workflows. Current pages use a small number of scenes and local procedural geometry, with no external 3D assets or analytics.

Responsive layouts cover 320px mobile widths through wide desktop layouts, with breakpoints at 1150px, 850px, 680px and 360px. Support pointer, touch and keyboard; do not make hover the only way to access content. Keep focus indicators visible, labels and status messages semantic, and verify contrast against WCAG 2.2 AA before release. Avoid decorative motion in future resume editing screens.

Performance rules: dynamically import Three.js canvases on the client, cap pixel ratio and geometry/particle count by device capability, pause offscreen and hidden-page scenes, clean up observers/listeners/resources on unmount, and retain static CSS fallbacks. The current adaptive scene configuration caps pixel ratio at 1.5 and lowers scene complexity on constrained devices. These are design safeguards, not a measured 60 FPS guarantee; benchmark representative devices before making performance claims. Test Chromium, Firefox and Safari browser families, including mobile viewport emulation; emulation does not replace physical-device testing.

With the pinned Three.js 0.187.0 and React Three Fiber 9.8.2, Fiber 9 currently emits a `THREE.Clock` deprecation warning from its internal frame state. This does not originate in Negu AI scene code. Revisit it when a compatible stable Fiber release migrates to `THREE.Timer`; do not suppress the warning or use a pre-release renderer solely to hide it.

Planned visual guidelines only (not implemented Phase 2 features): resume upload uses a clear local-processing/privacy state; editor uses a calm low-motion workspace and provenance cues; ATS results show deterministic category breakdowns; job matching distinguishes extracted requirements from candidate evidence; AI suggestions require review; templates remain ATS-readable; PDF/DOCX export shows format and completion status; settings expose model/privacy controls only when those later features exist.

## Development roadmap

1. Foundation — completed.
2. Authentication and dashboard — completed.
3. Resume upload, parsing and OCR — implemented; see [Phase 3 ingestion](docs/phase-3-resume-ingestion.md).
4. Source provenance and resume versioning.
5. Local-first AI integration — Ollama, analysis and enhancement agents, ATS tools and job matching, fact verification, structured outputs, streaming, model configuration, bounded execution, queue/retry controls and human approval.
6. Resume editing, review workflows and ATS-friendly templates.
7. DOCX/PDF export and fidelity checks.
8. Privacy, security and deployment hardening.
9. System integration, performance and operational readiness.
10. Release verification.

## Interface typography

Inter is bundled locally. Shared rem-based tokens in `apps/web/src/app/globals.css` use a 16px default root and respect browser font preferences. The compact interface uses 14px body text, 13px navigation and controls, 16px cards, 20px sections, 22px dashboard headings and 32–42px hero headings on desktop. At 768px and below, navigation and controls use 14px, inputs use 16px, and headings scale down further. Resume export typography remains independent.

## Product preview rendering

The landing hero uses an original procedural laptop, sample resume, keyword indicator and evidence card. Its concept interface is a visual preview of future functionality. Geometry, canvas textures and the static SVG fallback are local source assets. No external models, HDRIs or asset services are required.

The high tier uses Three.js RoomEnvironment and PMREM reflections, beveled geometry, studio lighting and a soft contact shadow. The medium tier lowers geometry detail, texture resolution and pixel ratio and omits environment reflections. Low-core or data-saving devices, reduced-motion users, and WebGL failures receive the static SVG. Authentication uses CSS decoration without a WebGL canvas. The scene pauses offscreen and in hidden tabs, and releases its resources when unmounted.

For local development measurements, open `/?sceneMetrics=1` and inspect the hidden `[data-scene-metrics]` output in developer tools. It reports a rolling frame sample, estimated FPS, p95 frame time, draw calls and triangles. The development-only `/?sceneFallback=1` flag exercises the static fallback. Measure on representative hardware before making performance claims.


## Phase 3 resume ingestion

Open /resumes after signing in to upload, preview and manage private documents. See [setup, API, security and testing](docs/phase-3-resume-ingestion.md). Docker includes local Python and Tesseract. No AI or ATS analysis is enabled in this phase.

## Phase 4 candidate profiles and version history

Use /candidate-profile to review structured facts and their evidence. Completed resumes link to version history for immutable snapshots, comparisons and restoration. See [Phase 4 architecture, API and verification](docs/phase-4-candidate-provenance.md). No AI enhancement or ATS scoring is enabled.