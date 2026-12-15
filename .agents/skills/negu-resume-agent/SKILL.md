---
name: negu-resume-agent
description: Build and maintain Negu AI, an intelligent AI-powered resume enhancement platform that transforms existing resumes into professional, ATS-friendly resumes with AI analysis, job matching, and PDF/DOCX exports.
---

# Negu AI – Master Development Skill

## 1. Project Identity

Project Name: Negu AI

Product Type: AI Resume Builder and Resume Intelligence Agent.

Primary Objective:

Build an intelligent AI agent that takes an existing resume, understands the candidate's experience, skills, education, and projects, and enhances it into a professional, ATS-friendly resume.

This is not a basic resume template generator.

It must work as an intelligent resume enhancement assistant.

## 2. Core AI Agent Responsibilities

The AI agent must:

1. Read and analyze uploaded resumes.
2. Extract structured candidate information.
3. Identify missing information and weak resume sections.
4. Improve professional summaries.
5. Rewrite work experience using impactful, truthful bullet points.
6. Improve technical skills presentation.
7. Enhance project descriptions.
8. Optimize keywords based on target job descriptions.
9. Analyze ATS compatibility.
10. Generate multiple professional resume versions.

Important:

- Never invent work experience.
- Never fabricate companies, certifications, degrees, or skills.
- Ask the user when important information is missing.
- Preserve factual accuracy.
- Never promise guaranteed ATS scores or interview selection.

## 3. Main Features

### A. Resume Upload

Support:

- PDF upload
- DOCX upload
- Drag and drop
- File validation
- Resume preview
- Resume parsing

### B. AI Resume Enhancement

Analyze and improve:

- Professional headline
- Career summary
- Technical skills
- Work experience
- Projects
- Education
- Certifications
- Achievements

Provide before-and-after comparisons.

Allow users to accept, reject, or manually edit AI suggestions.

### C. ATS Score Analyzer

Develop an ATS analysis engine with a score out of 100.

Analyze:

- Resume structure
- Section organization
- Keyword relevance
- Job description matching
- Skills alignment
- Experience relevance
- Formatting compatibility
- Readability

Display:

- Overall ATS compatibility score
- Individual category scores
- Missing keywords
- Improvement suggestions
- Formatting issues

Target: Help users improve their resumes toward 90+ ATS compatibility.

Do not artificially increase scores.

### D. Job Description Matching

Allow users to paste a target job description.

The AI agent must:

1. Understand job requirements.
2. Compare them with the existing resume.
3. Identify matching skills.
4. Identify missing or unsupported keywords.
5. Suggest truthful improvements.
6. Generate a job-specific resume version.
7. Display a job-match score.

### E. Resume Templates

Create multiple professional templates:

- Modern Professional
- Software Engineer
- Backend Developer
- Minimal ATS
- Corporate Professional
- Experienced Developer

All templates must prioritize ATS-readable layouts.

### F. Export and Download

Support:

- DOCX download
- PDF download
- Resume preview
- Multiple resume versions
- Editable resume content

Ensure exported files maintain proper formatting.

## 4. AI Agent Architecture

### Approved AI architecture (implementation is Phase 5 only)

