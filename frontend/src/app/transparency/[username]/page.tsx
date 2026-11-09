"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  API_BASE,
  LedgerEntry,
  Payout,
  StreamerCharitySession,
  Transaction,
  User,
  formatRupiah,
} from "@/lib/api";

interface TransparencyData {
  streamer: User;
  sessions: StreamerCharitySession[];
  charity_escrow_sum: number;
  disbursed_sum: number;
  pending_escrow_sum: number;
  charity_donations: Transaction[];
  disbursements: Payout[];
  ledger_entries: LedgerEntry[];
}

export default function TransparencyPage() {
  const params = useParams<{ username: string }>();
  const username = params?.username || "windah_gaming";

  const [report, setReport] = useState<TransparencyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/transparency/${encodeURIComponent(username)}`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.message || "Gagal memuat laporan transparansi publik."
        );
      }
      setReport(json.data);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Tidak dapat memuat laporan transparansi dari server."
      );
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <section className="surface-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="fluid-h1 font-bold">
            FR-05: Laporan Transparansi Publik Pasca-Stream (@{username})
          </h1>
          <p className="text-muted-accessible mt-1">
            Audit publik atas seluruh donasi amal yang dikumpulkan oleh kreator
            beserta bukti mutasi saldo escrow dan pencairannya ke rekening bank
            resmi yayasan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchReport}
            className="btn-secondary text-xs"
          >
            Segarkan Data Audit
          </button>
          <Link href="/" className="btn-primary text-xs inline-flex items-center">
            Kembali ke Checkout
          </Link>
        </div>
      </section>

      {loading && (
        <div role="status" className="surface-card p-6 text-center">
          <p className="font-semibold">
            Memuat rekapitulasi dana amal dan status pencairan yayasan...
          </p>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="surface-card p-6">
          <p className="font-bold text-red-700 dark:text-red-400">{errorMsg}</p>
          <button
            type="button"
            onClick={fetchReport}
            className="btn-primary text-xs mt-3"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !errorMsg && report && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="surface-card p-5 space-y-1">
              <p className="text-xs font-semibold text-muted-accessible">
                Total Bersih Dana Amal Terkumpul (Net_charity)
              </p>
              <p className="text-2xl font-bold font-mono">
                {formatRupiah(report.charity_escrow_sum)}
              </p>
              <p className="text-xs text-muted-accessible">
                Potongan komisi platform 0%
              </p>
            </div>

            <div className="surface-card p-5 space-y-1">
              <p className="text-xs font-semibold text-muted-accessible">
                Total Telah Dicairkan ke Rekening Yayasan
              </p>
              <p className="text-2xl font-bold font-mono">
                {formatRupiah(report.disbursed_sum)}
              </p>
              <p className="text-xs text-muted-accessible">
                Melalui Xendit Disbursement ke rekening resmi yayasan
              </p>
            </div>

            <div className="surface-card p-5 space-y-1">
              <p className="text-xs font-semibold text-muted-accessible">
                Saldo Terkunci Saat Ini di Charity Escrow Wallet
              </p>
              <p className="text-2xl font-bold font-mono">
                {formatRupiah(report.pending_escrow_sum)}
              </p>
              <p className="text-xs text-muted-accessible">
                Tidak dapat ditarik oleh streamer pribadi
              </p>
            </div>
          </section>

          <section className="surface-card p-5 space-y-4">
            <h2 className="font-bold text-lg">
              Daftar Sesi Sub-Kampanye Amal oleh @{report.streamer.username}
            </h2>
            {report.sessions.length === 0 ? (
              <p className="text-sm text-muted-accessible surface-muted p-4">
                Kreator ini belum membuka sesi sub-kampanye amal.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.sessions.map((s) => (
                  <div key={s.id} className="surface-muted p-4 space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="font-bold text-sm">{s.session_title}</h3>
                      <span className="text-xs font-mono px-2 py-0.5 surface-card">
                        {s.is_active ? "AKTIF" : "SELESAI"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-accessible">
                      Kampanye Induk: <strong>{s.campaign?.title}</strong>
                    </p>
                    <p className="text-xs text-muted-accessible">
                      Yayasan Penerima:{" "}
                      <strong>{s.campaign?.foundation_name}</strong> (Izin:{" "}
                      <code>{s.campaign?.pub_kemensos_number}</code>)
                    </p>
                    <p className="text-xs font-mono pt-1">
                      Terkumpul:{" "}
                      <strong>{formatRupiah(s.session_collected_amount)}</strong>{" "}
                      dari Target {formatRupiah(s.session_target_amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="surface-card p-5 space-y-3">
              <h2 className="font-bold text-lg">
                Bukti Pencairan Dana ke Rekening Yayasan (Disbursement Status)
              </h2>
              {report.disbursements.length === 0 ? (
                <div className="surface-muted p-4 text-sm space-y-2">
                  <p className="font-semibold">
                    Belum Ada Pencairan Escrow yang Diajukan
                  </p>
                  <p className="text-xs text-muted-accessible">
                    Dana masih tersimpan aman di dalam Charity Escrow Wallet.
                    Untuk menguji pencairan, buka Dasbor & Buku Besar lalu pilih
                    tab Mitra Yayasan.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {report.disbursements.map((d) => (
                    <div key={d.id} className="surface-muted p-3.5 text-xs">
                      <div className="flex justify-between font-bold text-sm">
                        <span>{d.owner_name || d.bank_account_holder}</span>
                        <span className="font-mono">
                          {formatRupiah(d.amount)}
                        </span>
                      </div>
                      <p className="mt-1">
                        Rekening Tujuan: <strong>{d.bank_code}</strong>{" "}
                        <code>{d.bank_account_number}</code> a.n.{" "}
                        {d.bank_account_holder}
                      </p>
                      <p className="text-muted-accessible mt-0.5 font-mono">
                        Status: {d.status} | Xendit Disbursement ID:{" "}
                        {d.xendit_disbursement_id}
                      </p>
                      {d.notes && (
                        <p className="mt-1 italic">Catatan: {d.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="surface-card p-5 space-y-3">
              <h2 className="font-bold text-lg">
                Daftar Transaksi Donasi Amal Penonton (PAID)
              </h2>
              {report.charity_donations.length === 0 ? (
                <div className="surface-muted p-4 text-sm space-y-2">
                  <p className="font-semibold">
                    Belum Ada Donasi Amal Berstatus PAID
                  </p>
                  <p className="text-xs text-muted-accessible">
                    Buat transaksi Split atau Hanya Donasi Amal di halaman
                    Checkout lalu simulasikan pembayaran QRIS untuk melihat
                    datanya tercatat secara transparan di sini.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto">
                  {report.charity_donations.map((tx) => (
                    <div key={tx.id} className="surface-muted p-3.5 text-xs">
                      <div className="flex justify-between font-bold text-sm">
                        <span>
                          {tx.donor_name} ({tx.donation_type})
                        </span>
                        <span className="font-mono">
                          Alokasi Amal: {formatRupiah(tx.charity_gross)}
                        </span>
                      </div>
                      <p className="mt-1">&ldquo;{tx.message}&rdquo;</p>
                      <p className="text-muted-accessible font-mono mt-1">
                        Ref: {tx.external_id} | Lunas:{" "}
                        {tx.paid_at
                          ? new Date(tx.paid_at).toLocaleString("id-ID")
                          : "-"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
