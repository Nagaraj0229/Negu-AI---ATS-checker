# Phase 4 candidate profiles and version history

## Architecture

The NestJS candidate module owns authenticated profile, fact, evidence and version APIs. Next.js provides the candidate profile and resume history screens. PostgreSQL stores one CandidateProfile per user, many CandidateFact rows, FactSource evidence and immutable ResumeVersion snapshots. Structured category details are optional JSON string fields validated against category-specific keys. The original uploaded file and ResumeExtraction remain the source of truth.

## Fact lifecycle and provenance

Users may enter facts or explicitly import conservative suggestions from a completed extraction. Import recognizes email, phone, professional links and known section headings. It does not infer employers, dates, qualifications or skills. Suggestions start UNVERIFIED. Users can confirm, correct or reject them. A correction records USER_CORRECTION and sets USER_CORRECTED. A rejected fact must be corrected before confirmation. User-entered facts start unverified until confirmed.

Sources retain the resume and extraction IDs, exact character offsets, matching quote and page where available. PDF text and OCR are distinguished per page. OCR confidence is the worker's page-level measurement where available, never a fact-level probability. DOCX has no reliable page numbers. User-provided, correction and confirmation events have separate source entries. Import is idempotent for each extraction span.

## Versions

A completed new upload receives an original snapshot. Existing completed resumes initialize their original snapshot on explicit initialization or first version creation. Snapshots contain extracted or user-entered text and selected reviewed fact values. Titles, descriptions, timestamps and version kinds provide change history. PostgreSQL rejects updates to historical snapshots. A transaction-scoped advisory lock and unique resume/number constraint serialize creation. Restore copies a historical snapshot into a new numbered version. Active selection changes only the resume pointer. Comparisons use deterministic line matching and fact IDs, with a bounded whole-block fallback for large documents.

## API

All routes below are prefixed with /api and require an authenticated session. Mutations require the existing CSRF token. Resources belonging to another user return 404. Swagger is available at /api/docs.

| Method | Route | Purpose |
| --- | --- | --- |
| GET, PATCH | /candidate-profile | Read or update display name |
| GET, POST | /candidate-profile/facts | List or add facts |
| PATCH | /candidate-profile/facts/:id | Correct a fact |
| POST | /candidate-profile/facts/:id/confirm | Confirm a fact |
| POST | /candidate-profile/facts/:id/reject | Reject a fact |
| GET | /candidate-profile/facts/:id/sources | Inspect provenance |
| POST | /candidate-profile/imports/:resumeId | Import supported source spans |
| GET, POST | /resumes/:resumeId/versions | List or create snapshots |
| POST | /resumes/:resumeId/versions/initialize | Initialize an older resume |
| GET | /resumes/:resumeId/versions/:versionId | Read a snapshot |
| GET | /resumes/:resumeId/versions/compare?from=ID&to=ID | Compare snapshots |
| POST | /resumes/:resumeId/versions/:versionId/restore | Append a restored snapshot |
| PATCH | /resumes/:resumeId/versions/active | Select the active snapshot |

Profile fields use displayName. Fact creation accepts category, value and optional details. Version creation accepts title, description, text and factIds. Only reviewed facts owned by the caller can be attached. Restore accepts title and optional description. Active selection accepts versionId.

## Interface

Open /candidate-profile from the workspace sidebar to manage facts and inspect evidence. Open /resumes/:id/versions from a completed resume to view, compare, restore and create snapshots. The interface uses the existing design tokens, theme and reduced-motion-aware transitions. The text field is a basic snapshot input, with the visual editor and templates reserved for later phases.

## Privacy and deletion

Candidate content stays local, is protected by session ownership checks and CSRF on mutations, and is rendered as escaped text. Responses are private and no-store. Do not log source quotes or document text. Deleting a resume removes its versions and source entries. Facts sourced exclusively from that resume are deleted. Facts with independent user evidence remain, with the deleted source removed. Account deletion cascades database records. File deletion uses private storage; the existing orphan sweep handles failed removals and account-deletion remnants after 24 hours. Backups require a separate retention policy. There is no account-deletion UI in this phase.

## Verification

Run pnpm build, pnpm typecheck, pnpm test and pnpm db:validate. Apply migrations with pnpm db:migrate. Run node scripts/phase4-integration.mjs with DATABASE_URL pointing to a disposable migrated test database and the normal local auth environment configured. The script creates synthetic accounts and cleans them up. Use an isolated database because workers share a queue. The Firefox smoke test is node scripts/phase4-browser-check.mjs. It requires Firefox, local Python dependencies and available ports 3000/4000, or USE_EXISTING_SERVERS=1 for running local servers. Browser viewport checks are emulation.

No dependencies were added in Phase 4. Existing Zod (MIT), Prisma (Apache-2.0), NestJS (MIT), Next.js (MIT) and Motion (MIT) are reused. See LICENSES.md and docs/dependency-licenses.json for resolved transitive licenses. The future Phase 5 Vercel AI SDK/Ollama integration can consume version content, fact statuses and source references through these contracts. It must validate suggestions against evidence and require human approval. No AI dependencies or external calls are enabled here.

## Limitations

Rule-based extraction deliberately covers a small set of reliable spans. Users must review OCR and ambiguous content. Large text comparisons use whole blocks. Local storage permissions depend on the host filesystem. Previous phases still require production security review, shared rate limiting, backup/restore procedures, physical-device and full accessibility testing. Dependency deprecation warnings remain documented in the earlier phase reports.
