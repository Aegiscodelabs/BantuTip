package validator

import (
	"errors"
	"strings"

	"saas-charity-stream/internal/domain"
)

func ValidateCheckoutRequest(req *domain.CheckoutRequest) error {
	req.StreamerUsername = strings.TrimSpace(req.StreamerUsername)
	req.DonorName = strings.TrimSpace(req.DonorName)
	req.Message = strings.TrimSpace(req.Message)

	if req.StreamerUsername == "" {
		return errors.New("streamer_username wajib diisi")
	}
	if req.StreamerAmount < 0 || req.CharityAmount < 0 || req.PlatformTipAmount < 0 {
		return errors.New("nominal alokasi tidak boleh bernilai negatif")
	}
	if req.StreamerAmount == 0 && req.CharityAmount == 0 {
		return errors.New("minimal salah satu alokasi (streamer_amount atau charity_amount) harus lebih dari Rp 0")
	}
	if req.StreamerAmount > 0 && req.StreamerAmount < 1000 {
		return errors.New("nominal tip streamer minimal Rp 1.000")
	}
	if req.CharityAmount > 0 && req.CharityAmount < 1000 {
		return errors.New("nominal donasi amal minimal Rp 1.000")
	}
	if req.CharityAmount > 0 && strings.TrimSpace(req.CharitySessionID) == "" {
		return errors.New("charity_session_id wajib diisi jika menyertakan donasi amal")
	}
	if req.DonorName == "" {
		req.DonorName = "Anonim"
	}
	if req.PaymentMethod == "" {
		req.PaymentMethod = "QRIS"
	}
	return nil
}
