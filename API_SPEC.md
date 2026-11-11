# API Specification: SplitStream (BantuTip) Backend v1.0

Dokumen ini memuat spesifikasi lengkap REST API dan WebSocket untuk **SplitStream (saas-charity-stream)** berdasarkan implementasi aktual pada kode sumber Golang (`internal/delivery/http`, `internal/delivery/ws`, `internal/usecase`, dan `internal/domain`).

---

## 1. Informasi Umum & Konvensi

- **Base URL (Default):** `http://localhost:8085`
- **API Prefix:** `/api/v1`
- **WebSocket Prefix:** `/ws`
- **Content-Type:** `application/json`
- **Format Waktu:** ISO 8601 / RFC 3339 dalam UTC (`2026-11-09T20:15:00Z`)
- **Format Nominal Uang:** Bilangan bulat (`int64` / `BIGINT`) dalam satuan Rupiah penuh (tanpa desimal).
- **CORS:** Mengizinkan method `GET, POST, PUT, PATCH, DELETE, OPTIONS` dan header `Content-Type, Authorization, x-callback-token` (dengan `Access-Control-Allow-Credentials: true` bila header `Origin` dikirim).

### Format Respons Standar

**Respons Sukses:**
```json
{
  "status": "success",
  "data": { ... }
}
```

**Respons Error (`400`, `401`, `403`, `404`, `500`):**
```json
{
  "status": "error",
  "message": "Pesan penjelasan kesalahan dalam Bahasa Indonesia"
}
```

---

## 2. Autentikasi & Otorisasi (RBAC)

Sistem menggunakan **JWT (HS256)** dengan mekanisme *Access Token* (berlaku 24 jam) dan *Refresh Token* (berlaku 7 hari).

### Cara Mengirimkan Token
Endpoint yang membutuhkan autentikasi memeriksa token melalui urutan berikut:
1. **Header HTTP:** `Authorization: Bearer <access_token>`
2. **HTTP-Only Cookie:** `bantutip_token=<access_token>` (disetel otomatis saat login/register/refresh dengan `SameSite=Lax, Path=/, HttpOnly=true`).

> **Catatan:** Token dengan klaim `token_type: "REFRESH"` tidak dapat digunakan untuk mengakses endpoint resource biasa dan hanya diterima di `/api/v1/auth/refresh` atau `/api/v1/auth/logout`.

### Peran Pengguna (`UserRole`)
| Role | Deskripsi |
| :--- | :--- |
| `USER` | Donatur / penonton terdaftar |
| `STREAMER` | Kreator / streamer pemilik halaman donasi, sesi amal, dan OBS overlay |
| `FOUNDATION_ADMIN` | Pengelola mitra yayasan resmi (NGO/PUB Kemensos) |
| `SUPER_ADMIN` | Administrator platform (memiliki akses verifikasi KYC, yayasan, dan seluruh resource) |

---

## 3. Ringkasan Daftar Endpoint

