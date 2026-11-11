package postgres

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"

	"saas-charity-stream/internal/domain"
)

type MemoryStoreRepository struct {
	mu            sync.Mutex
	users         map[string]*domain.User
	foundations   map[string]*domain.Foundation
	campaigns     map[string]*domain.CharityCampaign
	sessions      map[string]*domain.StreamerCharitySession
	wallets       map[string]*domain.Wallet
	txs           map[string]*domain.Transaction
	ledger            []domain.LedgerEntry
	payouts           []domain.Payout
	donationLinks     map[string]*domain.DonationLink
	transparencyPosts []domain.TransparencyFeedPost
}

func NewMemoryStoreRepository() *MemoryStoreRepository {
	r := &MemoryStoreRepository{
		users:             make(map[string]*domain.User),
		foundations:       make(map[string]*domain.Foundation),
		campaigns:         make(map[string]*domain.CharityCampaign),
		sessions:          make(map[string]*domain.StreamerCharitySession),
		wallets:           make(map[string]*domain.Wallet),
		txs:               make(map[string]*domain.Transaction),
		ledger:            []domain.LedgerEntry{},
		payouts:           []domain.Payout{},
		donationLinks:     make(map[string]*domain.DonationLink),
		transparencyPosts: []domain.TransparencyFeedPost{},
	}
	r.seedInitialData()
	return r
}

func newUUID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%s-%s-%s-%s-%s",
		hex.EncodeToString(b[0:4]),
		hex.EncodeToString(b[4:6]),
		hex.EncodeToString(b[6:8]),
		hex.EncodeToString(b[8:10]),
		hex.EncodeToString(b[10:16]),
	)
}

