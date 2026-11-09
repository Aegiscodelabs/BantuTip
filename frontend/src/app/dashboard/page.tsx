"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  API_BASE,
  CharityCampaign,
  Foundation,
  LedgerEntry,
  Payout,
  Transaction,
  User,
  Wallet,
  formatRupiah,
} from "@/lib/api";

interface TaxRecap {
  streamer_id: string;
  streamer_username: string;
  period: string;
  total_personal_gross: number;
  total_platform_fee: number;
  total_pg_fee_deducted: number;
  total_taxable_net_income: number;
  excluded_charity_total: number;
  tax_compliance_note: string;
  transactions: Transaction[];
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<
    "STREAMER" | "FOUNDATION" | "ADMIN_LEDGER" | "AUTH"
  >("STREAMER");

  const [users, setUsers] = useState<User[]>([]);
  const [foundations, setFoundations] = useState<Foundation[]>([]);
  const [campaigns, setCampaigns] = useState<CharityCampaign[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [taxRecap, setTaxRecap] = useState<TaxRecap | null>(null);

  const [selectedStreamerUsername, setSelectedStreamerUsername] =
    useState("windah_gaming");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  // Streamer forms
  const [milestoneTitle, setMilestoneTitle] = useState(
    "Upgrade PC Streaming & Mic Studio"
  );
  const [milestoneTarget, setMilestoneTarget] = useState<number>(15000000);
  const [sessionCampaignId, setSessionCampaignId] = useState("");
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionTarget, setSessionTarget] = useState<number>(25000000);

  const [withdrawAmount, setWithdrawAmount] = useState<number>(25000);
  const [withdrawBankCode, setWithdrawBankCode] = useState("BCA");
  const [withdrawAccNum, setWithdrawAccNum] = useState("8810293847");
  const [withdrawAccHolder, setWithdrawAccHolder] = useState("BRANDO WINDAH");

  // Foundation forms
  const [foundName, setFoundName] = useState("");
  const [foundPUB, setFoundPUB] = useState("");
  const [foundBankCode, setFoundBankCode] = useState("BRI");
  const [foundAccNum, setFoundAccNum] = useState("");
  const [foundAccHolder, setFoundAccHolder] = useState("");

  const [campFoundationId, setCampFoundationId] = useState("");
  const [campTitle, setCampTitle] = useState("");
  const [campTarget, setCampTarget] = useState<number>(50000000);

  const [disbFoundationId, setDisbFoundationId] = useState("");
  const [disbAmount, setDisbAmount] = useState<number>(50000);
  const [disbNotes, setDisbNotes] = useState(
    "Penyaluran tahap 1 dana amal terverifikasi"
  );