| Method | Path | Auth / Role | Deskripsi Singkat |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Publik | Pemeriksaan status kesehatan server |
| `POST` | `/api/v1/auth/register` | Publik | Registrasi akun baru (`USER`, `STREAMER`, `FOUNDATION_ADMIN`) |
| `POST` | `/api/v1/auth/login` | Publik | Login menggunakan username atau email |
| `POST` | `/api/v1/auth/logout` | Publik / Token | Mencabut (revoke) JTI token aktif & menghapus cookie |
| `POST` | `/api/v1/auth/refresh` | Refresh Token | Memperbarui pasangan access token & refresh token |
| `GET` | `/api/v1/auth/me` | Semua Role | Mengambil profil pengguna yang sedang login beserta klaim JWT |
| `POST` | `/api/v1/auth/change-password` | Semua Role | Mengganti password akun yang sedang login |
| `POST` | `/api/v1/auth/rotate-stream-key` | `STREAMER`, `SUPER_ADMIN` | Merotasi `obs_stream_key` milik streamer |
| `GET` | `/api/v1/users` | Publik | Daftar seluruh pengguna terdaftar |
| `GET` | `/api/v1/donor/history` | Publik | Riwayat transaksi donatur berdasarkan query `email` |
| `POST` | `/api/v1/checkout/preview` | Publik | Simulasi perhitungan rincian split & biaya PG tanpa membuat transaksi |
| `POST` | `/api/v1/checkout` | Publik | Membuat tagihan donasi QRIS dinamis dengan Xendit Split Rule |
| `POST` | `/api/v1/webhooks/xendit` | Header `x-callback-token` | Callback webhook pembayaran lunas dari Xendit (idempoten) |
| `POST` | `/api/v1/sandbox/simulate-payment` | Publik (Sandbox) | Menyimulasikan pelunasan transaksi berdasarkan `external_id` |
| `GET` | `/api/v1/streamers/{username}` | Publik | Profil publik streamer, sesi aktif, leaderboard, & transaksi lunas |
| `GET` | `/api/v1/streamers/{username}/dashboard` | `STREAMER`, `SUPER_ADMIN` | Data lengkap dasbor streamer, ringkasan dompet, penarikan, & link |
| `PATCH` | `/api/v1/streamers/{username}/milestone` | `STREAMER`, `SUPER_ADMIN` | Mengubah judul & target milestone pribadi streamer |
| `GET` | `/api/v1/streamers/{username}/tax-recap` | Publik | Laporan rekapitulasi pajak (SPT PPh) kreator dengan pemisahan dana amal |
| `GET` | `/api/v1/transparency` | Publik | Laporan transparansi publik global seluruh platform |
| `GET` | `/api/v1/transparency/{username}` | Publik | Laporan transparansi publik berdasarkan streamer (`{username}` atau `all`) |
| `POST` | `/api/v1/transparency/posts` | `STREAMER`, `FOUNDATION_ADMIN`, `SUPER_ADMIN` | Membuat pos laporan penyaluran/transparansi dana amal |
| `POST` | `/api/v1/transparency/{username}/posts` | `STREAMER`, `FOUNDATION_ADMIN`, `SUPER_ADMIN` | Membuat pos laporan transparansi untuk streamer tertentu |
| `GET` | `/api/v1/donation-links` | Publik | Daftar custom link donasi (filter opsional `streamer_id` / `username`) |
| `GET` | `/api/v1/donation-links/{code}` | Publik | Mengambil detail custom link donasi aktif beserta profil streamer |
| `POST` | `/api/v1/donation-links` | `STREAMER`, `SUPER_ADMIN` | Membuat custom link donasi baru |
| `PATCH` | `/api/v1/donation-links/{id}/toggle` | `STREAMER`, `SUPER_ADMIN` | Mengaktifkan atau menonaktifkan custom link donasi |
| `GET` | `/api/v1/foundations` | Publik | Daftar seluruh mitra yayasan |
| `POST` | `/api/v1/foundations` | `FOUNDATION_ADMIN`, `SUPER_ADMIN` | Mendaftarkan mitra yayasan baru & inisialisasi `CHARITY_ESCROW` wallet |
| `PATCH` | `/api/v1/admin/foundations/{id}/verify` | `SUPER_ADMIN` | Verifikasi legalitas yayasan & pembuatan Xendit Sub-Account (`OWNED`) |
| `PATCH` | `/api/v1/admin/streamers/{id}/verify` | `SUPER_ADMIN` | Verifikasi KYC streamer & pembuatan Xendit Sub-Account (`OWNED`) |
| `GET` | `/api/v1/campaigns` | Publik | Daftar seluruh kampanye induk amal |
| `POST` | `/api/v1/campaigns` | `FOUNDATION_ADMIN`, `SUPER_ADMIN` | Membuat kampanye induk amal baru di bawah yayasan |
| `POST` | `/api/v1/sessions` | `STREAMER`, `SUPER_ADMIN` | Membuka sesi sub-kampanye amal saat streamer live |
| `GET` | `/api/v1/wallets` | Publik | Daftar seluruh dompet (`STREAMER_PERSONAL`, `CHARITY_ESCROW`, `PLATFORM_REVENUE`) |
| `GET` | `/api/v1/ledger` | Publik | Daftar entri buku besar immutable (filter opsional `wallet_id`) |
| `GET` | `/api/v1/payouts` | Publik | Daftar riwayat penarikan/pencairan dana (filter opsional `owner_id`) |
| `POST` | `/api/v1/payouts` | `STREAMER`, `FOUNDATION_ADMIN`, `SUPER_ADMIN` | Mencairkan saldo kreator atau dana escrow yayasan ke rekening bank |
| `GET` | `/api/v1/overlay/{stream_key}/state` | Publik | State awal OBS Browser Source (streamer, sesi aktif, dual leaderboard) |
| `GET` | `/api/v1/overlay/{stream_key}/events` | Publik | Riwayat hingga 50 event alert terakhir di memori hub untuk `stream_key` |
| `POST` | `/api/v1/overlay/{stream_key}/test-alert` | Publik | Memicu simulasi alert donasi ke WebSocket room OBS |
| `GET` | `/ws/overlay/{stream_key}` | Publik (WS) | Koneksi WebSocket (RFC 6455) untuk menerima event real-time di OBS |

---

## 4. Detail Spesifikasi Endpoint

### 4.1 Health Check

#### `GET /api/v1/health`
Memeriksa ketersediaan layanan API.

**Response `200 OK`:**
```json
{
  "service": "saas-charity-stream-api",
  "status": "ok",
  "timestamp": "2026-11-11T09:00:00Z"
}
```

---

### 4.2 Autentikasi & Manajemen Akun

#### `POST /api/v1/auth/register`
Mendaftarkan pengguna baru. Jika `role` dikosongkan, nilai default adalah `USER`. Registrasi mandiri hanya menerima `USER`, `STREAMER`, atau `FOUNDATION_ADMIN` (tidak mengizinkan `SUPER_ADMIN`). Jika `role == "STREAMER"`, dompet `STREAMER_PERSONAL` otomatis dibuat.