func (r *MemoryStoreRepository) seedInitialData() {
	now := time.Now().UTC()

	superAdmin := &domain.User{
		ID:                      "11111111-1111-4111-8111-111111111111",
		Username:                "admin_platform",
		Email:                   "admin@splitstream.id",
		PasswordHash:            domain.MustHashPassword("admin123"),
		Role:                    domain.RoleSuperAdmin,
		IsKYCVerified:           true,
		PersonalMilestoneTitle:  "Operasional Platform",
		PersonalTargetAmount:    10000000,
		PersonalCollectedAmount: 0,
		OBSStreamKey:            "00000000-0000-4000-8000-000000000001",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[superAdmin.ID] = superAdmin

	foundationAdmin := &domain.User{
		ID:                      "22222222-2222-4222-8222-222222222222",
		Username:                "yayasan_pendidikan_nusantara",
		Email:                   "info@pendidikan-nusantara.org",
		PasswordHash:            domain.MustHashPassword("yayasan123"),
		Role:                    domain.RoleFoundationAdmin,
		IsKYCVerified:           true,
		PersonalMilestoneTitle:  "Admin Yayasan",
		PersonalTargetAmount:    10000000,
		PersonalCollectedAmount: 0,
		OBSStreamKey:            "00000000-0000-4000-8000-000000000002",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[foundationAdmin.ID] = foundationAdmin

	streamer := &domain.User{
		ID:                      "33333333-3333-4333-8333-333333333333",
		Username:                "windah_gaming",
		Email:                   "windah@creator.id",
		PasswordHash:            domain.MustHashPassword("streamer123"),
		Role:                    domain.RoleStreamer,
		IsKYCVerified:           true,
		PersonalMilestoneTitle:  "Upgrade PC Streaming & Mic Studio",
		PersonalTargetAmount:    15000000,
		PersonalCollectedAmount: 0,
		XenditForUserID:         "xen_sub_streamer_windah_01",
		OBSStreamKey:            "990e8400-e29b-41d4-a716-446655440000",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[streamer.ID] = streamer

	streamerLuthfi := &domain.User{
		ID:                      "33333333-3333-4333-8333-333333333334",
		Username:                "luthfi_halimawan",
		Email:                   "luthfi@creator.id",
		PasswordHash:            domain.MustHashPassword("streamer123"),
		Role:                    domain.RoleStreamer,
		IsKYCVerified:           true,
		PersonalMilestoneTitle:  "Setup Kamera & Lighting Podcast",
		PersonalTargetAmount:    12000000,
		PersonalCollectedAmount: 0,
		XenditForUserID:         "xen_sub_streamer_luthfi_02",
		OBSStreamKey:            "990e8400-e29b-41d4-a716-446655440001",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[streamerLuthfi.ID] = streamerLuthfi

	streamerMiawaug := &domain.User{
		ID:                      "33333333-3333-4333-8333-333333333335",
		Username:                "miawaug_charity",
		Email:                   "miawaug@creator.id",
		PasswordHash:            domain.MustHashPassword("streamer123"),
		Role:                    domain.RoleStreamer,
		IsKYCVerified:           true,
		PersonalMilestoneTitle:  "Peremajaan Audio & Server Komunitas",
		PersonalTargetAmount:    20000000,
		PersonalCollectedAmount: 0,
		XenditForUserID:         "xen_sub_streamer_miawaug_03",
		OBSStreamKey:            "990e8400-e29b-41d4-a716-446655440002",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[streamerMiawaug.ID] = streamerMiawaug

	streamerDean := &domain.User{
		ID:                      "33333333-3333-4333-8333-333333333336",
		Username:                "dean_kt",
		Email:                   "deankt@creator.id",
		PasswordHash:            domain.MustHashPassword("streamer123"),
		Role:                    domain.RoleStreamer,
		IsKYCVerified:           true,
		PersonalMilestoneTitle:  "Upgrade Kursi Ergonomis & Monitor",
		PersonalTargetAmount:    10000000,
		PersonalCollectedAmount: 0,
		XenditForUserID:         "xen_sub_streamer_deankt_04",
		OBSStreamKey:            "990e8400-e29b-41d4-a716-446655440003",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[streamerDean.ID] = streamerDean

	regularUser := &domain.User{
		ID:                      "77777777-7777-4777-8777-777777777777",
		Username:                "budi_donatur",
		Email:                   "budi@example.com",
		PasswordHash:            domain.MustHashPassword("user123"),
		Role:                    domain.RoleUser,
		IsKYCVerified:           false,
		PersonalMilestoneTitle:  "Akun Penonton",
		PersonalTargetAmount:    1000000,
		PersonalCollectedAmount: 0,
		OBSStreamKey:            "00000000-0000-4000-8000-000000000007",
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	r.users[regularUser.ID] = regularUser

	foundation := &domain.Foundation{
		ID:                "44444444-4444-4444-8444-444444444444",
		AdminUserID:       foundationAdmin.ID,
		Name:              "Yayasan Pendidikan Anak Nusantara",
		PUBKemensosNumber: "PUB-KEMENSOS/312/2026",
		IsVerified:        true,
		XenditForUserID:   "xen_sub_foundation_ypan_01",
		BankCode:          "BRI",
		BankAccountNumber: "012301002938301",
		BankAccountHolder: "YAYASAN PENDIDIKAN ANAK NUSANTARA",
		CreatedAt:         now,
	}
	r.foundations[foundation.ID] = foundation

	campaign := &domain.CharityCampaign{
		ID:              "660e8400-e29b-41d4-a716-446655440000",
		FoundationID:    foundation.ID,
		FoundationName:  foundation.Name,
		PUBNumber:       foundation.PUBKemensosNumber,
		Title:           "Renovasi Ruang Kelas & Buku Bacaan Sekolah Pelosok",
		Slug:            "renovasi-ruang-kelas-sekolah-pelosok",
		TargetAmount:    50000000,
		CollectedAmount: 0,
		Status:          domain.CampaignActive,
		EndDate:         now.AddDate(0, 2, 0),
		CreatedAt:       now,
	}
	r.campaigns[campaign.ID] = campaign

	session := &domain.StreamerCharitySession{
		ID:                     "550e8400-e29b-41d4-a716-446655440000",
		StreamerID:             streamer.ID,
		StreamerUsername:       streamer.Username,
		CampaignID:             campaign.ID,
		Campaign:               campaign,
		SessionTitle:           "24 Jam Marathon Charity Stream: Bangun Sekolah Pelosok",
		SessionTargetAmount:    50000000,
		SessionCollectedAmount: 0,
		IsActive:               true,
		CreatedAt:              now,
	}
	r.sessions[session.ID] = session

	r.wallets["w-streamer-windah"] = &domain.Wallet{
		ID:         "w-streamer-windah",
		OwnerID:    streamer.ID,
		WalletType: domain.WalletStreamerPersonal,
		Balance:    0,
		UpdatedAt:  now,
	}
	r.wallets["w-charity-ypan"] = &domain.Wallet{
		ID:         "w-charity-ypan",
		OwnerID:    foundation.ID,
		WalletType: domain.WalletCharityEscrow,
		Balance:    0,
		UpdatedAt:  now,
	}
	r.wallets["w-platform-main"] = &domain.Wallet{
		ID:         "w-platform-main",
		OwnerID:    superAdmin.ID,
		WalletType: domain.WalletPlatformRevenue,
		Balance:    0,
		UpdatedAt:  now,
	}

	defaultLink := &domain.DonationLink{
		ID:                    "880e8400-e29b-41d4-a716-446655440000",
		StreamerID:            streamer.ID,
		StreamerUsername:      streamer.Username,
		Code:                  "windah-charity-sekolah",
		Title:                 "24 Jam Marathon Charity Stream: Bangun Sekolah Pelosok",
		WelcomeMessage:        "Halo teman-teman penonton! Gunakan link resmi yang dibuat @windah_gaming ini untuk mengirim dukungan tip kreator maupun donasi amal 0% potongan.",
		DefaultMode:           domain.DonationHybridSplit,
		DefaultStreamerAmount: 50000,
		DefaultCharityAmount:  100000,
		CharitySessionID:      session.ID,
		IsActive:              true,
		CreatedAt:             now,
	}
	r.donationLinks[defaultLink.ID] = defaultLink

	secondFoundation := &domain.Foundation{
		ID:                "44444444-4444-4444-8444-555555555555",
		AdminUserID:       foundationAdmin.ID,
		Name:              "Yayasan Lentera Kesehatan Pelosok",
		PUBKemensosNumber: "PUB-KEMENSOS/409/2026",
		IsVerified:        true,
		XenditForUserID:   "xen_sub_foundation_ylkp_02",
		BankCode:          "MANDIRI",
		BankAccountNumber: "1240009876543",
		BankAccountHolder: "YAYASAN LENTERA KESEHATAN PELOSOK",
		CreatedAt:         now.Add(-48 * time.Hour),
	}
	r.foundations[secondFoundation.ID] = secondFoundation

	thirdFoundation := &domain.Foundation{
		ID:                "44444444-4444-4444-8444-666666666666",
		AdminUserID:       foundationAdmin.ID,
		Name:              "Yayasan Sabuk Hijau & Air Bersih Nusantara",
		PUBKemensosNumber: "PUB-KEMENSOS/518/2026",
		IsVerified:        true,
		XenditForUserID:   "xen_sub_foundation_yshab_03",
		BankCode:          "BNI",
		BankAccountNumber: "0889123456",
		BankAccountHolder: "YAYASAN SABUK HIJAU AIR BERSIH",
		CreatedAt:         now.Add(-72 * time.Hour),
	}
	r.foundations[thirdFoundation.ID] = thirdFoundation

	fourthFoundation := &domain.Foundation{
		ID:                "44444444-4444-4444-8444-777777777777",
		AdminUserID:       foundationAdmin.ID,
		Name:              "Yayasan Tanggap Bencana & Dapur Umum Warga",
		PUBKemensosNumber: "PUB-KEMENSOS/624/2026",
		IsVerified:        true,
		XenditForUserID:   "xen_sub_foundation_ytbdu_04",
		BankCode:          "BCA",
		BankAccountNumber: "5410998877",
		BankAccountHolder: "YAYASAN TANGGAP BENCANA WARGA",
		CreatedAt:         now.Add(-96 * time.Hour),
	}
	r.foundations[fourthFoundation.ID] = fourthFoundation

	r.transparencyPosts = []domain.TransparencyFeedPost{
		{
			ID:                "tp-post-001",
			FoundationID:      foundation.ID,
			FoundationName:    foundation.Name,
			FoundationHandle:  "pendidikan_nusantara",
			PUBKemensosNumber: foundation.PUBKemensosNumber,
			IsVerified:        true,
			StreamerUsername:  streamer.Username,
			CampaignTitle:     campaign.Title,
			SessionTitle:      session.SessionTitle,
			Category:          "DISBURSEMENT",
			Amount:            18500000,
			CollectedAmount:   31250000,
			TargetAmount:      50000000,
			BankInfo:          "BRI 012301002938301 a.n. YAYASAN PENDIDIKAN ANAK NUSANTARA",
			DisbursementRef:   "disb_xnd_ypan_20261110_01",
			Caption:           "Pencairan tahap pertama dana Charity Escrow dari sesi marathon @windah_gaming sebesar Rp 18.500.000 telah diterima utuh (potongan 0%) di rekening resmi yayasan untuk pengadaan atap baja ringan, 45 set meja-kursi belajar, dan 320 buku bacaan SD Negeri Inpres Maulafa.",
			AuditReplyNote:    "Diverifikasi otomatis oleh Dual-Ledger Engine: Mutasi DEBIT Rp 18.500.000 dari CHARITY_ESCROW cocok dengan bukti transfer Xendit Disbursement #disb_xnd_ypan_20261110_01.",
			Media: []domain.TransparencyMedia{
				{
					ID:           "media-001-img",
					MediaType:    "IMAGE",
					Title:        "Dokumentasi Pengiriman Material Atap & Meja Belajar SD Pelosok",
					Subtitle:     "Tim lapangan Yayasan Pendidikan Anak Nusantara menurunkan material renovasi kelas.",
					FileURL:      "/media/transparency/renovasi-kelas-tahap-1.svg",
					PreviewKind:  "SCHOOL_BUILD",
					DocReference: "FOTO-LAP-2026/11/01",
				},
				{
					ID:           "media-001-doc",
					MediaType:    "DOCUMENT",
					Title:        "Bukti Transfer Xendit Disbursement & Rekening Koran BRI Yayasan.pdf",
					Subtitle:     "Dokumen mutasi pencairan escrow Rp 18.500.000 (0% biaya komisi platform).",
					FileURL:      "/docs/audit/disb_xnd_ypan_20261110_01.pdf",
					FileSize:     "1,4 MB",
					DocReference: "XND-DISB/2026/8831",
					PreviewKind:  "TRANSFER_SLIP",
				},
				{
					ID:           "media-001-bast",
					MediaType:    "DOCUMENT",
					Title:        "Berita Acara Serah Terima (BAST) Material Sekolah.pdf",
					Subtitle:     "Ditandatangani Kepala Sekolah & Pengurus Yayasan berizin PUB Kemensos.",
					FileURL:      "/docs/audit/bast-material-sd-ntt.pdf",
					FileSize:     "2,1 MB",
					DocReference: "BAST-YPAN/XI/2026",
					PreviewKind:  "AUDIT_PDF",
				},
			},
			CreatedAt: now.Add(-2 * time.Hour),
		},
		{
			ID:                "tp-post-002",
			FoundationID:      secondFoundation.ID,
			FoundationName:    secondFoundation.Name,
			FoundationHandle:  "lentera_kesehatan",
			PUBKemensosNumber: secondFoundation.PUBKemensosNumber,
			IsVerified:        true,
			StreamerUsername:  streamerLuthfi.Username,
			CampaignTitle:     "Operasional Klinik Terapung & Gizi Anak Pesisir",
			SessionTitle:      "Mabar Amal Malam Minggu Bersama @luthfi_halimawan",
			Category:          "DISBURSEMENT",
			Amount:            15000000,
			CollectedAmount:   22500000,
			TargetAmount:      25000000,
			BankInfo:          "MANDIRI 1240009876543 a.n. YAYASAN LENTERA KESEHATAN PELOSOK",
			DisbursementRef:   "disb_xnd_ylkp_20261109_01",
			Caption:           "Laporan transparansi pencairan dana Rp 15.000.000 dari kolaborasi live stream @luthfi_halimawan kepada Yayasan Lentera Kesehatan Pelosok. Dana telah disalurkan untuk 250 paket nutrisi protein anak pesisir dan obat-obatan dasar posyandu pulau terluar.",
			AuditReplyNote:    "Tercatat di Buku Besar Imutabel PostgreSQL: Mutasi DEBIT Rp 15.000.000 dari CHARITY_ESCROW ke rekening Mandiri Yayasan (0% potongan platform).",
			Media: []domain.TransparencyMedia{
				{
					ID:           "media-002-img1",
					MediaType:    "IMAGE",
					Title:        "Posyandu & Penyaluran 250 Paket Gizi Anak Pesisir",
					Subtitle:     "Pemeriksaan kesehatan gratis dan pembagian paket nutrisi oleh tenaga medis yayasan.",
					FileURL:      "/media/transparency/klinik-gizi-pesisir.svg",
					PreviewKind:  "MEDICAL_AID",
					DocReference: "FOTO-MED-2026/11/09",
				},
				{
					ID:           "media-002-doc1",
					MediaType:    "DOCUMENT",
					Title:        "Laporan Audit Independen & Bukti Pencairan Mandiri.pdf",
					Subtitle:     "Lampiran mutasi rekening yayasan dan daftar penerima manfaat.",
					FileURL:      "/docs/audit/audit-lentera-kesehatan-2026.pdf",
					FileSize:     "2,6 MB",
					DocReference: "AUD-YLKP/2026/112",
					PreviewKind:  "TRANSFER_SLIP",
				},
			},
			CreatedAt: now.Add(-8 * time.Hour),
		},
		{
			ID:                "tp-post-003",
			FoundationID:      thirdFoundation.ID,
			FoundationName:    thirdFoundation.Name,
			PUBKemensosNumber: thirdFoundation.PUBKemensosNumber,
			FoundationHandle:  "sabuk_hijau_air",
			IsVerified:        true,
			StreamerUsername:  streamerMiawaug.Username,
			CampaignTitle:     "Pembangunan Sumur Bor & Filtrasi Air Bersih Desa Kering",
			SessionTitle:      "Charity Gaming Week Bersama @miawaug_charity",
			Category:          "FIELD_REPORT",
			Amount:            24800000,
			CollectedAmount:   38000000,
			TargetAmount:      40000000,
			BankInfo:          "BNI 0889123456 a.n. YAYASAN SABUK HIJAU AIR BERSIH",
			DisbursementRef:   "disb_xnd_yshab_20261108_04",
			Caption:           "Instalasi sumur bor kedalaman 80 meter dan panel pompa tenaga surya dari sesi galang dana @miawaug_charity senilai Rp 24.800.000 telah rampung dan kini mengalirkan air bersih untuk 140 kepala keluarga di Desa Karangmojo.",
			AuditReplyNote:    "Diverifikasi oleh Dual-Ledger Engine: Alokasi dana amal terpisah penuh via Xendit Split Rule #split_yshab_04.",
			Media: []domain.TransparencyMedia{
				{
					ID:           "media-003-img1",
					MediaType:    "IMAGE",
					Title:        "Instalasi Menara Toren & Pompa Air Tenaga Surya Desa",
					Subtitle:     "Uji alir air bersih bersama warga desa dan relawan Yayasan Sabuk Hijau.",
					FileURL:      "/media/transparency/sumur-bor-air-bersih.svg",
					PreviewKind:  "WATER_WELL",
					DocReference: "FOTO-AIR-2026/11/08",
				},
				{
					ID:           "media-003-doc1",
					MediaType:    "DOCUMENT",
					Title:        "Kontrak Pengeboran & Bukti Transfer BNI Yayasan.pdf",
					Subtitle:     "Rincian biaya pipa PVC tekanan tinggi, pompa submersible, dan panel surya.",
					FileURL:      "/docs/audit/bast-sumur-bor-gunungkidul.pdf",
					FileSize:     "3,1 MB",
					DocReference: "BAST-AIR/2026/304",
					PreviewKind:  "AUDIT_PDF",
				},
			},
			CreatedAt: now.Add(-18 * time.Hour),
		},
		{
			ID:                "tp-post-004",
			FoundationID:      fourthFoundation.ID,
			FoundationName:    fourthFoundation.Name,
			FoundationHandle:  "tanggap_bencana_warga",
			PUBKemensosNumber: fourthFoundation.PUBKemensosNumber,
			IsVerified:        true,
			StreamerUsername:  streamerDean.Username,
			CampaignTitle:     "Dapur Umum & Logistik Darurat Warga Terdampak Banjir",
			SessionTitle:      "Live Stream Peduli Banjir Bersama @dean_kt",
			Category:          "DISBURSEMENT",
			Amount:            19200000,
			CollectedAmount:   19200000,
			TargetAmount:      20000000,
			BankInfo:          "BCA 5410998877 a.n. YAYASAN TANGGAP BENCANA WARGA",
			DisbursementRef:   "disb_xnd_ytbdu_20261107_02",
			Caption:           "Dana sebesar Rp 19.200.000 dari penonton live stream @dean_kt telah dicairkan ke rekening BCA Yayasan Tanggap Bencana & Dapur Umum Warga untuk pengadaan 1.200 paket sembako siap saji, selimut, dan perlengkapan bayi.",
			AuditReplyNote:    "Diverifikasi Dual-Ledger: Pencairan COMPLETED 100% tanpa potongan biaya platform.",
			Media: []domain.TransparencyMedia{
				{
					ID:           "media-004-doc1",
					MediaType:    "DOCUMENT",
					Title:        "Rekapitulasi Belanja Logistik Dapur Umum & Mutasi BCA.pdf",
					Subtitle:     "Daftar 1.200 paket sembako dan tanda terima posko pengungsian.",
					FileURL:      "/docs/audit/logistik-banjir-deankt-2026.pdf",
					FileSize:     "1,9 MB",
					DocReference: "AUD-BENCANA/2026/089",
					PreviewKind:  "TRANSFER_SLIP",
				},
			},
			CreatedAt: now.Add(-30 * time.Hour),
		},
		{
			ID:                "tp-post-005",
			FoundationID:      foundation.ID,
			FoundationName:    foundation.Name,
			FoundationHandle:  "pendidikan_nusantara",
			PUBKemensosNumber: foundation.PUBKemensosNumber,
			IsVerified:        true,
			StreamerUsername:  streamer.Username,
			CampaignTitle:     campaign.Title,
			SessionTitle:      session.SessionTitle,
			Category:          "FIELD_REPORT",
			Amount:            12750000,
			CollectedAmount:   31250000,
			TargetAmount:      50000000,
			BankInfo:          "BRI 012301002938301 a.n. YAYASAN PENDIDIKAN ANAK NUSANTARA",
			DisbursementRef:   "disb_xnd_ypan_20261105_02",
			Caption:           "Distribusi 600 paket buku cerita sains, kamus bergambar, dan rak perpustakaan kayu senilai Rp 12.750.000 hasil patungan penonton live stream @windah_gaming. Seluruh kuitansi toko buku dan foto serah terima kepada siswa terlampir di bawah ini.",
			AuditReplyNote:    "Audit Kepatuhan Kemensos: 100% dana sesuai alokasi invoice Xendit Split Rule #split_rule_ypan_02 tanpa melalui rekening pribadi streamer.",
			Media: []domain.TransparencyMedia{
				{
					ID:           "media-005-img1",
					MediaType:    "IMAGE",
					Title:        "Serah Terima 600 Buku Bacaan & Rak Perpustakaan Kelas",
					Subtitle:     "Dokumentasi siswa membuka paket buku donasi penonton @windah_gaming.",
					FileURL:      "/media/transparency/distribusi-buku-perpustakaan.svg",
					PreviewKind:  "BOOK_HANDOVER",
					DocReference: "FOTO-LAP-2026/11/05",
				},
				{
					ID:           "media-005-doc1",
					MediaType:    "DOCUMENT",
					Title:        "Faktur Pembelian Buku & Rekapitulasi Kwitansi Toko.pdf",
					Subtitle:     "Rincian harga satuan 600 buku bacaan & biaya ekspedisi antar-pulau.",
					FileURL:      "/docs/audit/invoice-buku-perpustakaan-2026.pdf",
					FileSize:     "1,8 MB",
					DocReference: "INV-BUKU/2026/409",
					PreviewKind:  "AUDIT_PDF",
				},
			},
			CreatedAt: now.Add(-46 * time.Hour),
		},
	}
}

func (r *MemoryStoreRepository) GetUserByUsername(ctx context.Context, username string) (*domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, u := range r.users {
		if strings.EqualFold(u.Username, username) {
			cp := *u
			return &cp, nil
		}
	}
	return nil, errors.New("pengguna tidak ditemukan")
}

func (r *MemoryStoreRepository) GetUserByEmail(ctx context.Context, email string) (*domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, u := range r.users {
		if strings.EqualFold(u.Email, email) {
			cp := *u
			return &cp, nil
		}
	}
	return nil, errors.New("pengguna tidak ditemukan")
}

func (r *MemoryStoreRepository) GetUserByID(ctx context.Context, id string) (*domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if u, ok := r.users[id]; ok {
		cp := *u
		return &cp, nil
	}
	return nil, errors.New("pengguna tidak ditemukan")
}

func (r *MemoryStoreRepository) GetUserByStreamKey(ctx context.Context, streamKey string) (*domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, u := range r.users {
		if strings.EqualFold(u.OBSStreamKey, streamKey) {
			cp := *u
			return &cp, nil
		}
	}
	return nil, errors.New("stream key tidak ditemukan")
}

func (r *MemoryStoreRepository) CreateUser(ctx context.Context, u *domain.User) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, existing := range r.users {
		if strings.EqualFold(existing.Username, u.Username) {
			return errors.New("username sudah terdaftar")
		}
		if strings.EqualFold(existing.Email, u.Email) {
			return errors.New("email sudah terdaftar")
		}
	}
	if u.ID == "" {
		u.ID = newUUID()
	}
	if u.OBSStreamKey == "" {
		u.OBSStreamKey = newUUID()
	}
	if u.PersonalMilestoneTitle == "" {
		u.PersonalMilestoneTitle = "Target Dukungan Kreator"
	}
	if u.PersonalTargetAmount <= 0 {
		u.PersonalTargetAmount = 10000000
	}
	u.PasswordHash = domain.MustHashPassword(u.PasswordHash)
	now := time.Now().UTC()
	u.CreatedAt = now
	u.UpdatedAt = now
	cp := *u
	r.users[u.ID] = &cp
	return nil
}

func (r *MemoryStoreRepository) UpdateUserPassword(ctx context.Context, userID, passwordHash string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	u, ok := r.users[userID]
	if !ok {
		return errors.New("pengguna tidak ditemukan")
	}
	u.PasswordHash = domain.MustHashPassword(passwordHash)
	u.UpdatedAt = time.Now().UTC()
	return nil
}

func (r *MemoryStoreRepository) RotateUserStreamKey(ctx context.Context, userID string) (string, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	u, ok := r.users[userID]
	if !ok {
		return "", errors.New("pengguna tidak ditemukan")
	}
	u.OBSStreamKey = newUUID()
	u.UpdatedAt = time.Now().UTC()
	return u.OBSStreamKey, nil
}

func (r *MemoryStoreRepository) UpdateUserVerification(ctx context.Context, userID string, verified bool, xenditSubID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	u, ok := r.users[userID]
	if !ok {
		return errors.New("pengguna tidak ditemukan")
	}
	u.IsKYCVerified = verified
	if xenditSubID != "" {
		u.XenditForUserID = xenditSubID
	}
	u.UpdatedAt = time.Now().UTC()
	return nil
}

func (r *MemoryStoreRepository) UpdateStreamerMilestone(ctx context.Context, userID, title string, target int64) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	u, ok := r.users[userID]
	if !ok {
		return errors.New("streamer tidak ditemukan")
	}
	u.PersonalMilestoneTitle = title
	u.PersonalTargetAmount = target
	u.UpdatedAt = time.Now().UTC()
	return nil
}

func (r *MemoryStoreRepository) ListUsers(ctx context.Context) ([]domain.User, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var list []domain.User
	for _, u := range r.users {
		list = append(list, *u)
	}
	sort.Slice(list, func(i, j int) bool { return list[i].Username < list[j].Username })
	return list, nil
}

func (r *MemoryStoreRepository) CreateFoundation(ctx context.Context, f *domain.Foundation) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if f.ID == "" {
		f.ID = newUUID()
	}
	f.CreatedAt = time.Now().UTC()
	cp := *f
	r.foundations[f.ID] = &cp
	return nil
}

func (r *MemoryStoreRepository) GetFoundationByID(ctx context.Context, id string) (*domain.Foundation, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if f, ok := r.foundations[id]; ok {
		cp := *f
		return &cp, nil
	}
	return nil, errors.New("yayasan tidak ditemukan")
}

func (r *MemoryStoreRepository) ListFoundations(ctx context.Context) ([]domain.Foundation, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.Foundation
	for _, f := range r.foundations {
		res = append(res, *f)
	}
	sort.Slice(res, func(i, j int) bool { return res[i].CreatedAt.After(res[j].CreatedAt) })
	return res, nil
}

func (r *MemoryStoreRepository) VerifyFoundation(ctx context.Context, foundationID string, verified bool, xenditSubID string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	f, ok := r.foundations[foundationID]
	if !ok {
		return errors.New("yayasan tidak ditemukan")
	}
	f.IsVerified = verified
	if xenditSubID != "" {
		f.XenditForUserID = xenditSubID
	}
	return nil
}

func (r *MemoryStoreRepository) CreateCampaign(ctx context.Context, c *domain.CharityCampaign) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	f, ok := r.foundations[c.FoundationID]
	if !ok {
		return errors.New("yayasan tidak ditemukan")
	}
	if !f.IsVerified {
		return errors.New("yayasan belum terverifikasi PUB Kemensos")
	}
	if c.ID == "" {
		c.ID = newUUID()
	}
	c.FoundationName = f.Name
	c.PUBNumber = f.PUBKemensosNumber
	if c.Status == "" {
		c.Status = domain.CampaignActive
	}
	c.CreatedAt = time.Now().UTC()
	cp := *c
	r.campaigns[c.ID] = &cp
	return nil
}

func (r *MemoryStoreRepository) GetCampaignByID(ctx context.Context, id string) (*domain.CharityCampaign, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if c, ok := r.campaigns[id]; ok {
		cp := *c
		if f, fok := r.foundations[cp.FoundationID]; fok {
			cp.FoundationName = f.Name
			cp.PUBNumber = f.PUBKemensosNumber
		}
		return &cp, nil
	}
	return nil, errors.New("kampanye amal tidak ditemukan")
}

func (r *MemoryStoreRepository) ListCampaigns(ctx context.Context) ([]domain.CharityCampaign, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.CharityCampaign
	for _, c := range r.campaigns {
		cp := *c
		if f, ok := r.foundations[cp.FoundationID]; ok {
			cp.FoundationName = f.Name
			cp.PUBNumber = f.PUBKemensosNumber
		}
		res = append(res, cp)
	}
	sort.Slice(res, func(i, j int) bool { return res[i].CreatedAt.After(res[j].CreatedAt) })
	return res, nil
}

func (r *MemoryStoreRepository) CreateCharitySession(ctx context.Context, s *domain.StreamerCharitySession) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	c, ok := r.campaigns[s.CampaignID]
	if !ok {
		return errors.New("kampanye induk tidak ditemukan")
	}
	u, uok := r.users[s.StreamerID]
	if !uok {
		return errors.New("streamer tidak ditemukan")
	}
	if s.IsActive {
		for _, existing := range r.sessions {
			if existing.StreamerID == s.StreamerID {
				existing.IsActive = false
			}
		}
	}
	if s.ID == "" {
		s.ID = newUUID()
	}
	s.StreamerUsername = u.Username
	campCopy := *c
	s.Campaign = &campCopy
	s.CreatedAt = time.Now().UTC()
	cp := *s
	r.sessions[s.ID] = &cp
	return nil
}

func (r *MemoryStoreRepository) GetCharitySessionByID(ctx context.Context, id string) (*domain.StreamerCharitySession, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	s, ok := r.sessions[id]
	if !ok {
		return nil, errors.New("sesi sub-kampanye amal tidak ditemukan")
	}
	cp := *s
	if c, cok := r.campaigns[cp.CampaignID]; cok {
		campCopy := *c
		if f, fok := r.foundations[campCopy.FoundationID]; fok {
			campCopy.FoundationName = f.Name
			campCopy.PUBNumber = f.PUBKemensosNumber
		}
		cp.Campaign = &campCopy
	}
	return &cp, nil
}

func (r *MemoryStoreRepository) GetActiveSessionByStreamer(ctx context.Context, streamerID string) (*domain.StreamerCharitySession, error) {
	r.mu.Lock()
	var foundID string
	for _, s := range r.sessions {
		if s.StreamerID == streamerID && s.IsActive {
			foundID = s.ID
			break
		}
	}
	r.mu.Unlock()
	if foundID == "" {
		return nil, errors.New("tidak ada sesi amal aktif")
	}
	return r.GetCharitySessionByID(ctx, foundID)
}

func (r *MemoryStoreRepository) ListSessionsByStreamer(ctx context.Context, streamerID string) ([]domain.StreamerCharitySession, error) {
	r.mu.Lock()
	var ids []string
	for _, s := range r.sessions {
		if s.StreamerID == streamerID {
			ids = append(ids, s.ID)
		}
	}
	r.mu.Unlock()
	var res []domain.StreamerCharitySession
	for _, id := range ids {
		s, err := r.GetCharitySessionByID(ctx, id)
		if err == nil {
			res = append(res, *s)
		}
	}
	sort.Slice(res, func(i, j int) bool { return res[i].CreatedAt.After(res[j].CreatedAt) })
	return res, nil
}

func (r *MemoryStoreRepository) EnsureWallet(ctx context.Context, ownerID string, walletType domain.WalletType) (*domain.Wallet, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	for _, w := range r.wallets {
		if w.OwnerID == ownerID && w.WalletType == walletType {
			cp := *w
			return &cp, nil
		}
	}
	w := &domain.Wallet{
		ID:         newUUID(),
		OwnerID:    ownerID,
		WalletType: walletType,
		Balance:    0,
		UpdatedAt:  time.Now().UTC(),
	}
	r.wallets[w.ID] = w
	cp := *w
	return &cp, nil
}

func (r *MemoryStoreRepository) GetWalletByOwner(ctx context.Context, ownerID string, walletType domain.WalletType) (*domain.Wallet, error) {
	return r.EnsureWallet(ctx, ownerID, walletType)
}

func (r *MemoryStoreRepository) ListWallets(ctx context.Context) ([]domain.Wallet, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.Wallet
	for _, w := range r.wallets {
		res = append(res, *w)
	}
	sort.Slice(res, func(i, j int) bool { return string(res[i].WalletType) < string(res[j].WalletType) })
	return res, nil
}

func (r *MemoryStoreRepository) ListLedgerEntries(ctx context.Context, walletID string) ([]domain.LedgerEntry, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.LedgerEntry
	for i := len(r.ledger) - 1; i >= 0; i-- {
		entry := r.ledger[i]
		if walletID == "" || entry.WalletID == walletID {
			res = append(res, entry)
		}
	}
	return res, nil
}

func (r *MemoryStoreRepository) CreatePendingTransaction(ctx context.Context, txData *domain.Transaction, allocations []domain.TransactionAllocation) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	if txData.ID == "" {
		txData.ID = newUUID()
	}
	txData.CreatedAt = time.Now().UTC()
	for i := range allocations {
		if allocations[i].ID == "" {
			allocations[i].ID = newUUID()
		}
		allocations[i].TransactionID = txData.ID
		if allocations[i].AllocationTarget == domain.TargetStreamer {
			txData.StreamerGross = allocations[i].GrossAmount
		} else if allocations[i].AllocationTarget == domain.TargetCharity {
			txData.CharityGross = allocations[i].GrossAmount
		}
	}
	txData.Allocations = append([]domain.TransactionAllocation(nil), allocations...)
	if u, ok := r.users[txData.StreamerID]; ok {
		txData.StreamerUsername = u.Username
	}
	cp := *txData
	r.txs[txData.ExternalID] = &cp
	return nil
}

func (r *MemoryStoreRepository) GetTransactionByExternalID(ctx context.Context, externalID string) (*domain.Transaction, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	tx, ok := r.txs[externalID]
	if !ok {
		return nil, errors.New("transaksi tidak ditemukan")
	}
	cp := *tx
	cp.Allocations = append([]domain.TransactionAllocation(nil), tx.Allocations...)
	return &cp, nil
}

func (r *MemoryStoreRepository) ListTransactionsByStreamer(ctx context.Context, streamerID string) ([]domain.Transaction, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.Transaction
	for _, tx := range r.txs {
		if tx.StreamerID == streamerID {
			cp := *tx
			cp.Allocations = append([]domain.TransactionAllocation(nil), tx.Allocations...)
			res = append(res, cp)
		}
	}
	sort.Slice(res, func(i, j int) bool { return res[i].CreatedAt.After(res[j].CreatedAt) })
	return res, nil
}

func (r *MemoryStoreRepository) ListTransactionsByDonorEmail(ctx context.Context, email string) ([]domain.Transaction, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.Transaction
	for _, tx := range r.txs {
		if strings.EqualFold(tx.DonorEmail, email) {
			cp := *tx
			cp.Allocations = append([]domain.TransactionAllocation(nil), tx.Allocations...)
			res = append(res, cp)
		}
	}
	sort.Slice(res, func(i, j int) bool { return res[i].CreatedAt.After(res[j].CreatedAt) })
	return res, nil
}

// ProcessPaidWebhook executes an exclusive lock to prevent double-crediting on duplicate Xendit webhooks.
func (r *MemoryStoreRepository) ProcessPaidWebhook(ctx context.Context, externalID string) (*domain.Transaction, *domain.StreamerCharitySession, *domain.User, bool, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	tx, ok := r.txs[externalID]
	if !ok {
		return nil, nil, nil, false, errors.New("transaksi dengan external_id tersebut tidak ditemukan")
	}

	if tx.Status == domain.TxStatusPaid {
		cp := *tx
		return &cp, nil, nil, true, nil
	}

	now := time.Now().UTC()
	var charityGross, streamerGross int64
	for _, a := range tx.Allocations {
		if a.AllocationTarget == domain.TargetCharity {
			charityGross = a.GrossAmount
		}
		if a.AllocationTarget == domain.TargetStreamer {
			streamerGross = a.GrossAmount
		}
		if a.NetAmount <= 0 {
			continue
		}
		wallet, wok := r.wallets[a.TargetWalletID]
		if !wok {
			return nil, nil, nil, false, errors.New("target dompet alokasi tidak ditemukan")
		}
		before := wallet.Balance
		after := before + a.NetAmount
		wallet.Balance = after
		wallet.UpdatedAt = now

		r.ledger = append(r.ledger, domain.LedgerEntry{
			ID:            newUUID(),
			WalletID:      wallet.ID,
			WalletType:    wallet.WalletType,
			TransactionID: tx.ID,
			EntryType:     domain.LedgerCredit,
			Amount:        a.NetAmount,
			BalanceBefore: before,
			BalanceAfter:  after,
			Description:   fmt.Sprintf("Alokasi %s dari transaksi %s (%s)", a.AllocationTarget, tx.ExternalID, tx.DonorName),
			CreatedAt:     now,
		})
	}

	var streamerCopy *domain.User
	if u, uok := r.users[tx.StreamerID]; uok {
		if streamerGross > 0 {
			u.PersonalCollectedAmount += streamerGross
			u.UpdatedAt = now
		}
		cp := *u
		streamerCopy = &cp
	}

	var sessionCopy *domain.StreamerCharitySession
	if tx.CharitySessionID != "" {
		if sess, sok := r.sessions[tx.CharitySessionID]; sok {
			if charityGross > 0 {
				sess.SessionCollectedAmount += charityGross
				if camp, cok := r.campaigns[sess.CampaignID]; cok {
					camp.CollectedAmount += charityGross
					campCopy := *camp
					sess.Campaign = &campCopy
				}
			}
			cp := *sess
			sessionCopy = &cp
		}
	}

	tx.Status = domain.TxStatusPaid
	tx.PaidAt = &now
	txCopy := *tx
	txCopy.Allocations = append([]domain.TransactionAllocation(nil), tx.Allocations...)

	return &txCopy, sessionCopy, streamerCopy, false, nil
}

func (r *MemoryStoreRepository) GetDualLeaderboards(ctx context.Context, streamerID string) ([]domain.LeaderboardEntry, []domain.LeaderboardEntry, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	personalMap := make(map[string]*domain.LeaderboardEntry)
	charityMap := make(map[string]*domain.LeaderboardEntry)

	for _, tx := range r.txs {
		if tx.StreamerID != streamerID || tx.Status != domain.TxStatusPaid {
			continue
		}
		for _, a := range tx.Allocations {
			if a.GrossAmount <= 0 {
				continue
			}
			if a.AllocationTarget == domain.TargetStreamer {
				entry, ok := personalMap[tx.DonorName]
				if !ok {
					entry = &domain.LeaderboardEntry{DonorName: tx.DonorName}
					personalMap[tx.DonorName] = entry
				}
				entry.TotalAmount += a.GrossAmount
				entry.TxCount++
			} else if a.AllocationTarget == domain.TargetCharity {
				entry, ok := charityMap[tx.DonorName]
				if !ok {
					entry = &domain.LeaderboardEntry{DonorName: tx.DonorName}
					charityMap[tx.DonorName] = entry
				}
				entry.TotalAmount += a.GrossAmount
				entry.TxCount++
			}
		}
	}

	toSorted := func(m map[string]*domain.LeaderboardEntry) []domain.LeaderboardEntry {
		var list []domain.LeaderboardEntry
		for _, v := range m {
			list = append(list, *v)
		}
		sort.Slice(list, func(i, j int) bool {
			if list[i].TotalAmount == list[j].TotalAmount {
				return list[i].DonorName < list[j].DonorName
			}
			return list[i].TotalAmount > list[j].TotalAmount
		})
		if len(list) > 10 {
			list = list[:10]
		}
		return list
	}

	return toSorted(personalMap), toSorted(charityMap), nil
}

func (r *MemoryStoreRepository) CreatePayout(ctx context.Context, p *domain.Payout) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	w, ok := r.wallets[p.WalletID]
	if !ok {
		return errors.New("dompet sumber tidak ditemukan")
	}
	if w.Balance < p.Amount {
		return errors.New("saldo dompet tidak mencukupi untuk penarikan")
	}

	now := time.Now().UTC()
	before := w.Balance
	after := before - p.Amount
	w.Balance = after
	w.UpdatedAt = now

	if p.ID == "" {
		p.ID = newUUID()
	}
	if p.Status == "" {
		p.Status = "COMPLETED"
	}
	p.CompletedAt = &now
	p.CreatedAt = now
	r.payouts = append(r.payouts, *p)

	r.ledger = append(r.ledger, domain.LedgerEntry{
		ID:            newUUID(),
		WalletID:      w.ID,
		WalletType:    w.WalletType,
		EntryType:     domain.LedgerDebit,
		Amount:        p.Amount,
		BalanceBefore: before,
		BalanceAfter:  after,
		Description:   fmt.Sprintf("Pencairan %s ke %s (%s a.n. %s)", p.PayoutType, p.BankCode, p.BankAccountNumber, p.BankAccountHolder),
		CreatedAt:     now,
	})
	return nil
}

