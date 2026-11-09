package http

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"saas-charity-stream/internal/config"
	"saas-charity-stream/internal/delivery/ws"
	"saas-charity-stream/internal/repository/postgres"
	"saas-charity-stream/internal/usecase"
	"saas-charity-stream/pkg/xenditclient"
)

func setupTestServer() http.Handler {
	cfg := config.Load()
	repo := postgres.NewMemoryStoreRepository()
	wsHub := ws.NewHub()
	xc := xenditclient.NewClient(cfg.XenditSecretKey, cfg.XenditMasterAccountID)
	checkoutUC := usecase.NewCheckoutUsecase(repo, xc)
	webhookUC := usecase.NewWebhookUsecase(repo, wsHub, cfg.XenditCallbackToken)
	platformUC := usecase.NewPlatformUsecase(repo, xc, wsHub)
	h := NewHandler(cfg, repo, checkoutUC, webhookUC, platformUC, wsHub)
	return h.Routes()
}

func TestEndToEndCheckoutWebhookLedgerAndTransparency(t *testing.T) {
	srv := setupTestServer()

	checkoutBody := map[string]any{
		"streamer_username":   "windah_gaming",
		"charity_session_id":  "550e8400-e29b-41d4-a716-446655440000",
		"donor_name":          "Budi Santoso",
		"donor_email":         "budi@example.com",
		"message":             "Semangat bang streamnya, semoga berkah untuk adik-adik di sana!",
		"streamer_amount":     50000,
		"charity_amount":      100000,
		"platform_tip_amount": 5000,
		"cover_pg_fee":        true,
		"payment_method":      "QRIS",
	}
	raw, _ := json.Marshal(checkoutBody)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/checkout", bytes.NewReader(raw))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d: %s", rec.Code, rec.Body.String())
	}

	var checkoutResp struct {
		Status string `json:"status"`
		Data   struct {
			TransactionID string `json:"transaction_id"`
			ExternalID    string `json:"external_id"`
			DonationType  string `json:"donation_type"`
			Breakdown     struct {
				PGFee        int64 `json:"pg_fee"`
				TotalCharged int64 `json:"total_charged"`
			} `json:"breakdown"`
		} `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &checkoutResp); err != nil {
		t.Fatalf("unmarshal checkout response: %v", err)
	}
	if checkoutResp.Data.Breakdown.PGFee != 1085 || checkoutResp.Data.Breakdown.TotalCharged != 156085 {
		t.Fatalf("unexpected breakdown: %+v", checkoutResp.Data.Breakdown)
	}

	webhookBody := map[string]any{
		"id":          "inv_test_01",
		"external_id": checkoutResp.Data.ExternalID,
		"status":      "PAID",
		"amount":      156085,
	}
	wRaw, _ := json.Marshal(webhookBody)
	wReq := httptest.NewRequest(http.MethodPost, "/api/v1/webhooks/xendit", bytes.NewReader(wRaw))
	wReq.Header.Set("Content-Type", "application/json")
	wReq.Header.Set("x-callback-token", "xnd_webhook_verification_token_2026")
	wRec := httptest.NewRecorder()
	srv.ServeHTTP(wRec, wReq)

	if wRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK from webhook, got %d: %s", wRec.Code, wRec.Body.String())
	}

	tReq := httptest.NewRequest(http.MethodGet, "/api/v1/transparency/windah_gaming", nil)
	tRec := httptest.NewRecorder()
	srv.ServeHTTP(tRec, tReq)
	if tRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK from transparency endpoint, got %d", tRec.Code)
	}
}
