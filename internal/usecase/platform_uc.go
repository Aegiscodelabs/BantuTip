package usecase

import (
	"context"
	"errors"
	"strings"
	"time"

	"saas-charity-stream/internal/domain"
	"saas-charity-stream/pkg/xenditclient"
)

type PlatformUsecase struct {
	repo         domain.Repository
	xenditClient *xenditclient.Client
	broadcaster  OverlayBroadcaster
}

func NewPlatformUsecase(repo domain.Repository, xc *xenditclient.Client, broadcaster OverlayBroadcaster) *PlatformUsecase {
	return &PlatformUsecase{
		repo:         repo,
		xenditClient: xc,
		broadcaster:  broadcaster,
	}
}

func (uc *PlatformUsecase) GetStreamerPublicProfile(ctx context.Context, username string) (map[string]any, error) {
	u, err := uc.repo.GetUserByUsername(ctx, username)
	if err != nil {
		return nil, err
	}
	activeSession, _ := uc.repo.GetActiveSessionByStreamer(ctx, u.ID)
	personalLB, charityLB, _ := uc.repo.GetDualLeaderboards(ctx, u.ID)
	txs, _ := uc.repo.ListTransactionsByStreamer(ctx, u.ID)
	streamerWallet, _ := uc.repo.EnsureWallet(ctx, u.ID, domain.WalletStreamerPersonal)

	var paidTxs []domain.Transaction
	for _, t := range txs {
		if t.Status == domain.TxStatusPaid {
			paidTxs = append(paidTxs, t)
		}
	}

	return map[string]any{
		"streamer":             u,
		"active_session":       activeSession,
		"personal_wallet":      streamerWallet,
		"personal_leaderboard": personalLB,
		"charity_leaderboard":  charityLB,
		"recent_transactions":  paidTxs,
	}, nil
}

func (uc *PlatformUsecase) GetOverlayState(ctx context.Context, streamKey string) (*domain.OverlayInitialState, error) {
	u, err := uc.repo.GetUserByStreamKey(ctx, streamKey)
	if err != nil {
		return nil, err
	}
	activeSession, _ := uc.repo.GetActiveSessionByStreamer(ctx, u.ID)
	personalLB, charityLB, _ := uc.repo.GetDualLeaderboards(ctx, u.ID)
	if personalLB == nil {
		personalLB = []domain.LeaderboardEntry{}
	}
	if charityLB == nil {
		charityLB = []domain.LeaderboardEntry{}
	}
	return &domain.OverlayInitialState{
		Streamer:            *u,
		ActiveSession:       activeSession,
		PersonalLeaderboard: personalLB,
		CharityLeaderboard:  charityLB,
	}, nil
}

func (uc *PlatformUsecase) TriggerTestAlert(ctx context.Context, streamKey string, category domain.DonationType, donorName, message string, tipAmount, charityAmount int64) (*domain.OverlayEvent, error) {
	u, err := uc.repo.GetUserByStreamKey(ctx, streamKey)
	if err != nil {
		return nil, err
	}
	activeSession, _ := uc.repo.GetActiveSessionByStreamer(ctx, u.ID)

	if donorName == "" {
		donorName = "Penonton Simulasi OBS"
	}
	if message == "" {
		message = "Simulasi pengujian antrean Alert Box & Dual Milestone Bar OBS."
	}
	if tipAmount == 0 && charityAmount == 0 {
		switch category {
		case domain.DonationPersonalOnly:
			tipAmount = 50000
		case domain.DonationCharityOnly:
			charityAmount = 100000
		default:
			category = domain.DonationHybridSplit
			tipAmount = 50000
			charityAmount = 100000
		}
	}

	milestone := domain.OverlayMilestoneUpdate{
		PersonalTitle:         u.PersonalMilestoneTitle,
		CurrentPersonalAmount: u.PersonalCollectedAmount,
		TargetPersonalAmount:  u.PersonalTargetAmount,
	}
	if activeSession != nil {
		milestone.CharitySessionID = activeSession.ID
		milestone.CurrentCharityCollected = activeSession.SessionCollectedAmount
		milestone.TargetCharityAmount = activeSession.SessionTargetAmount
	}

	ev := domain.OverlayEvent{
		EventType: "NEW_DONATION_ALERT",
		Timestamp: time.Now().UTC().Format(time.RFC3339),
		Payload: domain.OverlayEventPayload{
			TransactionID:    "sim-" + time.Now().UTC().Format("150405.000"),
			DonationCategory: category,
			DonorName:        donorName,
			Message:          message,
			Amounts: domain.OverlayAmounts{
				StreamerTip:     tipAmount,
				CharityDonation: charityAmount,
				TotalDisplay:    tipAmount + charityAmount,
			},
			VisualConfig:    BuildVisualConfig(category),
			MilestoneUpdate: milestone,
		},
	}

	if uc.broadcaster != nil {
		go uc.broadcaster.BroadcastToStreamer(streamKey, ev)
	}
	return &ev, nil
}

