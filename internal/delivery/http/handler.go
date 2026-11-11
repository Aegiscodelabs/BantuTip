package http

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"saas-charity-stream/internal/config"
	"saas-charity-stream/internal/delivery/ws"
	"saas-charity-stream/internal/domain"
	"saas-charity-stream/internal/usecase"
)

const authCookieName = "bantutip_token"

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
	mux.HandleFunc("POST /api/v1/auth/logout", h.handleLogout)
	mux.HandleFunc("POST /api/v1/auth/refresh", h.handleRefreshToken)
	mux.HandleFunc("GET /api/v1/auth/me", h.requireAuth(h.handleMe))
	mux.HandleFunc("POST /api/v1/auth/change-password", h.requireAuth(h.handleChangePassword))
	mux.HandleFunc("POST /api/v1/auth/rotate-stream-key", h.requireAuth(h.handleRotateStreamKey, domain.RoleStreamer, domain.RoleSuperAdmin))

	mux.HandleFunc("GET /api/v1/users", h.handleListUsers)
	mux.HandleFunc("GET /api/v1/donor/history", h.handleDonorHistory)

	mux.HandleFunc("POST /api/v1/checkout", h.handleCheckout)
	mux.HandleFunc("POST /api/v1/checkout/preview", h.handleCheckoutPreview)
	mux.HandleFunc("POST /api/v1/webhooks/xendit", h.handleXenditWebhook)
	mux.HandleFunc("POST /api/v1/sandbox/simulate-payment", h.handleSandboxSimulatePayment)

	mux.HandleFunc("GET /api/v1/streamers/{username}", h.handleGetStreamerProfile)
	mux.HandleFunc("GET /api/v1/streamers/{username}/dashboard", h.requireAuth(h.handleGetStreamerDashboard, domain.RoleStreamer, domain.RoleSuperAdmin))
	mux.HandleFunc("PATCH /api/v1/streamers/{username}/milestone", h.requireAuth(h.handleUpdatePersonalMilestone, domain.RoleStreamer, domain.RoleSuperAdmin))
	mux.HandleFunc("GET /api/v1/streamers/{username}/tax-recap", h.handleGetTaxRecap)
	mux.HandleFunc("GET /api/v1/transparency", h.handleGetTransparency)
	mux.HandleFunc("GET /api/v1/transparency/{username}", h.handleGetTransparency)
	mux.HandleFunc("POST /api/v1/transparency/posts", h.requireAuth(h.handleCreateTransparencyPost, domain.RoleStreamer, domain.RoleFoundationAdmin, domain.RoleSuperAdmin))
	mux.HandleFunc("POST /api/v1/transparency/{username}/posts", h.requireAuth(h.handleCreateTransparencyPost, domain.RoleStreamer, domain.RoleFoundationAdmin, domain.RoleSuperAdmin))

	mux.HandleFunc("GET /api/v1/donation-links", h.handleListDonationLinks)
	mux.HandleFunc("GET /api/v1/donation-links/{code}", h.handleGetDonationLinkByCode)
	mux.HandleFunc("POST /api/v1/donation-links", h.requireAuth(h.handleCreateDonationLink, domain.RoleStreamer, domain.RoleSuperAdmin))
	mux.HandleFunc("PATCH /api/v1/donation-links/{id}/toggle", h.requireAuth(h.handleToggleDonationLink, domain.RoleStreamer, domain.RoleSuperAdmin))

	mux.HandleFunc("GET /api/v1/foundations", h.handleListFoundations)
	mux.HandleFunc("POST /api/v1/foundations", h.requireAuth(h.handleCreateFoundation, domain.RoleFoundationAdmin, domain.RoleSuperAdmin))
	mux.HandleFunc("PATCH /api/v1/admin/foundations/{id}/verify", h.requireAuth(h.handleVerifyFoundation, domain.RoleSuperAdmin))
	mux.HandleFunc("PATCH /api/v1/admin/streamers/{id}/verify", h.requireAuth(h.handleVerifyStreamer, domain.RoleSuperAdmin))

	mux.HandleFunc("GET /api/v1/campaigns", h.handleListCampaigns)
	mux.HandleFunc("POST /api/v1/campaigns", h.requireAuth(h.handleCreateCampaign, domain.RoleFoundationAdmin, domain.RoleSuperAdmin))
	mux.HandleFunc("POST /api/v1/sessions", h.requireAuth(h.handleCreateSession, domain.RoleStreamer, domain.RoleSuperAdmin))

	mux.HandleFunc("GET /api/v1/wallets", h.handleListWallets)
	mux.HandleFunc("GET /api/v1/ledger", h.handleListLedger)
	mux.HandleFunc("GET /api/v1/payouts", h.handleListPayouts)
	mux.HandleFunc("POST /api/v1/payouts", h.requireAuth(h.handleCreatePayout, domain.RoleStreamer, domain.RoleFoundationAdmin, domain.RoleSuperAdmin))

	mux.HandleFunc("GET /api/v1/overlay/{stream_key}/state", h.handleOverlayState)
	mux.HandleFunc("GET /api/v1/overlay/{stream_key}/events", h.handleOverlayRecentEvents)
	mux.HandleFunc("POST /api/v1/overlay/{stream_key}/test-alert", h.handleOverlayTestAlert)
	mux.HandleFunc("GET /ws/overlay/{stream_key}", h.handleOverlayWS)

	return corsMiddleware(mux)
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
		} else {
			w.Header().Set("Access-Control-Allow-Origin", "*")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, x-callback-token")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func extractTokenFromRequest(r *http.Request) string {
	auth := strings.TrimSpace(r.Header.Get("Authorization"))
	if strings.HasPrefix(strings.ToLower(auth), "bearer ") {
		return strings.TrimSpace(auth[7:])
	}
	if cookie, err := r.Cookie(authCookieName); err == nil && strings.TrimSpace(cookie.Value) != "" {
		return strings.TrimSpace(cookie.Value)
	}
	return ""
}