  // Auth forms
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [jwtToken, setJwtToken] = useState("");
  const [loginUsername, setLoginUsername] = useState("windah_gaming");
  const [loginPassword, setLoginPassword] = useState("streamer123");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRole, setRegRole] = useState<"STREAMER" | "FOUNDATION_ADMIN">(
    "STREAMER"
  );

  const loadAllDashboardData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [uRes, fRes, cRes, wRes, lRes, pRes, tRes] = await Promise.all([
        fetch(`${API_BASE}/api/v1/users`),
        fetch(`${API_BASE}/api/v1/foundations`),
        fetch(`${API_BASE}/api/v1/campaigns`),
        fetch(`${API_BASE}/api/v1/wallets`),
        fetch(`${API_BASE}/api/v1/ledger`),
        fetch(`${API_BASE}/api/v1/payouts`),
        fetch(
          `${API_BASE}/api/v1/streamers/${encodeURIComponent(
            selectedStreamerUsername
          )}/tax-recap`
        ),
      ]);

      if (!uRes.ok) {
        throw new Error("Gagal mengambil data dari server API Golang.");
      }

      const uJson = await uRes.json();
      const fJson = await fRes.json();
      const cJson = await cRes.json();
      const wJson = await wRes.json();
      const lJson = await lRes.json();
      const pJson = await pRes.json();

      const usersList: User[] = uJson.data || [];
      const foundList: Foundation[] = fJson.data || [];
      const campList: CharityCampaign[] = cJson.data || [];

      setUsers(usersList);
      setFoundations(foundList);
      setCampaigns(campList);
      setWallets(wJson.data || []);
      setLedgerEntries(lJson.data || []);
      setPayouts(pJson.data || []);

      if (tRes.ok) {
        const tJson = await tRes.json();
        setTaxRecap(tJson.data || null);
      }

      const activeStreamer = usersList.find(
        (u) => u.username === selectedStreamerUsername
      );
      if (activeStreamer) {
        setMilestoneTitle(activeStreamer.personal_milestone_title);
        setMilestoneTarget(activeStreamer.personal_target_amount);
      }
      if (campList.length > 0 && !sessionCampaignId) {
        setSessionCampaignId(campList[0].id);
      }
      if (foundList.length > 0 && !campFoundationId) {
        setCampFoundationId(foundList[0].id);
        setDisbFoundationId(foundList[0].id);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memuat data dasbor dari server."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedStreamerUsername, sessionCampaignId, campFoundationId]);

  useEffect(() => {
    loadAllDashboardData();
  }, [loadAllDashboardData]);

  const currentStreamer = users.find(
    (u) => u.username === selectedStreamerUsername
  );
  const currentStreamerWallet = wallets.find(
    (w) =>
      w.owner_id === currentStreamer?.id &&
      w.wallet_type === "STREAMER_PERSONAL"
  );

  const handleUpdateMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/streamers/${encodeURIComponent(
          selectedStreamerUsername
        )}/milestone`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personal_milestone_title: milestoneTitle,
            personal_target_amount: Number(milestoneTarget),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setFeedbackMsg(
        "Target Milestone Pribadi berhasil diperbarui dan disinkronkan ke OBS Overlay."
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal memperbarui milestone."
      );
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    if (!currentStreamer) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          streamer_id: currentStreamer.id,
          campaign_id: sessionCampaignId,
          session_title: sessionTitle,
          session_target_amount: Number(sessionTarget),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setSessionTitle("");
      setFeedbackMsg(
        "Sesi Sub-Kampanye Amal baru berhasil dibuka dan diaktifkan di halaman Checkout."
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal membuat sesi amal."
      );
    }
  };

  const handleStreamerWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    if (!currentStreamer) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/payouts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner_id: currentStreamer.id,
          payout_type: "STREAMER_WITHDRAWAL",
          amount: Number(withdrawAmount),
          bank_code: withdrawBankCode,
          bank_account_number: withdrawAccNum,
          bank_account_holder: withdrawAccHolder,
          notes: "Penarikan saldo aktif Withdrawable Wallet Streamer",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setFeedbackMsg(
        `Penarikan dana sebesar ${formatRupiah(
          withdrawAmount
        )} berhasil diproses (ID Disbursement: ${
          json.data.xendit_disbursement_id
        }).`
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal menarik saldo streamer."
      );
    }
  };

  const handleDownloadTaxCSV = () => {
    if (!taxRecap) return;
    const headers = [
      "External_ID",
      "Tanggal_Lunas",
      "Donatur",
      "Kategori",
      "Bruto_Tip_Streamer_Rp",
      "Alokasi_Amal_Dikecualikan_PPh_Rp",
    ];
    const rows = taxRecap.transactions.map((t) => [
      t.external_id,
      t.paid_at || t.created_at,
      `"${t.donor_name.replace(/"/g, '""')}"`,
      t.donation_type,
      t.streamer_gross,
      t.charity_gross,
    ]);
    const summaryRows = [
      [],
      ["REKAPITULASI SPT PAJAK PENGHASILAN KREATOR", taxRecap.streamer_username],
      ["Periode Pajak", taxRecap.period],
      ["Total Bruto Tip Pribadi (Rp)", taxRecap.total_personal_gross],
      ["Total Komisi Platform 5% (Rp)", taxRecap.total_platform_fee],
      ["Total Potongan Biaya PG (Rp)", taxRecap.total_pg_fee_deducted],
      [
        "Total Pendapatan Bersih Objek Pajak Kreator (Net_streamer Rp)",
        taxRecap.total_taxable_net_income,
      ],
      [
        "Total Dana Amal Dikecualikan dari Pendapatan Kreator (Rp)",
        taxRecap.excluded_charity_total,
      ],
    ];
    const csvContent =
      [headers.join(","), ...rows.map((r) => r.join(",")), ...summaryRows.map((r) => r.join(","))].join(
        "\n"
      );
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-pajak-pph-${taxRecap.streamer_username}-${taxRecap.period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateFoundation = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/foundations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: foundName,
          pub_kemensos_number: foundPUB,
          bank_code: foundBankCode,
          bank_account_number: foundAccNum,
          bank_account_holder: foundAccHolder,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setFoundName("");
      setFoundPUB("");
      setFoundAccNum("");
      setFoundAccHolder("");
      setFeedbackMsg(
        "Mitra Yayasan berhasil didaftarkan. Super Admin dapat memverifikasi izin PUB Kemensos di tab Super Admin."
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal mendaftarkan yayasan."
      );
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foundation_id: campFoundationId,
          title: campTitle,
          target_amount: Number(campTarget),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setCampTitle("");
      setFeedbackMsg("Kampanye Induk Yayasan berhasil diterbitkan.");
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal membuat kampanye amal."
      );
    }
  };

  const handleCharityDisbursement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    const targetFoundation = foundations.find((f) => f.id === disbFoundationId);
    if (!targetFoundation) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/payouts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner_id: targetFoundation.id,
          payout_type: "CHARITY_DISBURSEMENT",
          amount: Number(disbAmount),
          bank_code: targetFoundation.bank_code,
          bank_account_number: targetFoundation.bank_account_number,
          bank_account_holder: targetFoundation.bank_account_holder,
          notes: disbNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setFeedbackMsg(
        `Pencairan Escrow Yayasan sebesar ${formatRupiah(
          disbAmount
        )} ke rekening resmi ${targetFoundation.bank_code} ${
          targetFoundation.bank_account_number
        } berhasil dicatat di Buku Besar & Halaman Transparansi.`
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal mencairkan dana escrow."
      );
    }
  };

  const handleVerifyFoundation = async (id: string, verified: boolean) => {
    setFeedbackMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/foundations/${encodeURIComponent(id)}/verify`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_verified: verified }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setFeedbackMsg(
        `Status verifikasi yayasan diperbarui. Sub-Account XenPlatform: ${json.data.xendit_for_user_id}`
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal memverifikasi yayasan."
      );
    }
  };

  const handleVerifyStreamer = async (id: string, verified: boolean) => {
    setFeedbackMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/admin/streamers/${encodeURIComponent(id)}/verify`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_kyc_verified: verified }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setFeedbackMsg(
        `Status KYC streamer diperbarui. Sub-Account XenPlatform: ${json.data.xendit_for_user_id}`
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(
        err instanceof Error ? err.message : "Gagal memverifikasi streamer."
      );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setAuthUser(json.data.user);
      setJwtToken(json.data.token);
      setFeedbackMsg(
        `Berhasil masuk sebagai @${json.data.user.username} (${json.data.user.role}). Token JWT aktif.`
      );
    } catch (err: unknown) {
      setFeedbackMsg(err instanceof Error ? err.message : "Gagal login.");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: regUsername,
          email: regEmail,
          password: regPassword,
          role: regRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setAuthUser(json.data.user);
      setJwtToken(json.data.token);
      setRegUsername("");
      setRegEmail("");
      setRegPassword("");
      setFeedbackMsg(
        `Akun @${json.data.user.username} berhasil dibuat dengan Stream Key OBS unik.`
      );
      await loadAllDashboardData();
    } catch (err: unknown) {
      setFeedbackMsg(err instanceof Error ? err.message : "Gagal registrasi.");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <section className="surface-card p-5 sm:p-6">
        <h1 className="fluid-h1 font-bold">
          Dasbor Operasional Kreator, Mitra Yayasan, & Buku Besar (Dual-Ledger)
        </h1>
        <p className="text-muted-accessible mt-1">
          Kelola dompet terpisah (Withdrawable Wallet vs Charity Escrow Wallet),
          sesi sub-kampanye amal, pencairan bank, verifikasi KYC/PUB Kemensos,
          dan unduh bukti rekapitulasi pendapatan pajak PPh kreator.
        </p>

        <div
          role="tablist"
          aria-label="Pilih Peran Dasbor"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "STREAMER"}
            onClick={() => setActiveTab("STREAMER")}
            className={
              activeTab === "STREAMER" ? "btn-primary" : "btn-secondary"
            }
          >
            1. Dasbor Streamer & Pajak PPh
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "FOUNDATION"}
            onClick={() => setActiveTab("FOUNDATION")}
            className={
              activeTab === "FOUNDATION" ? "btn-primary" : "btn-secondary"
            }
          >
            2. Mitra Yayasan & Kampanye
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ADMIN_LEDGER"}
            onClick={() => setActiveTab("ADMIN_LEDGER")}
            className={
              activeTab === "ADMIN_LEDGER" ? "btn-primary" : "btn-secondary"
            }
          >
            3. Super Admin & Audit Ledger
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "AUTH"}
            onClick={() => setActiveTab("AUTH")}
            className={activeTab === "AUTH" ? "btn-primary" : "btn-secondary"}
          >
            4. Autentikasi JWT & Akun
          </button>
        </div>
      </section>

      {feedbackMsg && (
        <div
          role="status"
          aria-live="polite"
          className="surface-card p-4 text-sm font-semibold flex items-center justify-between gap-3"
        >
          <span>{feedbackMsg}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg("")}
            className="btn-secondary text-xs py-1 px-3"
          >
            Tutup
          </button>
        </div>
      )}

      {loading && (
        <div role="status" className="surface-card p-6 text-center">
          <p className="font-semibold">
            Memuat data dompet, kampanye, dan mutasi buku besar...
          </p>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="surface-card p-6">
          <p className="font-bold text-red-700 dark:text-red-400">{errorMsg}</p>
          <button
            type="button"
            onClick={loadAllDashboardData}
            className="btn-primary text-xs mt-3"
          >
            Muat Ulang
          </button>
        </div>
      )}

      {!loading && !errorMsg && activeTab === "STREAMER" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-6">
            <section className="surface-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] pb-3">
                <h2 className="font-bold text-lg">
                  Dompet Pribadi Kreator (Withdrawable Wallet)
                </h2>
                <select
                  aria-label="Pilih Akun Streamer"
                  value={selectedStreamerUsername}
                  onChange={(e) => setSelectedStreamerUsername(e.target.value)}
                  className="input-field w-auto"
                >
                  {users
                    .filter((u) => u.role === "STREAMER")
                    .map((u) => (
                      <option key={u.id} value={u.username}>
                        @{u.username}
                      </option>
                    ))}
                </select>
              </div>

              <div className="surface-muted p-4 space-y-1">
                <p className="text-xs text-muted-accessible">
                  Saldo Aktif Siap Tarik (STREAMER_PERSONAL):
                </p>
                <p className="text-2xl font-bold font-mono">
                  {formatRupiah(currentStreamerWallet?.balance || 0)}
                </p>
                <p className="text-xs text-muted-accessible">
                  OBS Browser Source URL:{" "}
                  <code className="font-mono break-all">
                    /overlay/{currentStreamer?.obs_stream_key}
                    ?widgets=alert,milestone,leaderboard
                  </code>
                </p>
              </div>

              <form onSubmit={handleStreamerWithdrawal} className="space-y-3">
                <h3 className="font-bold text-sm">
                  Tarik Saldo Pribadi ke Rekening Bank (Disbursement)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="withdraw-amount"
                      className="block text-xs font-semibold mb-1"
                    >
                      Nominal Penarikan (Rp)
                    </label>
                    <input
                      id="withdraw-amount"
                      type="number"
                      min={10000}
                      value={withdrawAmount}
                      onChange={(e) =>
                        setWithdrawAmount(Number(e.target.value))
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="withdraw-bank"
                      className="block text-xs font-semibold mb-1"
                    >
                      Kode Bank
                    </label>
                    <input
                      id="withdraw-bank"
                      type="text"
                      value={withdrawBankCode}
                      onChange={(e) => setWithdrawBankCode(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="withdraw-acc-num"
                      className="block text-xs font-semibold mb-1"
                    >
                      Nomor Rekening
                    </label>
                    <input
                      id="withdraw-acc-num"
                      type="text"
                      value={withdrawAccNum}
                      onChange={(e) => setWithdrawAccNum(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="withdraw-acc-holder"
                      className="block text-xs font-semibold mb-1"
                    >
                      Nama Pemilik Rekening
                    </label>
                    <input
                      id="withdraw-acc-holder"
                      type="text"
                      value={withdrawAccHolder}
                      onChange={(e) => setWithdrawAccHolder(e.target.value)}
                      className="input-field"
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary text-sm w-full">
                  Cairkan Saldo Pribadi Streamer
                </button>
              </form>
            </section>

            <section className="surface-card p-5 space-y-4">
              <h2 className="font-bold text-base">
                Buka Sesi Sub-Kampanye Amal saat Live (streamer_charity_sessions)
              </h2>
              <form onSubmit={handleCreateSession} className="space-y-3">
                <div>
                  <label
                    htmlFor="session-campaign"
                    className="block text-xs font-semibold mb-1"
                  >
                    Pilih Kampanye Induk Yayasan Terverifikasi
                  </label>
                  <select
                    id="session-campaign"
                    value={sessionCampaignId}
                    onChange={(e) => setSessionCampaignId(e.target.value)}
                    className="input-field"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({c.foundation_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="session-title"
                    className="block text-xs font-semibold mb-1"
                  >
                    Judul Sesi Live Amal Streamer
                  </label>
                  <input
                    id="session-title"
                    type="text"
                    required
                    value={sessionTitle}
                    onChange={(e) => setSessionTitle(e.target.value)}
                    placeholder="Contoh: Charity Stream Malam Minggu Bantu Sekolah"
                    className="input-field"
                  />
                </div>
                <div>
                  <label
                    htmlFor="session-target"
                    className="block text-xs font-semibold mb-1"
                  >
                    Target Sesi Amal (Rp)
                  </label>
                  <input
                    id="session-target"
                    type="number"
                    min={100000}
                    value={sessionTarget}
                    onChange={(e) => setSessionTarget(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-secondary text-sm w-full">
                  Aktifkan Sesi Sub-Kampanye Amal
                </button>
              </form>

              <form
                onSubmit={handleUpdateMilestone}
                className="pt-4 border-t border-[var(--border-strong)] space-y-3"
              >
                <h3 className="font-bold text-sm">
                  Atur Target Milestone Pribadi Kreator
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="ms-title"
                      className="block text-xs font-semibold mb-1"
                    >
                      Judul Milestone Pribadi
                    </label>
                    <input
                      id="ms-title"
                      type="text"
                      value={milestoneTitle}
                      onChange={(e) => setMilestoneTitle(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ms-target"
                      className="block text-xs font-semibold mb-1"
                    >
                      Target Nominal (Rp)
                    </label>
                    <input
                      id="ms-target"
                      type="number"
                      min={100000}
                      value={milestoneTarget}
                      onChange={(e) =>
                        setMilestoneTarget(Number(e.target.value))
                      }
                      className="input-field"
                    />
                  </div>
                </div>
                <button type="submit" className="btn-secondary text-sm w-full">
                  Simpan Target Milestone Pribadi
                </button>
              </form>
            </section>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <section className="surface-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] pb-3">
                <div>
                  <h2 className="font-bold text-lg">
                    Bukti Rekapitulasi Pendapatan Kreator (Mitigasi Pajak PPh)
                  </h2>
                  <p className="text-xs text-muted-accessible">
                    Sesuai Bagian 8.2 SDD: Hanya mencantumkan Net_streamer untuk
                    pelaporan SPT Pajak.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTaxCSV}
                  className="btn-primary text-xs"
                >
                  Unduh Rekap SPT Pajak (.CSV)
                </button>
              </div>

              {taxRecap ? (
                <div className="space-y-3 text-sm">
                  <div className="surface-muted p-4 space-y-2">
                    <div className="flex justify-between">
                      <span>Kreator / Periode Pajak:</span>
                      <span className="font-bold">
                        @{taxRecap.streamer_username} ({taxRecap.period})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Bruto Tip Pribadi (A_s):</span>
                      <span className="font-mono">
                        {formatRupiah(taxRecap.total_personal_gross)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Komisi Platform (5%):</span>
                      <span className="font-mono">
                        {formatRupiah(taxRecap.total_platform_fee)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Potongan Biaya PG atas Porsi Kreator:</span>
                      <span className="font-mono">
                        {formatRupiah(taxRecap.total_pg_fee_deducted)}
                      </span>
                    </div>
                    <div className="border-t border-[var(--border-strong)] pt-2 flex justify-between font-bold text-base">
                      <span>Pendapatan Bersih Objek Pajak (Net_streamer):</span>
                      <span className="font-mono">
                        {formatRupiah(taxRecap.total_taxable_net_income)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-accessible pt-1">
                      <span>
                        Dana Amal Terkumpul (Bukan Objek PPh Kreator):
                      </span>
                      <span className="font-mono font-bold">
                        {formatRupiah(taxRecap.excluded_charity_total)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-accessible">
                    {taxRecap.tax_compliance_note}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-accessible">
                  Data rekapitulasi pajak belum tersedia.
                </p>
              )}
            </section>
          </div>
        </div>
      )}

      {!loading && !errorMsg && activeTab === "FOUNDATION" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-6">
            <section className="surface-card p-5 space-y-4">
              <h2 className="font-bold text-lg">
                Daftarkan Mitra Yayasan Resmi (PUB Kemensos)
              </h2>
              <form onSubmit={handleCreateFoundation} className="space-y-3">
                <div>
                  <label
                    htmlFor="found-name"
                    className="block text-xs font-semibold mb-1"
                  >
                    Nama Resmi Yayasan
                  </label>
                  <input
                    id="found-name"
                    type="text"
                    required
                    value={foundName}
                    onChange={(e) => setFoundName(e.target.value)}
                    placeholder="Contoh: Yayasan Kesehatan Masyarakat Mandiri"
                    className="input-field"
                  />
                </div>
                <div>
                  <label
                    htmlFor="found-pub"
                    className="block text-xs font-semibold mb-1"
                  >
                    Nomor Izin PUB Kemensos
                  </label>
                  <input
                    id="found-pub"
                    type="text"
                    required
                    value={foundPUB}
                    onChange={(e) => setFoundPUB(e.target.value)}
                    placeholder="Contoh: PUB-KEMENSOS/410/2026"
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="found-bank"
                      className="block text-xs font-semibold mb-1"
                    >
                      Kode Bank
                    </label>
                    <input
                      id="found-bank"
                      type="text"
                      required
                      value={foundBankCode}
                      onChange={(e) => setFoundBankCode(e.target.value)}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="found-acc"
                      className="block text-xs font-semibold mb-1"
                    >
                      Nomor Rekening
                    </label>
                    <input
                      id="found-acc"
                      type="text"
                      required
                      value={foundAccNum}
                      onChange={(e) => setFoundAccNum(e.target.value)}
                      placeholder="Nomor rekening yayasan"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="found-holder"
                      className="block text-xs font-semibold mb-1"
                    >
                      Atas Nama Rekening
                    </label>
                    <input
                      id="found-holder"
                      type="text"
                      required
                      value={foundAccHolder}
                      onChange={(e) => setFoundAccHolder(e.target.value)}
                      placeholder="Nama rekening yayasan"
                      className="input-field"
                    />
                  </div>
                </div>
                <button type="submit" className="btn-primary text-sm w-full">
                  Daftarkan Mitra Yayasan
                </button>
              </form>
            </section>

            <section className="surface-card p-5 space-y-4">
              <h2 className="font-bold text-lg">
                Buat Kampanye Induk Yayasan (charity_campaigns)
              </h2>
              <form onSubmit={handleCreateCampaign} className="space-y-3">
                <div>
                  <label
                    htmlFor="camp-foundation"
                    className="block text-xs font-semibold mb-1"
                  >
                    Pilih Yayasan Terverifikasi
                  </label>
                  <select
                    id="camp-foundation"
                    value={campFoundationId}
                    onChange={(e) => setCampFoundationId(e.target.value)}
                    className="input-field"
                  >
                    {foundations.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.is_verified ? "Terverifikasi" : "Menunggu"})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="camp-title"
                    className="block text-xs font-semibold mb-1"
                  >
                    Judul Kampanye Amal Induk
                  </label>
                  <input
                    id="camp-title"
                    type="text"
                    required
                    value={campTitle}
                    onChange={(e) => setCampTitle(e.target.value)}
                    placeholder="Contoh: Bantuan Air Bersih & Sanitasi Desa"
                    className="input-field"
                  />
                </div>
                <div>
                  <label
                    htmlFor="camp-target"
                    className="block text-xs font-semibold mb-1"
                  >
                    Target Dana Kampanye Induk (Rp)
                  </label>
                  <input
                    id="camp-target"
                    type="number"
                    min={1000000}
                    value={campTarget}
                    onChange={(e) => setCampTarget(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-secondary text-sm w-full">
                  Terbitkan Kampanye Induk
                </button>
              </form>
            </section>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <section className="surface-card p-5 space-y-4">
              <h2 className="font-bold text-lg">
                Pencairan Dana Escrow Amal ke Rekening Yayasan
              </h2>
              <form onSubmit={handleCharityDisbursement} className="space-y-3">
                <div>
                  <label
                    htmlFor="disb-foundation"
                    className="block text-xs font-semibold mb-1"
                  >
                    Pilih Dompet Escrow Yayasan
                  </label>
                  <select
                    id="disb-foundation"
                    value={disbFoundationId}
                    onChange={(e) => setDisbFoundationId(e.target.value)}
                    className="input-field"
                  >
                    {foundations.map((f) => {
                      const w = wallets.find(
                        (wl) =>
                          wl.owner_id === f.id &&
                          wl.wallet_type === "CHARITY_ESCROW"
                      );
                      return (
                        <option key={f.id} value={f.id}>
                          {f.name} | Saldo Escrow:{" "}
                          {formatRupiah(w?.balance || 0)}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="disb-amount"
                    className="block text-xs font-semibold mb-1"
                  >
                    Nominal Pencairan Escrow (Rp)
                  </label>
                  <input
                    id="disb-amount"
                    type="number"
                    min={10000}
                    value={disbAmount}
                    onChange={(e) => setDisbAmount(Number(e.target.value))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label
                    htmlFor="disb-notes"
                    className="block text-xs font-semibold mb-1"
                  >
                    Catatan Penyaluran untuk Halaman Transparansi Publik
                  </label>
                  <input
                    id="disb-notes"
                    type="text"
                    value={disbNotes}
                    onChange={(e) => setDisbNotes(e.target.value)}
                    className="input-field"
                  />
                </div>
                <button type="submit" className="btn-primary text-sm w-full">
                  Cairkan Dana Escrow ke Rekening Resmi Yayasan
                </button>
              </form>
            </section>

            <section className="surface-card p-5 space-y-3">
              <h2 className="font-bold text-base">
                Riwayat Pencairan Dana (Disbursement & Withdrawal)
              </h2>
              {payouts.length === 0 ? (
                <p className="text-sm text-muted-accessible surface-muted p-3">
                  Belum ada riwayat penarikan atau pencairan dana.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {payouts.map((p) => (
                    <div key={p.id} className="surface-muted p-3 text-xs">
                      <div className="flex justify-between font-bold">
                        <span>
                          {p.payout_type} ({p.bank_code} {p.bank_account_number})
                        </span>
                        <span className="font-mono">
                          {formatRupiah(p.amount)}
                        </span>
                      </div>
                      <p className="text-muted-accessible mt-1">
                        Penerima: {p.bank_account_holder} | Xendit ID:{" "}
                        <code>{p.xendit_disbursement_id}</code>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {!loading && !errorMsg && activeTab === "ADMIN_LEDGER" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="surface-card p-5 space-y-3">
              <h2 className="font-bold text-base">
                Verifikasi Legalitas Yayasan & Sub-Account XenPlatform
              </h2>
              <div className="space-y-2.5">
                {foundations.map((f) => (
                  <div
                    key={f.id}
                    className="surface-muted p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm">{f.name}</p>
                      <p className="text-muted-accessible">
                        Izin PUB: <code>{f.pub_kemensos_number}</code> | Bank:{" "}
                        {f.bank_code} {f.bank_account_number}
                      </p>
                      <p className="font-mono mt-0.5">
                        XenPlatform Sub-Account:{" "}
                        {f.xendit_for_user_id || "Belum dibuat"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleVerifyFoundation(f.id, !f.is_verified)
                      }
                      className={
                        f.is_verified
                          ? "btn-secondary text-xs shrink-0"
                          : "btn-primary text-xs shrink-0"
                      }
                    >
                      {f.is_verified
                        ? "Cabut Verifikasi"
                        : "Verifikasi & Buat Sub-Account"}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="surface-card p-5 space-y-3">
              <h2 className="font-bold text-base">
                Verifikasi KYC Streamer & Sub-Account XenPlatform
              </h2>
              <div className="space-y-2.5">
                {users
                  .filter((u) => u.role === "STREAMER")
                  .map((u) => (
                    <div
                      key={u.id}
                      className="surface-muted p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm">
                          @{u.username} ({u.email})
                        </p>
                        <p className="font-mono text-muted-accessible">
                          XenPlatform Sub-Account:{" "}
                          {u.xendit_for_user_id || "Belum dibuat"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleVerifyStreamer(u.id, !u.is_kyc_verified)
                        }
                        className={
                          u.is_kyc_verified
                            ? "btn-secondary text-xs shrink-0"
                            : "btn-primary text-xs shrink-0"
                        }
                      >
                        {u.is_kyc_verified
                          ? "Batalkan KYC"
                          : "Setujui KYC & Buat Sub-Account"}
                      </button>
                    </div>
                  ))}
              </div>
            </section>
          </div>

          <section className="surface-card p-5 space-y-4">
            <h2 className="font-bold text-lg">
              Posisi Saldo Dompet Dual-Ledger (Tabel wallets)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {wallets.map((w) => (
                <div key={w.id} className="surface-muted p-4 space-y-1">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 surface-card">
                    {w.wallet_type}
                  </span>
                  <p className="text-xl font-bold font-mono pt-1">
                    {formatRupiah(w.balance)}
                  </p>
                  <p className="text-xs text-muted-accessible font-mono truncate">
                    Wallet ID: {w.id}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="surface-card p-5 space-y-4">
            <h2 className="font-bold text-lg">
              Buku Besar Immutable Audit Keuangan (Tabel ledger_entries)
            </h2>
            {ledgerEntries.length === 0 ? (
              <p className="text-sm text-muted-accessible surface-muted p-4">
                Belum ada catatan mutasi di tabel ledger_entries. Selesaikan
                pembayaran QRIS di halaman Checkout untuk melihat pencatatan
                otomatis CREDIT pada masing-masing dompet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-strong)]">
                      <th className="py-2.5 px-3">Waktu</th>
                      <th className="py-2.5 px-3">Dompet</th>
                      <th className="py-2.5 px-3">Tipe</th>
                      <th className="py-2.5 px-3">Nominal</th>
                      <th className="py-2.5 px-3">Saldo Sebelum</th>
                      <th className="py-2.5 px-3">Saldo Sesudah</th>
                      <th className="py-2.5 px-3">Keterangan Mutasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-b border-[var(--border-strong)]"
                      >
                        <td className="py-2 px-3 font-mono">
                          {new Date(entry.created_at).toLocaleTimeString(
                            "id-ID"
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono">
                          {entry.wallet_type || entry.wallet_id}
                        </td>
                        <td className="py-2 px-3 font-bold">
                          {entry.entry_type}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold">
                          {formatRupiah(entry.amount)}
                        </td>
                        <td className="py-2 px-3 font-mono">
                          {formatRupiah(entry.balance_before)}
                        </td>
                        <td className="py-2 px-3 font-mono font-bold">
                          {formatRupiah(entry.balance_after)}
                        </td>
                        <td className="py-2 px-3">{entry.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {!loading && !errorMsg && activeTab === "AUTH" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="surface-card p-5 space-y-4">
            <h2 className="font-bold text-lg">
              Masuk dengan Autentikasi JWT (POST /api/v1/auth/login)
            </h2>
            <p className="text-xs text-muted-accessible">
              Akun bawaan siap uji: <code>windah_gaming</code> /{" "}
              <code>streamer123</code> (Streamer),{" "}
              <code>yayasan_pendidikan_nusantara</code> /{" "}
              <code>yayasan123</code> (Foundation Admin), atau{" "}
              <code>admin_platform</code> / <code>admin123</code> (Super Admin).
            </p>
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label
                  htmlFor="login-user"
                  className="block text-xs font-semibold mb-1"
                >
                  Username atau Email
                </label>
                <input
                  id="login-user"
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label
                  htmlFor="login-pass"
                  className="block text-xs font-semibold mb-1"
                >
                  Password
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-primary text-sm w-full">
                Masuk & Terbitkan Token JWT
              </button>
            </form>

            {authUser && (
              <div className="surface-muted p-4 space-y-2 text-xs">
                <p className="font-bold text-sm">
                  Sesi Aktif: @{authUser.username} ({authUser.role})
                </p>
                <p className="font-mono break-all">
                  OBS Stream Key: {authUser.obs_stream_key}
                </p>
                <p className="font-mono break-all text-muted-accessible">
                  JWT Token: {jwtToken}
                </p>
              </div>
            )}
          </section>

          <section className="surface-card p-5 space-y-4">
            <h2 className="font-bold text-lg">
              Registrasi Kreator / Admin Yayasan Baru (POST /api/v1/auth/register)
            </h2>
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label
                  htmlFor="reg-username"
                  className="block text-xs font-semibold mb-1"
                >
                  Username Baru
                </label>
                <input
                  id="reg-username"
                  type="text"
                  required
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  placeholder="username_kreator"
                  className="input-field"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-semibold mb-1"
                >
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="kreator@domain.id"
                  className="input-field"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-pass"
                  className="block text-xs font-semibold mb-1"
                >
                  Password
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  className="input-field"
                />
              </div>
              <div>
                <label
                  htmlFor="reg-role"
                  className="block text-xs font-semibold mb-1"
                >
                  Peran Aktor Sistem
                </label>
                <select
                  id="reg-role"
                  value={regRole}
                  onChange={(e) =>
                    setRegRole(
                      e.target.value as "STREAMER" | "FOUNDATION_ADMIN"
                    )
                  }
                  className="input-field"
                >
                  <option value="STREAMER">STREAMER (Kreator)</option>
                  <option value="FOUNDATION_ADMIN">
                    FOUNDATION_ADMIN (Mitra Yayasan)
                  </option>
                </select>
              </div>
              <button type="submit" className="btn-secondary text-sm w-full">
                Daftarkan Akun Baru
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
