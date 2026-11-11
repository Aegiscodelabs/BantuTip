package domain

import (
	"context"
	"time"
)

type DonationType string

const (
	DonationPersonalOnly DonationType = "PERSONAL_ONLY"
	DonationCharityOnly  DonationType = "CHARITY_ONLY"
	DonationHybridSplit  DonationType = "HYBRID_SPLIT"
)

type TransactionStatus string

const (
	TxStatusPending TransactionStatus = "PENDING"
	TxStatusPaid    TransactionStatus = "PAID"
	TxStatusExpired TransactionStatus = "EXPIRED"
	TxStatusFailed  TransactionStatus = "FAILED"
)

type AllocationTarget string

const (
	TargetStreamer    AllocationTarget = "STREAMER"
	TargetCharity     AllocationTarget = "CHARITY"
	TargetPlatformFee AllocationTarget = "PLATFORM_FEE"
)

type Transaction struct {
	ID                 string                  `json:"id"`
	ExternalID         string                  `json:"external_id"`
	XenditInvoiceID    string                  `json:"xendit_invoice_id,omitempty"`
	StreamerID         string                  `json:"streamer_id"`
	StreamerUsername   string                  `json:"streamer_username,omitempty"`
	CharitySessionID   string                  `json:"charity_session_id,omitempty"`
	DonorName          string                  `json:"donor_name"`
	DonorEmail         string                  `json:"donor_email,omitempty"`
	Message            string                  `json:"message"`
	DonationType       DonationType            `json:"donation_type"`
	CoverPGFee         bool                    `json:"cover_pg_fee"`
	TotalChargedAmount int64                   `json:"total_charged_amount"`
	PGFeeAmount        int64                   `json:"pg_fee_amount"`
	PlatformTipAmount  int64                   `json:"platform_tip_amount"`
	StreamerGross      int64                   `json:"streamer_gross"`
	CharityGross       int64                   `json:"charity_gross"`
	Status             TransactionStatus       `json:"status"`
	QRString           string                  `json:"qr_string,omitempty"`
	ExpiresAt          time.Time               `json:"expires_at"`
	PaidAt             *time.Time              `json:"paid_at,omitempty"`
	CreatedAt          time.Time               `json:"created_at"`
	Allocations        []TransactionAllocation `json:"allocations,omitempty"`
}

type TransactionAllocation struct {
	ID               string           `json:"id"`
	TransactionID    string           `json:"transaction_id"`
	AllocationTarget AllocationTarget `json:"allocation_target"`
	GrossAmount      int64            `json:"gross_amount"`
	FeeDeducted      int64            `json:"fee_deducted"`
	NetAmount        int64            `json:"net_amount"`
	TargetWalletID   string           `json:"target_wallet_id"`
}

type CheckoutRequest struct {
	StreamerUsername  string `json:"streamer_username"`
	CharitySessionID  string `json:"charity_session_id,omitempty"`
	DonorName         string `json:"donor_name"`
	DonorEmail        string `json:"donor_email,omitempty"`
	Message           string `json:"message"`
	StreamerAmount    int64  `json:"streamer_amount"`
	CharityAmount     int64  `json:"charity_amount"`
	PlatformTipAmount int64  `json:"platform_tip_amount"`
	CoverPGFee        bool   `json:"cover_pg_fee"`
	PaymentMethod     string `json:"payment_method"`
}

type CheckoutBreakdown struct {
	StreamerGross int64 `json:"streamer_gross"`
	CharityGross  int64 `json:"charity_gross"`
	PlatformTip   int64 `json:"platform_tip"`
	PGFee         int64 `json:"pg_fee"`
	TotalCharged  int64 `json:"total_charged"`
	PlatformFee   int64 `json:"platform_fee"`
	StreamerNet   int64 `json:"streamer_net"`
	CharityNet    int64 `json:"charity_net"`
	PlatformNet   int64 `json:"platform_net"`
}

type PaymentInfo struct {
	QRString  string `json:"qr_string"`
	ExpiresAt string `json:"expires_at"`
}

type CheckoutResponseData struct {
	TransactionID string            `json:"transaction_id"`
	ExternalID    string            `json:"external_id"`
	DonationType  DonationType      `json:"donation_type"`
	Breakdown     CheckoutBreakdown `json:"breakdown"`
	PaymentInfo   PaymentInfo       `json:"payment_info"`
}

type XenditWebhookPayload struct {
	ID         string `json:"id"`
	ExternalID string `json:"external_id"`
	Status     string `json:"status"`
	Amount     int64  `json:"amount"`
	PaidAt     string `json:"paid_at,omitempty"`
}

type LeaderboardEntry struct {
	DonorName   string `json:"donor_name"`
	TotalAmount int64  `json:"total_amount"`
	TxCount     int    `json:"tx_count"`
}

type TaxRecapReport struct {
	StreamerID            string        `json:"streamer_id"`
	StreamerUsername      string        `json:"streamer_username"`
	Period                string        `json:"period"`
	TotalPersonalGross    int64         `json:"total_personal_gross"`
	TotalPlatformFee      int64         `json:"total_platform_fee"`
	TotalPGFeeDeducted    int64         `json:"total_pg_fee_deducted"`
	TotalTaxableNetIncome int64         `json:"total_taxable_net_income"`
	ExcludedCharityTotal  int64         `json:"excluded_charity_total"`
	TaxComplianceNote     string        `json:"tax_compliance_note"`
	Transactions          []Transaction `json:"transactions"`
}

