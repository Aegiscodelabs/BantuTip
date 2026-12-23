'use client';

import * as React from 'react';
import Link from 'next/link';
import { BrandHomeLink } from '@/components/ui/BrandHomeLink';
import {
  OverlayConfig,
  OverlayWidgetConfig,
  DonationAlertConfig,
  DonationGoalConfig,
  CampaignQrisConfig,
  WidgetType,
  DonationEvent,
  getOverlayConfigRepository,
  getMockDonationEventSource,
  MockDonationEventSource,
  encodeConfigSnapshot,
  DEFAULT_MOCK_OVERLAY_CONFIG,
} from '@/lib/integrations';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OverlayCanvas } from './OverlayCanvas';
import { WidgetInspector } from './WidgetInspector';
import { LayerManager } from './LayerManager';
import { playAlertChime } from './audio';
import { useAlertQueue } from './useAlertQueue';
import {
  Copy,
  Check,
  Sparkles,
  Layers,
  Sliders,
  Tv,
  ExternalLink,
  Volume2,
  VolumeX,
  Monitor,
  Maximize2,
  Minimize2,
  RotateCcw,
  Shield,
  X,
  Info,
} from 'lucide-react';

interface OverlayStudioProps {
  streamerSlug: string;
  embedded?: boolean;
}

