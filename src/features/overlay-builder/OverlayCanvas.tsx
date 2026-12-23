'use client';

import { DemoAlertCard, previewDonation } from './DemoAlertCard';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { OverlayConfig, DonationEvent } from '@/lib/integrations/contracts';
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
import { Move, EyeOff, Sparkles, MessageSquare } from 'lucide-react';

interface OverlayCanvasProps {
  config: OverlayConfig;
  currentAlert: DonationEvent | null;
  queueLength?: number;
  onExitComplete?: () => void;
  selectedWidgetId: string | null;
  onSelectWidget: (widgetId: string) => void;
  backgroundMode: 'checkerboard' | 'gameplay' | 'creative';
  embedded?: boolean;
  widgetPositions: Record<string, { x: number; y: number }>;
  onUpdatePosition: (widgetId: string, pos: { x: number; y: number }) => void;
  showSafeAreas?: boolean;
}

export function OverlayCanvas({
  config,
  currentAlert,
  queueLength = 0,
  onExitComplete,
  selectedWidgetId,
  onSelectWidget,
  backgroundMode,
  embedded = false,
  widgetPositions,
  onUpdatePosition,
  showSafeAreas = false,
}: OverlayCanvasProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [canvasScale, setCanvasScale] = React.useState(0.4);
  const [activeDragId, setActiveDragId] = React.useState<string | null>(null);
  const [dragLiveOffsets, setDragLiveOffsets] = React.useState<Record<string, { x: number; y: number }>>({});

  // 1. Maintain strict 1:1 aspect ratio with native 1920x1080 logical resolution
  React.useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        setCanvasScale(width / 1920);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const observer = new ResizeObserver(() => {
      handleResize();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, []);

  const alertWidget = config.widgets.find((w) => w.type === 'DONATION_ALERT');
  const goalWidget = config.widgets.find((w) => w.type === 'DONATION_GOAL');
  const qrisWidget = config.widgets.find((w) => w.type === 'CAMPAIGN_QRIS');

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

  // 2. High-precision pointer dragging on scaled 1920x1080 canvas
  const handlePointerDown = (
    e: React.PointerEvent,
    widgetId: string,
    initialOffsetX: number,
    initialOffsetY: number
  ) => {
    e.stopPropagation();
    e.preventDefault();
    onSelectWidget(widgetId);
    setActiveDragId(widgetId);

    const startX = e.clientX;
    const startY = e.clientY;
    const baseOffsetX = initialOffsetX;
    const baseOffsetY = initialOffsetY;
    const scale = canvasScale || 0.4;

    const handlePointerMove = (moveEvt: PointerEvent) => {
      const deltaX = Math.round((moveEvt.clientX - startX) / scale);
      const deltaY = Math.round((moveEvt.clientY - startY) / scale);
      setDragLiveOffsets((prev) => ({
        ...prev,
        [widgetId]: { x: baseOffsetX + deltaX, y: baseOffsetY + deltaY },
      }));
    };

    const handlePointerUp = (upEvt: PointerEvent) => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      setActiveDragId(null);

      const deltaX = Math.round((upEvt.clientX - startX) / scale);
      const deltaY = Math.round((upEvt.clientY - startY) / scale);
      const finalX = baseOffsetX + deltaX;
      const finalY = baseOffsetY + deltaY;

      setDragLiveOffsets((prev) => {
        const next = { ...prev };
        delete next[widgetId];
        return next;
      });

      onSelectWidget(widgetId);
      onUpdatePosition(widgetId, { x: finalX, y: finalY });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // Helper to get current effective offset (during live drag vs saved)
  const getEffectiveOffset = (widgetId: string, savedX: number = 0, savedY: number = 0) => {
    if (dragLiveOffsets[widgetId]) {
      return dragLiveOffsets[widgetId];
    }
    if (widgetPositions[widgetId]) {
      return widgetPositions[widgetId];
    }
    return { x: savedX, y: savedY };
  };

  return (
    <div className="space-y-2 select-none">
      {/* Outer Scaled Viewport (Strict 16:9 Aspect Ratio) */}
      <div
        ref={containerRef}
        className="w-full aspect-video rounded-2xl border-2 border-stone-800/90 overflow-hidden relative shadow-2xl transition-all"
        style={{
          background:
            backgroundMode === 'checkerboard'
              ? embedded ? '#171827' : 'repeating-conic-gradient(#24201e 0% 25%, #141211 0% 50%) 50% / 28px 28px'
              : backgroundMode === 'gameplay'
              ? 'linear-gradient(135deg, #0d0c0c 0%, #1c1524 50%, #0c1214 100%)'
              : 'linear-gradient(135deg, #1c1817 0%, #29221e 50%, #131615 100%)',
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onSelectWidget('');
          }
        }}
      >
        {/* Background Gameplay Mockup Overlay */}
        {backgroundMode === 'gameplay' && (
          <div className="absolute inset-0 pointer-events-none opacity-40 flex flex-col justify-between p-6 z-0">
            <div className="flex justify-between items-center text-[11px] font-mono text-amber-300">
              <span className="flex items-center gap-1.5 bg-black/60 px-2 py-1 rounded border border-amber-500/30">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> LIVE STREAM • 1080p60
              </span>
              <span className="bg-black/60 px-2 py-1 rounded border border-white/10 text-stone-300">
                Simulasi Siaran Game
              </span>
            </div>

            <div className="max-w-[200px] space-y-1.5 text-[10px] font-mono text-stone-300 bg-black/60 p-2.5 rounded-lg border border-white/10 backdrop-blur-xs">
              <p><span className="text-rose-400 font-bold">@streamerfan:</span> GG gameplay-nya!</p>
              <p><span className="text-amber-300 font-bold">@aliff_99:</span> Semangat live streaming-nya!</p>
              <p><span className="text-amber-400 font-bold">@bantu_user:</span> Semoga target tercapai!</p>
            </div>
          </div>
        )}

        {/* Live Queue Indicator */}
        {queueLength > 0 && (
          <div className="absolute top-3 left-3 pointer-events-none z-30 flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/85 border border-amber-500/50 text-amber-300 font-mono text-xs shadow-sm animate-pulse">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>Antrean: {queueLength} alert menunggu</span>
          </div>
        )}

        {/* Resolution Badge */}
        <div className={embedded ? "hidden" : "absolute top-3 right-3 pointer-events-none z-30 text-xs font-mono px-2.5 py-1 rounded bg-black/75 text-stone-300 border border-white/10"}>
          1920 × 1080 (Skala {(canvasScale * 100).toFixed(0)}%)
        </div>

        {/* ========================================================== */}
        {/* NATIVE 1920x1080 LOGICAL CANVAS                            */}
        {/* Everything inside is in 1:1 true OBS coordinates!          */}
        {/* ========================================================== */}
        <div
          style={{
            width: 1920,
            height: 1080,
            transform: `scale(${canvasScale})`,
            transformOrigin: 'top left',
          }}
          className="absolute top-0 left-0 pointer-events-auto"
        >
          {/* Optional OBS Safe Area Guides */}
          {showSafeAreas && (
            <div className="absolute inset-0 pointer-events-none z-10">
              {/* Action Safe (90%) */}
              <div
                className="absolute border border-dashed border-amber-500/40 rounded-lg pointer-events-none"
                style={{ top: '5%', left: '5%', width: '90%', height: '90%' }}
              >
                <span className="absolute top-2 left-2 text-[10px] font-mono text-amber-300/70 bg-black/50 px-1.5 py-0.5 rounded">
                  Action Safe (90%)
                </span>
              </div>
              {/* Title Safe (80%) */}
              <div
                className="absolute border border-dashed border-amber-500/30 rounded-lg pointer-events-none"
                style={{ top: '10%', left: '10%', width: '80%', height: '80%' }}
              >
                <span className="absolute top-2 left-2 text-[10px] font-mono text-amber-400/70 bg-black/50 px-1.5 py-0.5 rounded">
                  Title Safe (80%)
                </span>
              </div>
            </div>
          )}

          {/* 1. DONATION ALERT WIDGET */}
          {alertWidget && alertWidget.type === 'DONATION_ALERT' && (
            <div
              style={getAnchorStyle(alertPosDef)}
              className="z-30 pointer-events-auto"
            >
              {(() => {
                const off = getEffectiveOffset(
                  alertWidget.id,
                  alertWidget.config.offsetX,
                  alertWidget.config.offsetY
                );
                const isSelected = selectedWidgetId === alertWidget.id;
                const isDragging = activeDragId === alertWidget.id;

                return (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectWidget(alertWidget.id);
                    }}
                    onPointerDown={(e) => handlePointerDown(e, alertWidget.id, off.x, off.y)}
                    style={{
                      transform: getWidgetTransform(
                        alertPosDef.transform,
                        off.x,
                        off.y,
                        alertWidget.config.scale,
                        alertWidget.config.size
                      ),
                      transformOrigin: getTransformOrigin(alertWidget.config.position),
                    }}
                    className={`relative cursor-grab active:cursor-grabbing select-none transition-shadow group ${
                      isSelected
                        ? 'ring-4 ring-primary ring-offset-4 ring-offset-black/60 rounded-2xl'
                        : isDragging
                        ? 'ring-4 ring-primary/60 rounded-2xl'
                        : ''
                    }`}
                  >
                    {/* Floating Info Pill on Hover / Selection */}
                    <div className="absolute -top-10 left-0 right-0 flex items-center justify-between text-xs font-mono text-stone-200 bg-stone-900/95 px-3 py-1 rounded-t-xl border border-b-0 border-stone-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                      <span className="flex items-center gap-1.5 font-bold text-amber-300">
                        <Move className="w-3.5 h-3.5" /> Geser Posisi
                      </span>
                      <span>
                        X: {off.x > 0 ? `+${off.x}` : off.x}px • Y: {off.y > 0 ? `+${off.y}` : off.y}px
                      </span>
                    </div>

                    {!alertWidget.config.enabled && (
                      <div className="absolute inset-0 bg-black/75 backdrop-blur-xs rounded-2xl flex items-center justify-center text-sm font-bold text-stone-300 z-10 border border-stone-700">
                        <EyeOff className="w-4 h-4 mr-2" /> Disembunyikan dari siaran
                      </div>
                    )}

                    {/* Standby Blueprint vs Active Alert in Queue */}
                    <AnimatePresence
                      mode="wait"
                      onExitComplete={() => {
                        if (!currentAlert && onExitComplete) {
                          onExitComplete();
                        }
                      }}
                    >
                      {currentAlert ? (
                        <motion.div
                          key={currentAlert.eventId}
                          role="alert"
                          aria-live="assertive"
                          initial={{ opacity: 0, scale: 0.88, y: -20 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.92, y: -16 }}
                          transition={{ type: 'spring', damping: 22, stiffness: 220 }}
                          className={`w-[440px] p-6 text-center space-y-3 shadow-2xl relative overflow-hidden ${activePreset.containerClass}`}
                          style={{ borderColor: alertWidget.config.primaryColor }}
                        >
                          {/* Top Badges: Apresiasi Masuk & Live Queue Counter */}
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${activePreset.badgeClass}`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Apresiasi Masuk</span>
                            </span>

                            {queueLength > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-xs animate-pulse">
                                <span>Antrean: +{queueLength} donasi</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <span>● Sedang Tayang</span>
                              </span>
                            )}
                          </div>

                          {/* Donor Name & Donation Amount */}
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

                          {/* Donor Message */}
                          {currentAlert.message && (
                            <div className="text-xs italic text-stone-700 bg-stone-100/90 rounded-xl p-3 border border-stone-200/80 flex items-start justify-center gap-1.5">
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
                                duration: (alertWidget.config.durationMs || 5000) / 1000,
                                ease: 'linear',
                              }}
                              className="h-full"
                              style={{ backgroundColor: alertWidget.config.primaryColor }}
                            />
                          </div>
                        </motion.div>
                      ) : embedded ? (
                        <DemoAlertCard {...previewDonation} />
                      ) : (
                        <motion.div
                          key="standby-alert-blueprint"
                          initial={{ opacity: 0, scale: 0.96 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{ duration: 0.2 }}
                          className="w-[440px] p-6 text-center space-y-3 bg-white rounded-2xl border-2 border-dashed border-amber-500/50 shadow-xl transition-all"
                        >
                          <div className="flex items-center justify-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                              <span>Standby: Siap Menerima Donasi</span>
                            </span>
                          </div>

                          <div className="space-y-1">
                            <h3 className="text-xl font-bold tracking-tight text-stone-800">
                              Area Posisi Donation Alert
                            </h3>
                            <p className="text-xs font-medium text-stone-600">
                              Tarik kartu ini untuk mengatur posisi notifikasi di layar siaran
                            </p>
                          </div>

                          <div className="text-[11px] text-stone-600 bg-stone-50 rounded-xl p-2.5 border border-dashed border-stone-200 flex items-center justify-center gap-2">
                            <Sparkles className="w-3.5 h-3.5 text-amber-800 flex-shrink-0" />
                            <span>
                              Klik tombol <strong className="text-stone-800">&ldquo;Uji Alert&rdquo;</strong> di atas untuk memicu simulasi antrean
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 2. STREAM DONATION GOAL WIDGET */}
          {goalWidget && goalWidget.type === 'DONATION_GOAL' && (
            <div
              style={getAnchorStyle(goalPosDef)}
              className="z-20 pointer-events-auto"
            >
              {(() => {
                const off = getEffectiveOffset(
                  goalWidget.id,
                  goalWidget.config.offsetX,
                  goalWidget.config.offsetY
                );
                const isSelected = selectedWidgetId === goalWidget.id;
                const isDragging = activeDragId === goalWidget.id;

                return (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectWidget(goalWidget.id);
                    }}
                    onPointerDown={(e) => handlePointerDown(e, goalWidget.id, off.x, off.y)}
                    style={{
                      transform: getWidgetTransform(
                        goalPosDef.transform,
                        off.x,
                        off.y,
                        goalWidget.config.scale,
                        goalWidget.config.size
                      ),
                      transformOrigin: getTransformOrigin(goalWidget.config.position),
                    }}
                    className={`w-[380px] relative cursor-grab active:cursor-grabbing select-none transition-shadow group ${
                      isSelected
                        ? 'ring-4 ring-streamer ring-offset-4 ring-offset-black/60 rounded-2xl'
                        : isDragging
                        ? 'ring-4 ring-streamer/60 rounded-2xl'
                        : ''
                    }`}
                  >
                    {/* Floating Info Pill on Hover / Selection */}
                    <div className="absolute -top-10 left-0 right-0 flex items-center justify-between text-xs font-mono text-stone-200 bg-stone-900/95 px-3 py-1 rounded-t-xl border border-b-0 border-stone-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                      <span className="flex items-center gap-1.5 font-bold text-amber-400">
                        <Move className="w-3.5 h-3.5" /> Geser Posisi
                      </span>
                      <span>
                        X: {off.x > 0 ? `+${off.x}` : off.x}px • Y: {off.y > 0 ? `+${off.y}` : off.y}px
                      </span>
                    </div>

                    {!goalWidget.config.enabled && (
                      <div className="absolute inset-0 bg-black/75 backdrop-blur-xs rounded-2xl flex items-center justify-center text-sm font-bold text-stone-300 z-10 border border-stone-700">
                        <EyeOff className="w-4 h-4 mr-2" /> Disembunyikan dari siaran
                      </div>
                    )}

                    <GoalMeter
                      config={goalWidget.config}
                      variant={goalWidget.config.variant || 'modern'}
                    />
                  </div>
                );
              })()}
            </div>
          )}

          {/* 3. CAMPAIGN QRIS CARD WIDGET (Cengkring) */}
          {qrisWidget && qrisWidget.type === 'CAMPAIGN_QRIS' && (
            <div
              style={getAnchorStyle(qrisPosDef)}
              className="z-20 pointer-events-auto"
            >
              {(() => {
                const off = getEffectiveOffset(
                  qrisWidget.id,
                  qrisWidget.config.offsetX,
                  qrisWidget.config.offsetY
                );
                const isSelected = selectedWidgetId === qrisWidget.id;
                const isDragging = activeDragId === qrisWidget.id;

                return (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectWidget(qrisWidget.id);
                    }}
                    onPointerDown={(e) => handlePointerDown(e, qrisWidget.id, off.x, off.y)}
                    style={{
                      transform: getWidgetTransform(
                        qrisPosDef.transform,
                        off.x,
                        off.y,
                        qrisWidget.config.scale,
                        qrisWidget.config.size
                      ),
                      transformOrigin: getTransformOrigin(qrisWidget.config.position),
                    }}
                    className={`w-[380px] relative cursor-grab active:cursor-grabbing select-none transition-shadow group ${
                      isSelected
                        ? 'ring-4 ring-charity ring-offset-4 ring-offset-black/60 rounded-2xl'
                        : isDragging
                        ? 'ring-4 ring-charity/60 rounded-2xl'
                        : ''
                    }`}
                  >
                    {/* Floating Info Pill on Hover / Selection */}
                    <div className="absolute -top-10 left-0 right-0 flex items-center justify-between text-xs font-mono text-stone-200 bg-stone-900/95 px-3 py-1 rounded-t-xl border border-b-0 border-stone-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md">
                      <span className="flex items-center gap-1.5 font-bold text-rose-400">
                        <Move className="w-3.5 h-3.5" /> Geser Posisi
                      </span>
                      <span>
                        X: {off.x > 0 ? `+${off.x}` : off.x}px • Y: {off.y > 0 ? `+${off.y}` : off.y}px
                      </span>
                    </div>

                    {!qrisWidget.config.enabled && (
                      <div className="absolute inset-0 bg-black/75 backdrop-blur-xs rounded-2xl flex items-center justify-center text-sm font-bold text-stone-300 z-10 border border-stone-700">
                        <EyeOff className="w-4 h-4 mr-2" /> Disembunyikan dari siaran
                      </div>
                    )}

                    <CampaignQrisWidget config={qrisWidget.config} />
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Direct Instruction Hint */}
      <div className="flex items-center justify-between text-xs text-stone-600 px-1 pt-1">
        <span className="flex items-center gap-1.5 font-medium">
          <Move className="w-3.5 h-3.5 text-stone-600" />
          <span>Tarik langsung widget di atas untuk menyesuaikan penempatan 1:1 di kanvas OBS.</span>
        </span>
        <span className="font-mono text-stone-600">Rasio 16:9 • Resolusi 1920×1080</span>
      </div>
    </div>
  );
}
