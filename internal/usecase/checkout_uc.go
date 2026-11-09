package usecase

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"saas-charity-stream/internal/domain"
	"saas-charity-stream/pkg/validator"
	"saas-charity-stream/pkg/xenditclient"
)

const (
	PlatformCommissionRate = 0.05
	PaymentGatewayQRISRate = 0.007
	PlatformOwnerDefaultID = "11111111-1111-4111-8111-111111111111"
)

type CheckoutUsecase struct {
	repo         domain.Repository
	xenditClient *xenditclient.Client
}

func NewCheckoutUsecase(repo domain.Repository, xc *xenditclient.Client) *CheckoutUsecase {
	return &CheckoutUsecase{
		repo:         repo,
		xenditClient: xc,
	}
}

func DetermineDonationType(streamerAmount, charityAmount int64) domain.DonationType {
	if streamerAmount > 0 && charityAmount > 0 {
		return domain.DonationHybridSplit
	}
	if charityAmount > 0 {
		return domain.DonationCharityOnly
	}
	return domain.DonationPersonalOnly
}

func CalculateSplitBreakdown(streamerAmount, charityAmount, platformTip int64, coverPGFee bool) domain.CheckoutBreakdown {
	sBase := streamerAmount + charityAmount + platformTip
	feePlat := int64(math.Round(float64(streamerAmount) * PlatformCommissionRate))

	var feePG, totalCharged, streamerNet, charityNet int64
	if coverPGFee {
		feePG = int64(math.Round(float64(sBase) * PaymentGatewayQRISRate))
		totalCharged = sBase + feePG
		streamerNet = streamerAmount - feePlat
		charityNet = charityAmount
	} else {
		totalCharged = sBase
		feePG = int64(math.Round(float64(totalCharged) * PaymentGatewayQRISRate))
		if streamerAmount == 0 && charityAmount > 0 {
			charityNet = charityAmount - feePG
			streamerNet = 0
		} else {
			charityNet = charityAmount
			streamerNet = streamerAmount - feePlat - feePG
			if streamerNet < 0 {
				charityNet += streamerNet
				streamerNet = 0
			}
		}
	}

	platformNet := feePlat + platformTip

	return domain.CheckoutBreakdown{
		StreamerGross: streamerAmount,
		CharityGross:  charityAmount,
		PlatformTip:   platformTip,
		PGFee:         feePG,
		TotalCharged:  totalCharged,
		PlatformFee:   feePlat,
		StreamerNet:   streamerNet,
		CharityNet:    charityNet,
		PlatformNet:   platformNet,
	}
}

func generateExternalID() string {
	b := make([]byte, 2)
	_, _ = rand.Read(b)
	suffix := strings.ToUpper(hex.EncodeToString(b))
	return fmt.Sprintf("TX-%d-%s", time.Now().UTC().Unix(), suffix)
}

