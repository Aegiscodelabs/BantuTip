package http

import (
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"saas-charity-stream/internal/config"
	"saas-charity-stream/internal/delivery/ws"
	"saas-charity-stream/internal/domain"
	"saas-charity-stream/internal/usecase"
)

type Handler struct {
	cfg        *config.Config
	repo       domain.Repository
	checkoutUC *usecase.CheckoutUsecase
	webhookUC  *usecase.WebhookUsecase
	platformUC *usecase.PlatformUsecase
	wsHub      *ws.Hub
}

func NewHandler(
	cfg *config.Config,
	repo domain.Repository,
	checkoutUC *usecase.CheckoutUsecase,
	webhookUC *usecase.WebhookUsecase,
	platformUC *usecase.PlatformUsecase,
	wsHub *ws.Hub,
) *Handler {
	return &Handler{
		cfg:        cfg,
		repo:       repo,
		checkoutUC: checkoutUC,
		webhookUC:  webhookUC,
		platformUC: platformUC,
		wsHub:      wsHub,
	}
}

func (h *Handler) Routes() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/v1/health", h.handleHealth)

	mux.HandleFunc("POST /api/v1/auth/register", h.handleRegister)
	mux.HandleFunc("POST /api/v1/auth/login", h.handleLogin)
	mux.HandleFunc("GET /api/v1/auth/me", h.handleMe)
	mux.HandleFunc("GET /api/v1/users", h.handleListUsers)
	mux.HandleFunc("GET /api/v1/donor/history", h.handleDonorHistory)

	mux.HandleFunc("POST /api/v1/checkout", h.handleCheckout)
	mux.HandleFunc("POST /api/v1/checkout/preview", h.handleCheckoutPreview)
	mux.HandleFunc("POST /api/v1/webhooks/xendit", h.handleXenditWebhook)
	mux.HandleFunc("POST /api/v1/sandbox/simulate-payment", h.handleSandboxSimulatePayment)

	mux.HandleFunc("GET /api/v1/streamers/{username}", h.handleGetStreamerProfile)
	mux.HandleFunc("PATCH /api/v1/streamers/{username}/milestone", h.handleUpdatePersonalMilestone)
	mux.HandleFunc("GET /api/v1/streamers/{username}/tax-recap", h.handleGetTaxRecap)
	mux.HandleFunc("GET /api/v1/transparency/{username}", h.handleGetTransparency)

	mux.HandleFunc("GET /api/v1/foundations", h.handleListFoundations)
	mux.HandleFunc("POST /api/v1/foundations", h.handleCreateFoundation)
	mux.HandleFunc("PATCH /api/v1/admin/foundations/{id}/verify", h.handleVerifyFoundation)
	mux.HandleFunc("PATCH /api/v1/admin/streamers/{id}/verify", h.handleVerifyStreamer)

	mux.HandleFunc("GET /api/v1/campaigns", h.handleListCampaigns)
	mux.HandleFunc("POST /api/v1/campaigns", h.handleCreateCampaign)
	mux.HandleFunc("POST /api/v1/sessions", h.handleCreateSession)

	mux.HandleFunc("GET /api/v1/wallets", h.handleListWallets)
	mux.HandleFunc("GET /api/v1/ledger", h.handleListLedger)
	mux.HandleFunc("GET /api/v1/payouts", h.handleListPayouts)
	mux.HandleFunc("POST /api/v1/payouts", h.handleCreatePayout)

	mux.HandleFunc("GET /api/v1/overlay/{stream_key}/state", h.handleOverlayState)
	mux.HandleFunc("GET /api/v1/overlay/{stream_key}/events", h.handleOverlayRecentEvents)
	mux.HandleFunc("POST /api/v1/overlay/{stream_key}/test-alert", h.handleOverlayTestAlert)
	mux.HandleFunc("GET /ws/overlay/{stream_key}", h.handleOverlayWS)

	return corsMiddleware(mux)
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-callback-token")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]any{
		"status":  "error",
		"message": message,
	})
}

func (h *Handler) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":    "ok",
		"service":   "saas-charity-stream-api",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
	})
}

