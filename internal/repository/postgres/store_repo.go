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
	mu          sync.Mutex
	users       map[string]*domain.User
	foundations map[string]*domain.Foundation
	campaigns   map[string]*domain.CharityCampaign
	sessions    map[string]*domain.StreamerCharitySession
	wallets     map[string]*domain.Wallet
	txs         map[string]*domain.Transaction
	ledger      []domain.LedgerEntry
	payouts     []domain.Payout
}

func NewMemoryStoreRepository() *MemoryStoreRepository {
	r := &MemoryStoreRepository{
		users:       make(map[string]*domain.User),
		foundations: make(map[string]*domain.Foundation),
		campaigns:   make(map[string]*domain.CharityCampaign),
		sessions:    make(map[string]*domain.StreamerCharitySession),
		wallets:     make(map[string]*domain.Wallet),
		txs:         make(map[string]*domain.Transaction),
		ledger:      []domain.LedgerEntry{},
		payouts:     []domain.Payout{},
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
		PasswordHash:            "admin123",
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
		PasswordHash:            "yayasan123",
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
		PasswordHash:            "streamer123",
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
	now := time.Now().UTC()
	u.CreatedAt = now
	u.UpdatedAt = now
	cp := *u
	r.users[u.ID] = &cp
	return nil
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
