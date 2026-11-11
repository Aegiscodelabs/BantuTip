package postgres

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/stdlib"

	"saas-charity-stream/internal/domain"
)

type PostgresRepository struct {
	db *sql.DB
}

func NewPostgresRepository(db *sql.DB) *PostgresRepository {
	return &PostgresRepository{db: db}
}

// OpenSupabaseDB opens a PostgreSQL connection pool configured with SimpleProtocol
// so it works with both Supabase Transaction Pooler (port 6543) and Session/Direct (port 5432).
func OpenSupabaseDB(databaseURL string) (*sql.DB, error) {
	connConfig, err := pgx.ParseConfig(strings.TrimSpace(databaseURL))
	if err != nil {
		return nil, fmt.Errorf("konfigurasi DATABASE_URL tidak valid: %w", err)
	}
	connConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol

	db := stdlib.OpenDB(*connConfig)
	db.SetMaxOpenConns(15)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(30 * time.Minute)

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("gagal terhubung ke database Supabase/PostgreSQL: %w", err)
	}
	return db, nil
}

func (r *PostgresRepository) Migrate(ctx context.Context, schemaFilePath string) error {
	sqlBytes, err := os.ReadFile(schemaFilePath)
	if err != nil {
		return fmt.Errorf("gagal membaca file migrasi %s: %w", schemaFilePath, err)
	}
	if _, err := r.db.ExecContext(ctx, string(sqlBytes)); err != nil {
		return fmt.Errorf("gagal menjalankan migrasi skema database: %w", err)
	}
	return nil
}