func (r *MemoryStoreRepository) ListPayouts(ctx context.Context, ownerID string) ([]domain.Payout, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	var res []domain.Payout
	for i := len(r.payouts) - 1; i >= 0; i-- {
		p := r.payouts[i]
		if ownerID == "" || p.OwnerID == ownerID {
			res = append(res, p)
		}
	}
	return res, nil
}

func (r *MemoryStoreRepository) CreateDonationLink(ctx context.Context, link *domain.DonationLink) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	code := strings.ToLower(strings.TrimSpace(link.Code))
	if code == "" {
		return errors.New("kode link checkout donasi tidak boleh kosong")
	}
	for _, existing := range r.donationLinks {
		if strings.EqualFold(existing.Code, code) {
			return errors.New("kode link checkout sudah digunakan")
		}
	}
	u, ok := r.users[link.StreamerID]
	if !ok {
		return errors.New("streamer pemilik link tidak ditemukan")
	}
	if link.ID == "" {
		link.ID = newUUID()
	}
	link.Code = code
	link.StreamerUsername = u.Username
	if link.DefaultMode == "" {
		link.DefaultMode = domain.DonationHybridSplit
	}
	if link.DefaultStreamerAmount <= 0 {
		link.DefaultStreamerAmount = 25000
	}
	if link.DefaultCharityAmount <= 0 {
		link.DefaultCharityAmount = 50000
	}
	link.CreatedAt = time.Now().UTC()

	cp := *link
	r.donationLinks[cp.ID] = &cp
	return nil
}