- Agent framework and orchestration: Vercel AI SDK, using `ToolLoopAgent` for bounded tool loops and structured workflows for multi-step resume tasks.
- Default inference: Ollama running locally. Local Ollama inference is the default; no Vercel AI Gateway is required.
- Provider boundary: define a provider-independent AI service and provider adapter interface. The NestJS backend selects the configured provider/model and owns prompts, authorization, execution limits, validation, queueing and persistence. Next.js calls NestJS APIs and never sends resume content directly to Ollama or a cloud model.
- Tool and output validation: Zod schemas for every tool input, model result, workflow handoff and persisted AI output. Reject invalid or partial final outputs.
- Planned agents/tools: Resume Analysis Agent; Resume Enhancement Agent; deterministic ATS analysis tools; Job Description Matching workflow; Candidate Fact Verification workflow. Parsing/OCR remains its own earlier ingestion phase. Resume generation consumes only validated, human-approved changes.
- Truthfulness: tie each extracted or suggested claim to source resume evidence. Mark unsupported or uncertain claims for user clarification. Never create experience, dates, employers, skills, degrees, certifications, metrics or achievements. Suggestions that alter sensitive facts require user approval before persistence.
- ATS: preserve the transparent, deterministic category scoring algorithm. AI may identify/explain evidence and keyword candidates but does not set, tune or fabricate scores.
- Structured and streamed results: return schema-validated objects for final results. Stream progress and suitable partial analysis through authenticated NestJS endpoints; never persist unvalidated partial output.
- Model selection: configure only locally installed Ollama models by default. Surface the selected model and required capabilities. Review each model's weight license and use restrictions independently of package licenses before enabling it.
- Limits and resilience: enforce bounded input/output sizes, maximum ToolLoopAgent steps, per-call and total timeouts, cancellation, bounded retries for transient provider errors, and a bounded PostgreSQL-backed work queue with explicit concurrency limits. Do not retry validation, authorization, privacy-consent or approval failures. Redact all resume content and credentials from logs.
- Privacy and provider policy: cloud provider adapters are optional and disabled by default. Sending any private resume content to an external provider requires explicit, informed user consent for that data and request. Never automatically fall back to a cloud or paid provider. Do not assume a free cloud tier is unlimited.
- Licensing: before Phase 5, verify the Vercel AI SDK, selected Ollama adapter, every direct/transitive dependency and each model's license. Keep Vercel AI Gateway and paid AI subscriptions optional and unnecessary.

Do not add AI dependencies, download models, call model providers or implement agent code before Phase 5 is explicitly approved. During Phase 2, update documentation only when the user requests an architecture change.

## 5. Technical Requirements

Preferred architecture:

Frontend:

- Next.js
- TypeScript
- Tailwind CSS
- Modern responsive UI

Backend:

- NestJS
- TypeScript
- REST API

Database:

- MongoDB

AI:

- Provider-independent AI service
- Structured JSON outputs
- Prompt management
- Resume-specific agent workflows

File Processing:

- PDF text extraction
- DOCX parsing
- DOCX generation
- PDF generation

Storage:

- AWS S3 or compatible cloud storage

Authentication:

- JWT authentication
- Secure password hashing
- User-specific resume access

## 6. User Dashboard

Create a professional dashboard containing:

- Total resumes
- Latest ATS scores
- Resume improvement history
- Uploaded resumes
- Generated resumes
- Recent activities

Main navigation:

1. Dashboard
2. My Resumes
3. AI Resume Builder
4. ATS Analyzer
5. Job Description Matcher
6. Templates
7. Settings

## 7. UI / UX Requirements

Design a premium SaaS interface.

Visual direction:

- Clean and modern
- Professional typography
- Elegant spacing
- Responsive layouts
- Light and dark themes
- Smooth transitions
- Clear dashboard analytics

Avoid:

- Excessive gradients
- Unnecessary animations
- Cluttered layouts
- Overcomplicated navigation

The application must feel like a production-ready SaaS product.

## 8. Security Requirements

- Validate uploaded files.
- Restrict supported file types.
- Limit upload size.
- Protect user documents.
- Use secure authentication.
- Never expose AI API keys.
- Implement user-level data isolation.
- Protect private resume download URLs.
- Avoid logging sensitive resume information.

## 9. Development Rules for Codex

Before implementing features:

1. Inspect the existing project.
2. Understand the folder structure.
3. Identify existing dependencies.
4. Avoid overwriting working code unnecessarily.
5. Follow modular architecture.
6. Use TypeScript throughout.
7. Implement proper error handling.
8. Validate API inputs.
9. Write reusable components.
10. Test important workflows.

Never build the entire application as one large component.

Implement features in small, testable stages.

## 10. Development Roadmap