type TransparencyMedia struct {
	ID           string `json:"id"`
	MediaType    string `json:"media_type"`
	Title        string `json:"title"`
	Subtitle     string `json:"subtitle"`
	FileURL      string `json:"file_url"`
	FileSize     string `json:"file_size,omitempty"`
	DocReference string `json:"doc_reference,omitempty"`
	PreviewKind  string `json:"preview_kind,omitempty"`
}

type TransparencyFeedPost struct {
	ID                string              `json:"id"`
	FoundationID      string              `json:"foundation_id"`
	FoundationName    string              `json:"foundation_name"`
	FoundationHandle  string              `json:"foundation_handle"`
	PUBKemensosNumber string              `json:"pub_kemensos_number"`
	IsVerified        bool                `json:"is_verified"`
	StreamerUsername  string              `json:"streamer_username"`
	CampaignTitle     string              `json:"campaign_title"`
	SessionTitle      string              `json:"session_title"`
	Category          string              `json:"category"`
	Amount            int64               `json:"amount"`
	CollectedAmount   int64               `json:"collected_amount"`
	TargetAmount      int64               `json:"target_amount"`
	BankInfo          string              `json:"bank_info"`
	DisbursementRef   string              `json:"disbursement_ref"`
	Caption           string              `json:"caption"`
	AuditReplyNote    string              `json:"audit_reply_note"`
	Media             []TransparencyMedia `json:"media"`
	CreatedAt         time.Time           `json:"created_at"`
}

type TransparencyReport struct {
	Streamer         User                     `json:"streamer"`
	Sessions         []StreamerCharitySession `json:"sessions"`
	Foundations      []Foundation             `json:"foundations"`
	CharityEscrowSum int64                    `json:"charity_escrow_sum"`
	DisbursedSum     int64                    `json:"disbursed_sum"`
	PendingEscrowSum int64                    `json:"pending_escrow_sum"`
	CharityDonations []Transaction            `json:"charity_donations"`
	Disbursements    []Payout                 `json:"disbursements"`
	LedgerEntries    []LedgerEntry            `json:"ledger_entries"`
	FeedPosts        []TransparencyFeedPost   `json:"feed_posts"`
}

type Repository interface {
	GetUserByUsername(ctx context.Context, username string) (*User, error)
	GetUserByEmail(ctx context.Context, email string) (*User, error)
	GetUserByID(ctx context.Context, id string) (*User, error)
	GetUserByStreamKey(ctx context.Context, streamKey string) (*User, error)
	CreateUser(ctx context.Context, u *User) error
	UpdateUserVerification(ctx context.Context, userID string, verified bool, xenditSubID string) error
	UpdateStreamerMilestone(ctx context.Context, userID, title string, target int64) error
	UpdateUserPassword(ctx context.Context, userID, passwordHash string) error
	RotateUserStreamKey(ctx context.Context, userID string) (string, error)
	ListUsers(ctx context.Context) ([]User, error)

	CreateFoundation(ctx context.Context, f *Foundation) error
	GetFoundationByID(ctx context.Context, id string) (*Foundation, error)
	ListFoundations(ctx context.Context) ([]Foundation, error)
	VerifyFoundation(ctx context.Context, foundationID string, verified bool, xenditSubID string) error

	CreateCampaign(ctx context.Context, c *CharityCampaign) error
	GetCampaignByID(ctx context.Context, id string) (*CharityCampaign, error)
	ListCampaigns(ctx context.Context) ([]CharityCampaign, error)

	CreateCharitySession(ctx context.Context, s *StreamerCharitySession) error
	GetCharitySessionByID(ctx context.Context, id string) (*StreamerCharitySession, error)
	GetActiveSessionByStreamer(ctx context.Context, streamerID string) (*StreamerCharitySession, error)
	ListSessionsByStreamer(ctx context.Context, streamerID string) ([]StreamerCharitySession, error)

	EnsureWallet(ctx context.Context, ownerID string, walletType WalletType) (*Wallet, error)
	GetWalletByOwner(ctx context.Context, ownerID string, walletType WalletType) (*Wallet, error)
	ListWallets(ctx context.Context) ([]Wallet, error)
	ListLedgerEntries(ctx context.Context, walletID string) ([]LedgerEntry, error)

	CreatePendingTransaction(ctx context.Context, tx *Transaction, allocations []TransactionAllocation) error
	GetTransactionByExternalID(ctx context.Context, externalID string) (*Transaction, error)
	ListTransactionsByStreamer(ctx context.Context, streamerID string) ([]Transaction, error)
	ListTransactionsByDonorEmail(ctx context.Context, email string) ([]Transaction, error)

	// ProcessPaidWebhook executes an atomic DB transaction with FOR UPDATE row locking and dual-ledger mutation.
	ProcessPaidWebhook(ctx context.Context, externalID string) (*Transaction, *StreamerCharitySession, *User, bool, error)

	GetDualLeaderboards(ctx context.Context, streamerID string) (personal []LeaderboardEntry, charity []LeaderboardEntry, err error)
	CreatePayout(ctx context.Context, p *Payout) error
	ListPayouts(ctx context.Context, ownerID string) ([]Payout, error)

	CreateDonationLink(ctx context.Context, link *DonationLink) error
	GetDonationLinkByCode(ctx context.Context, code string) (*DonationLink, error)
	ListDonationLinksByStreamer(ctx context.Context, streamerID string) ([]DonationLink, error)
	ToggleDonationLink(ctx context.Context, linkID, streamerID string, isActive bool) (*DonationLink, error)

	ListTransparencyPosts(ctx context.Context, streamerUsername string) ([]TransparencyFeedPost, error)
	CreateTransparencyPost(ctx context.Context, post *TransparencyFeedPost) error
}
