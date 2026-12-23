'use client';

import { DemoAlertCard, previewDonation } from './DemoAlertCard';

import * as React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  OverlayConfig,
  DonationEvent,
  getOverlayConfigRepository,
  getDonationEventSource,
  decodeConfigSnapshot,
} from '@/lib/integrations';
import { formatCurrencyIDR, sanitizeDonorText } from '@/lib/utils/format';
import { GoalMeter } from '@/features/donation-goal/GoalMeter';
import { CampaignQrisWidget } from '@/features/campaign-qris/CampaignQrisWidget';
import {
  ALERT_PRESETS,
  GRID_POSITIONS,
  getAnchorStyle,
  getWidgetTransform,
  getTransformOrigin,
} from './presets';
import { playAlertChime } from './audio';
import { useAlertQueue } from './useAlertQueue';
import { Sparkles, MessageSquare } from 'lucide-react';

interface OverlayRuntimeViewProps {
  streamerSlug: string;
}

export function OverlayRuntimeView({ streamerSlug }: OverlayRuntimeViewProps) {
  const [config, setConfig] = React.useState<OverlayConfig | null>(null);
  const [viewportScale, setViewportScale] = React.useState(1);
  const shouldReduceMotion = useReducedMotion();

  // 1. Maintain true 1920x1080 logical canvas scaling.
  // In native OBS Browser Source (set to 1920x1080), scale is exactly 1.0.
  // In standard browser tabs (like testing /overlay/demo in Chrome), it auto-fits
  // proportionally so all 3 corner widgets are 100% visible and not cut off.
  React.useEffect(() => {
    const handleResize = () => {
      if (typeof window === 'undefined') return;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // In native OBS browser source 1920x1080, scale is exactly 1
      if (w === 1920 && h === 1080) {
        setViewportScale(1);
      } else {
        // Proportional auto-fit for browser previews
        const s = Math.min(w / 1920, h / 1080);
        setViewportScale(s > 0 ? s : 1);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 2. Load configuration from URL hash snapshot or repository, with real-time sync
  React.useEffect(() => {
    let isMounted = true;

    // A. Check if configuration snapshot is passed in URL hash
    if (typeof window !== 'undefined' && window.location.hash) {
      const snapshot = decodeConfigSnapshot(window.location.hash);
      if (snapshot && isMounted) {
        setConfig(snapshot);
        return;
      }
    }

    // B. Otherwise load from repository
    const repo = getOverlayConfigRepository();
    repo.getConfig(streamerSlug).then((data) => {
      if (isMounted) {
        setConfig(data);
      }
    });

    // C. Real-time synchronization across tabs via BroadcastChannel
    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel('bantutip_overlay_sync');
        channel.onmessage = (event) => {
          if (
            isMounted &&
            event.data?.type === 'CONFIG_UPDATED' &&
            event.data.streamerSlug === streamerSlug &&
            event.data.config
          ) {
            setConfig(event.data.config);
          }
        };
      } catch {
        channel = null;
      }
    }

    // D. Fallback listener for storage event
    const handleStorage = (e: StorageEvent) => {
      if (
        (e.key === `bantutip_overlay_config_v4_${streamerSlug}` ||
          e.key === `bantutip_overlay_config_v1_${streamerSlug}`) &&
        e.newValue &&
        isMounted
      ) {
        try {
          const parsed = JSON.parse(e.newValue);
          setConfig(parsed);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      isMounted = false;
      if (channel) {
        channel.close();
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, [streamerSlug]);

  const alertWidget = config?.widgets.find((w) => w.type === 'DONATION_ALERT' && w.config.enabled);
  const goalWidget = config?.widgets.find((w) => w.type === 'DONATION_GOAL' && w.config.enabled);
  const qrisWidget = config?.widgets.find((w) => w.type === 'CAMPAIGN_QRIS' && w.config.enabled);

  const durationMs = alertWidget && alertWidget.type === 'DONATION_ALERT' ? alertWidget.config.durationMs : 5000;

  // Dedicated FIFO alert queue
  const { currentAlert, enqueue, handleExitComplete } = useAlertQueue({
    defaultDurationMs: durationMs,
    onAlertStart: () => {
      playAlertChime();
    },
  });

  // Connect to mock/realtime event source
  React.useEffect(() => {
    const eventSource = getDonationEventSource();

    const handleEvent = (event: DonationEvent) => {
      enqueue(event);
    };

    eventSource.connect(streamerSlug, handleEvent);

    return () => {
      eventSource.disconnect();
    };
  }, [streamerSlug, enqueue]);

  // OBS Direct Triggers: Auto-welcome on mount, loop mode (?loop=1), and test param (?test=1)
  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const searchParams = new URLSearchParams(window.location.search);
    const isLoop = searchParams.get('loop') === '1' || searchParams.has('loop');

    // 1. Auto-welcome alert on initial load in OBS Browser Source
    const welcomeTimer = setTimeout(() => {
      enqueue({
        eventId: `obs-welcome-${Date.now()}`,
        streamerId: streamerSlug,
        type: 'PERSONAL',
        ...previewDonation,
        currency: 'IDR',
        createdAt: new Date().toISOString(),
        source: 'TEST',
      });
    }, 1200);

    // 2. Loop test mode: triggers simulated donation alerts periodically for alignment testing
    let loopInterval: NodeJS.Timeout | null = null;
    if (isLoop) {
      const mockDonors = [
        { name: 'Kawan Baik ✨', amount: 25000, msg: 'Semangat live streaming-nya kak!' },
        { name: 'Sultan Dermawan 🔥', amount: 100000, msg: 'Mantap kontennya, terus berkarya!' },
        { name: 'Sahabat Cengkring ☕', amount: 50000, msg: 'Traktir kopi buat streamer favorit!' },
        { name: 'Pendukung aksi sosial ❤️', amount: 200000, msg: 'Semoga target donasi tercapai hari ini!' },
      ];
      let loopIdx = 0;
      loopInterval = setInterval(() => {
        const item = mockDonors[loopIdx % mockDonors.length];
        loopIdx++;
        enqueue({
          eventId: `obs-loop-${Date.now()}-${loopIdx}`,
          streamerId: streamerSlug,
          type: 'PERSONAL',
          donorName: item.name,
          amount: item.amount,
          currency: 'IDR',
          message: item.msg,
          createdAt: new Date().toISOString(),
          source: 'TEST',
        });
      }, 9000);
    }

    return () => {
      clearTimeout(welcomeTimer);
      if (loopInterval) clearInterval(loopInterval);
    };
  }, [streamerSlug, enqueue]);

  // Keyboard shortcut for OBS "Interact" mode (Right-click Browser Source in OBS > Interact)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 't' || e.key === 'T' || e.key === ' ') {
        e.preventDefault();
        enqueue({
          eventId: `obs-manual-${Date.now()}`,
          streamerId: streamerSlug,
          type: 'PERSONAL',
          donorName: 'Uji OBS Manual [T]',
          amount: 50000,
          currency: 'IDR',
          message: 'Tombol interaksi OBS berhasil ditekan! Notifikasi berjalan normal.',
          createdAt: new Date().toISOString(),
          source: 'TEST',
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [streamerSlug, enqueue]);

  if (!config) {
    return null; // Keep completely transparent while loading in OBS Browser Source
  }

  const activePreset =
    ALERT_PRESETS.find((p) => p.id === (alertWidget?.type === 'DONATION_ALERT' ? alertWidget.config.presetId : '')) ||
    ALERT_PRESETS[0];

  const alertPosDef =
    alertWidget && alertWidget.type === 'DONATION_ALERT' && alertWidget.config.position
      ? GRID_POSITIONS[alertWidget.config.position] || GRID_POSITIONS.TOP_CENTER
      : GRID_POSITIONS.TOP_CENTER;

  const goalPosDef =
    goalWidget && goalWidget.type === 'DONATION_GOAL' && goalWidget.config.position
      ? GRID_POSITIONS[goalWidget.config.position] || GRID_POSITIONS.BOTTOM_RIGHT
      : GRID_POSITIONS.BOTTOM_RIGHT;

  const qrisPosDef =
    qrisWidget && qrisWidget.type === 'CAMPAIGN_QRIS' && qrisWidget.config.position
      ? GRID_POSITIONS[qrisWidget.config.position] || GRID_POSITIONS.BOTTOM_LEFT
      : GRID_POSITIONS.BOTTOM_LEFT;

  return (
    <div className="fixed inset-0 overflow-hidden bg-transparent flex items-center justify-center pointer-events-none select-none">
      {/* 1920x1080 Native OBS Coordinate Frame */}
      <div
        style={{
          width: 1920,
          height: 1080,
          transform: `scale(${viewportScale})`,
          transformOrigin: 'center center',
        }}
        className="relative w-[1920px] h-[1080px] pointer-events-none flex-shrink-0"
      >
        {/* 1. Donation Alert Area */}
        {alertWidget && alertWidget.type === 'DONATION_ALERT' && (
          <div
            className="pointer-events-none origin-center z-30"
            style={getAnchorStyle(alertPosDef)}
          >
            <div
              style={{
                transform: getWidgetTransform(
                  alertPosDef.transform,
                  alertWidget.config.offsetX,
                  alertWidget.config.offsetY,
                  alertWidget.config.scale,
                  alertWidget.config.size
                ),
                transformOrigin: getTransformOrigin(alertWidget.config.position),
              }}
            >
              <AnimatePresence mode="wait" onExitComplete={handleExitComplete}>
                {currentAlert && (
                  <motion.div
                    key={currentAlert.eventId}
                    role="alert"
                    aria-live="assertive"
                    aria-atomic="true"
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: -25 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: -20 }}
                    transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                    className={currentAlert.eventId.startsWith('obs-welcome-') ? 'w-[640px]' : `w-[440px] p-6 text-center space-y-3 shadow-2xl relative overflow-hidden ${activePreset.containerClass}`}
                    style={{ borderColor: alertWidget.config.primaryColor }}
                  >
                    {currentAlert.eventId.startsWith("obs-welcome-") ? <DemoAlertCard donorName={currentAlert.donorName} amount={currentAlert.amount} message={currentAlert.message ?? ""} /> : <>
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold ${activePreset.badgeClass}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{currentAlert.source === "TEST" ? "DONASI DEMO" : "Apresiasi Masuk"}</span>
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-2xl font-extrabold tracking-tight text-stone-900 break-words">
                        {sanitizeDonorText(currentAlert.donorName)}
                      </h3>
                      <p className="text-sm font-bold text-stone-700">
                        mendonasikan{' '}
                        <span
                          className="font-black text-base"
                          style={{ color: alertWidget.config.primaryColor }}
                        >
                          {formatCurrencyIDR(currentAlert.amount)}
                        </span>
                      </p>
                    </div>

                    {currentAlert.message && (
                      <div className="mt-2 text-xs italic text-stone-800 bg-stone-100/90 rounded-xl p-3 border border-stone-200/80 flex items-start justify-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-stone-600 flex-shrink-0 mt-0.5" />
                        <span className="break-words line-clamp-3">
                          &ldquo;{sanitizeDonorText(currentAlert.message)}&rdquo;
                        </span>
                      </div>
                    )}

                    {/* Animated Countdown Progress Bar */}
                    <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-stone-200/70 overflow-hidden">
                      <motion.div
                        initial={{ width: '100%' }}
                        animate={{ width: '0%' }}
                        transition={{
                          duration: durationMs / 1000,
                          ease: 'linear',
                        }}
                        className="h-full"
                        style={{ backgroundColor: alertWidget.config.primaryColor }}
                      />
                    </div>
                    </>}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* 2. Stream Donation Goal Meter Area */}
        {goalWidget && goalWidget.type === 'DONATION_GOAL' && (
          <div
            className="pointer-events-none origin-center z-20"
            style={getAnchorStyle(goalPosDef)}
          >
            <div
              style={{
                transform: getWidgetTransform(
                  goalPosDef.transform,
                  goalWidget.config.offsetX,
                  goalWidget.config.offsetY,
                  goalWidget.config.scale,
                  goalWidget.config.size
                ),
                transformOrigin: getTransformOrigin(goalWidget.config.position),
              }}
              className="w-[380px]"
            >
              <GoalMeter
                config={goalWidget.config}
                variant={goalWidget.config.variant || 'modern'}
              />
            </div>
          </div>
        )}

        {/* 3. Campaign QRIS Card Area (Cengkring In-Stream Promotion) */}
        {qrisWidget && qrisWidget.type === 'CAMPAIGN_QRIS' && (
          <div
            className="pointer-events-none origin-center z-20"
            style={getAnchorStyle(qrisPosDef)}
          >
            <div
              style={{
                transform: getWidgetTransform(
                  qrisPosDef.transform,
                  qrisWidget.config.offsetX,
                  qrisWidget.config.offsetY,
                  qrisWidget.config.scale,
                  qrisWidget.config.size
                ),
                transformOrigin: getTransformOrigin(qrisWidget.config.position),
              }}
              className="w-[380px]"
            >
              <CampaignQrisWidget config={qrisWidget.config} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
