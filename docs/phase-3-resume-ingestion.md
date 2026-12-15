# Phase 3 resume ingestion

## Architecture

The authenticated NestJS API accepts one PDF or DOCX per multipart request. Multer bounds the request in memory. The API checks extension, declared MIME and magic bytes, hashes the content, then writes a randomly named private file. A bounded Python subprocess validates the document before the API atomically checks the owner's quota and duplicate checksum and creates the resume, file and job records. Failed uploads are removed.

PostgreSQL stores Resume, ResumeFile, ResumeExtraction and ProcessingJob. Jobs are claimed with row locks and five-minute leases, with bounded concurrent workers. Interrupted jobs are reclaimed after lease expiry. Extraction results and status changes are committed together. A failed job can be retried by its owner. The worker never invokes a shell and receives its parameters through stdin.

PDF text is extracted page by page with pypdf. Pages with fewer than 20 non-whitespace characters are rendered by PDFium and sent locally to Tesseract. OCR confidence and reading-order warnings are recorded. python-docx extracts paragraphs, lists, tables and supported headers/footers in document order. DOCX pagination cannot be determined reliably without a layout engine, so its page count is unknown and the PDF page limit does not apply to DOCX. Embedded images in DOCX are not OCRed. Complex layouts, handwriting and columns may extract imperfectly. Original text is preserved apart from whitespace normalization. No AI or text rewriting is performed.

## Private storage

Local storage defaults to .data/resumes, outside web public directories. Set RESUME_STORAGE_DIR to an absolute path or a path relative to the repository root. Docker uses the private resume_data volume. Restrict filesystem access to the API service account. Windows ACLs and encrypted disks must be configured by the operator. Keys are generated UUIDs; original filenames are metadata only. Authenticated downloads and previews check ownership. Responses do not expose storage paths. Deletion removes database records and the original file. Unreferenced files older than 24 hours are swept hourly after a crash or failed removal. Backups and database retention are operator responsibilities.

## API

All routes require the access cookie. Mutations also require the signed X-CSRF-Token from GET /api/auth/csrf and credentialed cookies. Swagger is at /api/docs.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | /api/resumes | Multipart file field named file |
| GET | /api/resumes?page=1&limit=20 | Owner's paginated library and count |
| GET | /api/resumes/limits | Configured upload limits |
| GET | /api/resumes/:id | Metadata and extraction notes |
| GET | /api/resumes/:id/status | Processing status |
| GET | /api/resumes/:id/text | Extracted plain text, pages and warnings |
| GET | /api/resumes/:id/file | Authenticated original download |
| PATCH | /api/resumes/:id | Rename with JSON name |
| POST | /api/resumes/:id/retry | Requeue a failed extraction |
| DELETE | /api/resumes/:id | Permanently delete the owned resume |

Pages are /resumes, /resumes/new and /resumes/[id]. PDF preview uses a private blob URL; DOCX is previewed as extracted text. Blob URLs are revoked after use. No public file URLs are issued.

## Local setup

Use Node.js and pnpm from the project README, Python 3.11 or 3.12, and Tesseract with English language data. Docker builds install Python and Tesseract locally in the API image. For local Windows development:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --only-binary=:all: -r apps/api/processing/requirements.txt
tesseract --version
pnpm db:generate
pnpm db:migrate
pnpm dev
```

Install Tesseract and English trained data using your platform's trusted distribution. Set RESUME_TESSERACT to its executable path if it is not on PATH. RESUME_PYTHON may override the repository virtual environment executable. Docker Compose can be started with docker compose up --build after configuring .env. The database migration is additive; never reset the database to apply it.

| Setting | Default | Purpose |
| --- | --- | --- |
| RESUME_STORAGE_DIR | .data/resumes | Private storage directory |
| RESUME_MAX_MB | 10 | Maximum uploaded size, capped at 50 |
| RESUME_MAX_PAGES | 20 | Maximum PDF pages, capped at 100 |
| RESUME_USER_COUNT | 50 | Per-user resume count |
| RESUME_USER_MB | 250 | Per-user storage quota |
| RESUME_UPLOADS_PER_MINUTE | 5 | Per-client upload rate limit |
| RESUME_TIMEOUT_SECONDS | 120 | Maximum worker duration, capped at 180 |
| RESUME_CONCURRENCY | 2 | Per-process validation and extraction limits |
| RESUME_PYTHON | platform default | Explicit Python executable |
| RESUME_TESSERACT | tesseract | Tesseract executable |
| RESUME_OCR_LANGUAGE | eng | Installed Tesseract language |

## Security and limitations

The API checks ownership for every resource operation, uses CSRF protection for mutations, rejects duplicate files per user, and serializes quota checks per owner. The Python worker rejects encrypted PDFs, malformed and macro-enabled DOCX files, unsafe ZIP paths, oversized archives, excessive compression ratios and XML entity declarations. PDF rendering is bounded by pixel count. Linux workers have address-space and CPU limits; Windows relies on process timeouts and library limits. Worker stderr is discarded and raw resume text is never logged. OCR runs locally. The API uses an in-memory rate limiter, so a multi-instance deployment needs a shared limiter and globally bounded workers.

Before production, add malware scanning, OS-level sandboxing and resource limits, TLS, encrypted backups, restrictive filesystem permissions and operational monitoring. Parsers and native PDF/OCR libraries process untrusted input and require security updates. A worker timeout on Windows may leave a short-lived OCR child until the per-page timeout. Do not expose the development API to the public internet.

## Verification

```powershell
pnpm build
pnpm typecheck
pnpm test
$env:TEST_TMPDIR = (Resolve-Path .data).Path
.\.venv\Scripts\python.exe apps/api/processing/test_worker.py -v
node --env-file=.env scripts/phase3-integration.mjs
```

The worker suite skips OCR if Tesseract is absent. To run real OCR in the built image, mount apps/api/processing read-only and run test_worker.py with networking disabled. The API integration script creates isolated synthetic accounts and removes only those accounts and their test files afterward. It requires a migrated development database and the built API. Tests never use real resumes.

See LICENSES.md and requirements.txt for dependency versions and licenses. PDFium and platform wheels include additional notices that must be retained when redistributing binaries. No external document services or AI dependencies are installed.
