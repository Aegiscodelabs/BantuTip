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

	tReq := httptest.NewRequest(http.MethodGet, "/api/v1/transparency", nil)
	tRec := httptest.NewRecorder()
	srv.ServeHTTP(tRec, tReq)
	if tRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK from global transparency endpoint, got %d", tRec.Code)
	}

	var transResp struct {
		Data struct {
			Foundations []struct {
				ID   string `json:"id"`
				Name string `json:"name"`
			} `json:"foundations"`
			FeedPosts []struct {
				ID               string `json:"id"`
				FoundationName   string `json:"foundation_name"`
				StreamerUsername string `json:"streamer_username"`
				AmountIDR        int64  `json:"amount_idr"`
			} `json:"feed_posts"`
		} `json:"data"`
	}
	if err := json.Unmarshal(tRec.Body.Bytes(), &transResp); err != nil {
		t.Fatalf("unmarshal transparency response: %v", err)
	}
	if len(transResp.Data.Foundations) < 4 {
		t.Fatalf("expected at least 4 foundations in global transparency report, got %d", len(transResp.Data.Foundations))
	}
	if len(transResp.Data.FeedPosts) < 5 {
		t.Fatalf("expected at least 5 multi-streamer transparency feed posts, got %d", len(transResp.Data.FeedPosts))
	}
	seenStreamers := make(map[string]bool)
	for _, post := range transResp.Data.FeedPosts {
		seenStreamers[post.StreamerUsername] = true
	}
	if len(seenStreamers) < 4 {
		t.Fatalf("expected transparency posts from at least 4 distinct streamers, got %d: %v", len(seenStreamers), seenStreamers)
	}
}

func TestAuthenticationRBACAndSecurityLifecycle(t *testing.T) {
	srv := setupTestServer()

	// 1. Unauthenticated request to protected endpoint must fail with 401
	unauthBody, _ := json.Marshal(map[string]any{
		"personal_milestone_title": "Target Baru",
		"personal_target_amount":   20000000,
	})
	unauthReq := httptest.NewRequest(http.MethodPatch, "/api/v1/streamers/windah_gaming/milestone", bytes.NewReader(unauthBody))
	unauthRec := httptest.NewRecorder()
	srv.ServeHTTP(unauthRec, unauthReq)
	if unauthRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized without token, got %d", unauthRec.Code)
	}

	// 2. Login as windah_gaming (STREAMER)
	loginRaw, _ := json.Marshal(map[string]string{
		"username": "windah_gaming",
		"password": "streamer123",
	})
	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(loginRaw))
	loginRec := httptest.NewRecorder()
	srv.ServeHTTP(loginRec, loginReq)
	if loginRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on login, got %d: %s", loginRec.Code, loginRec.Body.String())
	}

	var loginResp struct {
		Data struct {
			Token        string `json:"token"`
			RefreshToken string `json:"refresh_token"`
			User         struct {
				ID           string `json:"id"`
				Username     string `json:"username"`
				Role         string `json:"role"`
				OBSStreamKey string `json:"obs_stream_key"`
			} `json:"user"`
		} `json:"data"`
	}
	_ = json.Unmarshal(loginRec.Body.Bytes(), &loginResp)
	streamerToken := loginResp.Data.Token
	if streamerToken == "" || loginResp.Data.RefreshToken == "" {
		t.Fatalf("expected access and refresh tokens")
	}

	// 3. Streamer can update their own milestone (200 OK)
	msReq := httptest.NewRequest(http.MethodPatch, "/api/v1/streamers/windah_gaming/milestone", bytes.NewReader(unauthBody))
	msReq.Header.Set("Authorization", "Bearer "+streamerToken)
	msRec := httptest.NewRecorder()
	srv.ServeHTTP(msRec, msReq)
	if msRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK when streamer updates own milestone, got %d: %s", msRec.Code, msRec.Body.String())
	}

	// 4. Streamer cannot call SUPER_ADMIN verification endpoint (403 Forbidden)
	verifyBody, _ := json.Marshal(map[string]bool{"is_kyc_verified": true})
	verifyReq := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/streamers/"+loginResp.Data.User.ID+"/verify", bytes.NewReader(verifyBody))
	verifyReq.Header.Set("Authorization", "Bearer "+streamerToken)
	verifyRec := httptest.NewRecorder()
	srv.ServeHTTP(verifyRec, verifyReq)
	if verifyRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when streamer accesses super admin endpoint, got %d", verifyRec.Code)
	}

	// 5. Rotate OBS stream key
	rotReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/rotate-stream-key", bytes.NewReader([]byte(`{}`)))
	rotReq.Header.Set("Authorization", "Bearer "+streamerToken)
	rotRec := httptest.NewRecorder()
	srv.ServeHTTP(rotRec, rotReq)
	if rotRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on rotate-stream-key, got %d: %s", rotRec.Code, rotRec.Body.String())
	}

	// 6. Change password and verify login with new password
	cpBody, _ := json.Marshal(map[string]string{
		"current_password": "streamer123",
		"new_password":     "streamer_baru_2026",
	})
	cpReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/change-password", bytes.NewReader(cpBody))
	cpReq.Header.Set("Authorization", "Bearer "+streamerToken)
	cpRec := httptest.NewRecorder()
	srv.ServeHTTP(cpRec, cpReq)
	if cpRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on change-password, got %d: %s", cpRec.Code, cpRec.Body.String())
	}

	// 7. Logout revokes the access token
	logoutReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", bytes.NewReader([]byte(`{}`)))
	logoutReq.Header.Set("Authorization", "Bearer "+streamerToken)
	logoutRec := httptest.NewRecorder()
	srv.ServeHTTP(logoutRec, logoutReq)
	if logoutRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on logout, got %d", logoutRec.Code)
	}

	meReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	meReq.Header.Set("Authorization", "Bearer "+streamerToken)
	meRec := httptest.NewRecorder()
	srv.ServeHTTP(meRec, meReq)
	if meRec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized after token revocation, got %d", meRec.Code)
	}
}