func (h *Handler) authenticateRequest(r *http.Request) (*JWTClaims, error) {
	token := extractTokenFromRequest(r)
	if token == "" {
		return nil, errors.New("autentikasi diperlukan: silakan login terlebih dahulu")
	}
	claims, err := VerifyJWT(h.cfg.JWTSecret, token)
	if err != nil {
		return nil, err
	}
	if claims.TokenType == "REFRESH" {
		return nil, errors.New("refresh token tidak dapat digunakan langsung untuk mengakses resource")
	}
	return claims, nil
}

func (h *Handler) requireAuth(next func(http.ResponseWriter, *http.Request, *JWTClaims), allowedRoles ...domain.UserRole) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		claims, err := h.authenticateRequest(r)
		if err != nil {
			writeError(w, http.StatusUnauthorized, err.Error())
			return
		}
		if len(allowedRoles) > 0 {
			allowed := false
			for _, role := range allowedRoles {
				if claims.Role == role {
					allowed = true
					break
				}
			}
			if !allowed {
				writeError(w, http.StatusForbidden, "akses ditolak: peran akun Anda ("+string(claims.Role)+") tidak memiliki izin untuk aksi ini")
				return
			}
		}
		next(w, r, claims)
	}
}

func setAuthCookie(w http.ResponseWriter, token string, expiresAt int64) {
	http.SetCookie(w, &http.Cookie{
		Name:     authCookieName,
		Value:    token,
		Path:     "/",
		Expires:  time.Unix(expiresAt, 0).UTC(),
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
	})
}

func clearAuthCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     authCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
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
	dbMode := "in_memory"
	if h.cfg != nil && h.cfg.DatabaseURL != "" && !h.cfg.UseInMemoryDB {
		dbMode = "supabase_postgres"
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":    "ok",
		"service":   "saas-charity-stream-api",
		"database":  dbMode,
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
	if body.Username == "" || body.Email == "" || len(body.Password) < 6 {
		writeError(w, http.StatusBadRequest, "username, email, dan password (minimal 6 karakter) wajib diisi")
		return
	}
	if !strings.Contains(body.Email, "@") {
		writeError(w, http.StatusBadRequest, "format alamat email tidak valid")
		return
	}
	if body.Role == "" {
		body.Role = domain.RoleUser
	}
	if body.Role != domain.RoleUser && body.Role != domain.RoleStreamer && body.Role != domain.RoleFoundationAdmin {
		writeError(w, http.StatusBadRequest, "registrasi mandiri hanya diizinkan untuk peran USER, STREAMER, atau FOUNDATION_ADMIN")
		return
	}

	hashedPass, err := domain.HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mengenkripsi password")
		return
	}

	user := &domain.User{
		Username:               body.Username,
		Email:                  body.Email,
		PasswordHash:           hashedPass,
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
	accessToken, refreshToken, exp, err := GenerateTokenPair(h.cfg.JWTSecret, user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal menerbitkan token autentikasi")
		return
	}
	setAuthCookie(w, accessToken, exp)

	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data": map[string]any{
			"user":          user,
			"token":         accessToken,
			"refresh_token": refreshToken,
			"expires_at":    exp,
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
	identifier := strings.TrimSpace(body.Username)
	if identifier == "" || body.Password == "" {
		writeError(w, http.StatusBadRequest, "username/email dan password wajib diisi")
		return
	}
	user, err := h.repo.GetUserByUsername(r.Context(), identifier)
	if err != nil {
		user, err = h.repo.GetUserByEmail(r.Context(), identifier)
	}
	if err != nil || !domain.VerifyPassword(user.PasswordHash, body.Password) {
		writeError(w, http.StatusUnauthorized, "username/email atau password salah")
		return
	}
	accessToken, refreshToken, exp, err := GenerateTokenPair(h.cfg.JWTSecret, user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal membuat token autentikasi")
		return
	}
	setAuthCookie(w, accessToken, exp)

	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data": map[string]any{
			"user":          user,
			"token":         accessToken,
			"refresh_token": refreshToken,
			"expires_at":    exp,
		},
	})
}

func (h *Handler) handleLogout(w http.ResponseWriter, r *http.Request) {
	token := extractTokenFromRequest(r)
	if token != "" {
		if claims, err := VerifyJWT(h.cfg.JWTSecret, token); err == nil {
			RevokeToken(claims.JTI, claims.Exp)
		}
	}
	var body struct {
		RefreshToken string `json:"refresh_token"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	if strings.TrimSpace(body.RefreshToken) != "" {
		if rClaims, err := VerifyJWT(h.cfg.JWTSecret, body.RefreshToken); err == nil {
			RevokeToken(rClaims.JTI, rClaims.Exp)
		}
	}
	clearAuthCookie(w)
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "success",
		"message": "sesi autentikasi berhasil diakhiri",
	})
}

func (h *Handler) handleRefreshToken(w http.ResponseWriter, r *http.Request) {
	var body struct {
		RefreshToken string `json:"refresh_token"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	rawToken := strings.TrimSpace(body.RefreshToken)
	if rawToken == "" {
		rawToken = extractTokenFromRequest(r)
	}
	if rawToken == "" {
		writeError(w, http.StatusUnauthorized, "refresh_token wajib disertakan")
		return
	}
	claims, err := VerifyJWT(h.cfg.JWTSecret, rawToken)
	if err != nil {
		writeError(w, http.StatusUnauthorized, err.Error())
		return
	}
	user, err := h.repo.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "pengguna tidak ditemukan")
		return
	}
	RevokeToken(claims.JTI, claims.Exp)
	accessToken, newRefresh, exp, err := GenerateTokenPair(h.cfg.JWTSecret, user)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal memperbarui token")
		return
	}
	setAuthCookie(w, accessToken, exp)

	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data": map[string]any{
			"user":          user,
			"token":         accessToken,
			"refresh_token": newRefresh,
			"expires_at":    exp,
		},
	})
}

func (h *Handler) handleMe(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	user, err := h.repo.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "pengguna tidak ditemukan")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   user,
		"claims": claims,
	})
}

func (h *Handler) handleChangePassword(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	var body struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if len(body.NewPassword) < 6 {
		writeError(w, http.StatusBadRequest, "password baru minimal harus terdiri dari 6 karakter")
		return
	}
	user, err := h.repo.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusNotFound, "pengguna tidak ditemukan")
		return
	}
	if !domain.VerifyPassword(user.PasswordHash, body.CurrentPassword) {
		writeError(w, http.StatusUnauthorized, "password saat ini tidak sesuai")
		return
	}
	hashed, err := domain.HashPassword(body.NewPassword)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "gagal mengenkripsi password baru")
		return
	}
	if err := h.repo.UpdateUserPassword(r.Context(), user.ID, hashed); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "success",
		"message": "password akun berhasil diperbarui",
	})
}