func (h *Handler) handleRegister(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Username               string          `json:"username"`
		Email                  string          `json:"email"`
		Password               string          `json:"password"`
		Role                   domain.UserRole `json:"role"`
		PersonalMilestoneTitle string          `json:"personal_milestone_title"`
		PersonalTargetAmount   int64           `json:"personal_target_amount"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	body.Username = strings.TrimSpace(body.Username)
	body.Email = strings.TrimSpace(body.Email)
	if body.Username == "" || body.Email == "" || len(body.Password) < 4 {
		writeError(w, http.StatusBadRequest, "username, email, dan password (minimal 4 karakter) wajib diisi")
		return
	}
	if body.Role == "" {
		body.Role = domain.RoleStreamer
	}

	user := &domain.User{
		Username:               body.Username,
		Email:                  body.Email,
		PasswordHash:           body.Password,
		Role:                   body.Role,
		PersonalMilestoneTitle: body.PersonalMilestoneTitle,
		PersonalTargetAmount:   body.PersonalTargetAmount,
	}
	if err := h.repo.CreateUser(r.Context(), user); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if user.Role == domain.RoleStreamer {
		_, _ = h.repo.EnsureWallet(r.Context(), user.ID, domain.WalletStreamerPersonal)
	}
	token, _ := GenerateJWT(h.cfg.JWTSecret, user)
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data": map[string]any{
			"user":  user,
			"token": token,
		},
	})
}

func (h *Handler) handleLogin(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	user, err := h.repo.GetUserByUsername(r.Context(), strings.TrimSpace(body.Username))
	if err != nil {
		user, err = h.repo.GetUserByEmail(r.Context(), strings.TrimSpace(body.Username))
	}
	if err != nil || user.PasswordHash != body.Password {
		writeError(w, http.StatusUnauthorized, "username/email atau password salah")
		return
	}
	token, err := GenerateJWT(h.cfg.JWTSecret, user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token autentikasi")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data": map[string]any{
			"user":  user,
			"token": token,
		},
	})
}

func (h *Handler) handleMe(w http.ResponseWriter, r *http.Request) {
	auth := strings.TrimSpace(r.Header.Get("Authorization"))
	token := strings.TrimPrefix(auth, "Bearer ")
	claims, err := VerifyJWT(h.cfg.JWTSecret, token)
	if err != nil {
		writeError(w, http.StatusUnauthorized, err.Error())
		return
	}
	user, err := h.repo.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "pengguna tidak ditemukan")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   user,
	})
}

func (h *Handler) handleListUsers(w http.ResponseWriter, r *http.Request) {
	users, err := h.repo.ListUsers(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   users,
	})
}

func (h *Handler) handleDonorHistory(w http.ResponseWriter, r *http.Request) {
	email := strings.TrimSpace(r.URL.Query().Get("email"))
	if email == "" {
		writeError(w, http.StatusBadRequest, "parameter query email wajib diisi")
		return
	}
	txs, err := h.repo.ListTransactionsByDonorEmail(r.Context(), email)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if txs == nil {
		txs = []domain.Transaction{}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   txs,
	})
}

func (h *Handler) handleCheckoutPreview(w http.ResponseWriter, r *http.Request) {
	var req domain.CheckoutRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	breakdown := usecase.CalculateSplitBreakdown(req.StreamerAmount, req.CharityAmount, req.PlatformTipAmount, req.CoverPGFee)
	donationType := usecase.DetermineDonationType(req.StreamerAmount, req.CharityAmount)
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data": map[string]any{
			"donation_type": donationType,
			"breakdown":     breakdown,
		},
	})
}

func (h *Handler) handleCheckout(w http.ResponseWriter, r *http.Request) {
	var req domain.CheckoutRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "payload JSON tidak valid")
		return
	}
	resp, err := h.checkoutUC.CreateCheckout(r.Context(), &req)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   resp,
	})
}

func (h *Handler) handleXenditWebhook(w http.ResponseWriter, r *http.Request) {
	callbackToken := r.Header.Get("x-callback-token")
	if !h.webhookUC.VerifyCallbackToken(callbackToken) {
		writeError(w, http.StatusUnauthorized, "x-callback-token tidak valid")
		return
	}

	var payload domain.XenditWebhookPayload
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		writeError(w, http.StatusBadRequest, "payload webhook tidak valid")
		return
	}

	event, duplicate, err := h.webhookUC.ProcessXenditWebhook(r.Context(), &payload)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"status":        "success",
		"idempotent":    duplicate,
		"overlay_event": event,
	})
}

func (h *Handler) handleSandboxSimulatePayment(w http.ResponseWriter, r *http.Request) {
	var body struct {
		ExternalID string `json:"external_id"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil || strings.TrimSpace(body.ExternalID) == "" {
		writeError(w, http.StatusBadRequest, "external_id wajib diisi")
		return
	}
	tx, err := h.repo.GetTransactionByExternalID(r.Context(), body.ExternalID)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}

	ev, duplicate, err := h.webhookUC.ProcessXenditWebhook(r.Context(), &domain.XenditWebhookPayload{
		ID:         tx.XenditInvoiceID,
		ExternalID: tx.ExternalID,
		Status:     "PAID",
		Amount:     tx.TotalChargedAmount,
		PaidAt:     time.Now().UTC().Format(time.RFC3339),
	})
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":        "success",
		"idempotent":    duplicate,
		"overlay_event": ev,
	})
}

func (h *Handler) handleGetStreamerProfile(w http.ResponseWriter, r *http.Request) {
	username := r.PathValue("username")
	data, err := h.platformUC.GetStreamerPublicProfile(r.Context(), username)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   data,
	})
}