func (uc *CheckoutUsecase) CreateCheckout(ctx context.Context, req *domain.CheckoutRequest) (*domain.CheckoutResponseData, error) {
	if err := validator.ValidateCheckoutRequest(req); err != nil {
		return nil, err
	}

	streamer, err := uc.repo.GetUserByUsername(ctx, req.StreamerUsername)
	if err != nil {
		return nil, errors.New("streamer tidak ditemukan")
	}

	var session *domain.StreamerCharitySession
	var foundation *domain.Foundation
	if req.CharityAmount > 0 {
		session, err = uc.repo.GetCharitySessionByID(ctx, req.CharitySessionID)
		if err != nil {
			return nil, errors.New("sesi sub-kampanye amal tidak ditemukan")
		}
		if !session.IsActive {
			return nil, errors.New("sesi sub-kampanye amal sudah ditutup")
		}
		if session.Campaign == nil {
			return nil, errors.New("data kampanye induk tidak valid")
		}
		foundation, err = uc.repo.GetFoundationByID(ctx, session.Campaign.FoundationID)
		if err != nil {
			return nil, errors.New("mitra yayasan tidak ditemukan")
		}
	}

	breakdown := CalculateSplitBreakdown(req.StreamerAmount, req.CharityAmount, req.PlatformTipAmount, req.CoverPGFee)
	donationType := DetermineDonationType(req.StreamerAmount, req.CharityAmount)
	externalID := generateExternalID()

	streamerWallet, err := uc.repo.EnsureWallet(ctx, streamer.ID, domain.WalletStreamerPersonal)
	if err != nil {
		return nil, err
	}
	platformWallet, err := uc.repo.EnsureWallet(ctx, PlatformOwnerDefaultID, domain.WalletPlatformRevenue)
	if err != nil {
		return nil, err
	}

	var foundationSubID string
	var charityWallet *domain.Wallet
	if foundation != nil {
		foundationSubID = foundation.XenditForUserID
		charityWallet, err = uc.repo.EnsureWallet(ctx, foundation.ID, domain.WalletCharityEscrow)
		if err != nil {
			return nil, err
		}
	}

	qrisCharge, _, err := uc.xenditClient.CreateDynamicQRISWithSplit(
		externalID,
		breakdown.TotalCharged,
		streamer.XenditForUserID,
		breakdown.StreamerNet,
		foundationSubID,
		breakdown.CharityNet,
		breakdown.PlatformNet,
	)
	if err != nil {
		return nil, err
	}

	var allocations []domain.TransactionAllocation
	if req.StreamerAmount > 0 {
		streamerFeeDeducted := req.StreamerAmount - breakdown.StreamerNet
		allocations = append(allocations, domain.TransactionAllocation{
			AllocationTarget: domain.TargetStreamer,
			GrossAmount:      req.StreamerAmount,
			FeeDeducted:      streamerFeeDeducted,
			NetAmount:        breakdown.StreamerNet,
			TargetWalletID:   streamerWallet.ID,
		})
	}
	if req.CharityAmount > 0 && charityWallet != nil {
		charityFeeDeducted := req.CharityAmount - breakdown.CharityNet
		allocations = append(allocations, domain.TransactionAllocation{
			AllocationTarget: domain.TargetCharity,
			GrossAmount:      req.CharityAmount,
			FeeDeducted:      charityFeeDeducted,
			NetAmount:        breakdown.CharityNet,
			TargetWalletID:   charityWallet.ID,
		})
	}
	if breakdown.PlatformNet > 0 {
		allocations = append(allocations, domain.TransactionAllocation{
			AllocationTarget: domain.TargetPlatformFee,
			GrossAmount:      breakdown.PlatformNet,
			FeeDeducted:      0,
			NetAmount:        breakdown.PlatformNet,
			TargetWalletID:   platformWallet.ID,
		})
	}

	txRecord := &domain.Transaction{
		ExternalID:         externalID,
		XenditInvoiceID:    qrisCharge.InvoiceID,
		StreamerID:         streamer.ID,
		StreamerUsername:   streamer.Username,
		CharitySessionID:   req.CharitySessionID,
		DonorName:          req.DonorName,
		DonorEmail:         req.DonorEmail,
		Message:            req.Message,
		DonationType:       donationType,
		CoverPGFee:         req.CoverPGFee,
		TotalChargedAmount: breakdown.TotalCharged,
		PGFeeAmount:        breakdown.PGFee,
		PlatformTipAmount:  req.PlatformTipAmount,
		StreamerGross:      req.StreamerAmount,
		CharityGross:       req.CharityAmount,
		Status:             domain.TxStatusPending,
		QRString:           qrisCharge.QRString,
		ExpiresAt:          qrisCharge.ExpiresAt,
	}

	if err := uc.repo.CreatePendingTransaction(ctx, txRecord, allocations); err != nil {
		return nil, err
	}

	return &domain.CheckoutResponseData{
		TransactionID: txRecord.ID,
		ExternalID:    txRecord.ExternalID,
		DonationType:  txRecord.DonationType,
		Breakdown:     breakdown,
		PaymentInfo: domain.PaymentInfo{
			QRString:  qrisCharge.QRString,
			ExpiresAt: qrisCharge.ExpiresAt.Format(time.RFC3339),
		},
	}, nil
}