func (h *Handler) handleRotateStreamKey(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	targetUserID := claims.UserID
	var body struct {
		UserID string `json:"user_id"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	if strings.TrimSpace(body.UserID) != "" && claims.Role == domain.RoleSuperAdmin {
		targetUserID = strings.TrimSpace(body.UserID)
	}
	newKey, err := h.repo.RotateUserStreamKey(r.Context(), targetUserID)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	updated, _ := h.repo.GetUserByID(r.Context(), targetUserID)
	writeJSON(w, http.StatusOK, map[string]any{
		"status":  "success",
		"message": "OBS Stream Key berhasil dirotasi",
		"data": map[string]any{
			"obs_stream_key": newKey,
			"user":           updated,
		},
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

func (h *Handler) handleUpdatePersonalMilestone(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	username := r.PathValue("username")
	if claims.Role == domain.RoleStreamer && !strings.EqualFold(claims.Username, username) {
		writeError(w, http.StatusForbidden, "akses ditolak: kreator hanya dapat mengubah target milestone miliknya sendiri")
		return
	}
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

func (h *Handler) handleCreateTransparencyPost(w http.ResponseWriter, r *http.Request, _ *JWTClaims) {
	username := strings.TrimSpace(r.PathValue("username"))
	var post domain.TransparencyFeedPost
	if err := json.NewDecoder(r.Body).Decode(&post); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if post.StreamerUsername == "" {
		post.StreamerUsername = username
	}
	if strings.TrimSpace(post.FoundationName) == "" || post.Amount <= 0 || strings.TrimSpace(post.Caption) == "" {
		writeError(w, http.StatusBadRequest, "nama yayasan, nominal dana transparansi, dan deskripsi laporan wajib diisi")
		return
	}
	if post.FoundationHandle == "" {
		handle := strings.ToLower(strings.TrimSpace(post.FoundationName))
		handle = strings.ReplaceAll(handle, " ", "_")
		post.FoundationHandle = handle
	}
	if post.PUBKemensosNumber == "" {
		post.PUBKemensosNumber = "PUB-KEMENSOS/312/2026"
	}
	post.IsVerified = true
	if post.Category == "" {
		post.Category = "DISBURSEMENT"
	}
	if post.AuditReplyNote == "" {
		post.AuditReplyNote = "Diverifikasi oleh Dual-Ledger Engine: Mutasi dana amal tercatat pada CHARITY_ESCROW (0% komisi platform)."
	}
	if err := h.repo.CreateTransparencyPost(r.Context(), &post); err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   post,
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

func (h *Handler) handleCreateFoundation(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	var f domain.Foundation
	if err := json.NewDecoder(r.Body).Decode(&f); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if f.AdminUserID == "" {
		f.AdminUserID = claims.UserID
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

func (h *Handler) handleVerifyFoundation(w http.ResponseWriter, r *http.Request, _ *JWTClaims) {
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

func (h *Handler) handleVerifyStreamer(w http.ResponseWriter, r *http.Request, _ *JWTClaims) {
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

func (h *Handler) handleCreateCampaign(w http.ResponseWriter, r *http.Request, _ *JWTClaims) {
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

func (h *Handler) handleCreateSession(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	var s domain.StreamerCharitySession
	if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if s.StreamerID == "" {
		s.StreamerID = claims.UserID
	}
	if claims.Role == domain.RoleStreamer && s.StreamerID != claims.UserID {
		writeError(w, http.StatusForbidden, "akses ditolak: kreator hanya dapat membuka sesi amal untuk akunnya sendiri")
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

func (h *Handler) handleCreatePayout(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	var p domain.Payout
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	if p.PayoutType == domain.PayoutCharityDisbursement {
		if claims.Role != domain.RoleFoundationAdmin && claims.Role != domain.RoleSuperAdmin {
			writeError(w, http.StatusForbidden, "akses ditolak: pencairan dana escrow yayasan hanya dapat dilakukan oleh FOUNDATION_ADMIN atau SUPER_ADMIN")
			return
		}
	} else {
		if claims.Role != domain.RoleStreamer && claims.Role != domain.RoleSuperAdmin {
			writeError(w, http.StatusForbidden, "akses ditolak: penarikan saldo kreator hanya dapat dilakukan oleh STREAMER atau SUPER_ADMIN")
			return
		}
		if claims.Role == domain.RoleStreamer && p.OwnerID != "" && p.OwnerID != claims.UserID {
			writeError(w, http.StatusForbidden, "akses ditolak: kreator hanya dapat menarik saldo dari dompet pribadinya sendiri")
			return
		}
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

func (h *Handler) handleGetDonationLinkByCode(w http.ResponseWriter, r *http.Request) {
	code := strings.TrimSpace(r.PathValue("code"))
	if code == "" {
		writeError(w, http.StatusBadRequest, "kode link donasi wajib diisi")
		return
	}
	link, err := h.repo.GetDonationLinkByCode(r.Context(), code)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	if !link.IsActive {
		writeError(w, http.StatusNotFound, "link checkout donasi ini sedang dinonaktifkan oleh streamer")
		return
	}
	profile, err := h.platformUC.GetStreamerPublicProfile(r.Context(), link.StreamerUsername)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data": map[string]any{
			"link":    link,
			"profile": profile,
		},
	})
}

func (h *Handler) handleListDonationLinks(w http.ResponseWriter, r *http.Request) {
	streamerID := strings.TrimSpace(r.URL.Query().Get("streamer_id"))
	username := strings.TrimSpace(r.URL.Query().Get("username"))
	if streamerID == "" && username != "" {
		if u, err := h.repo.GetUserByUsername(r.Context(), username); err == nil {
			streamerID = u.ID
		}
	}
	links, err := h.repo.ListDonationLinksByStreamer(r.Context(), streamerID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, err.Error())
		return
	}
	if links == nil {
		links = []domain.DonationLink{}
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   links,
	})
}

func (h *Handler) handleCreateDonationLink(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	var body struct {
		Code                  string              `json:"code"`
		StreamerID            string              `json:"streamer_id"`
		CharitySessionID      string              `json:"charity_session_id"`
		Title                 string              `json:"title"`
		WelcomeMessage        string              `json:"welcome_message"`
		DefaultMode           domain.DonationType `json:"default_mode"`
		DefaultStreamerAmount int64               `json:"default_streamer_amount"`
		DefaultCharityAmount  int64               `json:"default_charity_amount"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	streamerID := strings.TrimSpace(body.StreamerID)
	if streamerID == "" || claims.Role == domain.RoleStreamer {
		streamerID = claims.UserID
	}
	code := strings.ToLower(strings.TrimSpace(body.Code))
	title := strings.TrimSpace(body.Title)
	if code == "" || title == "" {
		writeError(w, http.StatusBadRequest, "kode slug link dan judul halaman donasi wajib diisi")
		return
	}
	for _, ch := range code {
		if !((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch == '-' || ch == '_') {
			writeError(w, http.StatusBadRequest, "kode link hanya boleh berisi huruf kecil, angka, tanda hubung (-), atau garis bawah (_)")
			return
		}
	}
	sessionID := strings.TrimSpace(body.CharitySessionID)
	if sessionID == "" {
		if sess, err := h.repo.GetActiveSessionByStreamer(r.Context(), streamerID); err == nil && sess != nil {
			sessionID = sess.ID
		}
	}
	mode := body.DefaultMode
	switch strings.ToUpper(string(mode)) {
	case "PERSONAL_ONLY", "STREAMER_ONLY":
		mode = domain.DonationPersonalOnly
	case "CHARITY_ONLY":
		mode = domain.DonationCharityOnly
	default:
		mode = domain.DonationHybridSplit
	}

	link := &domain.DonationLink{
		Code:                  code,
		StreamerID:            streamerID,
		CharitySessionID:      sessionID,
		Title:                 title,
		WelcomeMessage:        strings.TrimSpace(body.WelcomeMessage),
		DefaultMode:           mode,
		DefaultStreamerAmount: body.DefaultStreamerAmount,
		DefaultCharityAmount:  body.DefaultCharityAmount,
		IsActive:              true,
	}
	if err := h.repo.CreateDonationLink(r.Context(), link); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"status": "success",
		"data":   link,
	})
}

