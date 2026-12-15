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

## OTIUM UI/UX Design System & Guidelines

These guidelines are the long-term visual and interaction reference for OTIUM frontend work. Apply them when designing new features or changing existing screens. Preserve existing behavior and visual patterns unless the task calls for a redesign.

### Brand and visual direction

- Product: OTIUM.
- Tagline: **Leisure — A calmer mind.**
- Supporting phrase: **A calmer you.**
- Brand qualities: calm, private, thoughtful, human, and meaningful over time.
- Primary visual direction: **Quiet Editorial + Human Contemporary**.
- Dark theme direction: **Digital Sanctuary**.
- Writing experience: **Modern Minimal**.
- Use founder-provided visual references as direction for the relevant work. If references are not attached or otherwise available for a task, follow these written guidelines and do not infer details from missing references.

### Color and materials

- Use a warm, nature-inspired palette. For light surfaces, begin with warm ivory `#F7F5F0`, soft paper and beige tones, espresso or near-black text, and muted botanical greens.
- For dark surfaces, use warm charcoal, espresso, and brown tones with soft ivory text and muted botanical accents. Avoid pure black when a warm dark neutral works.
- The existing lavender `#B8A2E0` is a legacy accent. Use it sparingly when it fits the composition; do not let it define the palette.
- Prefer natural-light gradients, subtle botanical motifs, and warm atmospheric photography where they support the content. Use only suitable project assets or properly licensed imagery.
- Use spacious layouts, restrained corner radii, refined borders, and soft shadows. Keep gradients, decorative details, and visual effects purposeful.
- Avoid neon colors, heavy glass effects, loud animation, cartoon-like rounding, dense dashboard layouts, generic SaaS styling, and decorative elements without a clear role.

### Typography

- Use an editorial serif for headings, reflective prompts, and expressive content; use a clean sans-serif for body copy, forms, navigation, and controls.
- Lora and Inter are preferred examples when already available and appropriate. Check the installed fonts and current loading approach before selecting a font.
- Use readable system fallbacks if a suitable font is not already available. Do not add a font dependency or external font request without a task-specific reason.
- Maintain clear hierarchy, comfortable line lengths, and legible sizes across screen widths.

### Product experience

- Keep writing calm, private, user-led, and distraction-free.
- Let people express themselves naturally. Do not require them to categorize or rate an entry unless that interaction belongs to an explicitly approved feature.
- Do not add streak pressure, productivity metrics, badges, gamification, or unnecessary notifications.
- Do not surface immediate AI interpretations or analysis as part of the writing flow. Any future AI experience must follow the approved product behavior and privacy expectations.
- Make consent and privacy choices clear, understandable, and easy to review.
- Use subtle, purposeful transitions. Respect reduced-motion preferences and keep interactions predictable.

### Consistency and design-system reuse

- Inspect existing screens, styles, components, and dependencies before designing or implementing UI.
- Reuse established color, typography, spacing, button, input, card, navigation, dialog, loading, empty, and error patterns.
- Create or update shared tokens and components when a task establishes or changes a repeated design pattern. Avoid isolated one-off styles when a shared pattern is appropriate.
- Keep patterns consistent across the landing page, onboarding, authentication, home, writing, entry detail, themes, reflections, search, profile, settings, privacy and consent, and mobile experiences as those screens are implemented.
- Some listed screens and capabilities are future product areas. Their appearance in this guideline does not mean they are already implemented.
- Do not introduce a competing visual language or redesign screens outside the requested scope.

### Responsive behavior

- Support desktop, tablet, and mobile layouts.
- Use spacious editorial compositions on larger screens and comfortable writing controls on smaller screens.
- Design mobile flows for touch, readable content, and intuitive navigation. Rework layout and prioritization for small screens instead of only shrinking the desktop composition.
- Check long text, forms, dialogs, and navigation at narrow widths.

### Accessibility and interaction

- Use semantic HTML and accessible names or labels for all controls and inputs.
- Maintain readable contrast, visible keyboard focus, and complete keyboard navigation.
- Do not communicate state through color alone. Provide understandable loading, success, empty, and error feedback.
- Support reduced motion and avoid interactions that depend on animation.

### Current frontend baseline

- The frontend is currently an early React/Vite shell using Tailwind CSS utilities; it does not yet have a shared OTIUM token set or component library.
- The existing purple surface and `MORA-logo-image.png` are legacy placeholder styling. `hero.png` is starter artwork. Do not treat these assets or colors as canonical OTIUM references without explicit approval.
- Inspect `frontend/package.json` before using libraries listed in the broader planned stack. Zustand, TanStack Query, and shadcn/ui are not currently declared frontend dependencies; do not assume they are installed or add them without a task-specific need.

### Approved visual and flow baseline

- The founder-approved visual direction and proposed screen flow are documented in `docs/design/otium-ui-flow/BASELINE.md`; its visual boards are in the same directory and `index.html` presents them in journey order.
- Treat this baseline as canonical for future frontend implementation. Do not replace its visual direction or materially change the approved user flow without the founder's approval.
- Approval locks the visual design and flow, not backend capability. Keep future or unsupported concepts (including Themes/Reflections, explicit consent flow, editable cadence, journal PIN/recovery, and account deletion) clearly separated from implemented features.
- The reference boards contain illustrative copy and sample content. Do not use privacy, consent, or security claims as production copy without verifying them against the actual policy and implementation.

### Governance for future UI work

1. Read these guidelines and inspect the existing implementation before making UI changes.
2. Use the approved OTIUM visual and flow baseline for relevant UI work, while preserving accessibility requirements and checking capability boundaries.
3. Reuse the current design system and components; introduce shared patterns intentionally when needed.
4. Keep changes within the requested screen or feature scope.
5. Do not add dependencies, fonts, motion, or visual assets without a clear need.
6. When a design decision remains open, choose the calmest, clearest option that supports private reflection and comfortable writing.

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
