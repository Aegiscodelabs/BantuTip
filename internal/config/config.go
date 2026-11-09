package config

import (
	"os"
)

type Config struct {
	Port                  string
	DatabaseURL           string
	RedisURL              string
	JWTSecret             string
	XenditSecretKey       string
	XenditCallbackToken   string
	XenditMasterAccountID string
}

func Load() *Config {
	return &Config{
		Port:                  getEnv("PORT", "8085"),
		DatabaseURL:           getEnv("DATABASE_URL", "postgres://postgres:postgrespassword@localhost:5432/charity_stream_db?sslmode=disable"),
		RedisURL:              getEnv("REDIS_URL", "redis://localhost:6379/0"),
		JWTSecret:             getEnv("JWT_SECRET", "charity-stream-jwt-secret-key-2026"),
		XenditSecretKey:       getEnv("XENDIT_SECRET_KEY", "xnd_development_sandbox_key"),
		XenditCallbackToken:   getEnv("XENDIT_CALLBACK_TOKEN", "xnd_webhook_verification_token_2026"),
		XenditMasterAccountID: getEnv("XENDIT_MASTER_ACCOUNT_ID", "master_platform_001"),
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
