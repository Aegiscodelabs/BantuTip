package usecase

import (
	"context"
	"errors"
	"strings"
	"time"

	"saas-charity-stream/internal/domain"
)

type OverlayBroadcaster interface {
	BroadcastToStreamer(streamKey string, event domain.OverlayEvent)
}

type WebhookUsecase struct {
	repo          domain.Repository
	broadcaster   OverlayBroadcaster
	callbackToken string
}

func NewWebhookUsecase(repo domain.Repository, broadcaster OverlayBroadcaster, callbackToken string) *WebhookUsecase {
	return &WebhookUsecase{
		repo:          repo,
		broadcaster:   broadcaster,
		callbackToken: callbackToken,
	}
}

func (uc *WebhookUsecase) VerifyCallbackToken(headerToken string) bool {
	return uc.callbackToken != "" && headerToken == uc.callbackToken
}

func BuildVisualConfig(category domain.DonationType) domain.OverlayVisualConfig {
	switch category {
	case domain.DonationHybridSplit:
		return domain.OverlayVisualConfig{
			BadgeText:      "ULTIMATE SUPPORTER (TIP + CHARITY)",
			ThemeColor:     "#8B5CF6",
			SoundEffectURL: "/sounds/alert-hybrid-fanfare.mp3",
			DurationMs:     8000,
		}
	case domain.DonationCharityOnly:
		return domain.OverlayVisualConfig{
			BadgeText:      "CHARITY PHILANTHROPIST (100% AMAL)",
			ThemeColor:     "#10B981",
			SoundEffectURL: "/sounds/alert-charity.mp3",
			DurationMs:     6500,
		}
	default:
		return domain.OverlayVisualConfig{
			BadgeText:      "STREAMER SUPPORTER (PERSONAL TIP)",
			ThemeColor:     "#F59E0B",
			SoundEffectURL: "/sounds/alert-personal.mp3",
			DurationMs:     5000,
		}
	}
}

func (uc *WebhookUsecase) ProcessXenditWebhook(ctx context.Context, payload *domain.XenditWebhookPayload) (*domain.OverlayEvent, bool, error) {
	if payload == nil || strings.TrimSpace(payload.ExternalID) == "" {
		return nil, false, errors.New("external_id wajib disertakan dalam payload webhook")
	}

	statusUpper := strings.ToUpper(strings.TrimSpace(payload.Status))
	if statusUpper != "PAID" && statusUpper != "COMPLETED" && statusUpper != "SETTLED" {
		return nil, false, nil
	}

	txRecord, session, streamer, alreadyPaid, err := uc.repo.ProcessPaidWebhook(ctx, payload.ExternalID)
	if err != nil {
		return nil, false, err
	}
	if alreadyPaid {
		return nil, true, nil
	}

	var streamerTip, charityDonation int64
	for _, a := range txRecord.Allocations {
		if a.AllocationTarget == domain.TargetStreamer {
			streamerTip = a.GrossAmount
		} else if a.AllocationTarget == domain.TargetCharity {
			charityDonation = a.GrossAmount
		}
	}

	milestone := domain.OverlayMilestoneUpdate{
		CharitySessionID: txRecord.CharitySessionID,
	}
	if session != nil {
		milestone.CharitySessionID = session.ID
		milestone.CurrentCharityCollected = session.SessionCollectedAmount
		milestone.TargetCharityAmount = session.SessionTargetAmount
	}
	if streamer != nil {
		milestone.PersonalTitle = streamer.PersonalMilestoneTitle
		milestone.CurrentPersonalAmount = streamer.PersonalCollectedAmount
		milestone.TargetPersonalAmount = streamer.PersonalTargetAmount
	}

	overlayEvent := domain.OverlayEvent{
		EventType: "NEW_DONATION_ALERT",
		Timestamp: time.Now().UTC().Format(time.RFC3339),
		Payload: domain.OverlayEventPayload{
			TransactionID:    txRecord.ID,
			DonationCategory: txRecord.DonationType,
			DonorName:        txRecord.DonorName,
			Message:          txRecord.Message,
			Amounts: domain.OverlayAmounts{
				StreamerTip:     streamerTip,
				CharityDonation: charityDonation,
				TotalDisplay:    streamerTip + charityDonation,
			},
			VisualConfig:    BuildVisualConfig(txRecord.DonationType),
			MilestoneUpdate: milestone,
		},
	}

	// Dispatch WebSocket notification asynchronously so the HTTP 200 response to Xendit is never blocked.
	if uc.broadcaster != nil && streamer != nil && streamer.OBSStreamKey != "" {
		streamKey := streamer.OBSStreamKey
		go uc.broadcaster.BroadcastToStreamer(streamKey, overlayEvent)
	}

	return &overlayEvent, false, nil
}