func (uc *PlatformUsecase) RegisterFoundation(ctx context.Context, f *domain.Foundation) error {
	if strings.TrimSpace(f.Name) == "" || strings.TrimSpace(f.PUBKemensosNumber) == "" {
		return errors.New("nama yayasan dan nomor izin PUB Kemensos wajib diisi")
	}
	if strings.TrimSpace(f.BankCode) == "" || strings.TrimSpace(f.BankAccountNumber) == "" || strings.TrimSpace(f.BankAccountHolder) == "" {
		return errors.New("informasi rekening bank resmi yayasan wajib diisi")
	}
	if f.AdminUserID == "" {
		f.AdminUserID = "22222222-2222-4222-8222-222222222222"
	}
	if err := uc.repo.CreateFoundation(ctx, f); err != nil {
		return err
	}
	_, _ = uc.repo.EnsureWallet(ctx, f.ID, domain.WalletCharityEscrow)
	return nil
}

func (uc *PlatformUsecase) VerifyFoundation(ctx context.Context, foundationID string, verified bool) (*domain.Foundation, error) {
	f, err := uc.repo.GetFoundationByID(ctx, foundationID)
	if err != nil {
		return nil, err
	}
	subID := f.XenditForUserID
	if verified && subID == "" {
		subID = uc.xenditClient.CreateOwnedSubAccount(f.Name, "foundation")
	}
	if err := uc.repo.VerifyFoundation(ctx, foundationID, verified, subID); err != nil {
		return nil, err
	}
	_, _ = uc.repo.EnsureWallet(ctx, foundationID, domain.WalletCharityEscrow)
	return uc.repo.GetFoundationByID(ctx, foundationID)
}

func (uc *PlatformUsecase) VerifyStreamerKYC(ctx context.Context, userID string, verified bool) (*domain.User, error) {
	u, err := uc.repo.GetUserByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	subID := u.XenditForUserID
	if verified && subID == "" {
		subID = uc.xenditClient.CreateOwnedSubAccount(u.Username, "streamer")
	}
	if err := uc.repo.UpdateUserVerification(ctx, userID, verified, subID); err != nil {
		return nil, err
	}
	_, _ = uc.repo.EnsureWallet(ctx, userID, domain.WalletStreamerPersonal)
	return uc.repo.GetUserByID(ctx, userID)
}

func (uc *PlatformUsecase) CreateCampaign(ctx context.Context, c *domain.CharityCampaign) error {
	if strings.TrimSpace(c.Title) == "" || c.TargetAmount <= 0 || strings.TrimSpace(c.FoundationID) == "" {
		return errors.New("judul kampanye, yayasan penyelenggara, dan target nominal wajib valid")
	}
	if strings.TrimSpace(c.Slug) == "" {
		slug := strings.ToLower(strings.TrimSpace(c.Title))
		slug = strings.ReplaceAll(slug, " ", "-")
		c.Slug = slug + "-" + time.Now().UTC().Format("150405")
	}
	if c.EndDate.IsZero() {
		c.EndDate = time.Now().UTC().AddDate(0, 2, 0)
	}
	return uc.repo.CreateCampaign(ctx, c)
}