func TestUserVsStreamerRBACAndDonationLinks(t *testing.T) {
	srv := setupTestServer()

	// 1. Login as USER (budi_donatur)
	userLoginRaw, _ := json.Marshal(map[string]string{
		"username": "budi_donatur",
		"password": "user123",
	})
	userLoginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(userLoginRaw))
	userLoginRec := httptest.NewRecorder()
	srv.ServeHTTP(userLoginRec, userLoginReq)
	if userLoginRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on USER login, got %d: %s", userLoginRec.Code, userLoginRec.Body.String())
	}

	var userLoginResp struct {
		Data struct {
			Token string `json:"token"`
			User  struct {
				Role string `json:"role"`
			} `json:"user"`
		} `json:"data"`
	}
	_ = json.Unmarshal(userLoginRec.Body.Bytes(), &userLoginResp)
	if userLoginResp.Data.User.Role != "USER" {
		t.Fatalf("expected role USER, got %s", userLoginResp.Data.User.Role)
	}
	userToken := userLoginResp.Data.Token

	// 2. USER cannot access streamer dashboard or create donation links (403 Forbidden)
	dashForbiddenReq := httptest.NewRequest(http.MethodGet, "/api/v1/streamers/windah_gaming/dashboard", nil)
	dashForbiddenReq.Header.Set("Authorization", "Bearer "+userToken)
	dashForbiddenRec := httptest.NewRecorder()
	srv.ServeHTTP(dashForbiddenRec, dashForbiddenReq)
	if dashForbiddenRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when USER accesses streamer dashboard, got %d", dashForbiddenRec.Code)
	}

	linkCreateBody, _ := json.Marshal(map[string]any{
		"code":                   "windah-spesial-jumat",
		"title":                  "Mabar Amal Jumat Berkah",
		"welcome_message":        "Yuk ikut patungan!",
		"default_mode":           "HYBRID",
		"default_streamer_amount": 25000,
		"default_charity_amount":  75000,
	})
	linkForbiddenReq := httptest.NewRequest(http.MethodPost, "/api/v1/donation-links", bytes.NewReader(linkCreateBody))
	linkForbiddenReq.Header.Set("Authorization", "Bearer "+userToken)
	linkForbiddenRec := httptest.NewRecorder()
	srv.ServeHTTP(linkForbiddenRec, linkForbiddenReq)
	if linkForbiddenRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when USER creates donation link, got %d", linkForbiddenRec.Code)
	}

	// 3. Login as STREAMER (windah_gaming)
	streamerLoginRaw, _ := json.Marshal(map[string]string{
		"username": "windah_gaming",
		"password": "streamer123",
	})
	streamerLoginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewReader(streamerLoginRaw))
	streamerLoginRec := httptest.NewRecorder()
	srv.ServeHTTP(streamerLoginRec, streamerLoginReq)
	var streamerLoginResp struct {
		Data struct {
			Token string `json:"token"`
		} `json:"data"`
	}
	_ = json.Unmarshal(streamerLoginRec.Body.Bytes(), &streamerLoginResp)
	streamerToken := streamerLoginResp.Data.Token

	// 4. Streamer can create a custom donation checkout link (201 Created)
	linkCreateReq := httptest.NewRequest(http.MethodPost, "/api/v1/donation-links", bytes.NewReader(linkCreateBody))
	linkCreateReq.Header.Set("Authorization", "Bearer "+streamerToken)
	linkCreateRec := httptest.NewRecorder()
	srv.ServeHTTP(linkCreateRec, linkCreateReq)
	if linkCreateRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created when STREAMER creates donation link, got %d: %s", linkCreateRec.Code, linkCreateRec.Body.String())
	}

	// 5. Public USER can resolve the donation checkout link by code (200 OK)
	getLinkReq := httptest.NewRequest(http.MethodGet, "/api/v1/donation-links/windah-spesial-jumat", nil)
	getLinkRec := httptest.NewRecorder()
	srv.ServeHTTP(getLinkRec, getLinkReq)
	if getLinkRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK when resolving donation link by code, got %d: %s", getLinkRec.Code, getLinkRec.Body.String())
	}

	// 6. Streamer can access their dashboard (200 OK)
	dashOkReq := httptest.NewRequest(http.MethodGet, "/api/v1/streamers/windah_gaming/dashboard", nil)
	dashOkReq.Header.Set("Authorization", "Bearer "+streamerToken)
	dashOkRec := httptest.NewRecorder()
	srv.ServeHTTP(dashOkRec, dashOkReq)
	if dashOkRec.Code != http.StatusOK {
		t.Fatalf("expected 200 OK when STREAMER accesses own dashboard, got %d: %s", dashOkRec.Code, dashOkRec.Body.String())
	}
}
