# Bantutip — MVP 2 Documentation

> Current scope: Next.js frontend for the Bantutip marketing experience and OBS Overlay Customization Studio.
> Backend implementation is explicitly out of scope for this phase.

## Start here

1. [`AGENTS.md`](./AGENTS.md) — instructions for AI coding agents and contributors.
2. [`docs/product/PRD.md`](./docs/product/PRD.md) — product requirements and MVP boundaries.
3. [`docs/architecture/ARCHITECTURE.md`](./docs/architecture/ARCHITECTURE.md) — frontend architecture and future Go integration boundary.
4. [`docs/design/UX-UI-GUIDELINES.md`](./docs/design/UX-UI-GUIDELINES.md) — design principles and page narratives.
5. [`docs/development/DEVELOPMENT-RULES.md`](./docs/development/DEVELOPMENT-RULES.md) — coding and workflow rules.
6. [`docs/integrations/API-CONTRACT.md`](./docs/integrations/API-CONTRACT.md) — proposed future API and realtime contracts; not implemented yet.
7. [`docs/qa/TESTING-AND-DOD.md`](./docs/qa/TESTING-AND-DOD.md) — test strategy and definition of done.
8. [`docs/ROADMAP.md`](./docs/ROADMAP.md) — implementation sequence and explicit non-goals.

## Current product model

**Bantutip** is the parent product with two support campaigns:

- **BantuCharity** — support for meaningful social campaigns.
- **BantuStreamer** — audience support and appreciation for streamers.

The two campaigns should be explained as distinct ways to support others, then connected back to Bantutip as one cohesive platform.

## Current MVP 2 deliverables

- Public Bantutip marketing landing page with clear BantuCharity and BantuStreamer storytelling.
- Beginner-friendly OBS customization experience.
- Initial widgets: Donation Alert and Stream Donation Meter / Goal.
- Widget visibility/order, basic settings, live preview, test alert and copyable OBS Browser Source URL.
- Transparent overlay runtime prepared for future confirmed donation events.

## Critical scope boundary

This repository phase is **frontend-only**. Do not initialize, scaffold, create, or implement:

- Go modules or Go services.
- Backend services, backend folders, or backend Docker images.
- Database instances, schemas, migrations, or ORM setup.
- Payment provider webhook receivers.
- Docker Compose infrastructure for backend dependencies.

Future integration with a Go backend is anticipated. Keep typed contracts and an adapter boundary in the frontend, but use mock implementations until a separately approved backend phase.

## Quick start & development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run test suite
npm run test

# Run TypeScript check and lint
npm run typecheck
npm run lint

# Build and start production server
npm run build
npm run start
```

## Testing overlay in OBS Studio

1. In OBS Studio, add a new **Browser** source.
2. Set **Width: 1920** and **Height: 1080**.
3. Choose one of the following URLs:
   - **Live Broadcast URL**: `http://localhost:3000/overlay/demo` (Alerts appear when donations arrive).
   - **Continuous Loop Test Mode**: `http://localhost:3000/overlay/demo?loop=1` (Plays mock alerts every 9 seconds for framing and camera alignment).
4. **Interact in OBS**: Right click Browser Source in OBS > select **Interact** > press keyboard key **[T]** to trigger an instant test alert!

## Documentation status

Product requirements reflect the supplied MVP 2 brief. API transport, persistence details, public donation-page inclusion, charity eligibility/verification, and remaining copy decisions are proposed or unresolved where noted. Do not silently convert proposals into implementation decisions.

## Identitas visual

Aset Duo dari frame “BantuTip Official Logo — Final identity / Duo” di Bisatip.pen tersedia di `public/brand/`: Lentur untuk wordmark, Gema untuk favicon dan ruang yang sempit. Output Browser Source tetap tanpa elemen navigasi.

## Sesi dan rute demo

Untuk Sprint 2, jalankan `npm run dev` dan buka [Masuk sebagai Streamer](http://localhost:3000/login).
Jika port 3000 sudah digunakan Cengkring, gunakan server yang aktif.
Jalankan satu server dev per direktori kerja. Server dev menggunakan `.next-dev`
dan build produksi menggunakan `.next`. Alur onboarding,
checkout, Studio, dan penarikan dijelaskan di [Demo Sprint 2](./docs/qa/SPRINT-2-DEMO.md).

Buka /login?mode=classic untuk memilih Pendukung atau Streamer di demo sebelumnya. Sesi hanya
berlaku di tab browser. Profil dan keamanan berada di /app/profile dan
/app/security. Studio untuk Streamer berada di /app/streamer/obs dengan alias
/app/obs. Browser Source /overlay/demo dapat dibuka langsung tanpa sesi.

Profil publik tersedia di /supporters/:username dan /streamers/:username.
Peringkat global ada di /leaderboard. Kampanye menggunakan /charity/:slug,
dengan #transparansi pada detail dan /checkout untuk simulasi. Checkout
memiliki state amount, qris, pending, success, dan expired. State success
hanya fixture simulasi. Tidak ada koneksi pembayaran atau autentikasi produksi.

Jelajahi tersedia di /explore, dengan kurasi lokal dan filter type, q, dan topic.
Checkout RakaLive menggunakan alur Sprint 2 setelah link dukungan diaktifkan.
Gunakan /streamers/rakalive/checkout?mode=classic untuk checkout simulasi sebelumnya.
