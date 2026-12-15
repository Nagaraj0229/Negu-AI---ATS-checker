# Dependency license inventory

Negu AI prioritizes free and open-source software. Direct dependency licenses are recorded here. `docs/dependency-licenses.json` is the generated inventory of the resolved direct and transitive packages in the committed `pnpm-lock.yaml`; regenerate it whenever dependencies change.

## Direct dependencies

| Package or project | Use | License |
| --- | --- | --- |
| Next.js | Web framework | MIT |
| React / React DOM | UI runtime | MIT |
| TypeScript | Language tooling | Apache-2.0 |
| Tailwind CSS | Styling | MIT |
| `@fontsource-variable/inter` 5.3.2 | Locally bundled Inter font | OFL-1.1 |
| Radix UI Slot | Accessible component primitive | MIT |
| class-variance-authority | Component variants | Apache-2.0 |
| clsx | Class name utility | MIT |
| lucide-react | Icons | ISC |
| tailwind-merge | Tailwind class utility | MIT |
| Three.js (`three`) | Procedural decorative 3D scenes | MIT |
| `@react-three/fiber` | React renderer for Three.js | MIT |
| `@react-three/drei` | Reusable Three.js helpers | MIT |
| Motion (`motion`) | Accessible UI transitions | MIT |
| `@types/three` | Three.js TypeScript declarations (development only) | MIT |
| NestJS packages | API framework and test utilities | MIT |
| `@node-rs/argon2` | Argon2id password hashing | MIT |
| `@nestjs/jwt`, `@nestjs/swagger`, `@nestjs/throttler` | Signed access tokens, API docs, request throttling | MIT |
| `cookie-parser` | Parse HTTP cookies | MIT |
| Helmet | HTTP security headers | MIT |
| `swagger-ui-express` | Serve local Swagger UI | MIT |
| shadcn/ui component source | UI component conventions; copied into this repo when used | MIT |
| Prisma ORM and Prisma Client | ORM and generated client | Apache-2.0 |
| `@prisma/adapter-pg` | Prisma PostgreSQL adapter | Apache-2.0 |
| `pg` | PostgreSQL driver | MIT |
| PostgreSQL | Database server | PostgreSQL License |
| Zod | Shared runtime API contracts | MIT |
| class-validator / class-transformer | API validation utilities | MIT |
| dotenv | Local environment loading | BSD-2-Clause |
| RxJS / reflect-metadata | NestJS runtime dependencies | Apache-2.0 |
| tsx | TypeScript test runner | MIT |
| Docker Compose | Local service orchestration | Apache-2.0 |
| Node.js base image | Runtime | MIT |

## Transitive dependency verification

The exact package graph is version- and platform-dependent. The current lockfile inventory covers root and workspace packages; regenerate or inspect it with:

```bash
pnpm licenses list --long
pnpm licenses list --long --json
pnpm licenses:report
```

The checked-in lockfile pins resolved package versions and integrity hashes. `@scarf/scarf` install analytics are disabled in the root package configuration and build policy. The report includes an optional Sharp Windows binary package that declares both Apache-2.0 and LGPL-3.0-or-later, a CC-BY-4.0 browser-compatibility dataset, and an EPL-2.0 optional layout dependency. These are free/open licenses but retain their respective attribution and redistribution terms. Before adding or upgrading a dependency, inspect its declared license and the resulting transitive inventory. Do not approve unknown, non-free, or paid-license dependencies without explicit project approval.

## Later-phase tools (not installed in Phase 1)

| Technology | Planned use | License to verify at adoption |
| --- | --- | --- |
| Ollama | Local AI inference runtime | MIT; individual model weights use separate licenses |
| PyMuPDF | PDF extraction/rendering | AGPL-3.0 or commercial; **requires license review before adoption** |
| Tesseract OCR | Local OCR | Apache-2.0 |
| python-docx | DOCX extraction/generation | MIT |
| LibreOffice | DOCX-to-PDF conversion | MPL-2.0 / LGPL-3.0+ |

PyMuPDF's AGPL licensing may require a separate compatibility decision before Phase 3; this documentation does not treat it as approved for installation. Verify all later-phase licenses and model licenses before adding or downloading them.


## Phase 3 local document processing

Pinned Python dependencies are in apps/api/processing/requirements.txt.

| Dependency | Version | License |
| --- | --- | --- |
| pypdf | 7.4.0 | BSD-3-Clause |
| python-docx | 1.2.0 | MIT |
| pypdfium2 | 5.15.2 | BSD-3-Clause / Apache-2.0; PDFium and bundled notices apply |
| Pillow | 13.0.0 | MIT-CMU (HPND); bundled image codec notices apply |
| lxml | 6.2.1 | BSD-3-Clause; bundled libxml2/libxslt notices apply |
| typing_extensions | 4.16.0 | PSF-2.0 |
| Tesseract and English data | Debian bookworm packages | Apache-2.0 |
| Multer | 2.5.0, existing Nest adapter dependency | MIT |

The installed pypdfium2 Windows wheel includes 37 license files, including PDFium and its bundled third-party components. Retain wheel and operating-system copyright notices in redistributed images. Linux and Windows binary bundles differ. Review installed wheel notices and Debian /usr/share/doc package copyright files for the exact target platform. No PyMuPDF or AGPL library is added. The Python dependencies are local and require no paid services.