**Request Body:**
```json
{
  "username": "windah_gaming",
  "email": "windah@example.com",
  "password": "password123",
  "role": "STREAMER",
  "personal_milestone_title": "Upgrade PC Streaming",
  "personal_target_amount": 15000000
}
```

**Aturan Validasi:**
- `username`, `email`, dan `password` wajib diisi (`password` minimal 6 karakter).
- `email` wajib mengandung `@`.
- `role` opsional (`USER` | `STREAMER` | `FOUNDATION_ADMIN`).

**Response `201 Created`:**
Menyetel cookie `bantutip_token` dan mengembalikan:
```json
{
  "status": "success",
  "data": {
    "user": {
      "id": "b1f27c0e-1234-4567-89ab-cdef01234567",
      "username": "windah_gaming",
      "email": "windah@example.com",
      "role": "STREAMER",
      "is_kyc_verified": false,
      "personal_milestone_title": "Upgrade PC Streaming",
      "personal_target_amount": 15000000,
      "personal_collected_amount": 0,
      "obs_stream_key": "8e3b9a12-4567-489a-bcde-f01234567890",
      "created_at": "2026-11-11T09:00:00Z",
      "updated_at": "2026-11-11T09:00:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expires_at": 1794474000
  }
}
```

---

#### `POST /api/v1/auth/login`
Autentikasi menggunakan `username` (dapat berisi username maupun alamat email) dan `password`.

**Request Body:**
```json
{
  "username": "windah_gaming",
  "password": "password123"
}
```

**Response `200 OK`:**
Menyetel cookie `bantutip_token` dan mengembalikan struktur objek `data` yang sama dengan `/api/v1/auth/register` (`user`, `token`, `refresh_token`, `expires_at`).

---

#### `POST /api/v1/auth/logout`
Mencabut (*revoke*) token akses (dari header/cookie) serta `refresh_token` (jika disertakan di body), lalu menghapus cookie `bantutip_token`.

**Request Body (Opsional):**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response `200 OK`:**
```json
{
  "status": "success",
  "message": "sesi autentikasi berhasil diakhiri"
}
```

---

#### `POST /api/v1/auth/refresh`
Memperbarui pasangan token menggunakan `refresh_token` (dari body JSON atau header/cookie) dan mencabut token lama.

**Request Body:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response `200 OK`:**
Mengembalikan `user`, `token` baru, `refresh_token` baru, dan `expires_at`.

---

#### `GET /api/v1/auth/me`
Mengambil informasi akun yang sedang terautentikasi.
- **Auth:** Wajib (Semua Role).

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "id": "b1f27c0e-1234-4567-89ab-cdef01234567",
    "username": "windah_gaming",
    "email": "windah@example.com",
    "role": "STREAMER",
    "is_kyc_verified": true,
    "personal_milestone_title": "Upgrade PC Streaming",
    "personal_target_amount": 15000000,
    "personal_collected_amount": 2500000,
    "xendit_for_user_id": "sub_streamer_001",
    "obs_stream_key": "8e3b9a12-4567-489a-bcde-f01234567890",
    "created_at": "2026-11-11T09:00:00Z",
    "updated_at": "2026-11-11T09:00:00Z"
  },
  "claims": {
    "jti": "4f8a9c...",
    "user_id": "b1f27c0e-1234-4567-89ab-cdef01234567",
    "username": "windah_gaming",
    "email": "windah@example.com",
    "role": "STREAMER",
    "token_type": "ACCESS",
    "iat": 1794387600,
    "exp": 1794474000
  }
}
```

---

#### `POST /api/v1/auth/change-password`
Mengganti password pengguna yang sedang login.
- **Auth:** Wajib (Semua Role).

**Request Body:**
```json
{
  "current_password": "password123",
  "new_password": "passwordBaru456"
}
```

**Response `200 OK`:**
```json
{
  "status": "success",
  "message": "password akun berhasil diperbarui"
}
```

---

#### `POST /api/v1/auth/rotate-stream-key`
Merotasi `obs_stream_key` streamer menjadi UUID baru.
- **Auth:** Wajib (`STREAMER`, `SUPER_ADMIN`).
- Jika dipanggil oleh `SUPER_ADMIN`, dapat menyertakan `"user_id"` di body untuk merotasi key milik streamer tertentu.

**Request Body (Opsional):**
```json
{
  "user_id": "b1f27c0e-1234-4567-89ab-cdef01234567"
}
```

**Response `200 OK`:**
```json
{
  "status": "success",
  "message": "OBS Stream Key berhasil dirotasi",
  "data": {
    "obs_stream_key": "99a1b2c3-d4e5-4f6a-8b9c-0d1e2f3a4b5c",
    "user": { ... }
  }
}
```

---

### 4.3 Pengguna & Riwayat Donatur

#### `GET /api/v1/users`
Mengambil daftar seluruh pengguna terdaftar di sistem.

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": [
    {
      "id": "...",
      "username": "windah_gaming",
      "email": "windah@example.com",
      "role": "STREAMER",
      "is_kyc_verified": true,
      "personal_milestone_title": "Setup Audio Baru",
      "personal_target_amount": 10000000,
      "personal_collected_amount": 1500000,
      "obs_stream_key": "...",
      "created_at": "2026-11-09T10:00:00Z",
      "updated_at": "2026-11-09T10:00:00Z"
    }
  ]
}
```

