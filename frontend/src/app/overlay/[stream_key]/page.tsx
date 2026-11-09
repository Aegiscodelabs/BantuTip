"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  API_BASE,
  DonationType,
  LeaderboardEntry,
  OverlayEvent,
  StreamerCharitySession,
  User,
  WS_BASE,
  formatRupiah,
  playAlertAudio,
} from "@/lib/api";

export default function OBSOverlayPage() {
  const params = useParams<{ stream_key: string }>();
  const searchParams = useSearchParams();
  const streamKey = params?.stream_key || "990e8400-e29b-41d4-a716-446655440000";

  const widgetsParam =
    searchParams?.get("widgets") || "alert,milestone,leaderboard";
  const enabledWidgets = widgetsParam
    .split(",")
    .map((w) => w.trim().toLowerCase());
  const showAlertWidget = enabledWidgets.includes("alert");
  const showMilestoneWidget = enabledWidgets.includes("milestone");
  const showLeaderboardWidget = enabledWidgets.includes("leaderboard");

  const [streamer, setStreamer] = useState<User | null>(null);
  const [activeSession, setActiveSession] =
    useState<StreamerCharitySession | null>(null);
  const [personalLB, setPersonalLB] = useState<LeaderboardEntry[]>([]);
  const [charityLB, setCharityLB] = useState<LeaderboardEntry[]>([]);

  const [personalCollected, setPersonalCollected] = useState<number>(0);
  const [personalTarget, setPersonalTarget] = useState<number>(15000000);
  const [personalTitle, setPersonalTitle] = useState<string>(
    "Target Pribadi Kreator"
  );

  const [charityCollected, setCharityCollected] = useState<number>(0);
  const [charityTarget, setCharityTarget] = useState<number>(50000000);
  const [charityTitle, setCharityTitle] = useState<string>(
    "Target Sesi Kampanye Amal"
  );

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [wsConnected, setWsConnected] = useState(false);
  const [showSimControls, setShowSimControls] = useState(true);

  const [alertQueue, setAlertQueue] = useState<OverlayEvent[]>([]);
  const [activeAlert, setActiveAlert] = useState<OverlayEvent | null>(null);
  const [lastRawEvent, setLastRawEvent] = useState<OverlayEvent | null>(null);
  const seenTxIdsRef = useRef<Set<string>>(new Set());

  const fetchInitialOverlayState = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/overlay/${encodeURIComponent(streamKey)}/state`
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || "Stream key OBS tidak ditemukan.");
      }
      const data = json.data;
      setStreamer(data.streamer);
      setActiveSession(data.active_session || null);
      setPersonalLB(data.personal_leaderboard || []);
      setCharityLB(data.charity_leaderboard || []);

      if (data.streamer) {
        setPersonalCollected(data.streamer.personal_collected_amount || 0);
        setPersonalTarget(data.streamer.personal_target_amount || 15000000);
        setPersonalTitle(
          data.streamer.personal_milestone_title || "Target Pribadi Kreator"
        );
      }
      if (data.active_session) {
        setCharityCollected(data.active_session.session_collected_amount || 0);
        setCharityTarget(data.active_session.session_target_amount || 50000000);
        setCharityTitle(data.active_session.session_title);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memuat state awal OBS Overlay."
      );
    } finally {
      setLoading(false);
    }
  }, [streamKey]);

  const handleIncomingOverlayEvent = useCallback((ev: OverlayEvent) => {
    if (!ev || ev.event_type !== "NEW_DONATION_ALERT" || !ev.payload) return;
    const txId = ev.payload.transaction_id;
    if (seenTxIdsRef.current.has(txId)) return;
    seenTxIdsRef.current.add(txId);

    setLastRawEvent(ev);

    // SDD Section 7.2: Milestone numbers update immediately in real time while Alert Box waits in FIFO queue.
    const ms = ev.payload.milestone_update;
    if (ms) {
      if (typeof ms.current_charity_collected === "number" && ms.target_charity_amount > 0) {
        setCharityCollected(ms.current_charity_collected);
        setCharityTarget(ms.target_charity_amount);
      }
      if (typeof ms.current_personal_amount === "number" && (ms.target_personal_amount || 0) > 0) {
        setPersonalCollected(ms.current_personal_amount);
        setPersonalTarget(ms.target_personal_amount || 15000000);
      }
      if (ms.personal_title) {
        setPersonalTitle(ms.personal_title);
      }
    }

    setAlertQueue((prev) => [...prev, ev]);
  }, []);

  useEffect(() => {
    fetchInitialOverlayState();
  }, [fetchInitialOverlayState]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      try {
        ws = new WebSocket(
          `${WS_BASE}/ws/overlay/${encodeURIComponent(streamKey)}`
        );
        ws.onopen = () => setWsConnected(true);
        ws.onmessage = (msg) => {
          try {
            const parsed: OverlayEvent = JSON.parse(msg.data);
            handleIncomingOverlayEvent(parsed);
          } catch {
            // Ignore malformed socket frames.
          }
        };
        ws.onclose = () => {
          setWsConnected(false);
          reconnectTimer = setTimeout(connect, 3000);
        };
        ws.onerror = () => {
          setWsConnected(false);
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();
    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [streamKey, handleIncomingOverlayEvent]);

  // SDD Section 7.2 FIFO Queue Processor: play one alert at a time for duration_ms.
  useEffect(() => {
    if (activeAlert !== null || alertQueue.length === 0) return;

    const nextAlert = alertQueue[0];
    setAlertQueue((prev) => prev.slice(1));
    setActiveAlert(nextAlert);

    playAlertAudio(
      nextAlert.payload.visual_config.sound_effect_url,
      nextAlert.payload.donation_category
    );

    const duration = Math.max(
      2000,
      nextAlert.payload.visual_config.duration_ms || 6000
    );
    const timer = setTimeout(() => {
      setActiveAlert(null);
      fetchInitialOverlayState();
    }, duration);

    return () => clearTimeout(timer);
  }, [activeAlert, alertQueue, fetchInitialOverlayState]);

  const triggerSimulatedAlert = async (
    category: DonationType,
    customDonor?: string,
    customTip?: number,
    customCharity?: number
  ) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/v1/overlay/${encodeURIComponent(
          streamKey
        )}/test-alert`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            donation_category: category,
            donor_name: customDonor || "Budi Santoso",
            message:
              category === "HYBRID_SPLIT"
                ? "Semangat bang streamnya, semoga berkah untuk adik-adik di sana!"
                : category === "CHARITY_ONLY"
                ? "Titip donasi murni untuk renovasi ruang kelas sekolah pelosok."
                : "Semangat live streaming malam ini bang!",
            streamer_tip:
              customTip !== undefined
                ? customTip
                : category === "CHARITY_ONLY"
                ? 0
                : 50000,
            charity_donation:
              customCharity !== undefined
                ? customCharity
                : category === "PERSONAL_ONLY"
                ? 0
                : 100000,
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.data) {
        handleIncomingOverlayEvent(json.data);
      }
    } catch {
      // Handled via connection status banner.
    }
  };

  const triggerBurstFiveDonations = async () => {
    const burstItems: Array<{
      cat: DonationType;
      donor: string;
      tip: number;
      charity: number;
    }> = [
      {
        cat: "HYBRID_SPLIT",
        donor: "Donatur #1 (Budi)",
        tip: 50000,
        charity: 100000,
      },
      {
        cat: "CHARITY_ONLY",
        donor: "Donatur #2 (Siti)",
        tip: 0,
        charity: 250000,
      },
      {
        cat: "PERSONAL_ONLY",
        donor: "Donatur #3 (Rizky)",
        tip: 75000,
        charity: 0,
      },
      {
        cat: "HYBRID_SPLIT",
        donor: "Donatur #4 (Dewi)",
        tip: 30000,
        charity: 120000,
      },
      {
        cat: "CHARITY_ONLY",
        donor: "Donatur #5 (Andi)",
        tip: 0,
        charity: 500000,
      },
    ];
    await Promise.all(
      burstItems.map((item) =>
        triggerSimulatedAlert(item.cat, item.donor, item.tip, item.charity)
      )
    );
  };

  const personalPct = Math.min(
    100,
    Math.round((personalCollected / Math.max(1, personalTarget)) * 100)
  );
  const charityPct = Math.min(
    100,
    Math.round((charityCollected / Math.max(1, charityTarget)) * 100)
  );

  const getCategoryTheme = (cat: DonationType) => {
    if (cat === "HYBRID_SPLIT") {
      return {
        label: "PENDUKUNG GABUNGAN (TIP KREATOR + DONASI AMAL)",
        borderColor: "#8B5CF6",
        badgeBg: "#5B21B6",
        badgeText: "#FFFFFF",
      };
    }
    if (cat === "CHARITY_ONLY") {
      return {
        label: "FILANTROPIS AMAL (100% ESCROW YAYASAN)",
        borderColor: "#10B981",
        badgeBg: "#065F46",
        badgeText: "#FFFFFF",
      };
    }
    return {
      label: "PENDUKUNG KREATOR (TIP PRIBADI)",
      borderColor: "#F59E0B",
      badgeBg: "#FBBF24",
      badgeText: "#271700",
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="surface-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bold text-lg">
            OBS Studio Browser Source Overlay (@
            {streamer?.username || "windah_gaming"})
          </h1>
          <p className="text-xs text-muted-accessible font-mono">
            Stream Key: {streamKey} | Status WebSocket:{" "}
            <strong>
              {wsConnected ? "TERHUBUNG (LIVE)" : "MENUNGGU KONEKSI"}
            </strong>{" "}
            | Antrean FIFO: <strong>{alertQueue.length} menunggu</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowSimControls((prev) => !prev)}
            className="btn-secondary text-xs"
          >
            {showSimControls
              ? "Sembunyikan Panel Uji OBS"
              : "Tampilkan Panel Uji OBS"}
          </button>
        </div>
      </div>

      {showSimControls && (
        <section
          aria-label="Panel Pengujian OBS Overlay & Antrean FIFO"
          className="surface-card p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base">
                Simulator Real-Time Alert Box & Antrean FIFO (Bagian 7.2 SDD)
              </h2>
              <p className="text-xs text-muted-accessible">
                Uji pembeda visual dan audio (Howler.js) untuk 3 kategori
                donasi, atau kirim 5 donasi serentak dalam 1 detik untuk
                membuktikan antrean FIFO memutar alert satu per satu tanpa
                menumpuk suara.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => triggerSimulatedAlert("PERSONAL_ONLY")}
              className="btn-secondary text-xs"
            >
              Uji Alert PERSONAL (Tip Rp 50.000)
            </button>
            <button
              type="button"
              onClick={() => triggerSimulatedAlert("CHARITY_ONLY")}
              className="btn-secondary text-xs"
            >
              Uji Alert CHARITY (Amal Rp 100.000)
            </button>
            <button
              type="button"
              onClick={() => triggerSimulatedAlert("HYBRID_SPLIT")}
              className="btn-secondary text-xs"
            >
              Uji Alert HYBRID SPLIT (Rp 150.000)
            </button>
            <button
              type="button"
              onClick={triggerBurstFiveDonations}
              className="btn-primary text-xs"
            >
              Kirim 5 Donasi Serentak (Uji FIFO Queue)
            </button>
          </div>
        </section>
      )}

      {loading && (
        <div role="status" className="surface-card p-6 text-center">
          <p className="font-semibold">Memuat komponen OBS Overlay...</p>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="surface-card p-6">
          <p className="font-bold text-red-700 dark:text-red-400">{errorMsg}</p>
          <button
            type="button"
            onClick={fetchInitialOverlayState}
            className="btn-primary text-xs mt-3"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !errorMsg && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {showAlertWidget && (
              <section
                aria-live="polite"
                aria-label="Widget Alert Box Dinamis OBS"
                className="surface-card p-6 min-h-[260px] flex flex-col justify-center"
              >
                <div className="flex items-center justify-between text-xs text-muted-accessible mb-3">
                  <span className="font-bold uppercase tracking-wider">
                    OBS Widget: Dynamic Alert Box (FIFO Queue)
                  </span>
                  <span className="font-mono">
                    Dalam Antrean: {alertQueue.length}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  {activeAlert ? (
                    <motion.div
                      key={activeAlert.payload.transaction_id}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -14 }}
                      transition={{ duration: 0.25 }}
                      className="p-5 rounded-md border-4 space-y-3"
                      style={{
                        borderColor: getCategoryTheme(
                          activeAlert.payload.donation_category
                        ).borderColor,
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className="text-xs font-bold px-3 py-1 rounded"
                          style={{
                            backgroundColor: getCategoryTheme(
                              activeAlert.payload.donation_category
                            ).badgeBg,
                            color: getCategoryTheme(
                              activeAlert.payload.donation_category
                            ).badgeText,
                          }}
                        >
                          {
                            getCategoryTheme(
                              activeAlert.payload.donation_category
                            ).label
                          }
                        </span>
                        <span className="text-xs font-mono text-muted-accessible">
                          Durasi:{" "}
                          {activeAlert.payload.visual_config.duration_ms}ms |
                          Warna: {activeAlert.payload.visual_config.theme_color}
                        </span>
                      </div>

                      <div>
                        <p className="text-xl font-bold">
                          {activeAlert.payload.donor_name}{" "}
                          <span className="font-mono">
                            ({formatRupiah(
                              activeAlert.payload.amounts.total_display
                            )}
                            )
                          </span>
                        </p>
                        <p className="text-base mt-1 font-medium">
                          &ldquo;{activeAlert.payload.message}&rdquo;
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--border-strong)] text-xs font-mono">
                        <div>
                          Tip Pribadi Streamer:{" "}
                          <strong>
                            {formatRupiah(
                              activeAlert.payload.amounts.streamer_tip
                            )}
                          </strong>
                        </div>
                        <div>
                          Donasi Escrow Amal:{" "}
                          <strong>
                            {formatRupiah(
                              activeAlert.payload.amounts.charity_donation
                            )}
                          </strong>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="surface-muted p-6 text-center space-y-1">
                      <p className="font-semibold text-sm">
                        Menunggu Donasi Baru (Standby di OBS Browser Source)
                      </p>
                      <p className="text-xs text-muted-accessible">
                        Saat penonton menyelesaikan pembayaran QRIS atau tombol
                        uji di atas ditekan, Alert Box akan tampil berurutan
                        sesuai antrean FIFO.
                      </p>
                    </div>
                  )}
                </AnimatePresence>
              </section>
            )}

            {showMilestoneWidget && (
              <section
                aria-label="Widget Dual Milestone Bar OBS"
                className="surface-card p-5 space-y-4"
              >
                <h2 className="font-bold text-sm uppercase tracking-wider text-muted-accessible">
                  OBS Widget: Dual Milestone Bar (Real-Time)
                </h2>

                <div className="surface-muted p-4 space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span>Target Pribadi: {personalTitle}</span>
                    <span className="font-mono">{personalPct}%</span>
                  </div>
                  <div className="w-full h-4 surface-card p-0.5">
                    <div
                      className="h-full bg-amber-600 dark:bg-amber-400 transition-all duration-300"
                      style={{ width: `${personalPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span>{formatRupiah(personalCollected)}</span>
                    <span>Target: {formatRupiah(personalTarget)}</span>
                  </div>
                </div>

                <div className="surface-muted p-4 space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span>Target Kampanye Amal: {charityTitle}</span>
                    <span className="font-mono">{charityPct}%</span>
                  </div>
                  <div className="w-full h-4 surface-card p-0.5">
                    <div
                      className="h-full bg-emerald-700 dark:bg-emerald-400 transition-all duration-300"
                      style={{ width: `${charityPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span>{formatRupiah(charityCollected)}</span>
                    <span>Target: {formatRupiah(charityTarget)}</span>
                  </div>
                  {activeSession?.campaign && (
                    <p className="text-xs text-muted-accessible">
                      Penyelenggara: {activeSession.campaign.foundation_name} (
                      {activeSession.campaign.pub_kemensos_number})
                    </p>
                  )}
                </div>
              </section>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {showLeaderboardWidget && (
              <section
                aria-label="Widget Dual Leaderboard OBS"
                className="surface-card p-5 space-y-4"
              >
                <h2 className="font-bold text-sm uppercase tracking-wider text-muted-accessible">
                  OBS Widget: Dual Leaderboard
                </h2>

                <div className="surface-muted p-3.5 space-y-2">
                  <h3 className="font-bold text-sm border-b border-[var(--border-strong)] pb-1">
                    Top Supporter (Dukungan Pribadi)
                  </h3>
                  {personalLB.length === 0 ? (
                    <p className="text-xs text-muted-accessible">
                      Belum ada data Top Supporter pribadi.
                    </p>
                  ) : (
                    <ol className="space-y-1 text-xs">
                      {personalLB.map((entry, idx) => (
                        <li
                          key={entry.donor_name + idx}
                          className="flex justify-between font-mono"
                        >
                          <span className="font-sans font-semibold">
                            {idx + 1}. {entry.donor_name}
                          </span>
                          <span>{formatRupiah(entry.total_amount)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                <div className="surface-muted p-3.5 space-y-2">
                  <h3 className="font-bold text-sm border-b border-[var(--border-strong)] pb-1">
                    Top Philanthropist (Donasi Amal)
                  </h3>
                  {charityLB.length === 0 ? (
                    <p className="text-xs text-muted-accessible">
                      Belum ada data Top Philanthropist amal.
                    </p>
                  ) : (
                    <ol className="space-y-1 text-xs">
                      {charityLB.map((entry, idx) => (
                        <li
                          key={entry.donor_name + idx}
                          className="flex justify-between font-mono"
                        >
                          <span className="font-sans font-semibold">
                            {idx + 1}. {entry.donor_name}
                          </span>
                          <span>{formatRupiah(entry.total_amount)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </section>
            )}

            <section className="surface-card p-5 space-y-2">
              <h2 className="font-bold text-sm">
                Payload JSON WebSocket Terakhir (Kontrak Bagian 7.1 SDD)
              </h2>
              {lastRawEvent ? (
                <pre className="surface-muted p-3 text-xs font-mono overflow-x-auto">
                  {JSON.stringify(lastRawEvent, null, 2)}
                </pre>
              ) : (
                <p className="text-xs text-muted-accessible surface-muted p-3">
                  Belum ada event WebSocket yang diterima pada sesi ini. Klik
                  salah satu tombol uji di atas untuk melihat payload JSON
                  secara langsung.
                </p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
