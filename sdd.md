# Specification-Driven Document (SDD): Platform SaaS Hybrid Monetisasi Streamer & Galang Dana Amal

**Versi Dokumen:** 1.0 (MVP)  
**Tech Stack Utama:** Golang (Backend), PostgreSQL (Database), Next.js (Frontend & OBS Overlay), Xendit (Payment Gateway)

---

## 1. Ringkasan Eksekutif & Visi Produk

### 1.1 Latar Belakang Masalah
Saat ini, *streamer* yang mengadakan siaran penggalangan dana (*charity stream*) menggunakan platform monetisasi kreator biasa mengalami kesulitan dalam memisahkan uang *tip* pribadi dan dana amal. Hal ini menimbulkan tiga masalah utama:
1. **Akuntabilitas & Transparansi:** Penonton dan *streamer* sulit melacak secara *real-time* berapa dana murni yang terkumpul untuk amal dibandingkan dukungan pribadi.
2. **Risiko Pajak (PPh):** Dana amal yang masuk ke rekening pribadi *streamer* berisiko dihitung sebagai penghasilan pribadi yang dikenakan Pajak Penghasilan.
3. **Pengalaman Interaksi (OBS):** Tidak adanya pemisahan visual dan audio pada *Alert Box* serta *Milestone Bar* antara donasi pribadi dan donasi amal di layar siaran.

### 1.2 Solusi Produk
Platform SaaS yang menggabungkan sistem dukungan kreator (seperti Socialbuzz) dengan sistem penggalangan dana sosial terverifikasi (seperti Kitabisa). Platform ini memisahkan pencatatan buku besar (*dual-ledger*), arus kas pembayaran melalui *split payment*, serta jalur notifikasi *real-time* OBS sejak dari halaman *checkout* penonton.

---

## 2. Aktor Sistem & Kebutuhan Fungsional

### 2.1 Aktor Sistem
1. **Donatur / Penonton:** Pengguna yang memberikan dukungan dana (tanpa wajib *login*, atau opsional *login* untuk riwayat donasi).
2. **Streamer (Kreator):** Pengguna terverifikasi yang menerima *tip* pribadi dan dapat membuka sesi sub-kampanye amal di halaman profilnya.
3. **Mitra Yayasan (NGO/Charity Organizer):** Lembaga berizin resmi (PUB Kemensos) yang membuat kampanye induk dan menerima pencairan dana amal.
4. **Super Admin Platform:** Pengelola sistem yang memverifikasi dokumen KYC *streamer* dan legalitas yayasan.

### 2.2 Spesifikasi Fitur Utama (Functional Requirements)
* **FR-01: Single Checkout dengan Split Allocation**
  Penonton dapat memilih 3 mode transaksi dalam satu kali pembayaran QRIS/E-Wallet:
  1. *Hanya Tip Streamer*
  2. *Hanya Donasi Amal*
  3. *Split (Gabungan Tip Streamer + Donasi Amal)*
* **FR-02: Opsi Tanggung Biaya Admin (Donor Fee Coverage)**
  Donatur dapat mencentang opsi untuk menanggung biaya *payment gateway* agar nominal yang diterima *streamer* dan yayasan tidak terpotong biaya transaksi.
* **FR-03: Sistem Dual-Ledger & Escrow**
  Dana *streamer* masuk ke saldo aktif (*Withdrawable Wallet*) yang bisa ditarik kapan saja, sedangkan dana amal langsung masuk ke saldo terkunci (*Charity Escrow Wallet*) milik yayasan.
* **FR-04: Real-Time OBS Overlay Berbeda**
  * **Alert Box Dinamis:** Menampilkan warna, animasi, dan efek suara (*sound effect*) yang berbeda untuk kategori `PERSONAL`, `CHARITY`, dan `HYBRID`.
  * **Dual Milestone Bar:** Menampilkan 2 *progress bar* terpisah (Target Pribadi vs Target Kampanye Amal).
  * **Dual Leaderboard:** Papan peringkat terpisah untuk *Top Supporter* (Pribadi) dan *Top Philanthropist* (Amal).
* **FR-05: Halaman Transparansi Publik Pasca-Stream**
  URL khusus yang menampilkan rekapitulasi dana amal yang dikumpulkan oleh seorang *streamer* lengkap dengan status pencairannya ke rekening yayasan.

---

## 3. Model Bisnis & Rumus Perhitungan Keuangan

Semua nominal uang dalam sistem wajib disimpan dalam tipe data bilangan bulat (`BIGINT` dalam satuan Rupiah penuh) untuk menghindari kesalahan pembulatan desimal (*floating-point error*).