func (r *PostgresRepository) SeedInitialDataIfEmpty(ctx context.Context) error {
	var count int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(*) FROM users`).Scan(&count); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}

	mem := NewMemoryStoreRepository()

	for _, u := range mem.users {
		uCopy := *u
		_ = r.CreateUser(ctx, &uCopy)
	}
	for _, f := range mem.foundations {
		fCopy := *f
		_ = r.CreateFoundation(ctx, &fCopy)
		_, _ = r.EnsureWallet(ctx, fCopy.ID, domain.WalletCharityEscrow)
	}
	for _, u := range mem.users {
		if u.Role == domain.RoleStreamer {
			_, _ = r.EnsureWallet(ctx, u.ID, domain.WalletStreamerPersonal)
		} else if u.Role == domain.RoleSuperAdmin {
			_, _ = r.EnsureWallet(ctx, u.ID, domain.WalletPlatformRevenue)
		}
	}
	for _, c := range mem.campaigns {
		cCopy := *c
		_ = r.CreateCampaign(ctx, &cCopy)
	}
	for _, s := range mem.sessions {
		sCopy := *s
		_ = r.CreateCharitySession(ctx, &sCopy)
	}
	for _, dl := range mem.donationLinks {
		dlCopy := *dl
		_ = r.CreateDonationLink(ctx, &dlCopy)
	}
	for i := len(mem.transparencyPosts) - 1; i >= 0; i-- {
		postCopy := mem.transparencyPosts[i]
		_ = r.CreateTransparencyPost(ctx, &postCopy)
	}
	return nil
}

func (r *PostgresRepository) GetUserByUsername(ctx context.Context, username string) (*domain.User, error) {
	row := r.db.QueryRowContext(ctx, `
		SELECT id, username, email, password_hash, role, is_kyc_verified,
		       personal_milestone_title, personal_target_amount, personal_collected_amount,
		       COALESCE(xendit_for_user_id, ''), obs_stream_key, created_at, updated_at
		FROM users WHERE LOWER(username) = LOWER($1)`, username)
	u, err := scanUser(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("pengguna tidak ditemukan")
		}
		return nil, err
	}
	return u, nil
}

func (r *PostgresRepository) GetUserByEmail(ctx context.Context, email string) (*domain.User, error) {
	row := r.db.QueryRowContext(ctx, `
		SELECT id, username, email, password_hash, role, is_kyc_verified,
		       personal_milestone_title, personal_target_amount, personal_collected_amount,
		       COALESCE(xendit_for_user_id, ''), obs_stream_key, created_at, updated_at
		FROM users WHERE LOWER(email) = LOWER($1)`, email)
	u, err := scanUser(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("pengguna tidak ditemukan")
		}
		return nil, err
	}
	return u, nil
}

func (r *PostgresRepository) GetUserByID(ctx context.Context, id string) (*domain.User, error) {
	row := r.db.QueryRowContext(ctx, `
		SELECT id, username, email, password_hash, role, is_kyc_verified,
		       personal_milestone_title, personal_target_amount, personal_collected_amount,
		       COALESCE(xendit_for_user_id, ''), obs_stream_key, created_at, updated_at
		FROM users WHERE id = $1`, id)
	u, err := scanUser(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("pengguna tidak ditemukan")
		}
		return nil, err
	}
	return u, nil
}

func (r *PostgresRepository) GetUserByStreamKey(ctx context.Context, streamKey string) (*domain.User, error) {
	row := r.db.QueryRowContext(ctx, `
		SELECT id, username, email, password_hash, role, is_kyc_verified,
		       personal_milestone_title, personal_target_amount, personal_collected_amount,
		       COALESCE(xendit_for_user_id, ''), obs_stream_key, created_at, updated_at
		FROM users WHERE LOWER(obs_stream_key::text) = LOWER($1)`, streamKey)
	u, err := scanUser(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("stream key tidak ditemukan")
		}
		return nil, err
	}
	return u, nil
}

func scanUser(row *sql.Row) (*domain.User, error) {
	var u domain.User
	err := row.Scan(
		&u.ID, &u.Username, &u.Email, &u.PasswordHash, &u.Role, &u.IsKYCVerified,
		&u.PersonalMilestoneTitle, &u.PersonalTargetAmount, &u.PersonalCollectedAmount,
		&u.XenditForUserID, &u.OBSStreamKey, &u.CreatedAt, &u.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &u, nil
}

func (r *PostgresRepository) CreateUser(ctx context.Context, u *domain.User) error {
	if existing, _ := r.GetUserByUsername(ctx, u.Username); existing != nil {
		return errors.New("username sudah terdaftar")
	}
	if existing, _ := r.GetUserByEmail(ctx, u.Email); existing != nil {
		return errors.New("email sudah terdaftar")
	}
	if u.PersonalMilestoneTitle == "" {
		u.PersonalMilestoneTitle = "Target Dukungan Kreator"
	}
	if u.PersonalTargetAmount <= 0 {
		u.PersonalTargetAmount = 10000000
	}
	u.PasswordHash = domain.MustHashPassword(u.PasswordHash)
	return r.db.QueryRowContext(ctx, `
		INSERT INTO users (id, username, email, password_hash, role, is_kyc_verified,
		                   personal_milestone_title, personal_target_amount, personal_collected_amount,
		                   xendit_for_user_id, obs_stream_key)
		VALUES (COALESCE(NULLIF($1, '')::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7, $8, $9, NULLIF($10, ''), COALESCE(NULLIF($11, '')::uuid, gen_random_uuid()))
		RETURNING id, obs_stream_key, created_at, updated_at
	`, u.ID, u.Username, u.Email, u.PasswordHash, u.Role, u.IsKYCVerified,
		u.PersonalMilestoneTitle, u.PersonalTargetAmount, u.PersonalCollectedAmount,
		u.XenditForUserID, u.OBSStreamKey).Scan(&u.ID, &u.OBSStreamKey, &u.CreatedAt, &u.UpdatedAt)
}

func (r *PostgresRepository) UpdateUserVerification(ctx context.Context, userID string, verified bool, xenditSubID string) error {
	res, err := r.db.ExecContext(ctx, `
		UPDATE users SET is_kyc_verified = $1, xendit_for_user_id = COALESCE(NULLIF($2, ''), xendit_for_user_id), updated_at = NOW()
		WHERE id = $3`, verified, xenditSubID, userID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return errors.New("pengguna tidak ditemukan")
	}
	return nil
}

func (r *PostgresRepository) UpdateStreamerMilestone(ctx context.Context, userID, title string, target int64) error {
	res, err := r.db.ExecContext(ctx, `
		UPDATE users SET personal_milestone_title = $1, personal_target_amount = $2, updated_at = NOW()
		WHERE id = $3`, title, target, userID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return errors.New("streamer tidak ditemukan")
	}
	return nil
}

func (r *PostgresRepository) UpdateUserPassword(ctx context.Context, userID, passwordHash string) error {
	hashed := domain.MustHashPassword(passwordHash)
	res, err := r.db.ExecContext(ctx, `
		UPDATE users SET password_hash = $1, updated_at = NOW()
		WHERE id = $2`, hashed, userID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return errors.New("pengguna tidak ditemukan")
	}
	return nil
}

func (r *PostgresRepository) RotateUserStreamKey(ctx context.Context, userID string) (string, error) {
	var newKey string
	err := r.db.QueryRowContext(ctx, `
		UPDATE users SET obs_stream_key = gen_random_uuid(), updated_at = NOW()
		WHERE id = $1 RETURNING obs_stream_key::text`, userID).Scan(&newKey)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return "", errors.New("pengguna tidak ditemukan")
		}
		return "", err
	}
	return newKey, nil
}

func (r *PostgresRepository) ListUsers(ctx context.Context) ([]domain.User, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, username, email, password_hash, role, is_kyc_verified,
		       personal_milestone_title, personal_target_amount, personal_collected_amount,
		       COALESCE(xendit_for_user_id, ''), obs_stream_key, created_at, updated_at
		FROM users ORDER BY username ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []domain.User
	for rows.Next() {
		var u domain.User
		if err := rows.Scan(
			&u.ID, &u.Username, &u.Email, &u.PasswordHash, &u.Role, &u.IsKYCVerified,
			&u.PersonalMilestoneTitle, &u.PersonalTargetAmount, &u.PersonalCollectedAmount,
			&u.XenditForUserID, &u.OBSStreamKey, &u.CreatedAt, &u.UpdatedAt,
		); err != nil {
			return nil, err
		}
		list = append(list, u)
	}
	return list, nil
}

func (r *PostgresRepository) CreateFoundation(ctx context.Context, f *domain.Foundation) error {
	return r.db.QueryRowContext(ctx, `
		INSERT INTO foundations (id, admin_user_id, name, pub_kemensos_number, is_verified,
		                         xendit_for_user_id, bank_code, bank_account_number, bank_account_holder)
		VALUES (COALESCE(NULLIF($1, '')::uuid, gen_random_uuid()), $2, $3, $4, $5, NULLIF($6, ''), $7, $8, $9)
		RETURNING id, created_at`,
		f.ID, f.AdminUserID, f.Name, f.PUBKemensosNumber, f.IsVerified,
		f.XenditForUserID, f.BankCode, f.BankAccountNumber, f.BankAccountHolder,
	).Scan(&f.ID, &f.CreatedAt)
}

func (r *PostgresRepository) GetFoundationByID(ctx context.Context, id string) (*domain.Foundation, error) {
	var f domain.Foundation
	err := r.db.QueryRowContext(ctx, `
		SELECT id, admin_user_id, name, pub_kemensos_number, is_verified,
		       COALESCE(xendit_for_user_id, ''), bank_code, bank_account_number, bank_account_holder, created_at
		FROM foundations WHERE id = $1`, id).Scan(
		&f.ID, &f.AdminUserID, &f.Name, &f.PUBKemensosNumber, &f.IsVerified,
		&f.XenditForUserID, &f.BankCode, &f.BankAccountNumber, &f.BankAccountHolder, &f.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("yayasan tidak ditemukan")
		}
		return nil, err
	}
	return &f, nil
}

func (r *PostgresRepository) ListFoundations(ctx context.Context) ([]domain.Foundation, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, admin_user_id, name, pub_kemensos_number, is_verified,
		       COALESCE(xendit_for_user_id, ''), bank_code, bank_account_number, bank_account_holder, created_at
		FROM foundations ORDER BY created_at DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.Foundation
	for rows.Next() {
		var f domain.Foundation
		if err := rows.Scan(
			&f.ID, &f.AdminUserID, &f.Name, &f.PUBKemensosNumber, &f.IsVerified,
			&f.XenditForUserID, &f.BankCode, &f.BankAccountNumber, &f.BankAccountHolder, &f.CreatedAt,
		); err != nil {
			return nil, err
		}
		res = append(res, f)
	}
	return res, nil
}

func (r *PostgresRepository) VerifyFoundation(ctx context.Context, foundationID string, verified bool, xenditSubID string) error {
	res, err := r.db.ExecContext(ctx, `
		UPDATE foundations SET is_verified = $1, xendit_for_user_id = COALESCE(NULLIF($2, ''), xendit_for_user_id) WHERE id = $3`,
		verified, xenditSubID, foundationID)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return errors.New("yayasan tidak ditemukan")
	}
	return nil
}

func (r *PostgresRepository) CreateCampaign(ctx context.Context, c *domain.CharityCampaign) error {
	f, err := r.GetFoundationByID(ctx, c.FoundationID)
	if err != nil {
		return errors.New("yayasan tidak ditemukan")
	}
	if !f.IsVerified {
		return errors.New("yayasan belum terverifikasi PUB Kemensos")
	}
	if c.Status == "" {
		c.Status = domain.CampaignActive
	}
	c.FoundationName = f.Name
	c.PUBNumber = f.PUBKemensosNumber

	return r.db.QueryRowContext(ctx, `
		INSERT INTO charity_campaigns (id, foundation_id, title, slug, target_amount, collected_amount, status, end_date)
		VALUES (COALESCE(NULLIF($1, '')::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, created_at`,
		c.ID, c.FoundationID, c.Title, c.Slug, c.TargetAmount, c.CollectedAmount, c.Status, c.EndDate,
	).Scan(&c.ID, &c.CreatedAt)
}

func (r *PostgresRepository) GetCampaignByID(ctx context.Context, id string) (*domain.CharityCampaign, error) {
	var c domain.CharityCampaign
	err := r.db.QueryRowContext(ctx, `
		SELECT c.id, c.foundation_id, f.name, f.pub_kemensos_number, c.title, c.slug,
		       c.target_amount, c.collected_amount, c.status, c.end_date, c.created_at
		FROM charity_campaigns c
		JOIN foundations f ON f.id = c.foundation_id
		WHERE c.id = $1`, id).Scan(
		&c.ID, &c.FoundationID, &c.FoundationName, &c.PUBNumber, &c.Title, &c.Slug,
		&c.TargetAmount, &c.CollectedAmount, &c.Status, &c.EndDate, &c.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("kampanye amal tidak ditemukan")
		}
		return nil, err
	}
	return &c, nil
}

func (r *PostgresRepository) ListCampaigns(ctx context.Context) ([]domain.CharityCampaign, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT c.id, c.foundation_id, f.name, f.pub_kemensos_number, c.title, c.slug,
		       c.target_amount, c.collected_amount, c.status, c.end_date, c.created_at
		FROM charity_campaigns c
		JOIN foundations f ON f.id = c.foundation_id
		ORDER BY c.created_at DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.CharityCampaign
	for rows.Next() {
		var c domain.CharityCampaign
		if err := rows.Scan(
			&c.ID, &c.FoundationID, &c.FoundationName, &c.PUBNumber, &c.Title, &c.Slug,
			&c.TargetAmount, &c.CollectedAmount, &c.Status, &c.EndDate, &c.CreatedAt,
		); err != nil {
			return nil, err
		}
		res = append(res, c)
	}
	return res, nil
}

func (r *PostgresRepository) CreateCharitySession(ctx context.Context, s *domain.StreamerCharitySession) error {
	camp, err := r.GetCampaignByID(ctx, s.CampaignID)
	if err != nil {
		return errors.New("kampanye induk tidak ditemukan")
	}
	u, err := r.GetUserByID(ctx, s.StreamerID)
	if err != nil {
		return errors.New("streamer tidak ditemukan")
	}
	if s.IsActive {
		_, _ = r.db.ExecContext(ctx, `UPDATE streamer_charity_sessions SET is_active = FALSE WHERE streamer_id = $1`, s.StreamerID)
	}
	err = r.db.QueryRowContext(ctx, `
		INSERT INTO streamer_charity_sessions (id, streamer_id, campaign_id, session_title, session_target_amount, session_collected_amount, is_active)
		VALUES (COALESCE(NULLIF($1, '')::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7)
		RETURNING id, created_at`,
		s.ID, s.StreamerID, s.CampaignID, s.SessionTitle, s.SessionTargetAmount, s.SessionCollectedAmount, s.IsActive,
	).Scan(&s.ID, &s.CreatedAt)
	if err != nil {
		return err
	}
	s.StreamerUsername = u.Username
	s.Campaign = camp
	return nil
}

func (r *PostgresRepository) GetCharitySessionByID(ctx context.Context, id string) (*domain.StreamerCharitySession, error) {
	var s domain.StreamerCharitySession
	var c domain.CharityCampaign
	err := r.db.QueryRowContext(ctx, `
		SELECT s.id, s.streamer_id, u.username, s.campaign_id, s.session_title,
		       s.session_target_amount, s.session_collected_amount, s.is_active, s.created_at,
		       c.id, c.foundation_id, f.name, f.pub_kemensos_number, c.title, c.slug,
		       c.target_amount, c.collected_amount, c.status, c.end_date, c.created_at
		FROM streamer_charity_sessions s
		JOIN users u ON u.id = s.streamer_id
		JOIN charity_campaigns c ON c.id = s.campaign_id
		JOIN foundations f ON f.id = c.foundation_id
		WHERE s.id = $1`, id).Scan(
		&s.ID, &s.StreamerID, &s.StreamerUsername, &s.CampaignID, &s.SessionTitle,
		&s.SessionTargetAmount, &s.SessionCollectedAmount, &s.IsActive, &s.CreatedAt,
		&c.ID, &c.FoundationID, &c.FoundationName, &c.PUBNumber, &c.Title, &c.Slug,
		&c.TargetAmount, &c.CollectedAmount, &c.Status, &c.EndDate, &c.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("sesi sub-kampanye amal tidak ditemukan")
		}
		return nil, err
	}
	s.Campaign = &c
	return &s, nil
}

func (r *PostgresRepository) GetActiveSessionByStreamer(ctx context.Context, streamerID string) (*domain.StreamerCharitySession, error) {
	var id string
	err := r.db.QueryRowContext(ctx, `
		SELECT id FROM streamer_charity_sessions
		WHERE streamer_id = $1 AND is_active = TRUE
		ORDER BY created_at DESC LIMIT 1`, streamerID).Scan(&id)
	if err != nil {
		return nil, err
	}
	return r.GetCharitySessionByID(ctx, id)
}

func (r *PostgresRepository) ListSessionsByStreamer(ctx context.Context, streamerID string) ([]domain.StreamerCharitySession, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id FROM streamer_charity_sessions WHERE streamer_id = $1 ORDER BY created_at DESC`, streamerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []string
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	var res []domain.StreamerCharitySession
	for _, id := range ids {
		s, err := r.GetCharitySessionByID(ctx, id)
		if err == nil {
			res = append(res, *s)
		}
	}
	return res, nil
}

func (r *PostgresRepository) EnsureWallet(ctx context.Context, ownerID string, walletType domain.WalletType) (*domain.Wallet, error) {
	var w domain.Wallet
	err := r.db.QueryRowContext(ctx, `
		INSERT INTO wallets (owner_id, wallet_type, balance)
		VALUES ($1, $2, 0)
		ON CONFLICT (owner_id, wallet_type) DO UPDATE SET updated_at = wallets.updated_at
		RETURNING id, owner_id, wallet_type, balance, updated_at`,
		ownerID, walletType).Scan(&w.ID, &w.OwnerID, &w.WalletType, &w.Balance, &w.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &w, nil
}

func (r *PostgresRepository) GetWalletByOwner(ctx context.Context, ownerID string, walletType domain.WalletType) (*domain.Wallet, error) {
	var w domain.Wallet
	err := r.db.QueryRowContext(ctx, `
		SELECT id, owner_id, wallet_type, balance, updated_at
		FROM wallets WHERE owner_id = $1 AND wallet_type = $2`,
		ownerID, walletType).Scan(&w.ID, &w.OwnerID, &w.WalletType, &w.Balance, &w.UpdatedAt)
	if err != nil {
		return nil, err
	}
	return &w, nil
}

func (r *PostgresRepository) ListWallets(ctx context.Context) ([]domain.Wallet, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, owner_id, wallet_type, balance, updated_at FROM wallets ORDER BY updated_at DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.Wallet
	for rows.Next() {
		var w domain.Wallet
		if err := rows.Scan(&w.ID, &w.OwnerID, &w.WalletType, &w.Balance, &w.UpdatedAt); err != nil {
			return nil, err
		}
		res = append(res, w)
	}
	return res, nil
}

func (r *PostgresRepository) ListLedgerEntries(ctx context.Context, walletID string) ([]domain.LedgerEntry, error) {
	query := `
		SELECT l.id, l.wallet_id, w.wallet_type, COALESCE(l.transaction_id::text, ''),
		       l.entry_type, l.amount, l.balance_before, l.balance_after, l.description, l.created_at
		FROM ledger_entries l
		JOIN wallets w ON w.id = l.wallet_id`
	var args []any
	if walletID != "" {
		query += ` WHERE l.wallet_id = $1`
		args = append(args, walletID)
	}
	query += ` ORDER BY l.created_at DESC`

	rows, err := r.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.LedgerEntry
	for rows.Next() {
		var e domain.LedgerEntry
		if err := rows.Scan(
			&e.ID, &e.WalletID, &e.WalletType, &e.TransactionID,
			&e.EntryType, &e.Amount, &e.BalanceBefore, &e.BalanceAfter, &e.Description, &e.CreatedAt,
		); err != nil {
			return nil, err
		}
		res = append(res, e)
	}
	return res, nil
}

func (r *PostgresRepository) CreatePendingTransaction(ctx context.Context, txData *domain.Transaction, allocations []domain.TransactionAllocation) error {
	dbTx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = dbTx.Rollback() }()

	var sessionID any
	if txData.CharitySessionID != "" {
		sessionID = txData.CharitySessionID
	}

	err = dbTx.QueryRowContext(ctx, `
		INSERT INTO transactions (
			id, external_id, xendit_invoice_id, streamer_id, charity_session_id,
			donor_name, donor_email, message, donation_type, cover_pg_fee,
			total_charged_amount, pg_fee_amount, platform_tip_amount, status, qr_string, expires_at
		) VALUES (
			COALESCE(NULLIF($1, '')::uuid, gen_random_uuid()), $2, $3, $4, $5,
			$6, $7, $8, $9, $10,
			$11, $12, $13, $14, $15, $16
		) RETURNING id, created_at`,
		txData.ID, txData.ExternalID, txData.XenditInvoiceID, txData.StreamerID, sessionID,
		txData.DonorName, txData.DonorEmail, txData.Message, txData.DonationType, txData.CoverPGFee,
		txData.TotalChargedAmount, txData.PGFeeAmount, txData.PlatformTipAmount, txData.Status,
		txData.QRString, txData.ExpiresAt,
	).Scan(&txData.ID, &txData.CreatedAt)
	if err != nil {
		return err
	}

	for i := range allocations {
		allocations[i].TransactionID = txData.ID
		err = dbTx.QueryRowContext(ctx, `
			INSERT INTO transaction_allocations (
				transaction_id, allocation_target, gross_amount, fee_deducted, net_amount, target_wallet_id
			) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
			txData.ID, allocations[i].AllocationTarget, allocations[i].GrossAmount,
			allocations[i].FeeDeducted, allocations[i].NetAmount, allocations[i].TargetWalletID,
		).Scan(&allocations[i].ID)
		if err != nil {
			return err
		}
	}
	txData.Allocations = allocations
	return dbTx.Commit()
}

func (r *PostgresRepository) GetTransactionByExternalID(ctx context.Context, externalID string) (*domain.Transaction, error) {
	var t domain.Transaction
	var sessionID, invoiceID, donorEmail, message, qrString sql.NullString
	var expiresAt, paidAt sql.NullTime
	err := r.db.QueryRowContext(ctx, `
		SELECT t.id, t.external_id, t.xendit_invoice_id, t.streamer_id, u.username, t.charity_session_id::text,
		       t.donor_name, t.donor_email, t.message, t.donation_type, t.cover_pg_fee,
		       t.total_charged_amount, t.pg_fee_amount, t.platform_tip_amount, t.status,
		       t.qr_string, t.expires_at, t.paid_at, t.created_at
		FROM transactions t
		JOIN users u ON u.id = t.streamer_id
		WHERE t.external_id = $1`, externalID).Scan(
		&t.ID, &t.ExternalID, &invoiceID, &t.StreamerID, &t.StreamerUsername, &sessionID,
		&t.DonorName, &donorEmail, &message, &t.DonationType, &t.CoverPGFee,
		&t.TotalChargedAmount, &t.PGFeeAmount, &t.PlatformTipAmount, &t.Status,
		&qrString, &expiresAt, &paidAt, &t.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("transaksi tidak ditemukan")
		}
		return nil, err
	}
	t.XenditInvoiceID = invoiceID.String
	t.CharitySessionID = sessionID.String
	t.DonorEmail = donorEmail.String
	t.Message = message.String
	t.QRString = qrString.String
	if expiresAt.Valid {
		t.ExpiresAt = expiresAt.Time
	}
	if paidAt.Valid {
		t.PaidAt = &paidAt.Time
	}
	allocs, _ := r.getAllocations(ctx, t.ID)
	t.Allocations = allocs
	for _, a := range allocs {
		if a.AllocationTarget == domain.TargetStreamer {
			t.StreamerGross = a.GrossAmount
		} else if a.AllocationTarget == domain.TargetCharity {
			t.CharityGross = a.GrossAmount
		}
	}
	return &t, nil
}

func (r *PostgresRepository) getAllocations(ctx context.Context, txID string) ([]domain.TransactionAllocation, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT id, transaction_id, allocation_target, gross_amount, fee_deducted, net_amount, target_wallet_id
		FROM transaction_allocations WHERE transaction_id = $1`, txID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var list []domain.TransactionAllocation
	for rows.Next() {
		var a domain.TransactionAllocation
		if err := rows.Scan(&a.ID, &a.TransactionID, &a.AllocationTarget, &a.GrossAmount, &a.FeeDeducted, &a.NetAmount, &a.TargetWalletID); err != nil {
			return nil, err
		}
		list = append(list, a)
	}
	return list, nil
}

func (r *PostgresRepository) ListTransactionsByStreamer(ctx context.Context, streamerID string) ([]domain.Transaction, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT external_id FROM transactions WHERE streamer_id = $1 ORDER BY created_at DESC`, streamerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var extIDs []string
	for rows.Next() {
		var ext string
		if err := rows.Scan(&ext); err != nil {
			return nil, err
		}
		extIDs = append(extIDs, ext)
	}
	var res []domain.Transaction
	for _, ext := range extIDs {
		tx, err := r.GetTransactionByExternalID(ctx, ext)
		if err == nil {
			res = append(res, *tx)
		}
	}
	return res, nil
}

func (r *PostgresRepository) ListTransactionsByDonorEmail(ctx context.Context, email string) ([]domain.Transaction, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT external_id FROM transactions WHERE LOWER(donor_email) = LOWER($1) ORDER BY created_at DESC`, email)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var extIDs []string
	for rows.Next() {
		var ext string
		if err := rows.Scan(&ext); err != nil {
			return nil, err
		}
		extIDs = append(extIDs, ext)
	}
	var res []domain.Transaction
	for _, ext := range extIDs {
		tx, err := r.GetTransactionByExternalID(ctx, ext)
		if err == nil {
			res = append(res, *tx)
		}
	}
	return res, nil
}

// ProcessPaidWebhook locks the transaction row with FOR UPDATE to guarantee webhook idempotency.
func (r *PostgresRepository) ProcessPaidWebhook(ctx context.Context, externalID string) (*domain.Transaction, *domain.StreamerCharitySession, *domain.User, bool, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, nil, nil, false, err
	}
	defer func() { _ = tx.Rollback() }()

	var txID, status, streamerID string
	var sessionID sql.NullString
	err = tx.QueryRowContext(ctx, `
		SELECT id, status, charity_session_id::text, streamer_id
		FROM transactions
		WHERE external_id = $1 FOR UPDATE`, externalID).Scan(&txID, &status, &sessionID, &streamerID)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, nil, nil, false, errors.New("transaksi tidak ditemukan")
		}
		return nil, nil, nil, false, err
	}

	if status == string(domain.TxStatusPaid) {
		_ = tx.Rollback()
		existing, _ := r.GetTransactionByExternalID(ctx, externalID)
		return existing, nil, nil, true, nil
	}

	rows, err := tx.QueryContext(ctx, `
		SELECT id, transaction_id, allocation_target, gross_amount, fee_deducted, net_amount, target_wallet_id
		FROM transaction_allocations WHERE transaction_id = $1`, txID)
	if err != nil {
		return nil, nil, nil, false, err
	}
	var allocs []domain.TransactionAllocation
	for rows.Next() {
		var a domain.TransactionAllocation
		if err := rows.Scan(&a.ID, &a.TransactionID, &a.AllocationTarget, &a.GrossAmount, &a.FeeDeducted, &a.NetAmount, &a.TargetWalletID); err != nil {
			rows.Close()
			return nil, nil, nil, false, err
		}
		allocs = append(allocs, a)
	}
	rows.Close()

	var charityGross, streamerGross int64
	for _, a := range allocs {
		if a.AllocationTarget == domain.TargetCharity {
			charityGross = a.GrossAmount
		}
		if a.AllocationTarget == domain.TargetStreamer {
			streamerGross = a.GrossAmount
		}
		if a.NetAmount <= 0 {
			continue
		}
		var walletID string
		var balanceBefore int64
		if err := tx.QueryRowContext(ctx, `
			SELECT id, balance FROM wallets WHERE id = $1 FOR UPDATE`, a.TargetWalletID).Scan(&walletID, &balanceBefore); err != nil {
			return nil, nil, nil, false, err
		}
		balanceAfter := balanceBefore + a.NetAmount
		if _, err := tx.ExecContext(ctx, `
			UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2`, balanceAfter, walletID); err != nil {
			return nil, nil, nil, false, err
		}
		desc := fmt.Sprintf("Alokasi %s dari transaksi %s", a.AllocationTarget, externalID)
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO ledger_entries (wallet_id, transaction_id, entry_type, amount, balance_before, balance_after, description)
			VALUES ($1, $2, 'CREDIT', $3, $4, $5, $6)`,
			walletID, txID, a.NetAmount, balanceBefore, balanceAfter, desc); err != nil {
			return nil, nil, nil, false, err
		}
	}

	if streamerGross > 0 {
		if _, err := tx.ExecContext(ctx, `
			UPDATE users SET personal_collected_amount = personal_collected_amount + $1, updated_at = NOW()
			WHERE id = $2`, streamerGross, streamerID); err != nil {
			return nil, nil, nil, false, err
		}
	}

	if charityGross > 0 && sessionID.Valid && sessionID.String != "" {
		var campaignID string
		if err := tx.QueryRowContext(ctx, `
			UPDATE streamer_charity_sessions
			SET session_collected_amount = session_collected_amount + $1
			WHERE id = $2 RETURNING campaign_id`, charityGross, sessionID.String).Scan(&campaignID); err != nil {
			return nil, nil, nil, false, err
		}
		if _, err := tx.ExecContext(ctx, `
			UPDATE charity_campaigns
			SET collected_amount = collected_amount + $1
			WHERE id = $2`, charityGross, campaignID); err != nil {
			return nil, nil, nil, false, err
		}
	}

	now := time.Now().UTC()
	if _, err := tx.ExecContext(ctx, `
		UPDATE transactions SET status = 'PAID', paid_at = $1 WHERE id = $2`, now, txID); err != nil {
		return nil, nil, nil, false, err
	}

	if err := tx.Commit(); err != nil {
		return nil, nil, nil, false, err
	}

	updatedTx, err := r.GetTransactionByExternalID(ctx, externalID)
	if err != nil {
		return nil, nil, nil, false, err
	}
	var updatedSession *domain.StreamerCharitySession
	if sessionID.Valid && sessionID.String != "" {
		updatedSession, _ = r.GetCharitySessionByID(ctx, sessionID.String)
	}
	streamer, _ := r.GetUserByID(ctx, streamerID)
	return updatedTx, updatedSession, streamer, false, nil
}

func (r *PostgresRepository) GetDualLeaderboards(ctx context.Context, streamerID string) ([]domain.LeaderboardEntry, []domain.LeaderboardEntry, error) {
	personal, err := r.queryLeaderboard(ctx, streamerID, domain.TargetStreamer)
	if err != nil {
		return nil, nil, err
	}
	charity, err := r.queryLeaderboard(ctx, streamerID, domain.TargetCharity)
	if err != nil {
		return nil, nil, err
	}
	return personal, charity, nil
}

func (r *PostgresRepository) queryLeaderboard(ctx context.Context, streamerID string, target domain.AllocationTarget) ([]domain.LeaderboardEntry, error) {
	rows, err := r.db.QueryContext(ctx, `
		SELECT t.donor_name, SUM(a.gross_amount) AS total_amount, COUNT(t.id) AS tx_count
		FROM transactions t
		JOIN transaction_allocations a ON a.transaction_id = t.id
		WHERE t.streamer_id = $1 AND t.status = 'PAID' AND a.allocation_target = $2 AND a.gross_amount > 0
		GROUP BY t.donor_name
		ORDER BY total_amount DESC
		LIMIT 10`, streamerID, target)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.LeaderboardEntry
	for rows.Next() {
		var item domain.LeaderboardEntry
		if err := rows.Scan(&item.DonorName, &item.TotalAmount, &item.TxCount); err != nil {
			return nil, err
		}
		res = append(res, item)
	}
	return res, nil
}

func (r *PostgresRepository) CreatePayout(ctx context.Context, p *domain.Payout) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()

	var balanceBefore int64
	if err := tx.QueryRowContext(ctx, `
		SELECT balance FROM wallets WHERE id = $1 FOR UPDATE`, p.WalletID).Scan(&balanceBefore); err != nil {
		return err
	}
	if balanceBefore < p.Amount {
		return errors.New("saldo dompet tidak mencukupi untuk penarikan ini")
	}
	balanceAfter := balanceBefore - p.Amount
	if _, err := tx.ExecContext(ctx, `
		UPDATE wallets SET balance = $1, updated_at = NOW() WHERE id = $2`, balanceAfter, p.WalletID); err != nil {
		return err
	}

	now := time.Now().UTC()
	p.CompletedAt = &now
	if p.Status == "" {
		p.Status = "COMPLETED"
	}

	err = tx.QueryRowContext(ctx, `
		INSERT INTO payouts (wallet_id, owner_id, payout_type, amount, bank_code, bank_account_number, bank_account_holder, xendit_disbursement_id, status, notes, completed_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		RETURNING id, created_at`,
		p.WalletID, p.OwnerID, p.PayoutType, p.Amount, p.BankCode, p.BankAccountNumber, p.BankAccountHolder,
		p.XenditDisbursementID, p.Status, p.Notes, p.CompletedAt,
	).Scan(&p.ID, &p.CreatedAt)
	if err != nil {
		return err
	}

	desc := fmt.Sprintf("Pencairan %s ke %s (%s)", p.PayoutType, p.BankCode, p.BankAccountNumber)
	if _, err := tx.ExecContext(ctx, `
		INSERT INTO ledger_entries (wallet_id, entry_type, amount, balance_before, balance_after, description)
		VALUES ($1, 'DEBIT', $2, $3, $4, $5)`,
		p.WalletID, p.Amount, balanceBefore, balanceAfter, desc); err != nil {
		return err
	}

	return tx.Commit()
}

func (r *PostgresRepository) ListPayouts(ctx context.Context, ownerID string) ([]domain.Payout, error) {
	query := `
		SELECT id, wallet_id, owner_id, payout_type, amount, bank_code, bank_account_number,
		       bank_account_holder, COALESCE(xendit_disbursement_id, ''), status, COALESCE(notes, ''), completed_at, created_at
		FROM payouts`
	var args []any
	if ownerID != "" {
		query += ` WHERE owner_id = $1`
		args = append(args, ownerID)
	}
	query += ` ORDER BY created_at DESC`

	rows, err := r.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.Payout
	for rows.Next() {
		var p domain.Payout
		var comp sql.NullTime
		if err := rows.Scan(
			&p.ID, &p.WalletID, &p.OwnerID, &p.PayoutType, &p.Amount,
			&p.BankCode, &p.BankAccountNumber, &p.BankAccountHolder,
			&p.XenditDisbursementID, &p.Status, &p.Notes, &comp, &p.CreatedAt,
		); err != nil {
			return nil, err
		}
		if comp.Valid {
			p.CompletedAt = &comp.Time
		}
		res = append(res, p)
	}
	return res, nil
}

func (r *PostgresRepository) CreateDonationLink(ctx context.Context, link *domain.DonationLink) error {
	if existing, _ := r.GetDonationLinkByCode(ctx, link.Code); existing != nil {
		return errors.New("kode slug link donasi sudah digunakan")
	}
	u, err := r.GetUserByID(ctx, link.StreamerID)
	if err != nil {
		return errors.New("streamer tidak ditemukan")
	}
	link.StreamerUsername = u.Username

	var sessionID any
	if link.CharitySessionID != "" {
		sessionID = link.CharitySessionID
	}
	if link.DefaultMode == "" {
		link.DefaultMode = domain.DonationHybridSplit
	}
	if link.DefaultStreamerAmount <= 0 {
		link.DefaultStreamerAmount = 25000
	}
	if link.DefaultCharityAmount <= 0 {
		link.DefaultCharityAmount = 50000
	}
	return r.db.QueryRowContext(ctx, `
		INSERT INTO donation_links (
			id, code, streamer_id, charity_session_id, title, welcome_message,
			default_mode, default_streamer_amount, default_charity_amount, is_active
		) VALUES (
			COALESCE(NULLIF($1, '')::uuid, gen_random_uuid()), LOWER($2), $3, $4, $5, $6,
			$7, $8, $9, $10
		) RETURNING id, created_at`,
		link.ID, link.Code, link.StreamerID, sessionID, link.Title, link.WelcomeMessage,
		link.DefaultMode, link.DefaultStreamerAmount, link.DefaultCharityAmount, link.IsActive,
	).Scan(&link.ID, &link.CreatedAt)
}

func (r *PostgresRepository) GetDonationLinkByCode(ctx context.Context, code string) (*domain.DonationLink, error) {
	var link domain.DonationLink
	var sessionID, welcome sql.NullString
	err := r.db.QueryRowContext(ctx, `
		SELECT d.id, d.code, d.streamer_id, u.username, d.charity_session_id::text,
		       d.title, d.welcome_message, d.default_mode, d.default_streamer_amount,
		       d.default_charity_amount, d.is_active, d.created_at
		FROM donation_links d
		JOIN users u ON u.id = d.streamer_id
		WHERE LOWER(d.code) = LOWER($1)`, code).Scan(
		&link.ID, &link.Code, &link.StreamerID, &link.StreamerUsername, &sessionID,
		&link.Title, &welcome, &link.DefaultMode, &link.DefaultStreamerAmount,
		&link.DefaultCharityAmount, &link.IsActive, &link.CreatedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("link donasi tidak ditemukan")
		}
		return nil, err
	}
	link.CharitySessionID = sessionID.String
	link.WelcomeMessage = welcome.String
	return &link, nil
}

func (r *PostgresRepository) ListDonationLinksByStreamer(ctx context.Context, streamerID string) ([]domain.DonationLink, error) {
	query := `
		SELECT d.id, d.code, d.streamer_id, u.username, d.charity_session_id::text,
		       d.title, d.welcome_message, d.default_mode, d.default_streamer_amount,
		       d.default_charity_amount, d.is_active, d.created_at
		FROM donation_links d
		JOIN users u ON u.id = d.streamer_id`
	var args []any
	if streamerID != "" {
		query += ` WHERE d.streamer_id = $1`
		args = append(args, streamerID)
	}
	query += ` ORDER BY d.created_at DESC`

	rows, err := r.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var res []domain.DonationLink
	for rows.Next() {
		var link domain.DonationLink
		var sessionID, welcome sql.NullString
		if err := rows.Scan(
			&link.ID, &link.Code, &link.StreamerID, &link.StreamerUsername, &sessionID,
			&link.Title, &welcome, &link.DefaultMode, &link.DefaultStreamerAmount,
			&link.DefaultCharityAmount, &link.IsActive, &link.CreatedAt,
		); err != nil {
			return nil, err
		}
		link.CharitySessionID = sessionID.String
		link.WelcomeMessage = welcome.String
		res = append(res, link)
	}
	return res, nil
}

func (r *PostgresRepository) ToggleDonationLink(ctx context.Context, linkID string, streamerID string, isActive bool) (*domain.DonationLink, error) {
	query := `UPDATE donation_links SET is_active = $1 WHERE id = $2`
	args := []any{isActive, linkID}
	if streamerID != "" {
		query += ` AND streamer_id = $3`
		args = append(args, streamerID)
	}
	query += ` RETURNING code`
	var code string
	if err := r.db.QueryRowContext(ctx, query, args...).Scan(&code); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("link donasi tidak ditemukan atau bukan milik Anda")
		}
		return nil, err
	}
	return r.GetDonationLinkByCode(ctx, code)
}

func (r *PostgresRepository) ListTransparencyPosts(ctx context.Context, streamerUsername string) ([]domain.TransparencyFeedPost, error) {
	query := `
		SELECT id, foundation_id, foundation_name, foundation_handle, pub_kemensos_number,
		       is_verified, streamer_username, campaign_title, session_title, category,
		       amount, collected_amount, target_amount, bank_info, disbursement_ref,
		       caption, audit_reply_note, media_json, created_at
		FROM transparency_posts`
	var args []any
	cleaned := strings.TrimSpace(streamerUsername)
	if cleaned != "" && !strings.EqualFold(cleaned, "all") && !strings.EqualFold(cleaned, "global") {
		query += ` WHERE LOWER(streamer_username) = LOWER($1)`
		args = append(args, cleaned)
	}
	query += ` ORDER BY created_at DESC`

	rows, err := r.db.QueryContext(ctx, query, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var res []domain.TransparencyFeedPost
	for rows.Next() {
		var p domain.TransparencyFeedPost
		var mediaBytes []byte
		if err := rows.Scan(
			&p.ID, &p.FoundationID, &p.FoundationName, &p.FoundationHandle, &p.PUBKemensosNumber,
			&p.IsVerified, &p.StreamerUsername, &p.CampaignTitle, &p.SessionTitle, &p.Category,
			&p.Amount, &p.CollectedAmount, &p.TargetAmount, &p.BankInfo, &p.DisbursementRef,
			&p.Caption, &p.AuditReplyNote, &mediaBytes, &p.CreatedAt,
		); err != nil {
			return nil, err
		}
		if len(mediaBytes) > 0 {
			_ = json.Unmarshal(mediaBytes, &p.Media)
		}
		if p.Media == nil {
			p.Media = []domain.TransparencyMedia{}
		}
		res = append(res, p)
	}
	return res, nil
}

func (r *PostgresRepository) CreateTransparencyPost(ctx context.Context, post *domain.TransparencyFeedPost) error {
	if strings.TrimSpace(post.ID) == "" {
		post.ID = "tp-" + newUUID()
	}
	if post.CreatedAt.IsZero() {
		post.CreatedAt = time.Now().UTC()
	}
	if post.Media == nil {
		post.Media = []domain.TransparencyMedia{}
	}
	for i := range post.Media {
		if strings.TrimSpace(post.Media[i].ID) == "" {
			post.Media[i].ID = fmt.Sprintf("%s-m%d", post.ID, i+1)
		}
	}
	mediaBytes, err := json.Marshal(post.Media)
	if err != nil {
		mediaBytes = []byte("[]")
	}

	_, err = r.db.ExecContext(ctx, `
		INSERT INTO transparency_posts (
			id, foundation_id, foundation_name, foundation_handle, pub_kemensos_number,
			is_verified, streamer_username, campaign_title, session_title, category,
			amount, collected_amount, target_amount, bank_info, disbursement_ref,
			caption, audit_reply_note, media_json, created_at
		) VALUES (
			$1, $2, $3, $4, $5,
			$6, $7, $8, $9, $10,
			$11, $12, $13, $14, $15,
			$16, $17, $18::jsonb, $19
		) ON CONFLICT (id) DO NOTHING`,
		post.ID, post.FoundationID, post.FoundationName, post.FoundationHandle, post.PUBKemensosNumber,
		post.IsVerified, post.StreamerUsername, post.CampaignTitle, post.SessionTitle, post.Category,
		post.Amount, post.CollectedAmount, post.TargetAmount, post.BankInfo, post.DisbursementRef,
		post.Caption, post.AuditReplyNote, string(mediaBytes), post.CreatedAt,
	)
	return err
}
