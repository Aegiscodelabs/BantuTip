-- Migrations: 001_init_schema.sql
-- Immutable dual-ledger schema for Streamer Personal Wallet and Charity Escrow Wallet (Supabase / PostgreSQL 15+ Ready)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('USER', 'STREAMER', 'FOUNDATION_ADMIN', 'SUPER_ADMIN')),
    is_kyc_verified BOOLEAN NOT NULL DEFAULT FALSE,
    personal_milestone_title VARCHAR(200) NOT NULL DEFAULT 'Target Dukungan Kreator',
    personal_target_amount BIGINT NOT NULL DEFAULT 10000000 CHECK (personal_target_amount > 0),
    personal_collected_amount BIGINT NOT NULL DEFAULT 0,
    xendit_for_user_id VARCHAR(100),
    obs_stream_key UUID UNIQUE DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS foundations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_user_id UUID NOT NULL REFERENCES users(id),
    name VARCHAR(150) NOT NULL,
    pub_kemensos_number VARCHAR(100) NOT NULL,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    xendit_for_user_id VARCHAR(100),
    bank_code VARCHAR(20) NOT NULL,
    bank_account_number VARCHAR(50) NOT NULL,
    bank_account_holder VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS charity_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    foundation_id UUID NOT NULL REFERENCES foundations(id),
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    target_amount BIGINT NOT NULL CHECK (target_amount > 0),
    collected_amount BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'COMPLETED', 'SUSPENDED')),
    end_date TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS streamer_charity_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    streamer_id UUID NOT NULL REFERENCES users(id),
    campaign_id UUID NOT NULL REFERENCES charity_campaigns(id),
    session_title VARCHAR(200) NOT NULL,
    session_target_amount BIGINT NOT NULL CHECK (session_target_amount > 0),
    session_collected_amount BIGINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL,
    wallet_type VARCHAR(30) NOT NULL CHECK (wallet_type IN ('STREAMER_PERSONAL', 'CHARITY_ESCROW', 'PLATFORM_REVENUE')),
    balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (owner_id, wallet_type)
);

CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id VARCHAR(100) UNIQUE NOT NULL,
    xendit_invoice_id VARCHAR(100) UNIQUE,
    streamer_id UUID NOT NULL REFERENCES users(id),
    charity_session_id UUID REFERENCES streamer_charity_sessions(id),
    donor_name VARCHAR(100) NOT NULL DEFAULT 'Anonim',
    donor_email VARCHAR(100),
    message TEXT,
    donation_type VARCHAR(20) NOT NULL CHECK (donation_type IN ('PERSONAL_ONLY', 'CHARITY_ONLY', 'HYBRID_SPLIT')),
    cover_pg_fee BOOLEAN NOT NULL DEFAULT FALSE,
    total_charged_amount BIGINT NOT NULL CHECK (total_charged_amount > 0),
    pg_fee_amount BIGINT NOT NULL DEFAULT 0,
    platform_tip_amount BIGINT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'PAID', 'EXPIRED', 'FAILED')),
    qr_string TEXT,
    expires_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transaction_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    allocation_target VARCHAR(20) NOT NULL CHECK (allocation_target IN ('STREAMER', 'CHARITY', 'PLATFORM_FEE')),
    gross_amount BIGINT NOT NULL DEFAULT 0,
    fee_deducted BIGINT NOT NULL DEFAULT 0,
    net_amount BIGINT NOT NULL DEFAULT 0,
    target_wallet_id UUID NOT NULL REFERENCES wallets(id)
);

CREATE TABLE IF NOT EXISTS ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id),
    transaction_id UUID REFERENCES transactions(id),
    entry_type VARCHAR(10) NOT NULL CHECK (entry_type IN ('CREDIT', 'DEBIT')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    balance_before BIGINT NOT NULL,
    balance_after BIGINT NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id),
    owner_id UUID NOT NULL,
    payout_type VARCHAR(30) NOT NULL CHECK (payout_type IN ('STREAMER_WITHDRAWAL', 'CHARITY_DISBURSEMENT')),
    amount BIGINT NOT NULL CHECK (amount > 0),
    bank_code VARCHAR(20) NOT NULL,
    bank_account_number VARCHAR(50) NOT NULL,
    bank_account_holder VARCHAR(150) NOT NULL,
    xendit_disbursement_id VARCHAR(100),
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
    notes TEXT,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donation_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    streamer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    welcome_message TEXT NOT NULL,
    default_mode VARCHAR(20) NOT NULL CHECK (default_mode IN ('PERSONAL_ONLY', 'CHARITY_ONLY', 'HYBRID_SPLIT')),
    default_streamer_amount BIGINT NOT NULL DEFAULT 50000,
    default_charity_amount BIGINT NOT NULL DEFAULT 100000,
    charity_session_id UUID REFERENCES streamer_charity_sessions(id),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transparency_posts (
    id VARCHAR(100) PRIMARY KEY,
    foundation_id VARCHAR(100) NOT NULL DEFAULT '',
    foundation_name VARCHAR(200) NOT NULL,
    foundation_handle VARCHAR(100) NOT NULL DEFAULT '',
    pub_kemensos_number VARCHAR(100) NOT NULL DEFAULT '',
    is_verified BOOLEAN NOT NULL DEFAULT TRUE,
    streamer_username VARCHAR(100) NOT NULL DEFAULT '',
    campaign_title VARCHAR(250) NOT NULL DEFAULT '',
    session_title VARCHAR(250) NOT NULL DEFAULT '',
    category VARCHAR(50) NOT NULL DEFAULT 'DISBURSEMENT',
    amount BIGINT NOT NULL CHECK (amount > 0),
    collected_amount BIGINT NOT NULL DEFAULT 0,
    target_amount BIGINT NOT NULL DEFAULT 0,
    bank_info TEXT NOT NULL DEFAULT '',
    disbursement_ref VARCHAR(150) NOT NULL DEFAULT '',
    caption TEXT NOT NULL,
    audit_reply_note TEXT NOT NULL DEFAULT '',
    media_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_streamer_id ON transactions(streamer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_external_id ON transactions(external_id);
CREATE INDEX IF NOT EXISTS idx_allocations_tx_id ON transaction_allocations(transaction_id);
CREATE INDEX IF NOT EXISTS idx_ledger_wallet_id ON ledger_entries(wallet_id);
CREATE INDEX IF NOT EXISTS idx_transparency_posts_streamer ON transparency_posts(streamer_username);