func (uc *PlatformUsecase) CreateStreamerSession(ctx context.Context, s *domain.StreamerCharitySession) error {
	if strings.TrimSpace(s.StreamerID) == "" || strings.TrimSpace(s.CampaignID) == "" || strings.TrimSpace(s.SessionTitle) == "" || s.SessionTargetAmount <= 0 {
		return errors.New("streamer_id, campaign_id, judul sesi, dan target sesi amal wajib diisi")
	}
	s.IsActive = true
	return uc.repo.CreateCharitySession(ctx, s)
}

func (uc *PlatformUsecase) CreatePayout(ctx context.Context, p *domain.Payout) (*domain.Payout, error) {
	if p.Amount <= 0 {
		return nil, errors.New("nominal pencairan harus lebih besar dari Rp 0")
	}
	if strings.TrimSpace(p.BankCode) == "" || strings.TrimSpace(p.BankAccountNumber) == "" || strings.TrimSpace(p.BankAccountHolder) == "" {
		return nil, errors.New("data bank tujuan pencairan wajib lengkap")
	}

	var walletType domain.WalletType
	if p.PayoutType == domain.PayoutCharityDisbursement {
		walletType = domain.WalletCharityEscrow
	} else {
		p.PayoutType = domain.PayoutStreamerWithdrawal
		walletType = domain.WalletStreamerPersonal
	}

	wallet, err := uc.repo.GetWalletByOwner(ctx, p.OwnerID, walletType)
	if err != nil {
		return nil, errors.New("dompet sumber pencairan tidak ditemukan")
	}
	p.WalletID = wallet.ID

	disbID, err := uc.xenditClient.CreateDisbursement(wallet.ID, p.BankCode, p.BankAccountNumber, p.BankAccountHolder, p.Amount)
	if err != nil {
		return nil, err
	}
	p.XenditDisbursementID = disbID
	p.Status = "COMPLETED"

	if err := uc.repo.CreatePayout(ctx, p); err != nil {
		return nil, err
	}
	return p, nil
}

func (uc *PlatformUsecase) GetStreamerTaxRecap(ctx context.Context, username string) (*domain.TaxRecapReport, error) {
	u, err := uc.repo.GetUserByUsername(ctx, username)
	if err != nil {
		return nil, err
	}
	txs, err := uc.repo.ListTransactionsByStreamer(ctx, u.ID)
	if err != nil {
		return nil, err
	}

	report := &domain.TaxRecapReport{
		StreamerID:       u.ID,
		StreamerUsername: u.Username,
		Period:           time.Now().UTC().Format("2006"),
		TaxComplianceNote: "Alokasi donasi amal (Charity Allocation) dipisahkan langsung ke Sub-Account Escrow Yayasan melalui Xendit Split Rule dan bukan merupakan penghasilan objek PPh pribadi kreator.",
		Transactions:     []domain.Transaction{},
	}

	for _, tx := range txs {
		if tx.Status != domain.TxStatusPaid {
			continue
		}
		var hasPersonal bool
		for _, a := range tx.Allocations {
			if a.AllocationTarget == domain.TargetStreamer && a.GrossAmount > 0 {
				hasPersonal = true
				report.TotalPersonalGross += a.GrossAmount
				platFee := int64(float64(a.GrossAmount)*PlatformCommissionRate + 0.5)
				report.TotalPlatformFee += platFee
				if a.FeeDeducted > platFee {
					report.TotalPGFeeDeducted += a.FeeDeducted - platFee
				}
				report.TotalTaxableNetIncome += a.NetAmount
			} else if a.AllocationTarget == domain.TargetCharity && a.GrossAmount > 0 {
				report.ExcludedCharityTotal += a.GrossAmount
			}
		}
		if hasPersonal {
			report.Transactions = append(report.Transactions, tx)
		}
	}

	return report, nil
}