### 3.1 Variabel Dasar
* $A_s$ = Nominal bruto alokasi untuk *Streamer* (Rp)
* $A_c$ = Nominal bruto alokasi untuk *Charity* / Amal (Rp)
* $T_{tip}$ = Tip sukarela dari donatur untuk operasional platform (Rp)
* $r_{plat}$ = Persentase komisi platform untuk *tip* pribadi (ditetapkan $5\%$ atau $0.05$)
* $r_{pg}$ = Persentase biaya *Payment Gateway* QRIS Xendit (ditetapkan $0.7\%$ atau $0.007$)

### 3.2 Perhitungan Komisi Platform
Platform mengambil komisi **hanya** dari alokasi pribadi *streamer* ($A_s$), sedangkan alokasi amal ($A_c$) dikenakan potongan $0\%$:

$$\text{Fee}_{plat} = \text{round}(A_s \times r_{plat})$$

### 3.3 Perhitungan Total Tagihan & Biaya Payment Gateway
Total dana pokok sebelum biaya *payment gateway* adalah:

$$S_{base} = A_s + A_c + T_{tip}$$

* **Kondisi A: Donatur MENANGGUNG biaya admin PG (`cover_fee = true`)**
  Total tagihan yang harus dibayar donatur ($T_{total}$) dan biaya PG ($\text{Fee}_{pg}$):
  $$\text{Fee}_{pg} = \text{round}(S_{base} \times r_{pg})$$
  $$T_{total} = S_{base} + \text{Fee}_{pg}$$
  *Alokasi Bersih (Net):*
  $$\text{Net}_{streamer} = A_s - \text{Fee}_{plat}$$
  $$\text{Net}_{charity} = A_c$$

* **Kondisi B: Donatur TIDAK menanggung biaya admin PG (`cover_fee = false`)**
  Total tagihan sama dengan dana pokok, dan biaya PG dibebankan secara proporsional (atau dibebankan ke alokasi *streamer*/platform agar dana amal tetap terukur jelas):
  $$T_{total} = S_{base}$$
  $$\text{Fee}_{pg} = \text{round}(T_{total} \times r_{pg})$$
  *(Catatan Kebijakan MVP: Jika donatur tidak mencentang biaya admin pada donasi amal murni, biaya $\text{Fee}_{pg}$ memotong nilai bersih yang masuk ke saldo escrow: $\text{Net}_{charity} = A_c - \text{Fee}_{pg}$).*

---

## 4. Arsitektur Sistem & Tech Stack

### 4.1 Diagram Alur Arsitektur

```text
[Client: Halaman Donasi (Next.js)]
       │
       ▼ (1. POST /api/v1/checkout)
[Golang Backend API Server] ──────► [Xendit API (XenPlatform / QRIS)]
       │                                     │
       ▼ (2. Simpan Status PENDING)          │ (3. Donatur Bayar QRIS)
[PostgreSQL Database]                        ▼
       ▲                            [Xendit Webhook Callback]
       │                                     │
       │ (5. DB Transaction:                 ▼ (4. POST /api/v1/webhooks/xendit)
       │     Update PAID & Bagi Saldo) [Golang Webhook Handler]
       └─────────────────────────────────────┤
                                             │ (6. Goroutine Async)
                                             ▼
                                    [Golang WebSocket Hub]
                                             │
                                             ▼ (7. Push JSON Event)
                                  [OBS Browser Source (Next.js)]
```

### 4.2 Spesifikasi Tech Stack
* **Backend Language:** Go (Golang) versi 1.22+
* **Web Framework:** Fiber v2 atau Gin / Chi Router
* **Database Utama:** PostgreSQL 16 (dengan dukungan transaksi ACID & `SELECT ... FOR UPDATE`)
* **Cache & Pub/Sub:** Redis (untuk *rate limiting*, *idempotency lock*, dan *WebSocket pub/sub* jika *multi-instance*)
* **Payment Gateway:** Xendit (`xendit-go` SDK) menggunakan fitur **XenPlatform** (Sub-Account & Split Payments)
* **Frontend & Overlay:** Next.js (App Router), Tailwind CSS, Framer Motion (animasi *alert* OBS), Howler.js (kontrol audio *alert* OBS)

---

## 5. Desain Skema Database (PostgreSQL DDL)

Berikut adalah skema DDL PostgreSQL inti yang dirancang dengan pendekatan *immutable ledger* (pencatatan mutasi saldo yang tidak boleh dihapus):

