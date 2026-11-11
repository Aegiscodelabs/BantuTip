package http

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"strings"
	"sync"
	"time"

	"saas-charity-stream/internal/domain"
)

type JWTClaims struct {
	JTI       string          `json:"jti"`
	UserID    string          `json:"user_id"`
	Username  string          `json:"username"`
	Email     string          `json:"email"`
	Role      domain.UserRole `json:"role"`
	TokenType string          `json:"token_type"`
	Iat       int64           `json:"iat"`
	Exp       int64           `json:"exp"`
}

var (
	revokedTokensMu sync.RWMutex
	revokedTokens   = make(map[string]int64)
)

func newTokenID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func RevokeToken(jti string, exp int64) {
	if strings.TrimSpace(jti) == "" {
		return
	}
	now := time.Now().UTC().Unix()
	revokedTokensMu.Lock()
	defer revokedTokensMu.Unlock()
	for k, expiry := range revokedTokens {
		if expiry < now {
			delete(revokedTokens, k)
		}
	}
	revokedTokens[jti] = exp
}

func IsTokenRevoked(jti string) bool {
	if strings.TrimSpace(jti) == "" {
		return false
	}
	revokedTokensMu.RLock()
	exp, exists := revokedTokens[jti]
	revokedTokensMu.RUnlock()
	if !exists {
		return false
	}
	return time.Now().UTC().Unix() <= exp
}

func GenerateJWT(secret string, user *domain.User) (string, error) {
	access, _, _, err := GenerateTokenPair(secret, user)
	return access, err
}

func GenerateTokenPair(secret string, user *domain.User) (accessToken string, refreshToken string, expiresAt int64, err error) {
	now := time.Now().UTC()
	accessExp := now.Add(24 * time.Hour).Unix()
	refreshExp := now.Add(7 * 24 * time.Hour).Unix()

	accessClaims := JWTClaims{
		JTI:       newTokenID(),
		UserID:    user.ID,
		Username:  user.Username,
		Email:     user.Email,
		Role:      user.Role,
		TokenType: "ACCESS",
		Iat:       now.Unix(),
		Exp:       accessExp,
	}
	accessToken, err = signClaims(secret, accessClaims)
	if err != nil {
		return "", "", 0, err
	}

	refreshClaims := JWTClaims{
		JTI:       newTokenID(),
		UserID:    user.ID,
		Username:  user.Username,
		Email:     user.Email,
		Role:      user.Role,
		TokenType: "REFRESH",
		Iat:       now.Unix(),
		Exp:       refreshExp,
	}
	refreshToken, err = signClaims(secret, refreshClaims)
	if err != nil {
		return "", "", 0, err
	}

	return accessToken, refreshToken, accessExp, nil
}

func signClaims(secret string, claims JWTClaims) (string, error) {
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	payloadBytes, err := json.Marshal(claims)
	if err != nil {
		return "", err
	}
	payload := base64.RawURLEncoding.EncodeToString(payloadBytes)
	unsigned := header + "." + payload
	sig := signHS256(secret, unsigned)
	return unsigned + "." + sig, nil
}

func VerifyJWT(secret, token string) (*JWTClaims, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return nil, errors.New("token autentikasi tidak ditemukan")
	}
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return nil, errors.New("format token JWT tidak valid")
	}
	unsigned := parts[0] + "." + parts[1]
	expectedSig := signHS256(secret, unsigned)
	if !hmac.Equal([]byte(expectedSig), []byte(parts[2])) {
		return nil, errors.New("signature token JWT tidak cocok")
	}
	payloadBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return nil, err
	}
	var claims JWTClaims
	if err := json.Unmarshal(payloadBytes, &claims); err != nil {
		return nil, err
	}
	if time.Now().UTC().Unix() > claims.Exp {
		return nil, errors.New("token JWT sudah kedaluwarsa")
	}
	if IsTokenRevoked(claims.JTI) {
		return nil, errors.New("sesi token JWT telah dicabut (logged out)")
	}
	return &claims, nil
}

func signHS256(secret, data string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(data))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}