1. Phase 1: Foundation and project architecture — completed.
2. Phase 2: Authentication and dashboard — completed.
3. Phase 3: Resume upload, private storage, PostgreSQL processing queue, PDF/DOCX parsing and local OCR — approved.
4. Phase 4: Candidate fact provenance, validation and resume versioning.
5. Phase 5: Local-first AI architecture and agents using Vercel AI SDK `ToolLoopAgent`/structured workflows with Ollama by default. Includes resume analysis, resume enhancement, deterministic ATS tools, job-description matching, candidate fact verification, Zod-validated structured outputs, suitable streaming, configurable local models, execution limits/timeouts, bounded retries and queue concurrency, and human approval for sensitive changes.
6. Phase 6: Resume editing, approval/review experience and ATS-friendly templates.
7. Phase 7: Reliable DOCX/PDF generation and export fidelity.
8. Phase 8: Privacy, security and deployment hardening.
9. Phase 9: End-to-end integration, performance and operational readiness.
10. Phase 10: Release verification and readiness.

Do not move work into a later phase without explicit user approval.

## 11. Final Product Goal

Negu AI must become a complete AI-powered resume intelligence platform.

A user should be able to:

1. Upload an old resume.
2. Let the AI understand their profile.
3. Receive resume improvement suggestions.
4. Improve their resume.
5. Analyze ATS compatibility.
6. Match their resume with a target job.
7. Generate a professional resume.
8. Download it in PDF or DOCX format.

Build for real-world usage, maintainability, scalability, and production readiness.

Read and activate the Negu AI development skill located at:

`.agents/skills/negu-resume-agent/SKILL.md`

You are the lead AI architect and senior full-stack engineer for Negu AI.

First, understand the entire skill and project requirements.

Do not start implementing the complete application immediately.

Your first task:

1. Analyze the requirements.
2. Propose the complete system architecture.
3. Design the frontend and backend folder structures.
4. Design the MongoDB database schemas.
5. Define the AI agent architecture and responsibilities.
6. Identify the required dependencies.
7. Create a phased implementation plan.
8. Identify potential technical challenges.

Present your architecture and wait for my approval before starting implementation.

Follow the Negu AI skill for all future development tasks.

## 12. FREE AND OPEN-SOURCE ONLY POLICY

Negu AI must prioritize free and open-source technologies.

Rules:

1. Ollama local inference is the default AI runtime.
2. The Vercel AI SDK is the approved agent framework; do not require Vercel AI Gateway.
3. Never require paid AI API keys, subscriptions or authentication services.
4. Cloud AI providers, if later approved, must be optional, disabled by default and used only after explicit user consent for the specific private resume data being sent.
5. Never automatically fall back to a cloud or paid provider. If local inference is unavailable, return a clear local-provider error and let the user decide what to do.
6. Prefer open-weight models whose license permits the intended use. Verify each model's license separately from the application package licenses.
7. Verify SDK, provider adapter, direct and transitive dependency licenses before installing them. Do this during Phase 5 planning; do not install AI dependencies in earlier phases.
8. Prefer self-hosted databases and storage, free/open-source document-processing libraries and Docker-based local deployment.
9. Identify free-tier limits, hardware needs, and any optional cost. Do not represent a limited free tier as unlimited or permanently free.
10. Keep the application usable locally without purchasing an AI API subscription.

Cost and privacy transparency:

- Ollama local inference is the default; model downloads require local disk and adequate CPU/GPU memory.
- No resume content may leave the local environment unless the user explicitly consents to the named external provider and data transfer for that request.
- Do not log private resume content, access tokens, refresh tokens, credentials or provider secrets.
- Optional cloud integrations must be opt-in and must never be activated by automatic failover.

## 13. Phase 2 Visual System and Motion Rules

- Use the shared violet/cobalt design tokens, typography, spacing, radii, shadows and motion settings in the web app. Support light and dark themes with accessible contrast and visible focus.
- Build page UI from small, reusable TypeScript components. shadcn/ui is a source-code pattern; do not add a paid template or assume a runtime package is required. Use the existing Radix and class-variance-authority primitives where appropriate.
- Keep Three.js scenes decorative, optional and client-only. Lazy-load them; do not place a canvas on every page. Keep auth controls usable without WebGL and provide CSS/reduced-motion fallbacks. Prefer procedural or locally bundled licensed assets and do not add external analytics or asset requests.
- Centralize animation configuration. Respect `prefers-reduced-motion`; essential information and actions must never depend on animation or hover. Future resume editing must remain calm and low motion.
- Support 320px mobile through large desktop widths, mouse, touch and keyboard. Verify Chromium, Firefox and Safari families and distinguish browser emulation from physical-device validation.
- Adapt canvas pixel ratio, geometry and particles to device capability; pause scenes when offscreen or the page is hidden; clean up listeners, observers and rendering resources. Measure performance before stating frame-rate claims.
- Follow WCAG 2.2 AA goals for keyboard access, labels, status announcements and contrast. Decorative scenes must not interfere with screen readers or keyboard navigation.
- Keep future visual work for upload, editor, ATS, matching, AI, templates, exports and settings as design guidance only until their phases are approved. Never represent planned features as available.

