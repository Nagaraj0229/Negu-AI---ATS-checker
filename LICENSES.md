# Dependency license inventory

Negu AI prioritizes free and open-source software. Direct dependency licenses are recorded here. `docs/dependency-licenses.json` is the generated inventory of the resolved direct and transitive packages in the committed `pnpm-lock.yaml`; regenerate it whenever dependencies change.

## Direct dependencies

| Package or project | Use | License |
| --- | --- | --- |
| Next.js | Web framework | MIT |
| React / React DOM | UI runtime | MIT |
| TypeScript | Language tooling | Apache-2.0 |
| Tailwind CSS | Styling | MIT |
| Radix UI Slot | Accessible component primitive | MIT |
| class-variance-authority | Component variants | Apache-2.0 |
| clsx | Class name utility | MIT |
| lucide-react | Icons | ISC |
| tailwind-merge | Tailwind class utility | MIT |
| NestJS packages | API framework and test utilities | MIT |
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

The exact package graph is version- and platform-dependent. Regenerate or inspect it with:

```bash
pnpm licenses list --long
pnpm licenses list --long --json
pnpm licenses:report
```

The checked-in lockfile pins resolved package versions and integrity hashes. The current pnpm inventory contains only declared permissive/open licenses; it reports no `UNLICENSED`, unknown, proprietary, or commercial license group. Before adding or upgrading a dependency, inspect its declared license and the resulting transitive inventory. Do not approve unknown, non-free, or paid-license dependencies without explicit project approval.

## Later-phase tools (not installed in Phase 1)

| Technology | Planned use | License to verify at adoption |
| --- | --- | --- |
| Ollama | Local AI inference runtime | MIT; individual model weights use separate licenses |
| PyMuPDF | PDF extraction/rendering | AGPL-3.0 or commercial; **requires license review before adoption** |
| Tesseract OCR | Local OCR | Apache-2.0 |
| python-docx | DOCX extraction/generation | MIT |
| LibreOffice | DOCX-to-PDF conversion | MPL-2.0 / LGPL-3.0+ |

PyMuPDF's AGPL licensing may require a separate compatibility decision before Phase 3; this documentation does not treat it as approved for installation. Verify all later-phase licenses and model licenses before adding or downloading them.

