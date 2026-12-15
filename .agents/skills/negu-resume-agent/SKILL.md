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

Build a modular AI agent architecture.

Required modules:

- Resume Parser Agent
- Resume Analysis Agent
- Resume Enhancement Agent
- ATS Evaluation Agent
- Job Matching Agent
- Resume Generation Agent

Use a flexible AI provider architecture.

The AI provider must be replaceable without rewriting the entire application.

Support configurable AI models through environment variables.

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

Phase 1: Project foundation and architecture.

Phase 2: Authentication and dashboard.

Phase 3: Resume upload and parsing.

Phase 4: AI resume enhancement.

Phase 5: ATS scoring engine.

Phase 6: Job description matching.

Phase 7: Resume templates and editing.

Phase 8: PDF and DOCX generation.

Phase 9: Cloud storage and deployment.

Phase 10: Testing, security, and production optimization.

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

This is a mandatory project requirement.

Negu AI must prioritize free and open-source technologies.

Rules:

1. Never integrate paid APIs by default.
2. Use Ollama for local AI inference.
3. Prefer open-weight AI models with licenses suitable for the intended use.
4. Never require OpenAI, Anthropic, Gemini or other paid API keys.
5. Prefer self-hosted databases and storage.
6. Use free and open-source libraries for PDF and DOCX processing.
7. Prefer Docker-based local deployment.
8. Avoid paid UI templates and premium components.
9. Never introduce a paid dependency without approval.
10. Clearly identify any optional service that may incur charges.

AI fallback:

- Primary: Ollama local models.
- Alternative: Other compatible local inference engines.
- Cloud AI integrations must remain optional.

Cost transparency:

- Identify free-tier limitations.
- Identify hardware requirements.
- Identify hosting and storage costs.
- Never describe a limited free trial as permanently free.

Before installing any dependency, verify its license and whether it requires payment.

The application must be usable locally without purchasing an AI API subscription.
