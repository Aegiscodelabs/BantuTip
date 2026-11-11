package domain

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"strings"
	"time"
)

const passwordHashPrefix = "pbkdf2_sha256$"
const passwordHashIterations = 10000

func HashPassword(password string) (string, error) {
	if strings.HasPrefix(password, passwordHashPrefix) {
		return password, nil
	}
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	dk := derivePasswordKey([]byte(password), salt, passwordHashIterations)
	return passwordHashPrefix + hex.EncodeToString(salt) + "$" + hex.EncodeToString(dk), nil
}

func MustHashPassword(password string) string {
	h, err := HashPassword(password)
	if err != nil {
		return password
	}
	return h
}

func VerifyPassword(storedHash, password string) bool {
	if strings.HasPrefix(storedHash, passwordHashPrefix) {
		trimmed := strings.TrimPrefix(storedHash, passwordHashPrefix)
		parts := strings.Split(trimmed, "$")
		if len(parts) != 2 {
			return false
		}
		salt, err := hex.DecodeString(parts[0])
		if err != nil {
			return false
		}
		expected, err := hex.DecodeString(parts[1])
		if err != nil {
			return false
		}
		actual := derivePasswordKey([]byte(password), salt, passwordHashIterations)
		return hmac.Equal(expected, actual)
	}
	return hmac.Equal([]byte(storedHash), []byte(password))
}

func derivePasswordKey(password, salt []byte, iterations int) []byte {
	mac := hmac.New(sha256.New, password)
	mac.Write(salt)
	u := mac.Sum(nil)
	out := make([]byte, len(u))
	copy(out, u)
	for i := 1; i < iterations; i++ {
		mac.Reset()
		mac.Write(u)
		u = mac.Sum(u[:0])
		for j := range out {
			out[j] ^= u[j]
		}
	}
	return out
}

type UserRole string

const (
	RoleUser            UserRole = "USER"
	RoleStreamer        UserRole = "STREAMER"
	RoleFoundationAdmin UserRole = "FOUNDATION_ADMIN"
	RoleSuperAdmin      UserRole = "SUPER_ADMIN"
)

type WalletType string

const (
	WalletStreamerPersonal WalletType = "STREAMER_PERSONAL"
	WalletCharityEscrow    WalletType = "CHARITY_ESCROW"
	WalletPlatformRevenue  WalletType = "PLATFORM_REVENUE"
)

type LedgerEntryType string

const (
	LedgerCredit LedgerEntryType = "CREDIT"
	LedgerDebit  LedgerEntryType = "DEBIT"
)

type User struct {
	ID                      string    `json:"id"`
	Username                string    `json:"username"`
	Email                   string    `json:"email"`
	PasswordHash            string    `json:"-"`
	Role                    UserRole  `json:"role"`
	IsKYCVerified           bool      `json:"is_kyc_verified"`
	PersonalMilestoneTitle  string    `json:"personal_milestone_title"`
	PersonalTargetAmount    int64     `json:"personal_target_amount"`
	PersonalCollectedAmount int64     `json:"personal_collected_amount"`
	XenditForUserID         string    `json:"xendit_for_user_id,omitempty"`
	OBSStreamKey            string    `json:"obs_stream_key"`
	CreatedAt               time.Time `json:"created_at"`
	UpdatedAt               time.Time `json:"updated_at"`
}

type Foundation struct {
	ID                string    `json:"id"`
	AdminUserID       string    `json:"admin_user_id"`
	Name              string    `json:"name"`
	PUBKemensosNumber string    `json:"pub_kemensos_number"`
	IsVerified        bool      `json:"is_verified"`
	XenditForUserID   string    `json:"xendit_for_user_id,omitempty"`
	BankCode          string    `json:"bank_code"`
	BankAccountNumber string    `json:"bank_account_number"`
	BankAccountHolder string    `json:"bank_account_holder"`
	CreatedAt         time.Time `json:"created_at"`
}

type CampaignStatus string

