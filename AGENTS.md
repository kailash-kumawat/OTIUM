# OTIUM — Project Instructions

## Product Vision

OTIUM is a quiet, privacy-first personal reflection companion.

It allows users to write naturally about their day. AI processes entries in the background and identifies meaningful patterns over time.

OTIUM should never rush, interrupt or force users to rate their emotions.

## Technology Stack

### Frontend

- React + Vite
- Tailwind CSS
- Zustand
- TanStack Query
- shadcn/ui

### Backend

- Node.js
- Express.js
- Python AI worker
- Redis + BullMQ

### Database

- PostgreSQL
- Prisma ORM
- pgvector

### AI

- OpenAI text-embedding-3-small
- HDBSCAN
- Small LLM for insight generation

## Development Rules

1. Inspect existing code before modifying files.
2. Reuse existing functionality.
3. Follow established project conventions.
4. Implement one feature at a time.
5. Keep frontend and backend responsibilities separate.
6. Validate all user inputs.
7. Enforce user-level authorization.
8. Never expose secrets.
9. Write and run tests.
10. Avoid unnecessary dependencies.
11. Never make destructive database changes without approval.
12. Update docs/DEVELOPMENT.md after completing tasks.

## Security and Privacy

- Protect personal entries.
- Enforce ownership checks.
- Use secure authentication.
- Handle sensitive data carefully.
- Respect permanent account deletion requirements.

## Product Principle

Build a calm, reliable writing experience first. Introduce AI intelligence gradually without interrupting the user.

## Developer Learning and Code Explanation

The founder is actively learning full-stack development, backend engineering, system design, and AI/ML.

When implementing code:

1. Prefer clean, maintainable, production-appropriate code.
2. Do not unnecessarily oversimplify code just to make it look beginner-friendly.
3. Use modern JavaScript and appropriate professional patterns.
4. When introducing unfamiliar or intermediate-to-advanced concepts, explain:
   - What the code does.
   - Why this approach is used.
   - How it works internally.
   - What alternatives exist and why they were not selected.
5. Highlight important security, performance, and architectural decisions.
6. Do not introduce unnecessary abstractions or complexity.
7. After each implementation, provide a concise learning summary with important concepts and suggested practice exercises.

The goal is to build a production-quality product while helping the founder gradually become capable of understanding, reviewing, debugging, and independently implementing its code.
