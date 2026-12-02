# Project memory

## Product intent & audience

- E-commerce shop application (storefront + admin dashboard) with PWA install support.
- Install tracking: records date/time, device type, OS/version, browser, screen size, language, timezone, referrer, and signed-in user name/email for every app install.
- Target users: shoppers (storefront) and administrators (dashboard).

## Brand personality & voice

- Not yet defined; awaiting user input.

## Visual design & UX direction

- Stack: Vite + React, JSX, Tailwind CSS classes, Lucide React icons.
- Import convention: use `@/` path alias (maps to `src/`); avoid deep relative paths.
- Design goal: production-quality, distinctive (non-cookie-cutter) UI.
- Admin dashboard pattern: stat cards at top, detail tables below (visitors list, installs table); Refresh button updates data.
- Install UX: covers three paths — browser install prompt, explicit "Install App" button, and manual home-screen instructions (iOS).
- No UI theme/icon packages beyond built-in tooling unless explicitly requested.

## Decisions, constraints & rationale

- Database is Supabase; new tables require a DB skill loaded before schema changes.
- Admin auth is password-based (stored in browser, not Supabase accounts); dashboard reads data anonymously — RLS read policies must allow anonymous reads, matching existing visitor-tracking table.
- Install dedup: each device counted once to avoid duplicate records on refresh.
- Installed-mode detection records installs triggered via browser menu (when app first opens in its own window), since those bypass the button.
- Keep dependencies minimal; prefer Lucide React for icons and Tailwind for styling.
- Path alias `@/` enforced for project module imports.

## Open questions & assumptions

- Assumption: storefront and admin are part of the same app; unconfirmed whether separate routes or apps.
- Brand identity, color palette, typography, and layout preferences not yet specified.
- Product catalog structure and fields unknown.
- Phone-menu install time is approximate (recorded when installed app first opens, not at tap moment).