Current Phase 2 web dependencies include Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9, Motion 15.0.2 and `@types/three` 0.187.0. The package licenses are MIT; the generated dependency license inventory remains authoritative for the resolved transitive graph. These packages add visual capability only and must not be used to implement later-phase resume or AI workflows.

### Interface typography

Use the shared rem-based tokens in `apps/web/src/app/globals.css` and locally bundled Inter. Respect the browser font preference with a 100% root size. Keep desktop body text at 14px, navigation and controls at 13px, card headings at 16px, sections at 20px, dashboard headings at 22px and hero headings at 32–42px. On mobile use 14px navigation and controls, 16px inputs, and the responsive heading tokens. Preserve visible focus, comfortable touch targets and flexible layouts. Resume export typography stays independent.

### Product preview rendering

Keep cinematic product previews original, locally rendered and clearly labeled as concepts until the corresponding features are approved. Prefer beveled product geometry, restrained studio lighting, physically based materials and subtle damped motion. Use adaptive quality, local static fallbacks and reduced-motion support. Reserve WebGL for the landing hero and keep authentication and workspace controls lightweight. Review licenses before adding any third-party model or texture.

## Phase 3 ingestion rules

Use authenticated, owner-scoped resume APIs, private storage and bounded local Python workers. Preserve extracted content and warn about OCR and layout limitations. Never log resume text. Use the shared UI typography and reduced-motion rules. Review PDFium binary notices and Python dependency licenses before upgrades. See docs/phase-3-resume-ingestion.md. Phase 4 and later remain gated by approval.

## Phase 4 provenance and versioning

Keep one user-owned candidate profile with optional structured facts. Import only conservative source spans and preserve exact offsets, page and extraction references. OCR confidence belongs to the page and never establishes truth. Require user review and retain correction and confirmation evidence. Never infer missing qualifications or employment details.

Keep resume snapshots immutable and sequential. Serialize creation in a transaction, restore by appending a new version, and preserve original files. Compare text and structured facts deterministically. Enforce ownership, CSRF, private no-store responses and safe rendering. Follow the deletion policy in docs/phase-4-candidate-provenance.md.

Phase 5 may consume the shared fact, evidence and version contracts through the approved Vercel AI SDK and local Ollama architecture. Require validated evidence and human approval for changes. No AI dependencies or orchestration are authorized until Phase 5 approval. Preserve existing typography tokens, themes, accessibility and reduced-motion behavior on new screens.
CandidateProfile belongs to one user. CandidateFact stores category, optional category details and verification status. FactSource records the extraction, resume, offsets, page and available OCR page confidence or a user action. ResumeVersion stores immutable numbered snapshots and change descriptions. The resume points to its active version.

Use /candidate-profile for facts and /resumes/:id/versions for history. Mutating APIs require CSRF protection and ownership checks. Run pnpm build, pnpm typecheck, pnpm test, pnpm db:validate and the synthetic Phase 4 integration checks documented in docs/phase-4-candidate-provenance.md. Reuse existing licensed dependencies and review the resolved inventory before upgrades. Keep candidate data private and follow the documented deletion policy.
## Mandatory pre-commit completeness verification

Before committing a phase, inspect git status --untracked-files=all and the staged file list. Stage all required source, route, contract, test and documentation files explicitly. Run pnpm verify:phase4 after staging, followed by workspace builds, type checks and tests. Verify the staged diff and exclude secrets, private resumes and generated artifacts. A local build can use stale dist declarations, so verify the tracked source list and runtime package exports. Confirm the commit contains the reviewed files before pushing or opening a pull request.