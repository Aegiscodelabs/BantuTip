import { Howl } from "howler";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8085";
export const WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8085";
export const DEFAULT_CALLBACK_TOKEN = "xnd_webhook_verification_token_2026";

export type DonationType = "PERSONAL_ONLY" | "CHARITY_ONLY" | "HYBRID_SPLIT";

export interface User {
  id: string;
  username: string;
  email: string;
  role: "STREAMER" | "FOUNDATION_ADMIN" | "SUPER_ADMIN";
  is_kyc_verified: boolean;
  personal_milestone_title: string;
  personal_target_amount: number;
  personal_collected_amount: number;
  xendit_for_user_id?: string;
  obs_stream_key: string;
  created_at: string;
}

export interface Foundation {
  id: string;
  admin_user_id: string;
  name: string;
  pub_kemensos_number: string;
  is_verified: boolean;
  xendit_for_user_id?: string;
  bank_code: string;
  bank_account_number: string;
  bank_account_holder: string;
  created_at: string;
}

export interface CharityCampaign {
  id: string;
  foundation_id: string;
  foundation_name?: string;
  pub_kemensos_number?: string;
  title: string;
  slug: string;
  target_amount: number;
  collected_amount: number;
  status: "ACTIVE" | "COMPLETED" | "SUSPENDED";
  end_date: string;
  created_at: string;
}

export interface StreamerCharitySession {
  id: string;
  streamer_id: string;
  streamer_username?: string;
  campaign_id: string;
  campaign?: CharityCampaign;
  session_title: string;
  session_target_amount: number;
  session_collected_amount: number;
  is_active: boolean;
  created_at: string;
}

export interface Wallet {
  id: string;
  owner_id: string;
  wallet_type: "STREAMER_PERSONAL" | "CHARITY_ESCROW" | "PLATFORM_REVENUE";
  balance: number;
  updated_at: string;
}

export interface TransactionAllocation {
  id: string;
  transaction_id: string;
  allocation_target: "STREAMER" | "CHARITY" | "PLATFORM_FEE";
  gross_amount: number;
  fee_deducted: number;
  net_amount: number;
  target_wallet_id: string;
}

export interface Transaction {
  id: string;
  external_id: string;
  xendit_invoice_id?: string;
  streamer_id: string;
  streamer_username?: string;
  charity_session_id?: string;
  donor_name: string;
  donor_email?: string;
  message: string;
  donation_type: DonationType;
  cover_pg_fee: boolean;
  total_charged_amount: number;
  pg_fee_amount: number;
  platform_tip_amount: number;
  streamer_gross: number;
  charity_gross: number;
  status: "PENDING" | "PAID" | "EXPIRED" | "FAILED";
  qr_string?: string;
  expires_at: string;
  paid_at?: string;
  created_at: string;
  allocations?: TransactionAllocation[];
}

export interface LeaderboardEntry {
  donor_name: string;
  total_amount: number;
  tx_count: number;
}

export interface LedgerEntry {
  id: string;
  wallet_id: string;
  wallet_type?: string;
  transaction_id?: string;
  entry_type: "CREDIT" | "DEBIT";
  amount: number;
  balance_before: number;
  balance_after: number;
  description: string;
  created_at: string;
}

export interface Payout {
  id: string;
  wallet_id: string;
  owner_id: string;
  owner_name?: string;
  payout_type: "STREAMER_WITHDRAWAL" | "CHARITY_DISBURSEMENT";
  amount: number;
  bank_code: string;
  bank_account_number: string;
  bank_account_holder: string;
  xendit_disbursement_id?: string;
  status: string;
  notes?: string;
  completed_at?: string;
  created_at: string;
}

export interface OverlayEvent {
  event_type: string;
  timestamp: string;
  payload: {
    transaction_id: string;
    donation_category: DonationType;
    donor_name: string;
    message: string;
    amounts: {
      streamer_tip: number;
      charity_donation: number;
      total_display: number;
    };
    visual_config: {
      badge_text: string;
      theme_color: string;
      sound_effect_url: string;
      duration_ms: number;
    };
    milestone_update: {
      charity_session_id: string;
      current_charity_collected: number;
      target_charity_amount: number;
      personal_title?: string;
      current_personal_amount?: number;
      target_personal_amount?: number;
    };
  };
}

export function formatRupiah(amount: number): string {
  const safe = Math.round(Number(amount) || 0);
  return "Rp " + safe.toLocaleString("id-ID");
}

export function calculateClientSplit(
  streamerAmount: number,
  charityAmount: number,
  platformTip: number,
  coverPGFee: boolean
) {
  const sBase = streamerAmount + charityAmount + platformTip;
  const feePlat = Math.round(streamerAmount * 0.05);
  let feePG = 0;
  let totalCharged = 0;
  let streamerNet = 0;
  let charityNet = 0;

  if (coverPGFee) {
    feePG = Math.round(sBase * 0.007);
    totalCharged = sBase + feePG;
    streamerNet = streamerAmount - feePlat;
    charityNet = charityAmount;
  } else {
    totalCharged = sBase;
    feePG = Math.round(totalCharged * 0.007);
    if (streamerAmount === 0 && charityAmount > 0) {
      charityNet = charityAmount - feePG;
      streamerNet = 0;
    } else {
      charityNet = charityAmount;
      streamerNet = streamerAmount - feePlat - feePG;
      if (streamerNet < 0) {
        charityNet += streamerNet;
        streamerNet = 0;
      }
    }
  }

  return {
    sBase,
    feePlat,
    feePG,
    totalCharged,
    streamerNet,
    charityNet,
    platformNet: feePlat + platformTip,
  };
}

export function playAlertAudio(soundUrl: string, category: DonationType) {
  try {
    const sound = new Howl({
      src: [soundUrl],
      format: ["wav", "mp3"],
      volume: 0.65,
      onloaderror: () => playSynthesizedChime(category),
      onplayerror: () => playSynthesizedChime(category),
    });
    sound.play();
  } catch {
    playSynthesizedChime(category);
  }
}

function playSynthesizedChime(category: DonationType) {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes =
      category === "HYBRID_SPLIT"
        ? [523.25, 659.25, 783.99, 1046.5]
        : category === "CHARITY_ONLY"
        ? [440.0, 554.37, 659.25]
        : [523.25, 659.25];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = category === "HYBRID_SPLIT" ? "triangle" : "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(
        0.18,
        ctx.currentTime + idx * 0.14 + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + (idx + 1) * 0.14
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + (idx + 1) * 0.14);
    });
  } catch {
    // Audio playback requires user interaction in strict browser policies.
  }
}