---

#### `GET /api/v1/donor/history`
Mengambil daftar transaksi berdasarkan alamat email donatur.
- **Query Parameter:** `email` (Wajib, contoh: `?email=budi@example.com`).

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": [
    {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "external_id": "TX-1700000000-ABCD",
      "streamer_id": "...",
      "streamer_username": "windah_gaming",
      "charity_session_id": "550e8400-e29b-41d4-a716-446655440000",
      "donor_name": "Budi Santoso",
      "donor_email": "budi@example.com",
      "message": "Semangat bang streamnya!",
      "donation_type": "HYBRID_SPLIT",
      "cover_pg_fee": true,
      "total_charged_amount": 156085,
      "pg_fee_amount": 1085,
      "platform_tip_amount": 5000,
      "streamer_gross": 50000,
      "charity_gross": 100000,
      "status": "PAID",
      "expires_at": "2026-11-09T20:15:00Z",
      "paid_at": "2026-11-09T19:55:00Z",
      "created_at": "2026-11-09T19:50:00Z",
      "allocations": [ ... ]
    }
  ]
}
```

---

### 4.4 Checkout, Split Payment, & Webhook Xendit

#### Rumus Perhitungan Split (`CalculateSplitBreakdown`)
- Komisi Platform ($r_{plat}$) = `5%` (`0.05`) hanya dari `streamer_amount` (0% potongan untuk `charity_amount`).
- Biaya QRIS Payment Gateway ($r_{pg}$) = `0.7%` (`0.007`).
- Pokok Tagihan ($S_{base}$) = `streamer_amount + charity_amount + platform_tip_amount`.
- Bila `cover_pg_fee == true`:
  - `pg_fee = round(S_base * 0.007)`
  - `total_charged = S_base + pg_fee`
  - `streamer_net = streamer_amount - platform_fee`
  - `charity_net = charity_amount`
- Bila `cover_pg_fee == false`:
  - `total_charged = S_base`
  - `pg_fee = round(total_charged * 0.007)`
  - Jika `streamer_amount == 0` dan `charity_amount > 0`: `charity_net = charity_amount - pg_fee`.
  - Jika `streamer_amount > 0`: `streamer_net = streamer_amount - platform_fee - pg_fee` (apabila `streamer_net < 0`, selisihnya memotong `charity_net` dan `streamer_net` menjadi `0`).
- `platform_net = platform_fee + platform_tip_amount`.

---

#### `POST /api/v1/checkout/preview`
Menghitung simulasi rincian split dan jenis donasi (`PERSONAL_ONLY`, `CHARITY_ONLY`, atau `HYBRID_SPLIT`) tanpa menyimpan transaksi ke database.

**Request Body:**
```json
{
  "streamer_amount": 50000,
  "charity_amount": 100000,
  "platform_tip_amount": 5000,
  "cover_pg_fee": true
}
```

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "donation_type": "HYBRID_SPLIT",
    "breakdown": {
      "streamer_gross": 50000,
      "charity_gross": 100000,
      "platform_tip": 5000,
      "pg_fee": 1085,
      "total_charged": 156085,
      "platform_fee": 2500,
      "streamer_net": 47500,
      "charity_net": 100000,
      "platform_net": 7500
    }
  }
}
```

---

#### `POST /api/v1/checkout`
Membuat transaksi berstatus `PENDING` beserta alokasi dompet (`STREAMER`, `CHARITY`, `PLATFORM_FEE`) dan menghasilkan QRIS dinamis melalui Xendit XenPlatform Split Rule.

**Request Body:**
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

**Aturan Validasi (`pkg/validator/validator.go`):**
- `streamer_username` wajib diisi dan streamer harus terdaftar.
- Nilai `streamer_amount`, `charity_amount`, dan `platform_tip_amount` tidak boleh negatif.
- Minimal salah satu dari `streamer_amount` atau `charity_amount` harus `> 0`.
- Jika `streamer_amount > 0`, minimal `Rp 1.000`.
- Jika `charity_amount > 0`, minimal `Rp 1.000` dan `charity_session_id` wajib merujuk pada sesi amal yang aktif (`is_active == true`).
- Jika `donor_name` kosong, otomatis disetel menjadi `"Anonim"`.
- Jika `payment_method` kosong, otomatis disetel menjadi `"QRIS"`.