```sql
-- Ekstensi UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Tabel Users (Streamer & Admin)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('STREAMER', 'FOUNDATION_ADMIN', 'SUPER_ADMIN')),
    xendit_for_user_id VARCHAR(100), -- ID Sub-Account XenPlatform
    obs_stream_key UUID UNIQUE DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Foundations (Mitra Yayasan Resmi)
CREATE TABLE foundations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_user_id UUID NOT NULL REFERENCES users(id),
    name VARCHAR(150) NOT NULL,
    pub_kemensos_number VARCHAR(100) NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    xendit_for_user_id VARCHAR(100), -- ID Sub-Account XenPlatform Yayasan
    bank_code VARCHAR(20) NOT NULL,
    bank_account_number VARCHAR(50) NOT NULL,
    bank_account_holder VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Charity Campaigns (Kampanye Induk Yayasan)
CREATE TABLE charity_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    foundation_id UUID NOT NULL REFERENCES foundations(id),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    target_amount BIGINT NOT NULL CHECK (target_amount > 0),
    collected_amount BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'COMPLETED', 'SUSPENDED')),
    end_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Streamer Charity Sessions (Sub-Kampanye saat Streamer Live)
CREATE TABLE streamer_charity_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    streamer_id UUID NOT NULL REFERENCES users(id),
    campaign_id UUID NOT NULL REFERENCES charity_campaigns(id),
    session_title VARCHAR(200) NOT NULL,
    session_target_amount BIGINT NOT NULL CHECK (session_target_amount > 0),
    session_collected_amount BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabel Wallets (Pemisahan Dompet Pribadi & Escrow Yayasan)
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL, -- Bisa merujuk ke users.id (Streamer) atau foundations.id
    wallet_type VARCHAR(30) NOT NULL CHECK (wallet_type IN ('STREAMER_PERSONAL', 'CHARITY_ESCROW', 'PLATFORM_REVENUE')),
    balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (owner_id, wallet_type)
);

-- 6. Tabel Transactions (Tagihan Utuh dari Penonton)
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    external_id VARCHAR(100) UNIQUE NOT NULL, -- Dikirim ke Xendit
    xendit_invoice_id VARCHAR(100) UNIQUE,
    streamer_id UUID NOT NULL REFERENCES users(id),
    charity_session_id UUID REFERENCES streamer_charity_sessions(id),
    donor_name VARCHAR(100) NOT NULL DEFAULT 'Anonim',
    donor_email VARCHAR(100),
    message TEXT,
    donation_type VARCHAR(20) NOT NULL CHECK (donation_type IN ('PERSONAL_ONLY', 'CHARITY_ONLY', 'HYBRID_SPLIT')),
    cover_pg_fee BOOLEAN NOT NULL DEFAULT FALSE,
    total_charged_amount BIGINT NOT NULL CHECK (total_charged_amount > 0),
    pg_fee_amount BIGINT NOT NULL DEFAULT 0,
    platform_tip_amount BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'PAID', 'EXPIRED', 'FAILED')),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabel Transaction Allocations (Rincian Split Payment per Transaksi)
CREATE TABLE transaction_allocations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    allocation_target VARCHAR(20) NOT NULL CHECK (allocation_target IN ('STREAMER', 'CHARITY', 'PLATFORM_FEE')),
    gross_amount BIGINT NOT NULL DEFAULT 0,
    fee_deducted BIGINT NOT NULL DEFAULT 0,
    net_amount BIGINT NOT NULL DEFAULT 0,
    target_wallet_id UUID NOT NULL REFERENCES wallets(id)
);

-- 8. Tabel Ledger Entries (Buku Besar Immutable untuk Audit Keuangan)
CREATE TABLE ledger_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID NOT NULL REFERENCES wallets(id),
    transaction_id UUID REFERENCES transactions(id),
    entry_type VARCHAR(10) NOT NULL CHECK (entry_type IN ('CREDIT', 'DEBIT')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    balance_before BIGINT NOT NULL,
    balance_after BIGINT NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 6. Struktur Proyek & Spesifikasi Backend Golang

### 6.1 Rekomendasi Struktur Direktori (Clean Architecture)
```text
saas-charity-stream/
├── cmd/
│   └── api/
│       └── main.go                 # Entry point aplikasi
├── internal/
│   ├── config/                     # Load ENV & konfigurasi DB/Xendit
│   ├── domain/                     # Struct entitas & interface repository
│   │   ├── transaction.go
│   │   ├── wallet.go
│   │   └── overlay.go
│   ├── repository/                 # Implementasi query PostgreSQL (pgx / sqlx)
│   │   └── postgres/
│   ├── usecase/                    # Logika bisnis (Split calculator, Webhook processor)
│   │   ├── checkout_uc.go
│   │   └── webhook_uc.go
│   └── delivery/
│       ├── http/                   # REST API Handlers & Middleware
│       └── ws/                     # WebSocket Hub & Client Manager untuk OBS
└── pkg/
    ├── xenditclient/               # Wrapper SDK xendit-go & Split Rule
    └── validator/
