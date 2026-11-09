package main

import (
	"log"
	"net/http"

	"saas-charity-stream/internal/config"
	httpdelivery "saas-charity-stream/internal/delivery/http"
	"saas-charity-stream/internal/delivery/ws"
	"saas-charity-stream/internal/repository/postgres"
	"saas-charity-stream/internal/usecase"
	"saas-charity-stream/pkg/xenditclient"
)

func main() {
	cfg := config.Load()

	repo := postgres.NewMemoryStoreRepository()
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