**Response `201 Created`:**
```json
{
  "status": "success",
  "data": {
    "transaction_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "external_id": "TX-1794387600-ABCD",
    "donation_type": "HYBRID_SPLIT",
    "breakdown": {
      "streamer_gross": 50000,
      "charity_gross": 100000,
      "platform_tip": 5000,
      "pg_fee": 1085,
      "total_charged": 156085,
      "platform_fee": 2500,
      "streamer_net": 47500,
      "charity_net": 100000,
      "platform_net": 7500
    },
    "payment_info": {
      "qr_string": "00020101021226660014ID.CO.XENDIT...",
      "expires_at": "2026-11-11T09:15:00Z"
    }
  }
}
```

---

#### `POST /api/v1/webhooks/xendit`
Endpoint penerima callback dari Xendit saat pembayaran QRIS lunas (`PAID`, `COMPLETED`, atau `SETTLED`). Menjalankan mutasi *Dual-Ledger* secara atomik (`SELECT ... FOR UPDATE`), memperbarui progres milestone pribadi & sesi amal, serta menyiarkan event ke WebSocket OBS secara asinkron.

- **Header Wajib:** `x-callback-token: <XENDIT_CALLBACK_TOKEN>` (default dev: `xnd_webhook_verification_token_2026`).

**Request Body:**
```json
{
  "id": "qr_xendit_invoice_001",
  "external_id": "TX-1794387600-ABCD",
  "status": "PAID",
  "amount": 156085,
  "paid_at": "2026-11-11T09:05:00Z"
}
```

**Response `200 OK`:**
- Jika baru pertama kali diproses: `"idempotent": false` dan mengembalikan `"overlay_event"`.
- Jika webhook diterima berulang untuk transaksi yang sudah `PAID`: `"idempotent": true` dan `"overlay_event": null` (tidak menggandakan saldo).
```json
{
  "status": "success",
  "idempotent": false,
  "overlay_event": {
    "event_type": "NEW_DONATION_ALERT",
    "timestamp": "2026-11-11T09:05:00Z",
    "payload": { ... }
  }
}
```

---

#### `POST /api/v1/sandbox/simulate-payment`
Endpoint bantu untuk lingkungan pengembangan/sandbox guna melunasi transaksi `PENDING` tanpa perlu memanggil webhook Xendit secara manual.

**Request Body:**
```json
{
  "external_id": "TX-1794387600-ABCD"
}
```

**Response `200 OK`:**
Mengembalikan struktur yang sama dengan `/api/v1/webhooks/xendit` (`status`, `idempotent`, `overlay_event`).

---

### 4.5 Streamer Profile, Dashboard, Milestone, & Pajak

#### `GET /api/v1/streamers/{username}`
Mengambil profil publik streamer untuk halaman donasi/checkout.

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "streamer": { ... },
    "active_session": { ... },
    "personal_wallet": { ... },
    "personal_leaderboard": [
      { "donor_name": "Budi Santoso", "total_amount": 150000, "tx_count": 3 }
    ],
    "charity_leaderboard": [
      { "donor_name": "Siti Aminah", "total_amount": 500000, "tx_count": 2 }
    ],
    "recent_transactions": [ ... ]
  }
}
```

---

#### `GET /api/v1/streamers/{username}/dashboard`
Mengambil data lengkap untuk dasbor manajemen streamer.
- **Auth:** Wajib (`STREAMER` hanya untuk `username` miliknya sendiri, atau `SUPER_ADMIN`).

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "streamer": { ... },
    "personal_wallet": { ... },
    "active_session": { ... },
    "incoming_summary": {
      "total_paid_transactions": 12,
      "total_streamer_gross": 600000,
      "total_streamer_net": 570000,
      "total_charity_gross": 1200000,
      "total_platform_tip": 35000
    },
    "withdrawal_summary": {
      "available_balance": 370000,
      "total_withdrawn_amount": 200000,
      "total_withdrawal_count": 1
    },
    "incoming_transactions": [ ... ],
    "withdrawals": [ ... ],
    "top_personal_donors": [ ... ],
    "top_charity_donors": [ ... ],
    "donation_links": [ ... ]
  }
}
```

---

#### `PATCH /api/v1/streamers/{username}/milestone`
Mengubah judul dan target nominal milestone pribadi streamer.
- **Auth:** Wajib (`STREAMER` pemilik akun atau `SUPER_ADMIN`).

**Request Body:**
```json
{
  "personal_milestone_title": "Upgrade Kamera 4K",
  "personal_target_amount": 12000000
}
```

**Response `200 OK`:**
Mengembalikan objek `User` yang telah diperbarui pada field `data`.

---