```

### 6.2 Kontrak API Utama (REST Endpoints)

#### A. Buat Tagihan Donasi (`POST /api/v1/checkout`)
**Request Payload:**
```json
{
  "streamer_username": "windah_gaming",
  "charity_session_id": "550e8400-e29b-41d4-a716-446655440000",
  "donor_name": "Budi Santoso",
  "donor_email": "budi@example.com",
  "message": "Semangat bang streamnya, semoga berkah untuk adik-adik di sana!",
  "streamer_amount": 50000,
  "charity_amount": 100000,
  "platform_tip_amount": 5000,
  "cover_pg_fee": true,
  "payment_method": "QRIS"
}
```

**Response Payload (`201 Created`):**
```json
{
  "status": "success",
  "data": {
    "transaction_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "external_id": "TX-1700000000-ABCD",
    "donation_type": "HYBRID_SPLIT",
    "breakdown": {
      "streamer_gross": 50000,
      "charity_gross": 100000,
      "platform_tip": 5000,
      "pg_fee": 1085,
      "total_charged": 156085
    },
    "payment_info": {
      "qr_string": "00020101021226660014ID.CO.XENDIT...",
      "expires_at": "2026-11-09T20:15:00Z"
    }
  }
}
```

#### B. Pemrosesan Webhook Xendit (`POST /api/v1/webhooks/xendit`)
Alur wajib di dalam *handler* Golang ketika menerima *webhook* pembayaran lunas (`PAID` / `COMPLETED`):
1. **Verifikasi Token:** Periksa *header* `x-callback-token` dari Xendit agar sesuai dengan token rahasia di server.
2. **Mulai Database Transaction:** Panggil `tx, err := db.BeginTx(ctx, nil)`.
3. **Row Locking & Idempotency Check:**
   Jalankan kueri:
   ```sql
   SELECT id, status, charity_session_id FROM transactions 
   WHERE external_id = $1 FOR UPDATE;
   ```
   Jika `status == 'PAID'`, segera batalkan transaksi (`tx.Rollback()`) dan kembalikan HTTP `200 OK` (mencegah saldo ganda akibat *webhook retry*).
4. **Eksekusi Mutasi Dual-Ledger:**
   * Ambil baris `transaction_allocations` untuk transaksi tersebut.
   * Kunci baris `wallets` terkait menggunakan `SELECT id, balance FROM wallets WHERE id = $1 FOR UPDATE`.
   * Tambahkan `net_amount` ke masing-masing dompet (*Streamer Personal Wallet* dan *Charity Escrow Wallet*).
   * Buat catatan baru di tabel `ledger_entries`.
   * Jika ada alokasi amal, tambahkan nominal ke `streamer_charity_sessions.session_collected_amount` dan `charity_campaigns.collected_amount`.
5. **Commit Database:** Panggil `tx.Commit()`.
6. **Trigger WebSocket Secara Asinkron:**
   Jalankan goroutine `go wsHub.BroadcastToStreamer(streamerID, overlayEvent)` agar pengiriman notifikasi ke OBS tidak menghambat respons HTTP `200 OK` ke server Xendit.

---

## 7. Spesifikasi Real-Time WebSocket & OBS Overlay

Setiap *streamer* memiliki URL unik untuk dipasang sebagai *Browser Source* di aplikasi OBS Studio, contohnya:
`https://app.domainanda.com/overlay/{obs_stream_key}?widgets=alert,milestone`

### 7.1 Payload JSON WebSocket (Server ke OBS Client)
Saat transaksi `HYBRID_SPLIT` lunas, server Golang mengirimkan *payload* berikut ke *socket room* milik *streamer*:

```json
{
  "event_type": "NEW_DONATION_ALERT",
  "timestamp": "2026-11-09T19:55:00Z",
  "payload": {
    "transaction_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "donation_category": "HYBRID_SPLIT",
    "donor_name": "Budi Santoso",
    "message": "Semangat bang streamnya, semoga berkah untuk adik-adik di sana!",
    "amounts": {
      "streamer_tip": 50000,
      "charity_donation": 100000,
      "total_display": 150000
    },
    "visual_config": {
      "badge_text": "ULTIMATE SUPPORTER (TIP + CHARITY)",
      "theme_color": "#8B5CF6",
      "sound_effect_url": "/sounds/alert-hybrid-fanfare.mp3",
      "duration_ms": 8000
    },
    "milestone_update": {
      "charity_session_id": "550e8400-e29b-41d4-a716-446655440000",
      "current_charity_collected": 12500000,
      "target_charity_amount": 50000000
    }
  }
}
```

### 7.2 Aturan Antrean Alert (Client-Side Queue di Next.js)
* Jika ada 5 donasi masuk secara bersamaan dalam 1 detik, halaman *Browser Source* OBS **tidak boleh** menumpuk suara atau animasi secara bersamaan.
* Komponen React pada halaman OBS wajib memasukkan setiap pesan WebSocket yang masuk ke dalam *FIFO Queue* (*First-In, First-Out*) dan memutarnya satu per satu sesuai nilai `duration_ms`.
* Sementara *Alert Box* mengantre, angka pada *Dual Milestone Bar* tetap langsung diperbarui secara *real-time*.

---

## 8. Kepatuhan Hukum, Pajak, & Integrasi XenPlatform

1. **Arsitektur Sub-Account Xendit (XenPlatform):**
   * Saat *Streamer* mendaftar dan lolos KYC, sistem memanggil API Xendit untuk membuat `Sub-Account` bertipe `OWNED` untuk *streamer* tersebut.
   * Saat *Mitra Yayasan* diverifikasi oleh Super Admin, sistem membuat `Sub-Account` terpisah khusus untuk yayasan.
   * Ketika donatur membayar tagihan gabungan, sistem menggunakan fitur **Split Rule API** dari Xendit sehingga dana secara otomatis terpecah di tingkat gerbang pembayaran: porsi amal langsung masuk ke *Sub-Account* Yayasan, porsi *tip* masuk ke *Sub-Account* Streamer, dan komisi masuk ke *Master Account* Platform.
2. **Mitigasi Pajak Penghasilan (PPh) Streamer:**
   * Karena alokasi donasi amal ($A_c$) langsung diarahkan ke *Sub-Account* milik Yayasan (tidak pernah menyentuh saldo ataupun rekening bank pribadi *streamer*), maka secara akuntansi dan perpajakan, dana amal tersebut **bukan** merupakan pendapatan *streamer*.
   * Pada akhir bulan/tahun, platform menyediakan fitur unduh **Bukti Rekapitulasi Pendapatan Kreator** yang hanya mencantumkan total $\text{Net}_{streamer}$ untuk keperluan pelaporan SPT Pajak *streamer*.

---

## 9. Roadmap Pengembangan MVP (6 Minggu)

* **Minggu 1: Inisialisasi & Fondasi Database**
  * Setup repositori Golang, konfigurasi PostgreSQL, migrasi tabel DDL, dan pembuatan sistem autentikasi JWT.
* **Minggu 2: Manajemen Kampanye & Dual-Wallet**
  * Pembuatan API untuk pendaftaran Yayasan, pembuatan *Charity Campaign*, fitur *Streamer* bergabung ke kampanye (*Streamer Charity Session*), dan inisialisasi dompet otomatis.
* **Minggu 3: Integrasi Checkout & Xendit Sandbox**
  * Implementasi kalkulator pembagian dana (*Split Calculator*), integrasi pembuatan QRIS dinamis via `xendit-go`, serta pembuatan halaman publik *Checkout* di Next.js.
* **Minggu 4: Webhook Handler & Buku Besar (Ledger)**
  * Implementasi *endpoint webhook* Xendit dengan penguncian transaksi database (`SELECT FOR UPDATE`), pencatatan mutasi `ledger_entries`, dan pengujian ketahanan terhadap *webhook* ganda.
* **Minggu 5: Server WebSocket & OBS Overlay**
  * Pembuatan *WebSocket Hub* di Golang, halaman *Browser Source* OBS di Next.js (antrean *Alert Box* dengan pembeda visual/suara + *Dual Milestone Bar*).
* **Minggu 6: Dasbor Pencairan & Halaman Transparansi**
  * Pembuatan fitur penarikan dana (*Disbursement/Payout*) ke rekening bank, halaman laporan transparansi publik pasca-*stream*, dan *deployment* ke server produksi.
