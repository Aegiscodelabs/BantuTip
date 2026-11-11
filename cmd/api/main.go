package main

import (
	"context"
	"log"
	"net/http"
	"time"

	"saas-charity-stream/internal/config"
	httpdelivery "saas-charity-stream/internal/delivery/http"
	"saas-charity-stream/internal/delivery/ws"
	"saas-charity-stream/internal/domain"
	"saas-charity-stream/internal/repository/postgres"
	"saas-charity-stream/internal/usecase"
	"saas-charity-stream/pkg/xenditclient"
)

func main() {
	cfg := config.Load()

	var repo domain.Repository
	if cfg.DatabaseURL != "" && !cfg.UseInMemoryDB {
		db, err := postgres.OpenSupabaseDB(cfg.DatabaseURL)
		if err != nil {
			log.Fatalf("Gagal menghubungkan ke Supabase PostgreSQL (periksa DATABASE_URL di .env): %v", err)
		}
		defer db.Close()

		pgRepo := postgres.NewPostgresRepository(db)
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		if cfg.AutoMigrate {
			if err := pgRepo.Migrate(ctx, "migrations/001_init_schema.sql"); err != nil {
				cancel()
				log.Fatalf("Gagal menjalankan auto-migrate ke Supabase: %v", err)
			}
			log.Println("Supabase PostgreSQL schema migration (001_init_schema.sql) berhasil dijalankan")
		}
		if cfg.AutoSeed {
			if err := pgRepo.SeedInitialDataIfEmpty(ctx); err != nil {
				log.Printf("Peringatan auto-seed data awal: %v", err)
			} else {
				log.Println("Supabase PostgreSQL initial seed data siap digunakan")
			}
		}
		cancel()

		repo = pgRepo
		log.Println("Repository aktif: Supabase / PostgreSQL (PostgresRepository)")
	} else {
		repo = postgres.NewMemoryStoreRepository()
		log.Println("Peringatan: DATABASE_URL belum disetel di .env, menggunakan MemoryStoreRepository sementara")
	}

	wsHub := ws.NewHub()
	xenditClient := xenditclient.NewClient(cfg.XenditSecretKey, cfg.XenditMasterAccountID)

	checkoutUC := usecase.NewCheckoutUsecase(repo, xenditClient)
	webhookUC := usecase.NewWebhookUsecase(repo, wsHub, cfg.XenditCallbackToken)
	platformUC := usecase.NewPlatformUsecase(repo, xenditClient, wsHub)

	handler := httpdelivery.NewHandler(cfg, repo, checkoutUC, webhookUC, platformUC, wsHub)

	addr := ":" + cfg.Port
	log.Printf("SplitStream Golang API & WebSocket server listening on %s", addr)
	if err := http.ListenAndServe(addr, handler.Routes()); err != nil {
		log.Fatalf("server stopped: %v", err)
	}
}
