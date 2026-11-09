"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  API_BASE,
  DEFAULT_CALLBACK_TOKEN,
  DonationType,
  LeaderboardEntry,
  StreamerCharitySession,
  Transaction,
  User,
  Wallet,
  calculateClientSplit,
  formatRupiah,
} from "@/lib/api";

interface CheckoutResult {
  transaction_id: string;
  external_id: string;
  donation_type: DonationType;
  breakdown: {
    streamer_gross: number;
    charity_gross: number;
    platform_tip: number;
    pg_fee: number;
    total_charged: number;
    platform_fee: number;
    streamer_net: number;
    charity_net: number;
    platform_net: number;
  };
  payment_info: {
    qr_string: string;
    expires_at: string;
  };
}

export default function HomePage() {
  const [selectedUsername, setSelectedUsername] = useState("windah_gaming");
  const [streamers, setStreamers] = useState<User[]>([]);
  const [streamer, setStreamer] = useState<User | null>(null);
  const [activeSession, setActiveSession] =
    useState<StreamerCharitySession | null>(null);
  const [personalWallet, setPersonalWallet] = useState<Wallet | null>(null);
  const [personalLB, setPersonalLB] = useState<LeaderboardEntry[]>([]);
  const [charityLB, setCharityLB] = useState<LeaderboardEntry[]>([]);
  const [recentTxs, setRecentTxs] = useState<Transaction[]>([]);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [mode, setMode] = useState<DonationType>("HYBRID_SPLIT");
  const [donorName, setDonorName] = useState("");
  const [donorEmail, setDonorEmail] = useState("");
  const [message, setMessage] = useState("");
  const [streamerAmount, setStreamerAmount] = useState<number>(50000);
  const [charityAmount, setCharityAmount] = useState<number>(100000);
  const [platformTip, setPlatformTip] = useState<number>(5000);
  const [coverPGFee, setCoverPGFee] = useState<boolean>(true);

  const [submittingCheckout, setSubmittingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResult | null>(
    null
  );
  const [webhookStatusMsg, setWebhookStatusMsg] = useState("");
  const [webhookLoading, setWebhookLoading] = useState(false);

  const [lookupEmail, setLookupEmail] = useState("");
  const [donorHistory, setDonorHistory] = useState<Transaction[] | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const fetchStreamerData = useCallback(async (username: string) => {
    setLoadingProfile(true);
    setProfileError("");
    try {
      const [profileRes, usersRes] = await Promise.all([
        fetch(`${API_BASE}/api/v1/streamers/${encodeURIComponent(username)}`),
        fetch(`${API_BASE}/api/v1/users`),
      ]);
      if (!profileRes.ok) {
        const errJson = await profileRes.json().catch(() => ({}));
        throw new Error(
          errJson.message || "Gagal memuat profil checkout streamer."
        );
      }
      const profileJson = await profileRes.json();
      const data = profileJson.data;
      setStreamer(data.streamer);
      setActiveSession(data.active_session || null);
      setPersonalWallet(data.personal_wallet || null);
      setPersonalLB(data.personal_leaderboard || []);
      setCharityLB(data.charity_leaderboard || []);
      setRecentTxs(data.recent_transactions || []);

      if (usersRes.ok) {
        const usersJson = await usersRes.json();
        const allUsers: User[] = usersJson.data || [];
        setStreamers(allUsers.filter((u) => u.role === "STREAMER"));
      }
    } catch (err: unknown) {
      setProfileError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke server API Golang di port 8085."
      );
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    fetchStreamerData(selectedUsername);
  }, [selectedUsername, fetchStreamerData]);

  const handleModeChange = (nextMode: DonationType) => {
    setMode(nextMode);
    setCheckoutError("");
    if (nextMode === "PERSONAL_ONLY") {
      if (streamerAmount === 0) setStreamerAmount(50000);
      setCharityAmount(0);
    } else if (nextMode === "CHARITY_ONLY") {
      setStreamerAmount(0);
      if (charityAmount === 0) setCharityAmount(100000);
    } else {
      if (streamerAmount === 0) setStreamerAmount(50000);
      if (charityAmount === 0) setCharityAmount(100000);
    }
  };

  const effectiveStreamerAmount =
    mode === "CHARITY_ONLY" ? 0 : Math.max(0, Math.round(streamerAmount || 0));
  const effectiveCharityAmount =
    mode === "PERSONAL_ONLY" ? 0 : Math.max(0, Math.round(charityAmount || 0));
  const effectiveTip = Math.max(0, Math.round(platformTip || 0));

  const splitPreview = calculateClientSplit(
    effectiveStreamerAmount,
    effectiveCharityAmount,
    effectiveTip,
    coverPGFee
  );

  const handleCreateCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError("");
    setWebhookStatusMsg("");

    if (effectiveStreamerAmount === 0 && effectiveCharityAmount === 0) {
      setCheckoutError(
        "Pilih minimal satu nominal dukungan (Tip Streamer atau Donasi Amal) lebih dari Rp 0."
      );
      return;
    }
    if (effectiveCharityAmount > 0 && !activeSession?.id) {
      setCheckoutError(
        "Streamer ini belum memiliki sesi kampanye amal aktif. Pilih mode Hanya Tip Streamer atau aktifkan sesi amal di Dasbor."
      );
      return;
    }

    setSubmittingCheckout(true);
    try {
      const payload = {
        streamer_username: selectedUsername,
        charity_session_id:
          effectiveCharityAmount > 0 ? activeSession?.id || "" : "",
        donor_name: donorName.trim() || "Anonim",
        donor_email: donorEmail.trim(),
        message:
          message.trim() ||
          "Dukungan untuk siaran dan kampanye amal terverifikasi.",
        streamer_amount: effectiveStreamerAmount,
        charity_amount: effectiveCharityAmount,
        platform_tip_amount: effectiveTip,
        cover_pg_fee: coverPGFee,
        payment_method: "QRIS",
      };

      const res = await fetch(`${API_BASE}/api/v1/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Gagal membuat tagihan QRIS.");
      }
      setCheckoutResult(json.data);
    } catch (err: unknown) {
      setCheckoutError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat checkout."
      );
    } finally {
      setSubmittingCheckout(false);
    }
  };

  const handleTriggerWebhook = async () => {
    if (!checkoutResult) return;
    setWebhookLoading(true);
    setWebhookStatusMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/webhooks/xendit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-callback-token": DEFAULT_CALLBACK_TOKEN,
        },
        body: JSON.stringify({
          id: `inv_xnd_${checkoutResult.external_id.toLowerCase()}`,
          external_id: checkoutResult.external_id,
          status: "PAID",
          amount: checkoutResult.breakdown.total_charged,
          paid_at: new Date().toISOString(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Gagal memproses webhook Xendit.");
      }
      if (json.idempotent) {
        setWebhookStatusMsg(
          `Idempotency Lock Aktif (SELECT FOR UPDATE): Transaksi ${checkoutResult.external_id} sudah berstatus PAID. Saldo tidak ditambahkan ganda (HTTP 200 OK).`
        );
      } else {
        setWebhookStatusMsg(
          `Pembayaran ${checkoutResult.external_id} LUNAS. Mutasi Dual-Ledger berhasil dicatat dan event WebSocket NEW_DONATION_ALERT telah dikirim ke OBS Overlay.`
        );
      }
      await fetchStreamerData(selectedUsername);
    } catch (err: unknown) {
      setWebhookStatusMsg(
        err instanceof Error ? err.message : "Gagal memicu webhook."
      );
    } finally {
      setWebhookLoading(false);
    }
  };

  const handleFillSDDPayload = () => {
    setMode("HYBRID_SPLIT");
    setDonorName("Budi Santoso");
    setDonorEmail("budi@example.com");
    setMessage(
      "Semangat bang streamnya, semoga berkah untuk adik-adik di sana!"
    );
    setStreamerAmount(50000);
    setCharityAmount(100000);
    setPlatformTip(5000);
    setCoverPGFee(true);
    setCheckoutError("");
  };

  const handleLookupHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    setHistoryError("");
    if (!lookupEmail.trim()) {
      setHistoryError("Masukkan alamat email donatur terlebih dahulu.");
      return;
    }
    setLoadingHistory(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/donor/history?email=${encodeURIComponent(
          lookupEmail.trim()
        )}`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Gagal mencari riwayat donasi.");
      }
      setDonorHistory(json.data || []);
    } catch (err: unknown) {
      setHistoryError(
        err instanceof Error ? err.message : "Gagal memuat riwayat donasi."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  const personalPercent = streamer
    ? Math.min(
        100,
        Math.round(
          (streamer.personal_collected_amount /
            Math.max(1, streamer.personal_target_amount)) *
            100
        )
      )
    : 0;

  const charityPercent = activeSession
    ? Math.min(
        100,
        Math.round(
          (activeSession.session_collected_amount /
            Math.max(1, activeSession.session_target_amount)) *
            100
        )
      )
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <section className="surface-card p-5 sm:p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="fluid-h1 font-bold tracking-tight">
              Checkout Dukungan Kreator & Galang Dana Amal Terverifikasi
            </h1>
            <p className="text-muted-accessible mt-1 max-w-3xl">
              Pisahkan uang tip pribadi kreator dan dana amal yayasan sejak dari
              halaman pembayaran QRIS. Dana amal dialokasikan langsung ke
              Sub-Account Escrow Yayasan (potongan komisi platform 0%) sehingga
              bebas dari risiko Pajak Penghasilan (PPh) pribadi streamer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="streamer-select"
              className="text-sm font-semibold mr-1"
            >
              Pilih Kreator:
            </label>
            <select
              id="streamer-select"
              value={selectedUsername}
              onChange={(e) => setSelectedUsername(e.target.value)}
              className="input-field w-auto min-w-[200px]"
            >
              {streamers.length === 0 ? (
                <option value="windah_gaming">windah_gaming</option>
              ) : (
                streamers.map((s) => (
                  <option key={s.id} value={s.username}>
                    {s.username} {s.is_kyc_verified ? "(KYC Terverifikasi)" : ""}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </section>

      {loadingProfile && (
        <div
          role="status"
          aria-live="polite"
          className="surface-card p-6 mb-6 text-center"
        >
          <p className="font-semibold">
            Memuat profil streamer, sesi kampanye amal, dan buku besar...
          </p>
          <p className="text-sm text-muted-accessible mt-1">
            Menghubungi endpoint GET /api/v1/streamers/{selectedUsername}
          </p>
        </div>
      )}

      {profileError && (
        <div role="alert" className="surface-card p-6 mb-6">
          <p className="font-bold text-red-700 dark:text-red-400">
            Gagal Memuat Data Profil Streamer
          </p>
          <p className="text-sm mt-1">{profileError}</p>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => fetchStreamerData(selectedUsername)}
              className="btn-primary text-sm"
            >
              Muat Ulang Data Profil
            </button>
          </div>
        </div>
      )}

      {!loadingProfile && !profileError && streamer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <section className="surface-card p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-strong)]">
                <div className="flex items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="w-12 h-12 rounded surface-muted flex items-center justify-center font-bold text-base shrink-0"
                  >
                    [{streamer.username.slice(0, 2).toUpperCase()}]
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold">
                        @{streamer.username}
                      </h2>
                      <span className="text-xs px-2 py-0.5 surface-muted font-semibold">
                        {streamer.is_kyc_verified
                          ? "KYC Terverifikasi"
                          : "Menunggu Verifikasi KYC"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-accessible">
                      Sub-Account XenPlatform:{" "}
                      <code className="font-mono">
                        {streamer.xendit_for_user_id || "Belum dibuat"}
                      </code>{" "}
                      | Saldo Aktif Kreator:{" "}
                      <strong>
                        {formatRupiah(personalWallet?.balance || 0)}
                      </strong>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/overlay/${streamer.obs_stream_key}?widgets=alert,milestone,leaderboard`}
                    className="btn-secondary text-xs inline-flex items-center"
                  >
                    Buka OBS Overlay
                  </Link>
                  <Link
                    href={`/transparency/${streamer.username}`}
                    className="btn-secondary text-xs inline-flex items-center"
                  >
                    Laporan Transparansi
                  </Link>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="font-bold text-base">
                    FR-01: Pilih Mode Alokasi Pembayaran (Single Checkout)
                  </h3>
                  <button
                    type="button"
                    onClick={handleFillSDDPayload}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    Isi Contoh Payload SDD (Budi Santoso)
                  </button>
                </div>

                <div
                  role="group"
                  aria-label="Pilih mode transaksi donasi"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => handleModeChange("HYBRID_SPLIT")}
                    className={
                      mode === "HYBRID_SPLIT" ? "btn-primary" : "btn-secondary"
                    }
                  >
                    Split (Tip + Amal)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("PERSONAL_ONLY")}
                    className={
                      mode === "PERSONAL_ONLY" ? "btn-primary" : "btn-secondary"
                    }
                  >
                    Hanya Tip Streamer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange("CHARITY_ONLY")}
                    className={
                      mode === "CHARITY_ONLY" ? "btn-primary" : "btn-secondary"
                    }
                  >
                    Hanya Donasi Amal
                  </button>
                </div>
              </div>

              <form onSubmit={handleCreateCheckout} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="donor-name"
                      className="block text-sm font-semibold mb-1"
                    >
                      Nama Donatur / Penonton
                    </label>
                    <input
                      id="donor-name"
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Nama Anda (kosongkan untuk Anonim)"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="donor-email"
                      className="block text-sm font-semibold mb-1"
                    >
                      Email Donatur (Opsional untuk Riwayat)
                    </label>
                    <input
                      id="donor-email"
                      type="email"
                      value={donorEmail}
                      onChange={(e) => setDonorEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="donor-message"
                    className="block text-sm font-semibold mb-1"
                  >
                    Pesan Dukungan (Ditampilkan di OBS Alert Box)
                  </label>
                  <textarea
                    id="donor-message"
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tulis pesan dukungan Anda di sini..."
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {mode !== "CHARITY_ONLY" && (
                    <div>
                      <label
                        htmlFor="streamer-amount"
                        className="block text-sm font-semibold mb-1"
                      >
                        Nominal Tip Streamer (Rp)
                      </label>
                      <input
                        id="streamer-amount"
                        type="number"
                        min={1000}
                        step={1000}
                        value={streamerAmount}
                        onChange={(e) =>
                          setStreamerAmount(Number(e.target.value))
                        }
                        className="input-field"
                      />
                      <span className="text-xs text-muted-accessible">
                        Komisi platform 5% (masuk Withdrawable Wallet)
                      </span>
                    </div>
                  )}

                  {mode !== "PERSONAL_ONLY" && (
                    <div>
                      <label
                        htmlFor="charity-amount"
                        className="block text-sm font-semibold mb-1"
                      >
                        Nominal Donasi Amal (Rp)
                      </label>
                      <input
                        id="charity-amount"
                        type="number"
                        min={1000}
                        step={1000}
                        value={charityAmount}
                        onChange={(e) =>
                          setCharityAmount(Number(e.target.value))
                        }
                        className="input-field"
                      />
                      <span className="text-xs text-muted-accessible">
                        Potongan komisi platform 0% (masuk Escrow Yayasan)
                      </span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="platform-tip"
                      className="block text-sm font-semibold mb-1"
                    >
                      Tip Operasional Platform (Rp)
                    </label>
                    <input
                      id="platform-tip"
                      type="number"
                      min={0}
                      step={1000}
                      value={platformTip}
                      onChange={(e) => setPlatformTip(Number(e.target.value))}
                      className="input-field"
                    />
                    <span className="text-xs text-muted-accessible">
                      Sukarela (Rp 0 jika tidak disertakan)
                    </span>
                  </div>
                </div>

                <div className="surface-muted p-3.5">
                  <label
                    htmlFor="cover-pg-fee"
                    className="flex items-start gap-3 cursor-pointer min-h-[44px]"
                  >
                    <input
                      id="cover-pg-fee"
                      type="checkbox"
                      checked={coverPGFee}
                      onChange={(e) => setCoverPGFee(e.target.checked)}
                      className="mt-1 w-5 h-5 shrink-0"
                    />
                    <span className="text-sm">
                      <strong className="block">
                        FR-02: Saya bersedia menanggung biaya Payment Gateway
                        QRIS Xendit (0,7%)
                      </strong>
                      <span className="text-muted-accessible">
                        Jika dicentang, biaya transaksi QRIS sebesar{" "}
                        {formatRupiah(splitPreview.feePG)} ditambahkan ke
                        tagihan Anda agar nominal untuk kreator dan yayasan
                        tidak terpotong biaya payment gateway.
                      </span>
                    </span>
                  </label>
                </div>

                <div className="surface-muted p-4 space-y-2 text-sm">
                  <p className="font-bold border-b border-[var(--border-strong)] pb-1.5">
                    Rincian Perhitungan Keuangan (Bagian 3 SDD - BIGINT Rupiah)
                  </p>
                  <div className="flex justify-between">
                    <span>Alokasi Bruto Streamer (A_s):</span>
                    <span className="font-mono font-semibold">
                      {formatRupiah(effectiveStreamerAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Alokasi Bruto Amal (A_c):</span>
                    <span className="font-mono font-semibold">
                      {formatRupiah(effectiveCharityAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tip Sukarela Platform (T_tip):</span>
                    <span className="font-mono font-semibold">
                      {formatRupiah(effectiveTip)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Komisi Platform (5% dari A_s, 0% dari A_c):</span>
                    <span className="font-mono">
                      {formatRupiah(splitPreview.feePlat)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Biaya QRIS Xendit (0,7% -{" "}
                      {coverPGFee
                        ? "Ditanggung Donatur"
                        : "Dipong dari Alokasi"}
                      ):
                    </span>
                    <span className="font-mono">
                      {formatRupiah(splitPreview.feePG)}
                    </span>
                  </div>
                  <div className="border-t border-[var(--border-strong)] pt-2 flex justify-between">
                    <span>Bersih Diterima Streamer (Net_streamer):</span>
                    <span className="font-mono font-semibold">
                      {formatRupiah(splitPreview.streamerNet)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Bersih Masuk Escrow Yayasan (Net_charity):</span>
                    <span className="font-mono font-semibold">
                      {formatRupiah(splitPreview.charityNet)}
                    </span>
                  </div>
                  <div className="border-t border-[var(--border-strong)] pt-2 flex justify-between text-base font-bold">
                    <span>Total Tagihan QRIS (T_total):</span>
                    <span className="font-mono">
                      {formatRupiah(splitPreview.totalCharged)}
                    </span>
                  </div>
                </div>

                {checkoutError && (
                  <div
                    role="alert"
                    className="p-3 border border-red-600 rounded text-sm font-semibold text-red-700 dark:text-red-400"
                  >
                    {checkoutError}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={submittingCheckout}
                    className="btn-primary flex-1"
                  >
                    {submittingCheckout
                      ? "Membuat Tagihan QRIS..."
                      : `Bayar dengan QRIS (${formatRupiah(
                          splitPreview.totalCharged
                        )})`}
                  </button>
                </div>
              </form>
            </section>

            {checkoutResult && (
              <section
                aria-label="Tagihan QRIS Aktif"
                className="surface-card p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] pb-3">
                  <div>
                    <h3 className="font-bold text-lg">
                      Tagihan QRIS Dinamis Siap Dibayar (201 Created)
                    </h3>
                    <p className="text-xs text-muted-accessible">
                      External ID:{" "}
                      <code className="font-mono font-bold">
                        {checkoutResult.external_id}
                      </code>{" "}
                      | Kategori:{" "}
                      <code className="font-mono font-bold">
                        {checkoutResult.donation_type}
                      </code>
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 surface-muted font-mono">
                    Kedaluwarsa: {checkoutResult.payment_info.expires_at}
                  </span>
                </div>

                <div className="surface-muted p-3 font-mono text-xs break-all">
                  <p className="font-sans font-semibold mb-1">
                    String Payload QRIS Xendit:
                  </p>
                  {checkoutResult.payment_info.qr_string}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={webhookLoading}
                    onClick={handleTriggerWebhook}
                    className="btn-primary text-sm"
                  >
                    {webhookLoading
                      ? "Memproses Webhook..."
                      : "Simulasikan Bayar Lunas (Webhook Xendit PAID)"}
                  </button>
                  <button
                    type="button"
                    disabled={webhookLoading}
                    onClick={handleTriggerWebhook}
                    className="btn-secondary text-sm"
                  >
                    Kirim Webhook Ganda (Uji Idempotensi FOR UPDATE)
                  </button>
                </div>

                {webhookStatusMsg && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="surface-muted p-3.5 text-sm font-medium"
                  >
                    {webhookStatusMsg}
                  </div>
                )}
              </section>
            )}

            <section className="surface-card p-5 sm:p-6 space-y-4">
              <h3 className="font-bold text-base">
                Cek Riwayat Donasi Penonton (Tanpa Wajib Login)
              </h3>
              <form
                onSubmit={handleLookupHistory}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <label htmlFor="lookup-email" className="sr-only">
                  Alamat Email Donatur
                </label>
                <input
                  id="lookup-email"
                  type="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="Masukkan email saat berdonasi (contoh: budi@example.com)"
                  className="input-field flex-1"
                />
                <button
                  type="submit"
                  disabled={loadingHistory}
                  className="btn-secondary shrink-0"
                >
                  {loadingHistory ? "Mencari..." : "Cari Riwayat Donasi"}
                </button>
              </form>

              {historyError && (
                <p role="alert" className="text-sm text-red-700 dark:text-red-400">
                  {historyError}
                </p>
              )}

              {donorHistory !== null && (
                <div className="space-y-2">
                  {donorHistory.length === 0 ? (
                    <p className="text-sm text-muted-accessible surface-muted p-3">
                      Belum ada transaksi untuk email{" "}
                      <strong>{lookupEmail}</strong>. Buat transaksi di formulir
                      checkout di atas dengan menyertakan email tersebut untuk
                      melihat riwayatnya di sini.
                    </p>
                  ) : (
                    donorHistory.map((tx) => (
                      <div
                        key={tx.id}
                        className="surface-muted p-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-semibold">
                            {tx.external_id} ({tx.donation_type}) :{" "}
                            <span className="font-mono">
                              {formatRupiah(tx.total_charged_amount)}
                            </span>
                          </p>
                          <p className="text-xs text-muted-accessible">
                            Tip Kreator: {formatRupiah(tx.streamer_gross)} |
                            Donasi Amal: {formatRupiah(tx.charity_gross)}
                          </p>
                        </div>
                        <span className="text-xs px-2 py-1 surface-card font-mono font-bold self-start sm:self-center">
                          Status: {tx.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <section className="surface-card p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="fluid-h2 font-bold">
                  FR-04: Dual Milestone Bar (Real-Time)
                </h2>
                <p className="text-sm text-muted-accessible">
                  Pemisahan target pencapaian pribadi kreator dan target sesi
                  kampanye amal terverifikasi.
                </p>
              </div>

              <div className="surface-muted p-4 space-y-2">
                <div className="flex justify-between items-baseline gap-2">
                  <span className="font-bold text-sm">
                    1. Target Pribadi: {streamer.personal_milestone_title}
                  </span>
                  <span className="font-mono text-xs font-bold">
                    {personalPercent}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={personalPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progress Milestone Pribadi Kreator"
                  className="w-full h-4 surface-card overflow-hidden p-0.5"
                >
                  <div
                    className="h-full bg-amber-600 dark:bg-amber-400 transition-all duration-300"
                    style={{ width: `${personalPercent}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-mono">
                  <span>
                    Terkumpul:{" "}
                    {formatRupiah(streamer.personal_collected_amount)}
                  </span>
                  <span>
                    Target: {formatRupiah(streamer.personal_target_amount)}
                  </span>
                </div>
              </div>

              {activeSession ? (
                <div className="surface-muted p-4 space-y-2">
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="font-bold text-sm">
                      2. Target Sesi Amal: {activeSession.session_title}
                    </span>
                    <span className="font-mono text-xs font-bold">
                      {charityPercent}%
                    </span>
                  </div>
                  <p className="text-xs text-muted-accessible">
                    Mitra Yayasan:{" "}
                    <strong>
                      {activeSession.campaign?.foundation_name ||
                        "Yayasan Terverifikasi"}
                    </strong>{" "}
                    (Izin Resmi:{" "}
                    <code className="font-mono">
                      {activeSession.campaign?.pub_kemensos_number}
                    </code>
                    )
                  </p>
                  <div
                    role="progressbar"
                    aria-valuenow={charityPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Progress Milestone Kampanye Amal"
                    className="w-full h-4 surface-card overflow-hidden p-0.5"
                  >
                    <div
                      className="h-full bg-emerald-700 dark:bg-emerald-400 transition-all duration-300"
                      style={{ width: `${charityPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span>
                      Terkumpul:{" "}
                      {formatRupiah(activeSession.session_collected_amount)}
                    </span>
                    <span>
                      Target: {formatRupiah(activeSession.session_target_amount)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="surface-muted p-4 text-sm">
                  <p className="font-semibold">
                    Belum Ada Sesi Sub-Kampanye Amal Aktif
                  </p>
                  <p className="text-muted-accessible text-xs mt-1">
                    Buka menu Dasbor & Buku Besar untuk menghubungkan streamer
                    ini ke kampanye induk yayasan.
                  </p>
                </div>
              )}
            </section>

            <section className="surface-card p-5 sm:p-6 space-y-4">
              <h2 className="fluid-h2 font-bold">
                FR-04: Dual Leaderboard Terpisah
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="surface-muted p-3.5">
                  <h3 className="font-bold text-sm border-b border-[var(--border-strong)] pb-1.5 mb-2">
                    Top Supporter (Pribadi)
                  </h3>
                  {personalLB.length === 0 ? (
                    <p className="text-xs text-muted-accessible">
                      Belum ada dukungan pribadi yang lunas. Jadilah pendukung
                      pertama melalui formulir checkout.
                    </p>
                  ) : (
                    <ol className="space-y-1.5 text-xs">
                      {personalLB.map((item, idx) => (
                        <li
                          key={item.donor_name + idx}
                          className="flex justify-between gap-2"
                        >
                          <span className="font-semibold truncate">
                            {idx + 1}. {item.donor_name}
                          </span>
                          <span className="font-mono shrink-0">
                            {formatRupiah(item.total_amount)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="surface-muted p-3.5">
                  <h3 className="font-bold text-sm border-b border-[var(--border-strong)] pb-1.5 mb-2">
                    Top Philanthropist (Amal)
                  </h3>
                  {charityLB.length === 0 ? (
                    <p className="text-xs text-muted-accessible">
                      Belum ada donasi amal yang lunas. Dana amal yang lunas
                      akan langsung tercatat di papan peringkat ini.
                    </p>
                  ) : (
                    <ol className="space-y-1.5 text-xs">
                      {charityLB.map((item, idx) => (
                        <li
                          key={item.donor_name + idx}
                          className="flex justify-between gap-2"
                        >
                          <span className="font-semibold truncate">
                            {idx + 1}. {item.donor_name}
                          </span>
                          <span className="font-mono shrink-0">
                            {formatRupiah(item.total_amount)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            </section>

            <section className="surface-card p-5 sm:p-6 space-y-3">
              <h2 className="font-bold text-base">
                Transaksi Lunas Terbaru (@{streamer.username})
              </h2>
              {recentTxs.length === 0 ? (
                <p className="text-sm text-muted-accessible surface-muted p-3">
                  Belum ada transaksi berstatus PAID. Buat tagihan QRIS di
                  sebelah kiri lalu klik tombol Simulasikan Bayar Lunas untuk
                  menguji alur penuh.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {recentTxs.slice(0, 8).map((tx) => (
                    <div key={tx.id} className="surface-muted p-3 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>
                          {tx.donor_name} ({tx.donation_type})
                        </span>
                        <span className="font-mono">
                          {formatRupiah(tx.total_charged_amount)}
                        </span>
                      </div>
                      <p className="mt-1 italic">&ldquo;{tx.message}&rdquo;</p>
                      <p className="mt-1 text-muted-accessible font-mono">
                        Tip: {formatRupiah(tx.streamer_gross)} | Amal:{" "}
                        {formatRupiah(tx.charity_gross)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