const (
	CampaignActive    CampaignStatus = "ACTIVE"
	CampaignCompleted CampaignStatus = "COMPLETED"
	CampaignSuspended CampaignStatus = "SUSPENDED"
)

type CharityCampaign struct {
	ID              string         `json:"id"`
	FoundationID    string         `json:"foundation_id"`
	FoundationName  string         `json:"foundation_name,omitempty"`
	PUBNumber       string         `json:"pub_kemensos_number,omitempty"`
	Title           string         `json:"title"`
	Slug            string         `json:"slug"`
	TargetAmount    int64          `json:"target_amount"`
	CollectedAmount int64          `json:"collected_amount"`
	Status          CampaignStatus `json:"status"`
	EndDate         time.Time      `json:"end_date"`
	CreatedAt       time.Time      `json:"created_at"`
}

type StreamerCharitySession struct {
	ID                     string           `json:"id"`
	StreamerID             string           `json:"streamer_id"`
	StreamerUsername       string           `json:"streamer_username,omitempty"`
	CampaignID             string           `json:"campaign_id"`
	Campaign               *CharityCampaign `json:"campaign,omitempty"`
	SessionTitle           string           `json:"session_title"`
	SessionTargetAmount    int64            `json:"session_target_amount"`
	SessionCollectedAmount int64            `json:"session_collected_amount"`
	IsActive               bool             `json:"is_active"`
	CreatedAt              time.Time        `json:"created_at"`
}

type Wallet struct {
	ID         string     `json:"id"`
	OwnerID    string     `json:"owner_id"`
	WalletType WalletType `json:"wallet_type"`
	Balance    int64      `json:"balance"`
	UpdatedAt  time.Time  `json:"updated_at"`
}

type LedgerEntry struct {
	ID            string          `json:"id"`
	WalletID      string          `json:"wallet_id"`
	WalletType    WalletType      `json:"wallet_type,omitempty"`
	TransactionID string          `json:"transaction_id,omitempty"`
	EntryType     LedgerEntryType `json:"entry_type"`
	Amount        int64           `json:"amount"`
	BalanceBefore int64           `json:"balance_before"`
	BalanceAfter  int64           `json:"balance_after"`
	Description   string          `json:"description"`
	CreatedAt     time.Time       `json:"created_at"`
}

type PayoutType string

const (
	PayoutStreamerWithdrawal  PayoutType = "STREAMER_WITHDRAWAL"
	PayoutCharityDisbursement PayoutType = "CHARITY_DISBURSEMENT"
)

type Payout struct {
	ID                   string     `json:"id"`
	WalletID             string     `json:"wallet_id"`
	OwnerID              string     `json:"owner_id"`
	OwnerName            string     `json:"owner_name,omitempty"`
	PayoutType           PayoutType `json:"payout_type"`
	Amount               int64      `json:"amount"`
	BankCode             string     `json:"bank_code"`
	BankAccountNumber    string     `json:"bank_account_number"`
	BankAccountHolder    string     `json:"bank_account_holder"`
	XenditDisbursementID string     `json:"xendit_disbursement_id,omitempty"`
	Status               string     `json:"status"`
	Notes                string     `json:"notes,omitempty"`
	CompletedAt          *time.Time `json:"completed_at,omitempty"`
	CreatedAt            time.Time  `json:"created_at"`
}

type DonationLink struct {
	ID                    string       `json:"id"`
	StreamerID            string       `json:"streamer_id"`
	StreamerUsername      string       `json:"streamer_username"`
	Code                  string       `json:"code"`
	Title                 string       `json:"title"`
	WelcomeMessage        string       `json:"welcome_message"`
	DefaultMode           DonationType `json:"default_mode"`
	DefaultStreamerAmount int64        `json:"default_streamer_amount"`
	DefaultCharityAmount  int64        `json:"default_charity_amount"`
	CharitySessionID      string       `json:"charity_session_id,omitempty"`
	IsActive              bool         `json:"is_active"`
	CreatedAt             time.Time    `json:"created_at"`
}