export function OverlayStudio({ streamerSlug, embedded = false }: OverlayStudioProps) {
  const [config, setConfig] = React.useState<OverlayConfig | null>(null);
  const [isCopied, setIsCopied] = React.useState(false);
  const [loopCopied, setLoopCopied] = React.useState(false);
  const [isObsModalOpen, setIsObsModalOpen] = React.useState(false);
  const [selectedWidgetId, setSelectedWidgetId] = React.useState<string | null>(null);
  const [backgroundMode, setBackgroundMode] = React.useState<'checkerboard' | 'gameplay' | 'creative'>('checkerboard');
  const [soundEnabled, setSoundEnabled] = React.useState(true);
  const [mobileTab, setMobileTab] = React.useState<'canvas' | 'layers' | 'inspector'>('canvas');
  const [canvasExpanded, setCanvasExpanded] = React.useState(false);
  const [showSafeAreas, setShowSafeAreas] = React.useState(false);

  // Widget coordinates on canvas
  const [widgetPositions, setWidgetPositions] = React.useState<Record<string, { x: number; y: number }>>({});

  const repo = React.useMemo(() => getOverlayConfigRepository(), []);
  const eventSource = React.useMemo(() => getMockDonationEventSource(), []);

  // Alert Duration
  const alertWidget = config?.widgets.find((w) => w.type === 'DONATION_ALERT');
  const alertDuration = alertWidget?.type === 'DONATION_ALERT' ? alertWidget.config.durationMs : 5000;

  // Dedicated FIFO alert queue
  const {
    queueCount,
    currentAlert,
    enqueue: enqueueAlert,
    clearQueue: handleClearQueue,
    handleExitComplete,
  } = useAlertQueue({
    defaultDurationMs: alertDuration,
    onAlertStart: () => {
      if (soundEnabled) {
        playAlertChime();
      }
    },
  });

  // Browser Source URL calculation with config snapshot
  const [browserSourceUrl, setBrowserSourceUrl] = React.useState('');

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setBrowserSourceUrl(`${window.location.origin}/overlay/${streamerSlug}`);
    }
  }, [streamerSlug]);

  const liveOverlayFullUrl = React.useMemo(() => {
    if (!config || typeof window === 'undefined') return `/overlay/${streamerSlug}`;
    const snapshot = encodeConfigSnapshot(config);
    return `${window.location.origin}/overlay/${streamerSlug}#cfg=${snapshot}`;
  }, [config, streamerSlug]);

  const liveOverlayLoopUrl = React.useMemo(() => {
    if (!config || typeof window === 'undefined') return `/overlay/${streamerSlug}?loop=1`;
    const snapshot = encodeConfigSnapshot(config);
    return `${window.location.origin}/overlay/${streamerSlug}?loop=1#cfg=${snapshot}`;
  }, [config, streamerSlug]);

  const handleCopyLoopUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveOverlayLoopUrl);
      setLoopCopied(true);
      setTimeout(() => setLoopCopied(false), 2500);
    } catch (err) {
      console.error('Gagal menyalin URL loop:', err);
    }
  };

  // Load configuration from repository
  React.useEffect(() => {
    let isMounted = true;
    repo.getConfig(streamerSlug).then((data) => {
      if (isMounted) {
        setConfig(data);
        setSelectedWidgetId((prev) => (prev ? prev : (data.widgets[0]?.id || null)));
        const initialPos: Record<string, { x: number; y: number }> = {};
        data.widgets.forEach((w) => {
          initialPos[w.id] = {
            x: w.config.offsetX || 0,
            y: w.config.offsetY || 0,
          };
        });
        setWidgetPositions(initialPos);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [streamerSlug, repo]);

  // Real-time synchronization across browser tabs via BroadcastChannel
  React.useEffect(() => {
    let channel: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel('bantutip_overlay_sync');
        channel.onmessage = (event) => {
          if (
            event.data?.type === 'CONFIG_UPDATED' &&
            event.data.streamerSlug === streamerSlug &&
            event.data.config
          ) {
            setConfig(event.data.config);
            const syncedPos: Record<string, { x: number; y: number }> = {};
            event.data.config.widgets.forEach((w: OverlayWidgetConfig) => {
              syncedPos[w.id] = {
                x: w.config.offsetX || 0,
                y: w.config.offsetY || 0,
              };
            });
            setWidgetPositions(syncedPos);
          }
        };
      } catch {
        channel = null;
      }
    }
    return () => {
      if (channel) channel.close();
    };
  }, [streamerSlug]);

  // Connect to mock event source
  React.useEffect(() => {
    const handleEvent = (event: DonationEvent) => {
      enqueueAlert(event);
    };

    eventSource.connect(streamerSlug, handleEvent);

    return () => {
      eventSource.disconnect();
    };
  }, [streamerSlug, eventSource, enqueueAlert]);

  const handleCopyUrl = async () => {
    if (!config) return;
    try {
      const snapshot = encodeConfigSnapshot(config);
      const url = `${window.location.origin}/overlay/${streamerSlug}#cfg=${snapshot}`;
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch (err) {
      console.error('Gagal menyalin URL:', err);
    }
  };

  const handleTriggerTestAlert = (custom?: { donorName?: string; amount?: number; message?: string }) => {
    const alert = MockDonationEventSource.createTestAlert(streamerSlug, {
      donorName: custom?.donorName || 'Kawan Baik',
      amount: custom?.amount ?? 50000,
      message: custom?.message || 'Semangat live streaming-nya! Terus berkarya.',
    });
    eventSource.emitMockEvent(streamerSlug, alert);
  };

  const handleTriggerSequentialAlerts = () => {
    const donors = [
      { name: 'Donatur Cepat 1', amt: 20000, msg: 'Pesan pertama masuk antrean FIFO!' },
      { name: 'Donatur Cepat 2', amt: 50000, msg: 'Pesan kedua otomatis mengantre rapi!' },
      { name: 'Donatur Cepat 3', amt: 100000, msg: 'Pesan ketiga tampil setelahnya tanpa tertimpa!' },
    ];

    donors.forEach((d, idx) => {
      setTimeout(() => {
        const alert = MockDonationEventSource.createTestAlert(streamerSlug, {
          donorName: d.name,
          amount: d.amt,
          message: d.msg,
        });
        eventSource.emitMockEvent(streamerSlug, alert);
      }, idx * 400);
    });
  };

  const handleTriggerRapidStressTest = () => {
    const stressBatch = [
      { name: 'Donatur Cepat 1', amt: 25000, msg: 'Donasi pertama masuk!' },
      { name: 'Donatur Cepat 2 🔥', amt: 50000, msg: 'Donasi kedua beruntun tanpa jeda! 🎉' },
      { name: 'Donatur Cepat 3', amt: 100000, msg: 'Pesan ketiga antre rapi di belakang.' },
      { name: 'Donatur Cepat 4 🚀', amt: 250000, msg: 'Pesan keempat dengan emoji roket dan bintang ✨!' },
      { name: 'Donatur Cepat 5 💎', amt: 500000, msg: 'Donasi kelima menutup antrean bertubi-tubi.' },
    ];

    stressBatch.forEach((d, idx) => {
      setTimeout(() => {
        const alert = MockDonationEventSource.createTestAlert(streamerSlug, {
          donorName: d.name,
          amount: d.amt,
          message: d.msg,
        });
        eventSource.emitMockEvent(streamerSlug, alert);
      }, idx * 200);
    });
  };

  const handleTriggerDuplicateAlert = () => {
    const dupAlert = MockDonationEventSource.createTestAlert(streamerSlug, {
      donorName: 'Donatur Duplikat ⚡',
      amount: 50000,
      message: 'Event ini dikirim 2 kali sekaligus untuk menguji deduplikasi.',
    });
    eventSource.emitMockEvent(streamerSlug, dupAlert);
    setTimeout(() => {
      eventSource.emitMockEvent(streamerSlug, dupAlert);
    }, 100);
  };

  const handleTriggerLongEmojiAlert = () => {
    const alert = MockDonationEventSource.createTestAlert(streamerSlug, {
      donorName: 'Sultan Dermawan 🔥🎉💎',
      amount: 750000,
      message:
        'Halo kak! Kontennya luar biasa seru dan sangat bermanfaat 🚀🎮👏! Tetap konsisten live streaming-nya dan semoga cepat mencapai target sasaran siaran tahun ini yaa! Sehat selalu dan sukses terus kawan! ❤️🔥',
    });
    eventSource.emitMockEvent(streamerSlug, alert);
  };

  const handleUpdateAlertConfig = (updates: Partial<DonationAlertConfig>) => {
    if (!config) return;
    const newWidgets: OverlayWidgetConfig[] = config.widgets.map((w) => {
      if (w.type === 'DONATION_ALERT') {
        return {
          ...w,
          config: {
            ...w.config,
            ...updates,
          },
        };
      }
      return w;
    });
    const updated: OverlayConfig = { ...config, widgets: newWidgets };
    setConfig(updated);
    repo.saveConfig(streamerSlug, updated);
  };

  const handleUpdateGoalConfig = (updates: Partial<DonationGoalConfig>) => {
    if (!config) return;
    const newWidgets: OverlayWidgetConfig[] = config.widgets.map((w) => {
      if (w.type === 'DONATION_GOAL') {
        return {
          ...w,
          config: {
            ...w.config,
            ...updates,
          },
        };
      }
      return w;
    });
    const updated: OverlayConfig = { ...config, widgets: newWidgets };
    setConfig(updated);
    repo.saveConfig(streamerSlug, updated);
  };

  const handleUpdateQrisConfig = (updates: Partial<CampaignQrisConfig>) => {
    if (!config) return;
    const newWidgets: OverlayWidgetConfig[] = config.widgets.map((w) => {
      if (w.type === 'CAMPAIGN_QRIS') {
        return {
          ...w,
          config: {
            ...w.config,
            ...updates,
          },
        };
      }
      return w;
    });
    const updated: OverlayConfig = { ...config, widgets: newWidgets };
    setConfig(updated);
    repo.saveConfig(streamerSlug, updated);
  };

  const handleResetWidgetOffset = (widgetId: string) => {
    handleUpdatePosition(widgetId, { x: 0, y: 0 });
  };

  const handleToggleVisibility = (widgetId: string) => {
    if (!config) return;
    const newWidgets: OverlayWidgetConfig[] = config.widgets.map((w) => {
      if (w.id === widgetId) {
        return {
          ...w,
          config: {
            ...w.config,
            enabled: !w.config.enabled,
          },
        } as OverlayWidgetConfig;
      }
      return w;
    });
    const updated: OverlayConfig = { ...config, widgets: newWidgets };
    setConfig(updated);
    repo.saveConfig(streamerSlug, updated);
  };

  const handleRemoveWidget = (widgetId: string) => {
    if (!config) return;
    const newWidgets = config.widgets.filter((w) => w.id !== widgetId);
    const updated = { ...config, widgets: newWidgets };
    setConfig(updated);
    if (selectedWidgetId === widgetId) {
      setSelectedWidgetId(newWidgets[0]?.id || null);
    }
    repo.saveConfig(streamerSlug, updated);
  };

  const handleAddWidget = (type: WidgetType) => {
    if (!config) return;
    if (type === 'DONATION_ALERT') {
      const newWidget: OverlayWidgetConfig = {
        id: `widget-alert-${Date.now()}`,
        type: 'DONATION_ALERT',
        order: config.widgets.length,
        config: {
          enabled: true,
          presetId: 'preset-warm',
          primaryColor: '#14786C',
          position: 'TOP_CENTER',
          size: 'MEDIUM',
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          durationMs: 5000,
          animation: 'SLIDE',
        },
      };
      const updated = { ...config, widgets: [...config.widgets, newWidget] };
      setConfig(updated);
      setSelectedWidgetId(newWidget.id);
      repo.saveConfig(streamerSlug, updated);
    } else if (type === 'DONATION_GOAL') {
      const newWidget: OverlayWidgetConfig = {
        id: `widget-goal-${Date.now()}`,
        type: 'DONATION_GOAL',
        order: config.widgets.length,
        config: {
          enabled: true,
          label: 'Target Streamer: Upgrade Mikrofon',
          targetAmount: 5000000,
          currentAmount: 2350000,
          primaryColor: '#89501B',
          position: 'BOTTOM_RIGHT',
          size: 'MEDIUM',
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          variant: 'modern',
        },
      };
      const updated = { ...config, widgets: [...config.widgets, newWidget] };
      setConfig(updated);
      setSelectedWidgetId(newWidget.id);
      repo.saveConfig(streamerSlug, updated);
    } else if (type === 'CAMPAIGN_QRIS') {
      const newWidget: OverlayWidgetConfig = {
        id: `widget-qris-${Date.now()}`,
        type: 'CAMPAIGN_QRIS',
        order: config.widgets.length,
        config: {
          enabled: true,
          campaignTitle: 'Bantuan Pendidikan Anak Pesisir',
          category: 'Pendidikan',
          targetAmount: 25000000,
          currentAmount: 14250000,
          beneficiary: '120 Siswa Pesisir Kepulauan',
          position: 'BOTTOM_LEFT',
          primaryColor: '#914452',
          size: 'MEDIUM',
          scale: 1,
          offsetX: 0,
          offsetY: 0,
          scanInstruction: 'Pindai untuk informasi program sosial kemanusiaan',
        },
      };
      const updated = { ...config, widgets: [...config.widgets, newWidget] };
      setConfig(updated);
      setSelectedWidgetId(newWidget.id);
      repo.saveConfig(streamerSlug, updated);
    }
  };

  const handleUpdatePosition = (widgetId: string, pos: { x: number; y: number }) => {
    setSelectedWidgetId(widgetId);
    setWidgetPositions((prev) => ({
      ...prev,
      [widgetId]: pos,
    }));
    if (!config) return;
    const newWidgets: OverlayWidgetConfig[] = config.widgets.map((w) => {
      if (w.id === widgetId) {
        return {
          ...w,
          config: {
            ...w.config,
            offsetX: pos.x,
            offsetY: pos.y,
          },
        } as OverlayWidgetConfig;
      }
      return w;
    });
    const updated: OverlayConfig = { ...config, widgets: newWidgets };
    setConfig(updated);
    repo.saveConfig(streamerSlug, updated);
  };

  const handleResetPositions = () => {
    setWidgetPositions({});
    if (!config) return;
    const newWidgets: OverlayWidgetConfig[] = config.widgets.map((w) => ({
      ...w,
      config: {
        ...w.config,
        offsetX: 0,
        offsetY: 0,
      },
    })) as OverlayWidgetConfig[];
    const updated: OverlayConfig = { ...config, widgets: newWidgets };
    setConfig(updated);
    repo.saveConfig(streamerSlug, updated);
  };

  const handleResetFactoryDefaults = async () => {
    let fresh: OverlayConfig;
    if (repo.resetConfig) {
      fresh = await repo.resetConfig(streamerSlug);
    } else {
      fresh = await repo.saveConfig(streamerSlug, {
        ...DEFAULT_MOCK_OVERLAY_CONFIG,
        streamerId: streamerSlug,
        updatedAt: new Date().toISOString(),
      });
    }
    setConfig(fresh);
    const initialPos: Record<string, { x: number; y: number }> = {};
    fresh.widgets.forEach((w: OverlayWidgetConfig) => {
      initialPos[w.id] = {
        x: w.config.offsetX || 0,
        y: w.config.offsetY || 0,
      };
    });
    setWidgetPositions(initialPos);
    if (fresh.widgets.length > 0) {
      setSelectedWidgetId(fresh.widgets[0].id);
    }
  };

  if (!config) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center p-6 text-stone-900 space-y-3">
        <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-stone-600 font-medium">Memuat workspace studio...</p>
      </div>
    );
  }

  return (
    <div className={embedded ? "demo-studio demo-stack" : "min-h-screen bg-[#FAF8F5] text-stone-900 flex flex-col selection:bg-primary-subtle selection:text-primary"}>
      {embedded && <div className="demo-stack demo-studio-heading">
        <h1>Studio OBS</h1>
        <p>Atur widget lokal. Pratinjau dan output memakai fixture demo yang sama.</p>
        <div className="demo-card demo-stack">
          <strong>Browser source: /overlay/demo</strong>
          <div className="demo-studio-actions">
            <Link className="demo-btn" href={liveOverlayFullUrl}>Lihat Output</Link>
            <button type="button" className="demo-btn demo-btn-outline" onClick={handleCopyUrl}>{isCopied ? 'Tersalin' : 'Salin URL Browser Source'}</button>
            <button type="button" className="demo-btn demo-btn-outline" onClick={() => handleTriggerTestAlert()}>Uji Alert</button>
          </div>
          <span role="status">{currentAlert ? 'Alert simulasi sedang tayang' : ''}</span>
        </div>
      </div>}
      {!embedded && <>{/* 1. TOP TOOLBAR (56-64px) - Clean warm white chrome */}
      <header className="sticky top-0 z-40 bg-white/95 border-b border-stone-200/90 backdrop-blur-md px-3 sm:px-6 py-2.5 shadow-2xs">
        <div className="max-w-[1800px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Brand & Streamer Badge */}
          <div className="flex items-center justify-between sm:justify-start gap-2.5 sm:gap-3">
            <BrandHomeLink compact className="shrink-0 gap-1.5 rounded-lg px-2 text-xs font-bold text-stone-600 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&>img]:w-6">
              Beranda
            </BrandHomeLink>
            <span className="text-stone-300 hidden sm:inline">|</span>
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-primary" />
              <h1 className="text-xs sm:text-sm font-bold text-stone-900 tracking-tight">Studio Kustomisasi OBS</h1>
              <Badge variant="streamer" className="text-[11px] font-mono">@{streamerSlug}</Badge>
            </div>
          </div>

          {/* Copy Browser Source URL & Quick Test Bar */}
          <div className="flex flex-wrap items-center gap-2 justify-between sm:justify-end w-full md:w-auto">
            {/* Live Queue Pill */}
            {queueCount > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold animate-pulse shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                <span>Antrean: {queueCount}</span>
              </div>
            )}

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Matikan suara lonceng notifikasi' : 'Nyalakan suara lonceng notifikasi'}
              aria-label={soundEnabled ? 'Matikan suara lonceng' : 'Nyalakan suara lonceng'}
              className="p-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-colors min-h-[40px] min-w-[40px] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-stone-600" />}
            </button>

            {/* URL Box & Copy Button */}
            <div className="flex items-center gap-1.5 bg-stone-100/90 border border-stone-200/90 rounded-xl px-2.5 py-1 text-xs text-stone-800 max-w-full sm:max-w-sm flex-1 sm:flex-initial">
              <span className="text-[10px] uppercase font-bold text-stone-600 hidden sm:inline">URL OBS:</span>
              <span className="truncate max-w-[120px] sm:max-w-[170px] font-mono text-[11px] text-amber-900 select-all">
                {browserSourceUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                title="Salin URL Browser Source beserta snapshot konfigurasi"
                aria-label="Salin URL Browser Source ke papan klip"
                className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-primary hover:bg-primary-hover active:bg-primary-hover text-white transition-colors min-h-[32px] cursor-pointer"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
              </button>
            </div>

            {/* External Live View in New Tab */}
            <Link
              href={liveOverlayFullUrl}
              target="_blank"
              title="Buka Overlay Transparan Asli di Tab Baru (1:1 Native 1920x1080)"
              aria-label="Buka Overlay Transparan Asli di Tab Baru"
              className="p-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-colors min-h-[40px] min-w-[40px] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>

            {/* OBS Guide & Test Modal Button */}
            <button
              type="button"
              onClick={() => setIsObsModalOpen(true)}
              title="Buka panduan koneksi dan pengujian langsung di OBS Studio"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 text-amber-900 text-xs font-bold transition-colors min-h-[40px] cursor-pointer"
            >
              <Tv className="w-3.5 h-3.5 text-primary" />
              <span className="hidden sm:inline">Uji di OBS</span>
            </button>

            {/* Reset Factory Defaults */}
            <button
              type="button"
              onClick={handleResetFactoryDefaults}
              title="Kembalikan semua pengaturan studio ke konfigurasi awal"
              className="p-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 hover:text-stone-900 transition-colors min-h-[40px] min-w-[40px] inline-flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Quick Test Alert Button & Live Status */}
            <div className="flex items-center gap-1.5">
              {currentAlert && (
                <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Tayang: {currentAlert.donorName}</span>
                </span>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleTriggerTestAlert()}
                className="bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs min-h-[40px] rounded-xl px-3 sm:px-3.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-300" />
                <span>Uji Alert</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE / TABLET VIEW SELECTOR (< lg) */}
      <div className="lg:hidden bg-white border-b border-stone-200/90 p-2 flex gap-1.5 shadow-2xs sticky top-[61px] z-30">
        <button
          type="button"
          onClick={() => setMobileTab('canvas')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer ${
            mobileTab === 'canvas'
              ? 'bg-primary text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>Kanvas OBS</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('layers')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer ${
            mobileTab === 'layers'
              ? 'bg-primary text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Pustaka ({config.widgets.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('inspector')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 min-h-[44px] cursor-pointer ${
            mobileTab === 'inspector'
              ? 'bg-primary text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Pengaturan</span>
        </button>
      </div>

      </>}
      {/* 2. THREE-PANE MAIN WORKSPACE CONTAINER (DESKTOP) */}
      <div className={embedded ? "demo-studio-body" : "flex-1 max-w-[1800px] w-full mx-auto p-3 sm:p-5"}>
        <div className={embedded ? "demo-studio-grid" : "flex flex-col lg:flex-row gap-4 lg:gap-5 items-start"}>
          {/* PANE 1: LEFT OBJECT/LAYER AREA (Fixed width: 280-300px) */}
          <div
            className={embedded ? "demo-studio-library" : `w-full lg:w-[280px] xl:w-[300px] flex-shrink-0 space-y-4 ${
              canvasExpanded ? 'hidden' : mobileTab === 'layers' ? 'block' : 'hidden lg:block'
            }`}
          >
            <LayerManager
              config={config}
              selectedWidgetId={selectedWidgetId}
              browserSourceUrl={browserSourceUrl}
              onSelectWidget={(id) => {
                setSelectedWidgetId(id);
                setMobileTab('inspector');
              }}
              onToggleVisibility={handleToggleVisibility}
              onRemoveWidget={handleRemoveWidget}
              onAddWidget={handleAddWidget}
              onResetPositions={handleResetPositions}
            />
          </div>

          {/* PANE 2: CENTER STAGE / 16:9 PREVIEW CANVAS (DOMINANT FLEX-1 WORKSPACE) */}
          <div
            className={embedded ? "demo-studio-stage" : `flex-1 min-w-0 space-y-3 w-full ${
              mobileTab === 'canvas' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="bg-white border border-stone-200/90 rounded-2xl p-3.5 sm:p-5 shadow-xs space-y-3">
              {/* Stage Toolbar */}
              <div className={embedded ? "demo-studio-advanced flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-stone-100 text-xs" : "flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-stone-100 text-xs"}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-stone-600 text-[11px] uppercase mr-1">Latar Pratinjau:</span>
                  <div className="flex bg-stone-100 p-0.5 rounded-xl border border-stone-200">
                    <button
                      type="button"
                      onClick={() => setBackgroundMode('checkerboard')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        backgroundMode === 'checkerboard'
                          ? 'bg-stone-900 text-white shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Transparan OBS
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackgroundMode('gameplay')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        backgroundMode === 'gameplay'
                          ? 'bg-stone-200 text-stone-900 font-extrabold shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Siaran Game
                    </button>
                    <button
                      type="button"
                      onClick={() => setBackgroundMode('creative')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        backgroundMode === 'creative'
                          ? 'bg-stone-200 text-stone-900 font-extrabold shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Ruang Kreatif
                    </button>
                  </div>

                  {/* Safe Area Guide Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowSafeAreas(!showSafeAreas)}
                    title={showSafeAreas ? 'Sembunyikan garis bantu batas aman siaran' : 'Tampilkan garis bantu batas aman siaran (Action & Title Safe)'}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer ${
                      showSafeAreas
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 text-amber-800" />
                    <span>Garis Aman</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetPositions}
                    className="text-[11px] text-stone-600 hover:text-stone-900 px-2.5 py-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    Atur Ulang Posisi
                  </button>

                  {/* Expand / Maximize Workspace */}
                  <button
                    type="button"
                    onClick={() => setCanvasExpanded(!canvasExpanded)}
                    title={canvasExpanded ? 'Kembalikan panel samping' : 'Maksimalkan ruang kerja kanvas'}
                    className="hidden lg:inline-flex p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    {canvasExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {embedded && <p className="demo-studio-scale">1920 × 1080 · pratinjau skala</p>}
              {/* Dominant 16:9 Canvas */}
              <OverlayCanvas
                config={config}
                currentAlert={currentAlert}
                queueLength={queueCount}
                onExitComplete={handleExitComplete}
                selectedWidgetId={selectedWidgetId}
                onSelectWidget={setSelectedWidgetId}
                backgroundMode={backgroundMode}
                embedded={embedded}
                widgetPositions={widgetPositions}
                onUpdatePosition={handleUpdatePosition}
                showSafeAreas={showSafeAreas}
              />
            </div>
          </div>

          {/* PANE 3: RIGHT CONTEXTUAL INSPECTOR (Fixed width: 340-360px) */}
          <div
            className={embedded ? "demo-studio-inspector" : `w-full lg:w-[340px] xl:w-[360px] flex-shrink-0 space-y-4 ${
              canvasExpanded ? 'hidden' : mobileTab === 'inspector' ? 'block' : 'hidden lg:block'
            }`}
          >
            <WidgetInspector
              selectedWidgetId={selectedWidgetId}
              config={config}
              queueLength={queueCount}
              onUpdateAlertConfig={handleUpdateAlertConfig}
              onUpdateGoalConfig={handleUpdateGoalConfig}
              onUpdateQrisConfig={handleUpdateQrisConfig}
              onResetWidgetOffset={handleResetWidgetOffset}
              onTriggerTestAlert={handleTriggerTestAlert}
              onTriggerSequentialAlerts={handleTriggerSequentialAlerts}
              onTriggerRapidStressTest={handleTriggerRapidStressTest}
              onTriggerDuplicateAlert={handleTriggerDuplicateAlert}
              onTriggerLongEmojiAlert={handleTriggerLongEmojiAlert}
              onClearQueue={handleClearQueue}
              soundEnabled={soundEnabled}
              onToggleSound={() => setSoundEnabled(!soundEnabled)}
            />
          </div>
        </div>
      </div>

      {/* OBS BROWSER SOURCE & TESTING MODAL */}
      {isObsModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="obs-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
          onClick={() => setIsObsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden space-y-4 p-5 sm:p-6"
          >
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-amber-50 text-primary border border-amber-200">
                  <Tv className="w-5 h-5" />
                </span>
                <div>
                  <h3 id="obs-modal-title" className="text-base font-extrabold text-stone-900">
                    Panduan & Pengujian di OBS Studio
                  </h3>
                  <p className="text-xs text-stone-600">
                    Koneksi 1:1 Browser Source 1920x1080 transparan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsObsModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-600 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* URL Options */}
            <div className="space-y-3">
              {/* Option 1: Live Broadcast URL */}
              <div className="p-3.5 rounded-xl border border-stone-200 bg-stone-50/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    1. URL Siaran Langsung (Standar)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white transition-colors cursor-pointer shadow-2xs"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Tersalin' : 'Salin URL Utama'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-stone-600">
                  Gunakan URL ini untuk siaran langsung. Alert hanya muncul ketika ada donasi masuk dari penonton.
                </p>
                <div className="bg-stone-900 text-amber-300 font-mono text-[11px] px-3 py-1.5 rounded-lg truncate select-all">
                  {liveOverlayFullUrl}
                </div>
              </div>

              {/* Option 2: Loop Testing URL */}
              <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    2. URL Mode Loop Pengujian (Alert Tiap 9 Detik)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyLoopUrl}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer shadow-2xs"
                  >
                    {loopCopied ? <Check className="w-3.5 h-3.5 text-amber-200" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{loopCopied ? 'Tersalin' : 'Salin URL Loop'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-amber-900/80">
                  Otomatis memutar notifikasi pengujian bergilir setiap 9 detik. Sangat cocok saat Anda mengatur posisi kamera atau scene di OBS tanpa perlu bolak-balik klik tombol.
                </p>
                <div className="bg-stone-900 text-amber-300 font-mono text-[11px] px-3 py-1.5 rounded-lg truncate select-all">
                  {liveOverlayLoopUrl}
                </div>
              </div>
            </div>

            {/* Quick OBS Testing Tips */}
            <div className="p-3.5 rounded-xl border border-amber-100 bg-amber-50/50 space-y-2 text-xs text-amber-950">
              <span className="font-extrabold flex items-center gap-1.5 text-primary">
                <Info className="w-4 h-4" />
                Cara Memastikan Alert Muncul di OBS:
              </span>
              <ul className="space-y-1.5 text-[11px] text-stone-700 list-disc list-inside">
                <li>
                  <strong>Notifikasi Otomatis Muncul:</strong> Saat URL pertama kali dimasukkan ke Browser Source OBS, alert selamat datang akan otomatis tampil dalam 1,2 detik.
                </li>
                <li>
                  <strong>Uji Manual Lewat OBS:</strong> Klik kanan layer Browser Source di OBS &gt; pilih <strong>&ldquo;Interact&rdquo; (Interaksi)</strong> &gt; tekan tombol keyboard <strong>[T]</strong> atau Spasi. Alert baru akan langsung muncul!
                </li>
                <li>
                  <strong>Resolusi Kanvas:</strong> Pastikan Width diatur <strong>1920</strong> dan Height <strong>1080</strong> agar posisi kartu 100% presisi.
                </li>
              </ul>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsObsModalOpen(false)}
                className="text-xs px-4"
              >
                Tutup Panduan
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