#### `GET /api/v1/streamers/{username}/tax-recap`
Mengambil laporan rekapitulasi pajak penghasilan (SPT PPh) kreator. Hanya menghitung alokasi pribadi (`STREAMER`) sebagai penghasilan kena pajak dan memisahkan total donasi amal (`excluded_charity_total`).

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "streamer_id": "...",
    "streamer_username": "windah_gaming",
    "period": "2026",
    "total_personal_gross": 600000,
    "total_platform_fee": 30000,
    "total_pg_fee_deducted": 0,
    "total_taxable_net_income": 570000,
    "excluded_charity_total": 1200000,
    "tax_compliance_note": "Alokasi donasi amal (Charity Allocation) dipisahkan langsung ke Sub-Account Escrow Yayasan melalui Xendit Split Rule dan bukan merupakan penghasilan objek PPh pribadi kreator.",
    "transactions": [ ... ]
  }
}
```

---

### 4.6 Transparansi Publik Pasca-Stream

#### `GET /api/v1/transparency` dan `GET /api/v1/transparency/{username}`
Mengambil laporan transparansi dana amal publik, termasuk sesi amal, mitra yayasan, ringkasan saldo escrow vs dana tersalurkan, daftar mutasi `ledger_entries`, pencairan (`disbursements`), dan pos laporan lapangan (`feed_posts`).
- Jika `{username}` dikosongkan, bernilai `all`, atau `global`, sistem mengembalikan laporan agregat seluruh streamer.

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "streamer": { ... },
    "sessions": [ ... ],
    "foundations": [ ... ],
    "charity_escrow_sum": 25000000,
    "disbursed_sum": 15000000,
    "pending_escrow_sum": 10000000,
    "charity_donations": [ ... ],
    "disbursements": [ ... ],
    "ledger_entries": [ ... ],
    "feed_posts": [ ... ]
  }
}
```

---

#### `POST /api/v1/transparency/posts` dan `POST /api/v1/transparency/{username}/posts`
Membuat pos pembaruan transparansi / bukti penyaluran dana amal oleh yayasan atau streamer.
- **Auth:** Wajib (`STREAMER`, `FOUNDATION_ADMIN`, `SUPER_ADMIN`).

**Request Body:**
```json
{
  "foundation_id": "...",
  "foundation_name": "Yayasan Kita Peduli Nusantara",
  "foundation_handle": "kitapeduli_id",
  "pub_kemensos_number": "PUB-KEMENSOS/312/2026",
  "streamer_username": "windah_gaming",
  "campaign_title": "Bantuan Pendidikan Pelosok",
  "session_title": "Live Charity Marathon 12 Jam",
  "category": "DISBURSEMENT",
  "amount": 15000000,
  "collected_amount": 25000000,
  "target_amount": 50000000,
  "bank_info": "BRI •••• 8821 a/n Yayasan Kita Peduli Nusantara",
  "disbursement_ref": "DISB-20261110-001",
  "caption": "Penyaluran tahap pertama untuk renovasi ruang kelas telah diterima oleh pihak sekolah.",
  "audit_reply_note": "Diverifikasi oleh Dual-Ledger Engine: Mutasi dana amal tercatat pada CHARITY_ESCROW (0% komisi platform).",
  "media": [
    {
      "media_type": "DOCUMENT",
      "title": "Bukti Transfer Escrow",
      "subtitle": "Xendit Disbursement Receipt",
      "file_url": "/docs/receipt-001.pdf",
      "file_size": "240 KB",
      "doc_reference": "DISB-20261110-001",
      "preview_kind": "RECEIPT"
    }
  ]
}
```

**Aturan Validasi:**
- `foundation_name`, `amount` (`> 0`), dan `caption` wajib diisi.

**Response `201 Created`:**
Mengembalikan objek `TransparencyFeedPost` yang baru dibuat.

---

### 4.7 Custom Donation Links

#### `GET /api/v1/donation-links`
Mengambil daftar custom link donasi.
- **Query Parameter (Opsional):** `streamer_id` atau `username`.

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": [
    {
      "id": "...",
      "streamer_id": "...",
      "streamer_username": "windah_gaming",
      "code": "windah-peduli",
      "title": "Dukung Stream & Bantuan Sekolah",
      "welcome_message": "Terima kasih sudah ikut berdonasi!",
      "default_mode": "HYBRID_SPLIT",
      "default_streamer_amount": 25000,
      "default_charity_amount": 50000,
      "charity_session_id": "...",
      "is_active": true,
      "created_at": "2026-11-10T10:00:00Z"
    }
  ]
}
```

---

#### `GET /api/v1/donation-links/{code}`
Mengambil detail link donasi berdasarkan `code` (slug). Jika `is_active == false`, mengembalikan `404 Not Found`.

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "link": { ... },
    "profile": {
      "streamer": { ... },
      "active_session": { ... },
      "personal_wallet": { ... },
      "personal_leaderboard": [ ... ],
      "charity_leaderboard": [ ... ],
      "recent_transactions": [ ... ]
    }
  }
}
```

---

#### `POST /api/v1/donation-links`
Membuat custom link donasi baru.
- **Auth:** Wajib (`STREAMER`, `SUPER_ADMIN`).

**Request Body:**
```json
{
  "code": "windah-peduli",
  "charity_session_id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Dukung Stream & Bantuan Sekolah",
  "welcome_message": "Terima kasih sudah ikut berdonasi!",
  "default_mode": "HYBRID_SPLIT",
  "default_streamer_amount": 25000,
  "default_charity_amount": 50000
}
```

