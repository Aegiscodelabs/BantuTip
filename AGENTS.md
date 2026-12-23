# AGENTS.md — Bantutip Contributor Instructions

These instructions apply to AI coding agents and human contributors working in this repository.

## 1. Mission

Build **MVP 2 of Bantutip** as a polished, accessible Next.js frontend:

1. Bantutip public marketing landing page.
2. Clear BantuCharity and BantuStreamer campaign narratives.
3. OBS Overlay Customization Studio with Donation Alert, Stream Donation Meter / Goal, test alert, preview and Browser Source URL.

The future backend is expected to use **Go**, but backend work is not authorized in this phase.

## 2. Hard boundaries — do not violate

- Use Next.js App Router and TypeScript for the frontend.
- Do not initialize or create any backend project, Go module, Go service, database, migration, Redis instance, payment service, webhook receiver, or backend Docker setup.
- Do not create a `backend/`, `server/`, `api-server/`, or `services/` implementation folder unless a later task explicitly authorizes it.
- Do not add a real Go backend dependency just to make a UI flow appear functional.
- Do not claim test donations are real payments. Test events must stay local/mock and must never credit a balance.
- Never treat a browser redirect as proof of a successful payment.
- Never expose API secrets, private overlay credentials, or OBS WebSocket passwords in client code or `NEXT_PUBLIC_*` variables.
- Do not render donor messages as HTML. Treat names and messages as untrusted text.
- Do not make unsupported claims about charity verification, fund custody, or fund distribution.

If a task conflicts with these boundaries, stop before implementing the conflicting portion and explain the conflict.

## 3. Operating rules

Before changing code:
1. Read `README.md`, this file, and the relevant document under `docs/`.
2. Inspect the existing repository structure and package scripts before adding dependencies or files.
3. Identify the smallest change that satisfies the issue.
4. Keep existing working behavior unless the task explicitly changes it.
5. For unclear product behavior, check `docs/product/PRD.md` and `docs/ROADMAP.md`; do not invent policy.

After changing code:
1. Run relevant lint, typecheck, and test scripts available in the project.
2. Run a production build when practical.
3. Report commands actually run and their results. Do not claim unrun checks passed.
4. Update documentation when behavior, routes, contracts, or scope change.

## 4. Next.js and React rules

- App Router only unless an explicit approved ADR changes this.
- Prefer Server Components by default.
- Add `'use client'` only to the smallest component boundary that needs state, event handlers, browser APIs, or lifecycle hooks.
- Keep page metadata, static marketing copy, and non-interactive structure server-rendered.
- Do not access `window`, `document`, `localStorage`, or browser-only APIs during server rendering. Access browser APIs in effects or event handlers.
- Avoid turning an entire route tree into a Client Component for one interactive widget.
- Use semantic HTML and accessible labels, focus states, keyboard operation, and reduced-motion behavior.
- Keep shared UI primitives separate from product-specific feature components.

## 5. Frontend integration boundary

Use a typed frontend port/adapter approach:

- Feature components depend on interfaces in the frontend integration layer.
- A mock adapter is the default for local MVP development.
- A future Go HTTP/realtime adapter can be added later without rewriting UI components.
- API base URLs, request DTOs, response DTOs, error types, and event payloads must be centralized in `src/lib/integrations/` (or the repository's established equivalent).
- Until a backend integration task is approved, do not create actual HTTP calls to non-existent endpoints. Use explicit mock data and clear TODO markers for future integration.

## 6. Code quality

- TypeScript strictness should remain enabled; do not paper over type errors with `any`.
- Prefer small components and focused modules.
- Avoid duplicated domain models and magic strings; use shared types/constants.
- Validate external or user-entered data at boundaries.
- Keep business rules out of presentation components.
- Handle loading, empty, error, disconnected and success states explicitly where relevant.
- Use stable IDs for alert deduplication and queue handling.
- Do not silently drop alerts when multiple events arrive close together.

## 7. UI and product rules

- The parent brand is **Bantutip**. BantuCharity and BantuStreamer are two campaign narratives under it, not competing products.
- Landing page tone: warm, clear, inclusive, beginner-friendly, meaningful and trustworthy.
- The two campaign purposes must be immediately distinguishable and then connected back to Bantutip's shared purpose.
- OBS customization should be approachable for non-technical streamers. Prefer presets and guided controls before advanced editing.
- MVP widgets: Donation Alert and Stream Donation Meter / Goal. Test Alert is a supporting test capability.
- Exclude arbitrary custom HTML/CSS/JS, marketplace widgets, advanced scene management, native OBS plugins and unrestricted drag-and-drop canvas editing.
- Do not invent final brand colors, typography, logo, slogans, or proof points if no approved brand source exists. Use documented design tokens and flag provisional choices.

## 8. Security and privacy

- Treat URL parameters, overlay tokens, donor names and donor messages as untrusted.
- Avoid putting private credentials in query strings where possible. Proposed overlay URL/token behavior must be reviewed before production use.
- Render messages as text, constrain length, and validate supported fields.
- Do not persist sensitive information in localStorage.
- Do not log secrets or donor private information.
- The overlay may receive only the minimum information needed to display an alert.

## 9. Git and handoff

- Use focused branches and descriptive commits.
- Do not bundle unrelated refactors with feature work.
- Include screenshots or a short recording for material UI changes when available.
- PR descriptions should include scope, implementation summary, tests, screenshots, known limitations and documentation changes.
- Keep unresolved product/technical decisions visible in docs rather than guessing.
