package domain

type OverlayEvent struct {
	EventType string              `json:"event_type"`
	Timestamp string              `json:"timestamp"`
	Payload   OverlayEventPayload `json:"payload"`
}

type OverlayEventPayload struct {
	TransactionID    string                 `json:"transaction_id"`
	DonationCategory DonationType           `json:"donation_category"`
	DonorName        string                 `json:"donor_name"`
	Message          string                 `json:"message"`
	Amounts          OverlayAmounts         `json:"amounts"`
	VisualConfig     OverlayVisualConfig    `json:"visual_config"`
	MilestoneUpdate  OverlayMilestoneUpdate `json:"milestone_update"`
}

type OverlayAmounts struct {
	StreamerTip     int64 `json:"streamer_tip"`
	CharityDonation int64 `json:"charity_donation"`
	TotalDisplay    int64 `json:"total_display"`
}

type OverlayVisualConfig struct {
	BadgeText      string `json:"badge_text"`
	ThemeColor     string `json:"theme_color"`
	SoundEffectURL string `json:"sound_effect_url"`
	DurationMs     int    `json:"duration_ms"`
}

type OverlayMilestoneUpdate struct {
	CharitySessionID        string `json:"charity_session_id"`
	CurrentCharityCollected int64  `json:"current_charity_collected"`
	TargetCharityAmount     int64  `json:"target_charity_amount"`
	PersonalTitle           string `json:"personal_title,omitempty"`
	CurrentPersonalAmount   int64  `json:"current_personal_amount,omitempty"`
	TargetPersonalAmount    int64  `json:"target_personal_amount,omitempty"`
}

type OverlayInitialState struct {
	Streamer            User                    `json:"streamer"`
	ActiveSession       *StreamerCharitySession `json:"active_session,omitempty"`
	PersonalLeaderboard []LeaderboardEntry      `json:"personal_leaderboard"`
	CharityLeaderboard  []LeaderboardEntry      `json:"charity_leaderboard"`
}