**Aturan Validasi:**
- `code` dan `title` wajib diisi.
- `code` hanya boleh berisi huruf kecil (`a-z`), angka (`0-9`), tanda hubung (`-`), atau garis bawah (`_`).

**Response `201 Created`:**
Mengembalikan objek `DonationLink` yang baru dibuat.

---

#### `PATCH /api/v1/donation-links/{id}/toggle`
Mengubah status aktif (`is_active`) dari custom link donasi.
- **Auth:** Wajib (`STREAMER` pemilik link atau `SUPER_ADMIN`).

**Request Body:**
```json
{
  "is_active": false
}
```

**Response `200 OK`:**
Mengembalikan objek `DonationLink` yang telah diperbarui.

---

### 4.8 Yayasan (Foundations), Verifikasi Admin, Kampanye, & Sesi Amal

#### `GET /api/v1/foundations`
Mengambil daftar seluruh mitra yayasan.

#### `POST /api/v1/foundations`
Mendaftarkan mitra yayasan baru dan otomatis membuat dompet `CHARITY_ESCROW`.
- **Auth:** Wajib (`FOUNDATION_ADMIN`, `SUPER_ADMIN`).

**Request Body:**
```json
{
  "name": "Yayasan Kita Peduli Nusantara",
  "pub_kemensos_number": "PUB-KEMENSOS/312/2026",
  "bank_code": "BRI",
  "bank_account_number": "012345678821",
  "bank_account_holder": "Yayasan Kita Peduli Nusantara"
}
```

**Response `201 Created`:**
Mengembalikan objek `Foundation` yang baru dibuat.

---

#### `PATCH /api/v1/admin/foundations/{id}/verify`
Memverifikasi atau mencabut verifikasi mitra yayasan. Saat `is_verified: true`, sistem otomatis menerbitkan Sub-Account Xendit (`OWNED`) jika belum ada.
- **Auth:** Wajib (`SUPER_ADMIN`).

**Request Body:**
```json
{
  "is_verified": true
}
```

**Response `200 OK`:**
Mengembalikan objek `Foundation` beserta `xendit_for_user_id`.

---

#### `PATCH /api/v1/admin/streamers/{id}/verify`
Memverifikasi status KYC streamer. Saat `is_kyc_verified: true`, sistem otomatis menerbitkan Sub-Account Xendit (`OWNED`) dan memastikan dompet `STREAMER_PERSONAL` tersedia.
- **Auth:** Wajib (`SUPER_ADMIN`).

**Request Body:**
```json
{
  "is_kyc_verified": true
}
```

**Response `200 OK`:**
Mengembalikan objek `User` yang telah diperbarui.

---

#### `GET /api/v1/campaigns`
Mengambil daftar seluruh kampanye induk amal (`CharityCampaign`).

#### `POST /api/v1/campaigns`
Membuat kampanye induk amal baru.
- **Auth:** Wajib (`FOUNDATION_ADMIN`, `SUPER_ADMIN`).

**Request Body:**
```json
{
  "foundation_id": "22222222-2222-4222-8222-222222222222",
  "title": "Renovasi 10 Sekolah Dasar di Pelosok",
  "slug": "renovasi-10-sd-pelosok",
  "target_amount": 100000000,
  "end_date": "2027-01-11T00:00:00Z"
}
```

**Aturan Validasi:**
- `foundation_id`, `title`, dan `target_amount` (`> 0`) wajib diisi. Jika `slug` atau `end_date` kosong, sistem mengisinya secara otomatis.

**Response `201 Created`:**
Mengembalikan objek `CharityCampaign`.

---

#### `POST /api/v1/sessions`
Membuka sesi sub-kampanye amal (`StreamerCharitySession`) untuk streamer yang sedang siaran.
- **Auth:** Wajib (`STREAMER`, `SUPER_ADMIN`). Streamer hanya dapat membuat sesi untuk akunnya sendiri.

**Request Body:**
```json
{
  "streamer_id": "b1f27c0e-1234-4567-89ab-cdef01234567",
  "campaign_id": "33333333-3333-4333-8333-333333333333",
  "session_title": "Live Charity Marathon Malam Minggu",
  "session_target_amount": 25000000
}
```

**Response `201 Created`:**
Mengembalikan objek `StreamerCharitySession` aktif.

---

### 4.9 Dompet (Wallets), Buku Besar (Ledger), & Pencairan (Payouts)

#### `GET /api/v1/wallets`
Mengambil daftar seluruh dompet di platform (`STREAMER_PERSONAL`, `CHARITY_ESCROW`, `PLATFORM_REVENUE`).

#### `GET /api/v1/ledger`
Mengambil daftar catatan buku besar immutable (`LedgerEntry`).
- **Query Parameter (Opsional):** `wallet_id` (filter berdasarkan ID dompet).

#### `GET /api/v1/payouts`
Mengambil daftar riwayat penarikan saldo kreator dan pencairan dana escrow yayasan.
- **Query Parameter (Opsional):** `owner_id` (filter berdasarkan ID pemilik dompet: `user.id` atau `foundation.id`).