func (r *MemoryStoreRepository) GetDonationLinkByCode(ctx context.Context, code string) (*domain.DonationLink, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	target := strings.ToLower(strings.TrimSpace(code))
	for _, link := range r.donationLinks {
		if strings.EqualFold(link.Code, target) {
			cp := *link
			if u, ok := r.users[cp.StreamerID]; ok {
				cp.StreamerUsername = u.Username
			}
			return &cp, nil
		}
	}
	return nil, errors.New("link checkout donasi tidak ditemukan")
}

func (r *MemoryStoreRepository) ListDonationLinksByStreamer(ctx context.Context, streamerID string) ([]domain.DonationLink, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	var res []domain.DonationLink
	for _, link := range r.donationLinks {
		if streamerID == "" || link.StreamerID == streamerID {
			cp := *link
			if u, ok := r.users[cp.StreamerID]; ok {
				cp.StreamerUsername = u.Username
			}
			res = append(res, cp)
		}
	}
	sort.Slice(res, func(i, j int) bool {
		return res[i].CreatedAt.After(res[j].CreatedAt)
	})
	return res, nil
}

func (r *MemoryStoreRepository) ToggleDonationLink(ctx context.Context, linkID string, streamerID string, isActive bool) (*domain.DonationLink, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	link, ok := r.donationLinks[linkID]
	if !ok {
		return nil, errors.New("link checkout donasi tidak ditemukan")
	}
	if streamerID != "" && link.StreamerID != streamerID {
		return nil, errors.New("anda tidak memiliki akses ke link donasi ini")
	}
	link.IsActive = isActive
	cp := *link
	return &cp, nil
}

func (r *MemoryStoreRepository) ListTransparencyPosts(ctx context.Context, streamerUsername string) ([]domain.TransparencyFeedPost, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	var res []domain.TransparencyFeedPost
	for _, post := range r.transparencyPosts {
		if streamerUsername == "" || strings.EqualFold(post.StreamerUsername, streamerUsername) {
			cp := post
			cp.Media = append([]domain.TransparencyMedia(nil), post.Media...)
			res = append(res, cp)
		}
	}
	sort.Slice(res, func(i, j int) bool {
		return res[i].CreatedAt.After(res[j].CreatedAt)
	})
	return res, nil
}

func (r *MemoryStoreRepository) CreateTransparencyPost(ctx context.Context, post *domain.TransparencyFeedPost) error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if post.ID == "" {
		post.ID = newUUID()
	}
	if post.CreatedAt.IsZero() {
		post.CreatedAt = time.Now().UTC()
	}
	for i := range post.Media {
		if post.Media[i].ID == "" {
			post.Media[i].ID = newUUID()
		}
	}
	cp := *post
	cp.Media = append([]domain.TransparencyMedia(nil), post.Media...)
	r.transparencyPosts = append([]domain.TransparencyFeedPost{cp}, r.transparencyPosts...)
	return nil
}