func (h *Handler) handleUpdatePersonalMilestone(w http.ResponseWriter, r *http.Request) {
	username := r.PathValue("username")
	u, err := h.repo.GetUserByUsername(r.Context(), username)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	var body struct {
		Title        string `json:"personal_milestone_title"`
		TargetAmount int64  `json:"personal_target_amount"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil || strings.TrimSpace(body.Title) == "" || body.TargetAmount <= 0 {
		writeError(w, http.StatusBadRequest, "judul dan target milestone pribadi wajib valid")
		return
	}
	if err := h.repo.UpdateStreamerMilestone(r.Context(), u.ID, strings.TrimSpace(body.Title), body.TargetAmount); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	updated, _ := h.repo.GetUserByID(r.Context(), u.ID)
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   updated,
	})
}

func (h *Handler) handleGetTaxRecap(w http.ResponseWriter, r *http.Request) {
	username := r.PathValue("username")
	report, err := h.platformUC.GetStreamerTaxRecap(r.Context(), username)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   report,
	})
}

func (h *Handler) handleGetTransparency(w http.ResponseWriter, r *http.Request) {
	username := r.PathValue("username")
	report, err := h.platformUC.GetPublicTransparencyReport(r.Context(), username)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   report,
	})
}

func (h *Handler) handleListFoundations(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.ListFoundations(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   list,
	})
}

func (h *Handler) handleCreateFoundation(w http.ResponseWriter, r *http.Request) {
	var f domain.Foundation
	if err := json.NewDecoder(r.Body).Decode(&f); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if err := h.platformUC.RegisterFoundation(r.Context(), &f); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   f,
	})
}

func (h *Handler) handleVerifyFoundation(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var body struct {
		Verified bool `json:"is_verified"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	f, err := h.platformUC.VerifyFoundation(r.Context(), id, body.Verified)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   f,
	})
}

func (h *Handler) handleVerifyStreamer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var body struct {
		Verified bool `json:"is_kyc_verified"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	u, err := h.platformUC.VerifyStreamerKYC(r.Context(), id, body.Verified)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   u,
	})
}

func (h *Handler) handleListCampaigns(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.ListCampaigns(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   list,
	})
}

func (h *Handler) handleCreateCampaign(w http.ResponseWriter, r *http.Request) {
	var c domain.CharityCampaign
	if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if err := h.platformUC.CreateCampaign(r.Context(), &c); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   c,
	})
}

func (h *Handler) handleCreateSession(w http.ResponseWriter, r *http.Request) {
	var s domain.StreamerCharitySession
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if err := h.platformUC.CreateStreamerSession(r.Context(), &s); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   s,
	})
}

func (h *Handler) handleListWallets(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.ListWallets(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   list,
	})
}

func (h *Handler) handleListLedger(w http.ResponseWriter, r *http.Request) {
	walletID := strings.TrimSpace(r.URL.Query().Get("wallet_id"))
	entries, err := h.repo.ListLedgerEntries(r.Context(), walletID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if entries == nil {
		entries = []domain.LedgerEntry{}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   entries,
	})
}

func (h *Handler) handleListPayouts(w http.ResponseWriter, r *http.Request) {
	ownerID := strings.TrimSpace(r.URL.Query().Get("owner_id"))
	payouts, err := h.repo.ListPayouts(r.Context(), ownerID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if payouts == nil {
		payouts = []domain.Payout{}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   payouts,
	})
}

func (h *Handler) handleCreatePayout(w http.ResponseWriter, r *http.Request) {
	var p domain.Payout
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	created, err := h.platformUC.CreatePayout(r.Context(), &p)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   created,
	})
}

func (h *Handler) handleOverlayState(w http.ResponseWriter, r *http.Request) {
	streamKey := r.PathValue("stream_key")
	state, err := h.platformUC.GetOverlayState(r.Context(), streamKey)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   state,
	})
}

func (h *Handler) handleOverlayRecentEvents(w http.ResponseWriter, r *http.Request) {
	streamKey := r.PathValue("stream_key")
	events := h.wsHub.RecentEvents(streamKey)
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   events,
	})
}

func (h *Handler) handleOverlayTestAlert(w http.ResponseWriter, r *http.Request) {
	streamKey := r.PathValue("stream_key")
	var body struct {
		Category      domain.DonationType `json:"donation_category"`
		DonorName     string              `json:"donor_name"`
		Message       string              `json:"message"`
		StreamerTip   int64               `json:"streamer_tip"`
		CharityAmount int64               `json:"charity_donation"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	ev, err := h.platformUC.TriggerTestAlert(r.Context(), streamKey, body.Category, body.DonorName, body.Message, body.StreamerTip, body.CharityAmount)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   ev,
	})
}

func (h *Handler) handleOverlayWS(w http.ResponseWriter, r *http.Request) {
	streamKey := r.PathValue("stream_key")
	h.wsHub.ServeWS(w, r, streamKey)
}
