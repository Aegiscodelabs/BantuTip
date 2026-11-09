# SplitStream : Platform SaaS Hybrid Monetisasi Streamer & Galang Dana Amal (MVP v1.0)

Implementasi penuh dari **Specification-Driven Document (SDD) v1.0** untuk memisahkan uang *tip* pribadi kreator dan dana amal yayasan terverifikasi sejak dari halaman *checkout* penonton hingga *Dual-Ledger* PostgreSQL, *Xendit XenPlatform Split Payment*, dan *Real-Time OBS Browser Source Overlay*.

---

## 1. Struktur Proyek (Clean Architecture)

```text
.
├── cmd/
│   └── api/
│       └── main.go                      # Entry point Golang API & WebSocket server
├── internal/
│   ├── config/
│   │   └── config.go                    # Konfigurasi ENV, DB, JWT, dan Xendit
│   ├── domain/
│   │   ├── transaction.go               # Entitas transaksi, alokasi, dan kontrak Repository
│   │   ├── wallet.go                    # Entitas user, yayasan, kampanye, sesi, dompet, ledger, payout
│   │   └── overlay.go                   # Struktur payload JSON WebSocket & OBS Overlay
│   ├── repository/
│   │   └── postgres/
│   │       ├── postgres_repo.go         # Query PostgreSQL ACID dengan SELECT ... FOR UPDATE
│   │       └── store_repo.go            # Transactional store terintegrasi untuk sandbox & unit test
│   ├── usecase/
│   │   ├── checkout_uc.go               # Kalkulator Split Allocation (BIGINT) & pembuatan QRIS
│   │   ├── checkout_uc_test.go          # Unit test rumus keuangan SDD & idempotensi webhook
│   │   ├── webhook_uc.go                # Handler mutasi Dual-Ledger & pemicu WebSocket asinkron
│   │   └── platform_uc.go               # Manajemen yayasan, kampanye, sesi, pajak PPh, transparansi
│   └── delivery/
│       ├── http/
│       │   ├── handler.go               # REST API Endpoints (/api/v1/*)
│       │   └── jwt.go                   # Autentikasi JWT HS256
│       └── ws/
│           └── hub.go                   # RFC 6455 WebSocket Hub & Room per OBS Stream Key
├── pkg/
│   ├── xenditclient/
│   │   └── client.go                    # Wrapper Xendit Sub-Account (OWNED), Split Rule, QRIS, Disbursement
│   └── validator/
│       └── validator.go                 # Validasi payload Checkout
├── migrations/
│   └── 001_init_schema.sql              # Skema DDL PostgreSQL (8 tabel inti + tabel payouts)
├── frontend/                            # Aplikasi Next.js (App Router), Tailwind CSS, Framer Motion, Howler.js
│   ├── public/sounds/                   # File audio chime alert OBS (Personal, Charity, Hybrid)
│   └── src/
│       ├── app/
│       │   ├── page.tsx                 # FR-01 & FR-02: Single Checkout Split Allocation & Dual Milestone
│       │   ├── dashboard/page.tsx       # FR-03 & Bagian 8: Dasbor Kreator, Yayasan, Super Admin, SPT Pajak
│       │   ├── overlay/[stream_key]/    # FR-04 & Bagian 7: OBS Browser Source (FIFO Queue & Real-Time WS)
│       │   └── transparency/[username]/ # FR-05: Halaman Transparansi Publik Pasca-Stream
│       ├── components/Navbar.tsx        # Navigasi responsif & Light/Dark mode toggle
│       └── lib/api.ts                   # Helper kalkulasi split client-side & kontrol audio Howler.js
├── docker-compose.yml                   # Layanan PostgreSQL 16 & Redis 7
└── .env.example                         # Contoh konfigurasi variabel lingkungan
```

---

## 2. Alasan Keputusan Visual & Teknis (R-31 Documentation)

* **Status Arahan Desain (R-37):** Proyek dibangun tanpa `DESIGN.md` eksternal sehingga dilabeli secara eksplisit sebagai *Draft without direction* dengan dial `ENERGY 1 / RHYTHM 1 / MOTION 1`.
* **Palet Warna (R-01, R-25, R-29):** Menggunakan palet kertas buku besar (`#F8F7F4` dan `#FFFFFF` pada mode terang; `#111315` dan `#1A1D20` pada mode gelap) dengan satu aksen hijau zamrud tua (`#065F46` / `#34D399`) untuk menandakan otoritas verifikasi dana amal dan keterbacaan tabel keuangan dengan rasio kontras WCAG AA di atas 7.5:1.
* **Tipografi (R-06):** Menggunakan `system-ui` sans-serif untuk teks antarmuka demi kejelasan baca di layar *mobile* maupun OBS, dipadukan dengan `monospace` khusus pada angka nominal Rupiah (`BIGINT`), kode referensi transaksi, dan ID Sub-Account agar digit sejajar saat diaudit.
* **Tata Letak & Komposisi (R-05):** Setiap layar disusun berdasarkan keputusan utama aktor (formulir *Split Checkout* bersanding langsung dengan rincian rumus $A_s, A_c, \text{Fee}_{plat}, \text{Fee}_{pg}$ dan *Dual Milestone Bar*).
* **Penggunaan Kartu & Spasi (R-11, R-12, R-14):** Kartu berbingkai tegas (`1px solid`) tanpa bayangan mengambang digunakan untuk memisahkan buku besar pribadi (`STREAMER_PERSONAL`) dari buku besar yayasan (`CHARITY_ESCROW`).
* **Animasi & Audio (R-19):** Transisi *Framer Motion* (`0.25s`) dan audio *Howler.js* hanya dijalankan pada komponen *OBS Alert Box* untuk memberi sinyal donasi baru di layar siaran sesuai antrean FIFO.

---

## 3. Cara Menjalankan Proyek

### A. Menjalankan Backend Golang (Port 8085)
```bash
go test -v ./...
go run ./cmd/api
```

### B. Menjalankan Frontend Next.js (Port 3000)
```bash
cd frontend
npm install
npm run dev
```