func (uc *PlatformUsecase) GetPublicTransparencyReport(ctx context.Context, username string) (*domain.TransparencyReport, error) {
	cleaned := strings.TrimSpace(username)
	var primaryUser domain.User
	if cleaned != "" && !strings.EqualFold(cleaned, "all") && !strings.EqualFold(cleaned, "global") {
		u, err := uc.repo.GetUserByUsername(ctx, cleaned)
		if err != nil {
			return nil, err
		}
		primaryUser = *u
	} else {
		primaryUser = domain.User{
			Username: "all",
			Role:     domain.RoleStreamer,
		}
	}

	allUsers, _ := uc.repo.ListUsers(ctx)
	var sessions []domain.StreamerCharitySession
	var charityTxs []domain.Transaction
	var totalCharityNet int64
	foundationIDs := make(map[string]bool)

	for _, usr := range allUsers {
		if usr.Role != domain.RoleStreamer {
			continue
		}
		usrSessions, _ := uc.repo.ListSessionsByStreamer(ctx, usr.ID)
		for _, s := range usrSessions {
			if s.Campaign != nil {
				foundationIDs[s.Campaign.FoundationID] = true
			}
			sessions = append(sessions, s)
		}

		usrTxs, _ := uc.repo.ListTransactionsByStreamer(ctx, usr.ID)
		for _, tx := range usrTxs {
			if tx.Status != domain.TxStatusPaid {
				continue
			}
			for _, a := range tx.Allocations {
				if a.AllocationTarget == domain.TargetCharity && a.GrossAmount > 0 {
					totalCharityNet += a.NetAmount
					charityTxs = append(charityTxs, tx)
					break
				}
			}
		}
	}

	foundationsList, _ := uc.repo.ListFoundations(ctx)
	if foundationsList == nil {
		foundationsList = []domain.Foundation{}
	}
	for _, f := range foundationsList {
		foundationIDs[f.ID] = true
	}

	var allDisbursements []domain.Payout
	var disbursedSum int64
	var pendingEscrowSum int64
	var allLedger []domain.LedgerEntry

	for fID := range foundationIDs {
		w, err := uc.repo.EnsureWallet(ctx, fID, domain.WalletCharityEscrow)
		if err == nil {
			pendingEscrowSum += w.Balance
			entries, _ := uc.repo.ListLedgerEntries(ctx, w.ID)
			allLedger = append(allLedger, entries...)
		}
		f, _ := uc.repo.GetFoundationByID(ctx, fID)
		payouts, _ := uc.repo.ListPayouts(ctx, fID)
		for _, p := range payouts {
			if p.PayoutType == domain.PayoutCharityDisbursement {
				if f != nil {
					p.OwnerName = f.Name
				}
				disbursedSum += p.Amount
				allDisbursements = append(allDisbursements, p)
			}
		}
	}

	if sessions == nil {
		sessions = []domain.StreamerCharitySession{}
	}
	if charityTxs == nil {
		charityTxs = []domain.Transaction{}
	}
	if allDisbursements == nil {
		allDisbursements = []domain.Payout{}
	}
	if allLedger == nil {
		allLedger = []domain.LedgerEntry{}
	}

	// Ambil seluruh utas transparansi dari semua streamer di platform
	feedPosts, _ := uc.repo.ListTransparencyPosts(ctx, "")
	if feedPosts == nil {
		feedPosts = []domain.TransparencyFeedPost{}
	}

	var postCollectedSum int64
	seenCampaign := make(map[string]bool)
	for _, post := range feedPosts {
		if post.Category == "DISBURSEMENT" || post.Category == "FIELD_REPORT" {
			disbursedSum += post.Amount
		}
		if post.CampaignTitle != "" && !seenCampaign[post.CampaignTitle] {
			seenCampaign[post.CampaignTitle] = true
			postCollectedSum += post.CollectedAmount
		}
	}
	totalCharityNet += postCollectedSum
	if totalCharityNet > disbursedSum && pendingEscrowSum == 0 {
		pendingEscrowSum = totalCharityNet - disbursedSum
	}

	return &domain.TransparencyReport{
		Streamer:         primaryUser,
		Sessions:         sessions,
		Foundations:      foundationsList,
		CharityEscrowSum: totalCharityNet,
		DisbursedSum:     disbursedSum,
		PendingEscrowSum: pendingEscrowSum,
		CharityDonations: charityTxs,
		Disbursements:    allDisbursements,
		LedgerEntries:    allLedger,
		FeedPosts:        feedPosts,
	}, nil
}
