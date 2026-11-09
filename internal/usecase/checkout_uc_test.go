package usecase

import (
	"context"
	"testing"

	"saas-charity-stream/internal/domain"
	"saas-charity-stream/internal/repository/postgres"
	"saas-charity-stream/pkg/xenditclient"
)

func TestCalculateSplitBreakdown_SDDExample(t *testing.T) {
	// SDD Section 6.2.A exact numbers:
	// streamer_amount = 50000, charity_amount = 100000, platform_tip = 5000, cover_pg_fee = true
	b := CalculateSplitBreakdown(50000, 100000, 5000, true)

	if b.PGFee != 1085 {
		t.Fatalf("expected pg_fee 1085, got %d", b.PGFee)
	}
	if b.TotalCharged != 156085 {
		t.Fatalf("expected total_charged 156085, got %d", b.TotalCharged)
	}
	if b.PlatformFee != 2500 {
		t.Fatalf("expected platform_fee 2500, got %d", b.PlatformFee)
	}
	if b.StreamerNet != 47500 {
		t.Fatalf("expected streamer_net 47500, got %d", b.StreamerNet)
	}
	if b.CharityNet != 100000 {
		t.Fatalf("expected charity_net 100000, got %d", b.CharityNet)
	}
}

func TestCalculateSplitBreakdown_NoCoverPGFeeCharityOnly(t *testing.T) {
	// SDD Section 3.3 Kondisi B: pure charity donation without fee coverage deducts PG fee from escrow.
	b := CalculateSplitBreakdown(0, 100000, 0, false)
	if b.TotalCharged != 100000 {
		t.Fatalf("expected total_charged 100000, got %d", b.TotalCharged)
	}
	if b.PGFee != 700 {
		t.Fatalf("expected pg_fee 700, got %d", b.PGFee)
	}
	if b.CharityNet != 99300 {
		t.Fatalf("expected charity_net 99300, got %d", b.CharityNet)
	}
}

func TestWebhookIdempotencyAndDualLedger(t *testing.T) {
	repo := postgres.NewMemoryStoreRepository()
	xc := xenditclient.NewClient("xnd_test", "master_01")
	checkoutUC := NewCheckoutUsecase(repo, xc)
	webhookUC := NewWebhookUsecase(repo, nil, "secret_token")

	ctx := context.Background()
	resp, err := checkoutUC.CreateCheckout(ctx, &domain.CheckoutRequest{
		StreamerUsername:  "windah_gaming",
		CharitySessionID:  "550e8400-e29b-41d4-a716-446655440000",
		DonorName:         "Budi Santoso",
		DonorEmail:        "budi@example.com",
		Message:           "Semangat bang streamnya, semoga berkah untuk adik-adik di sana!",
		StreamerAmount:    50000,
		CharityAmount:     100000,
		PlatformTipAmount: 5000,
		CoverPGFee:        true,
		PaymentMethod:     "QRIS",
	})
	if err != nil {
		t.Fatalf("CreateCheckout error: %v", err)
	}

	ev, duplicate, err := webhookUC.ProcessXenditWebhook(ctx, &domain.XenditWebhookPayload{
		ID:         "inv_123",
		ExternalID: resp.ExternalID,
		Status:     "PAID",
		Amount:     resp.Breakdown.TotalCharged,
	})
	if err != nil {
		t.Fatalf("ProcessXenditWebhook error: %v", err)
	}
	if duplicate {
		t.Fatalf("expected first webhook call not to be duplicate")
	}
	if ev == nil || ev.Payload.DonationCategory != domain.DonationHybridSplit {
		t.Fatalf("expected HYBRID_SPLIT overlay event")
	}

	// Second identical webhook must be idempotent and not mutate balances again.
	_, duplicate2, err := webhookUC.ProcessXenditWebhook(ctx, &domain.XenditWebhookPayload{
		ID:         "inv_123",
		ExternalID: resp.ExternalID,
		Status:     "PAID",
		Amount:     resp.Breakdown.TotalCharged,
	})
	if err != nil {
		t.Fatalf("second ProcessXenditWebhook error: %v", err)
	}
	if !duplicate2 {
		t.Fatalf("expected second webhook call to be detected as already PAID")
	}

	streamerWallet, _ := repo.GetWalletByOwner(ctx, "33333333-3333-4333-8333-333333333333", domain.WalletStreamerPersonal)
	charityWallet, _ := repo.GetWalletByOwner(ctx, "44444444-4444-4444-8444-444444444444", domain.WalletCharityEscrow)
	if streamerWallet.Balance != 47500 {
		t.Fatalf("expected streamer wallet 47500, got %d", streamerWallet.Balance)
	}
	if charityWallet.Balance != 100000 {
		t.Fatalf("expected charity escrow wallet 100000, got %d", charityWallet.Balance)
	}
}
