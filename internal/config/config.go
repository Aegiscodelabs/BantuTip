package config

import (
	"bufio"
	"os"
	"strings"
)

type Config struct {
	Port                  string
	DatabaseURL           string
	UseInMemoryDB         bool
	AutoMigrate           bool
	AutoSeed              bool
	RedisURL              string
	JWTSecret             string
	XenditSecretKey       string
	XenditCallbackToken   string
	XenditMasterAccountID string
}

func Load() *Config {
	loadDotEnv(".env")

	dbURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if dbURL == "" {
		dbURL = strings.TrimSpace(os.Getenv("SUPABASE_DB_URL"))
	}

	useMemory := strings.EqualFold(getEnv("USE_MEMORY_DB", "false"), "true")
	autoMigrate := !strings.EqualFold(getEnv("AUTO_MIGRATE", "true"), "false")
	autoSeed := !strings.EqualFold(getEnv("AUTO_SEED", "true"), "false")

	return &Config{
		Port:                  getEnv("PORT", "8085"),
		DatabaseURL:           dbURL,
		UseInMemoryDB:         useMemory,
		AutoMigrate:           autoMigrate,
		AutoSeed:              autoSeed,
		RedisURL:              getEnv("REDIS_URL", "redis://localhost:6379/0"),
		JWTSecret:             getEnv("JWT_SECRET", "charity-stream-jwt-secret-key-2026"),
		XenditSecretKey:       getEnv("XENDIT_SECRET_KEY", "xnd_development_sandbox_key"),
		XenditCallbackToken:   getEnv("XENDIT_CALLBACK_TOKEN", "xnd_webhook_verification_token_2026"),
		XenditMasterAccountID: getEnv("XENDIT_MASTER_ACCOUNT_ID", "master_platform_001"),
	}
}

func loadDotEnv(filename string) {
	file, err := os.Open(filename)
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		idx := strings.IndexByte(line, '=')
		if idx <= 0 {
			continue
		}
		key := strings.TrimSpace(line[:idx])
		val := strings.TrimSpace(line[idx+1:])
		if len(val) >= 2 {
			if (val[0] == '"' && val[len(val)-1] == '"') || (val[0] == '\'' && val[len(val)-1] == '\'') {
				val = val[1 : len(val)-1]
			}
		}
		if os.Getenv(key) == "" {
			_ = os.Setenv(key, val)
		}
	}
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