#### `POST /api/v1/payouts`
Mencairkan saldo ke rekening bank melalui Xendit Disbursement dan mencatat mutasi `DEBIT` pada `ledger_entries`.
- **Auth:**
  - Untuk `payout_type == "CHARITY_DISBURSEMENT"`: Wajib `FOUNDATION_ADMIN` atau `SUPER_ADMIN`.
  - Untuk `payout_type == "STREAMER_WITHDRAWAL"` (default): Wajib `STREAMER` (hanya untuk dompet miliknya sendiri) atau `SUPER_ADMIN`.

**Request Body:**
```json
{
  "owner_id": "b1f27c0e-1234-4567-89ab-cdef01234567",
  "payout_type": "STREAMER_WITHDRAWAL",
  "amount": 250000,
  "bank_code": "BCA",
  "bank_account_number": "1234567890",
  "bank_account_holder": "Windah Basudara",
  "notes": "Penarikan saldo mingguan"
}
```

**Response `201 Created`:**
```json
{
  "status": "success",
  "data": {
    "id": "...",
    "wallet_id": "...",
    "owner_id": "b1f27c0e-1234-4567-89ab-cdef01234567",
    "payout_type": "STREAMER_WITHDRAWAL",
    "amount": 250000,
    "bank_code": "BCA",
    "bank_account_number": "1234567890",
    "bank_account_holder": "Windah Basudara",
    "xendit_disbursement_id": "disb_xendit_...",
    "status": "COMPLETED",
    "notes": "Penarikan saldo mingguan",
    "completed_at": "2026-11-11T09:30:00Z",
    "created_at": "2026-11-11T09:30:00Z"
  }
}
```

---

### 4.10 OBS Overlay REST & Real-Time WebSocket

#### `GET /api/v1/overlay/{stream_key}/state`
Mengambil state awal untuk widget OBS Browser Source berdasarkan `obs_stream_key` streamer.

**Response `200 OK`:**
```json
{
  "status": "success",
  "data": {
    "streamer": { ... },
    "active_session": { ... },
    "personal_leaderboard": [ ... ],
    "charity_leaderboard": [ ... ]
  }
}
```

---

#### `GET /api/v1/overlay/{stream_key}/events`
Mengambil riwayat hingga 50 event alert terakhir (`OverlayEvent`) yang tersimpan di memori WebSocket Hub untuk `stream_key` tersebut.

---

#### `POST /api/v1/overlay/{stream_key}/test-alert`
Memicu pengiriman event simulasi donasi ke seluruh klien OBS yang terhubung di room `stream_key`. Semua field pada body bersifat opsional (memiliki nilai default otomatis bila dikosongkan).

**Request Body (Opsional):**
```json
{
  "donation_category": "HYBRID_SPLIT",
  "donor_name": "Penonton Simulasi OBS",
  "message": "Tes antrean FIFO Alert Box & Dual Milestone!",
  "streamer_tip": 50000,
  "charity_donation": 100000
}
```

**Response `200 OK`:**
Mengembalikan `OverlayEvent` yang disiarkan ke WebSocket.

---

#### `GET /ws/overlay/{stream_key}` (WebSocket RFC 6455)
Membuka koneksi WebSocket satu arah (server-push) untuk halaman OBS Browser Source (`/overlay/[stream_key]`).

- **URL Koneksi:** `ws://localhost:8085/ws/overlay/{stream_key}`
- **Header Handshake Wajib:**
  - `Connection: Upgrade`
  - `Upgrade: websocket`
  - `Sec-WebSocket-Key: <base64-key>`
  - `Sec-WebSocket-Version: 13`

**Konfigurasi Visual Berdasarkan Kategori Donasi (`BuildVisualConfig`):**
| Kategori (`donation_category`) | `badge_text` | `theme_color` | `sound_effect_url` | `duration_ms` |
| :--- | :--- | :--- | :--- | :--- |
| `PERSONAL_ONLY` | `STREAMER SUPPORTER (PERSONAL TIP)` | `#F59E0B` | `/sounds/alert-personal.mp3` | `5000` |
| `CHARITY_ONLY` | `CHARITY PHILANTHROPIST (100% AMAL)` | `#10B981` | `/sounds/alert-charity.mp3` | `6500` |
| `HYBRID_SPLIT` | `ULTIMATE SUPPORTER (TIP + CHARITY)` | `#8B5CF6` | `/sounds/alert-hybrid-fanfare.mp3` | `8000` |

**Contoh Payload Pesan WebSocket (`OverlayEvent`):**
```json
{
  "event_type": "NEW_DONATION_ALERT",
  "timestamp": "2026-11-11T09:05:00Z",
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
      "target_charity_amount": 50000000,
      "personal_title": "Upgrade PC Streaming",
      "current_personal_amount": 2550000,
      "target_personal_amount": 15000000
    }
  }
}
```
