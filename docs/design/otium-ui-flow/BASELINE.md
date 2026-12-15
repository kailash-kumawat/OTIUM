# Approved OTIUM UI Design Baseline

**Status:** Founder-approved visual and flow baseline  
**Approved:** 12 December 2026  
**Scope:** Design direction and proposed screen flow only; this approval does not mean every depicted capability is implemented or approved for backend behavior.

## Reference boards

Open [the visual review](index.html) in a browser. It is self-contained apart from the image files in this folder. The review archive orders the screens by the intended user journey.

## Locked visual direction

- **Brand:** OTIUM — “Leisure — A calmer mind.” A calm, private, thoughtful reflection companion.
- **Visual language:** Quiet Editorial + Human Contemporary. Use warm, tactile paper and botanical details with restrained natural scenery. The visual identity should feel considered and human, not like a generic SaaS dashboard.
- **Light palette:** warm ivory and parchment, espresso text, muted olive/botanical green, and restrained terracotta for secondary or destructive emphasis. Do not use the legacy lavender as the dominant brand color.
- **Dark palette:** warm charcoal and espresso with soft ivory text and muted botanical accents (“Digital Sanctuary”).
- **Type:** expressive editorial serif for headings and writing; clear sans-serif for navigation and controls. Use available/licensed fonts and do not add a font dependency without need.
- **Desktop:** persistent left navigation and spacious writing/reading column. Keep Home quiet and entry-centered; do not add analytics panels or dense card dashboards.
- **Mobile:** recompose for touch and writing. Primary navigation is Home, Write, Entries, and Profile; do not merely shrink the desktop sidebar.
- **Interaction:** optional prompts, explicit clear save feedback, legible private/ownership context, calm edit/remove confirmation, responsive loading/empty/error states, keyboard focus, and reduced motion.
- **Avoid:** mandatory mood scoring, streaks, productivity metrics, badges, forced categorization, immediate AI interpretation while writing, loud motion, neon, glass effects, or visual clutter.

## Approved screen flow

### First visit

`Welcome → Sign up or Sign in → Consent review → Writing cadence → First entry → Home`

### Returning visit

`Sign in → Home → Write or Entry History → Entry Detail → Edit or remove`

Home navigation may expose Themes and Reflections only as future product areas until their APIs and processing behavior exist. Password reset is a separate recovery route. Journal PIN recovery and account deletion are future concepts, not current capabilities.

## Capability boundaries to preserve

The mockups are concepts, not claims of shipped functionality. Current backend support includes account registration/login, password reset, logout, profile read/update for a subset of fields, and authenticated Entry create/list/detail/update/soft-delete APIs.

Consent records are currently created during signup; there is no explicit consent screen API flow. The User model has daily/weekly/monthly cadence values, but the profile update API does not currently update that preference. Theme and Insight models have no API routes or AI processing. Appearance persistence, journal PIN lock/recovery, data export, and account deletion are not implemented. Do not promise privacy/security behavior in interface copy unless the policy and implementation support it.

The Entry API soft-deletes an entry and excludes it from active routes. UI copy must not promise archive browsing or restoration.

## Review assets

The screenshots include generated illustrative names, entry text, themes, and reflection copy. Treat them as visual examples only. Consent, privacy, and deletion copy requires product/legal review before implementation.
