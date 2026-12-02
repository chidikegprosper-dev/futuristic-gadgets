# Project memory

## Product intent & audience

- E-commerce shop application inferred: includes product catalog, shopping cart, checkout, and admin dashboard.
- Target users: shoppers (storefront) and administrators (dashboard).

## Brand personality & voice

- Not yet defined; awaiting user input.

## Visual design & UX direction

- Stack: Vite + React, JSX, Tailwind CSS classes, Lucide React icons.
- Import convention: use `@/` path alias (maps to `src/`); avoid deep relative paths.
- Design goal: production-quality, distinctive (non-cookie-cutter) UI.
- No UI theme/icon packages beyond built-in tooling unless explicitly requested.

## Decisions, constraints & rationale

- Keep dependencies minimal; prefer Lucide React for icons and Tailwind for styling.
- Path alias `@/` enforced for project module imports.

## Open questions & assumptions

- Assumption: storefront and admin are part of the same app; unconfirmed whether separate routes or apps.
- Brand identity, color palette, typography, and layout preferences not yet specified.
- Backend/API and data persistence approach unknown.
- Product catalog structure and fields unknown.