func (h *Handler) handleToggleDonationLink(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	id := strings.TrimSpace(r.PathValue("id"))
	var body struct {
		IsActive bool `json:"is_active"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		writeError(w, http.StatusBadRequest, "format JSON tidak valid")
		return
	}
	ownerFilter := ""
	if claims.Role == domain.RoleStreamer {
		ownerFilter = claims.UserID
	}
	updated, err := h.repo.ToggleDonationLink(r.Context(), id, ownerFilter, body.IsActive)
	if err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data":   updated,
	})
}

func (h *Handler) handleGetStreamerDashboard(w http.ResponseWriter, r *http.Request, claims *JWTClaims) {
	username := strings.TrimSpace(r.PathValue("username"))
	if claims.Role == domain.RoleStreamer && !strings.EqualFold(claims.Username, username) {
		writeError(w, http.StatusForbidden, "akses ditolak: streamer hanya dapat melihat dasbor miliknya sendiri")
		return
	}
	u, err := h.repo.GetUserByUsername(r.Context(), username)
	if err != nil {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	personalWallet, _ := h.repo.GetWalletByOwner(r.Context(), u.ID, domain.WalletStreamerPersonal)
	activeSession, _ := h.repo.GetActiveSessionByStreamer(r.Context(), u.ID)
	txs, _ := h.repo.ListTransactionsByStreamer(r.Context(), u.ID)
	payouts, _ := h.repo.ListPayouts(r.Context(), u.ID)
	topPersonal, topCharity, _ := h.repo.GetDualLeaderboards(r.Context(), u.ID)
	links, _ := h.repo.ListDonationLinksByStreamer(r.Context(), u.ID)

	var totalPaidCount int
	var totalStreamerGross, totalStreamerNet, totalCharityGross, totalPlatformTip int64
	var paidTxs []domain.Transaction

	for _, tx := range txs {
		if tx.Status != domain.TxStatusPaid {
			continue
		}
		totalPaidCount++
		totalPlatformTip += tx.PlatformTipAmount
		for _, a := range tx.Allocations {
			if a.AllocationTarget == domain.TargetStreamer {
				totalStreamerGross += a.GrossAmount
				totalStreamerNet += a.NetAmount
			} else if a.AllocationTarget == domain.TargetCharity {
				totalCharityGross += a.GrossAmount
			}
		}
		paidTxs = append(paidTxs, tx)
	}
	if paidTxs == nil {
		paidTxs = []domain.Transaction{}
	}

	var totalWithdrawn int64
	var streamerPayouts []domain.Payout
	for _, p := range payouts {
		if p.PayoutType == domain.PayoutStreamerWithdrawal {
			totalWithdrawn += p.Amount
			streamerPayouts = append(streamerPayouts, p)
		}
	}
	if streamerPayouts == nil {
		streamerPayouts = []domain.Payout{}
	}
	if topPersonal == nil {
		topPersonal = []domain.LeaderboardEntry{}
	}
	if topCharity == nil {
		topCharity = []domain.LeaderboardEntry{}
	}
	if links == nil {
		links = []domain.DonationLink{}
	}
	var availableBalance int64
	if personalWallet != nil {
		availableBalance = personalWallet.Balance
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"status": "success",
		"data": map[string]any{
			"streamer":        u,
			"personal_wallet": personalWallet,
			"active_session":  activeSession,
			"incoming_summary": map[string]any{
				"total_paid_transactions": totalPaidCount,
				"total_streamer_gross":    totalStreamerGross,
				"total_streamer_net":      totalStreamerNet,
				"total_charity_gross":     totalCharityGross,
				"total_platform_tip":      totalPlatformTip,
			},
			"withdrawal_summary": map[string]any{
				"available_balance":      availableBalance,
				"total_withdrawn_amount": totalWithdrawn,
				"total_withdrawal_count": len(streamerPayouts),
			},
			"incoming_transactions": paidTxs,
			"withdrawals":           streamerPayouts,
			"top_personal_donors":   topPersonal,
			"top_charity_donors":    topCharity,
			"donation_links":        links,
		},
	})
}
