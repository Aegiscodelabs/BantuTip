'use client';

import * as React from 'react';
import {
  OverlayConfig,
  WidgetPosition,
  DonationAlertConfig,
  DonationGoalConfig,
} from '@/lib/integrations/contracts';
import {
  ALERT_PRESETS,
  GOAL_PRESETS,
  COLOR_PALETTES,
  GRID_POSITIONS,
  GRID_POSITION_KEYS,
} from './presets';
import { playAlertChime } from './audio';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Sliders,
  Target,
  Play,
  RotateCcw,
  LayoutGrid,
  Palette,
  Clock,
  Trophy,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrencyIDR, calculateProgressPercentage } from '@/lib/utils/format';

interface WidgetInspectorProps {
  selectedWidgetId: string | null;
  config: OverlayConfig;
  queueLength?: number;
  onUpdateAlertConfig: (updates: Partial<DonationAlertConfig>) => void;
  onUpdateGoalConfig: (updates: Partial<DonationGoalConfig>) => void;
  onUpdateQrisConfig?: (updates: Partial<import('@/lib/integrations/contracts').CampaignQrisConfig>) => void;
  onResetWidgetOffset?: (widgetId: string) => void;
  onTriggerTestAlert: (custom?: { donorName?: string; amount?: number; message?: string }) => void;
  onTriggerSequentialAlerts: () => void;
  onTriggerRapidStressTest?: () => void;
  onTriggerLongEmojiAlert?: () => void;
  onTriggerDuplicateAlert?: () => void;
  onClearQueue?: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

/**
 * Interactive 3x3 Screen Anchor Selector.
 * Allows streamers to snap widgets to any of the 9 OBS screen anchors.
 */
function ScreenAnchorSelector({
  activePosition,
  onSelectPosition,
  accentColor = '#0F766E',
}: {
  activePosition: WidgetPosition;
  onSelectPosition: (pos: WidgetPosition) => void;
  accentColor?: string;
}) {
  const currentDef = GRID_POSITIONS[activePosition] || GRID_POSITIONS.TOP_CENTER;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <label className="font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5 text-primary" />
          <span>Titik Penempatan di Layar</span>
        </label>
        <span className="font-semibold text-stone-800 bg-stone-100 px-2 py-0.5 rounded border border-stone-200 text-[11px]">
          {currentDef.label}
        </span>
      </div>

      <div className="p-3 bg-stone-50/80 rounded-xl border border-stone-200 space-y-2.5">
        {/* 3x3 Monitor Grid inside simulated screen */}
        <div className="max-w-[200px] mx-auto aspect-video p-2 rounded-lg bg-stone-900 border border-stone-800 shadow-inner grid grid-cols-3 grid-rows-3 gap-1.5">
          {GRID_POSITION_KEYS.map((key) => {
            const isSelected = activePosition === key;
            const item = GRID_POSITIONS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectPosition(key)}
                title={`Pindahkan ke ${item.label}`}
                aria-label={item.label}
                className={`rounded flex items-center justify-center font-bold text-xs transition-all cursor-pointer ${
                  isSelected
                    ? 'ring-2 ring-white shadow-md text-white scale-105'
                    : 'bg-stone-800 text-stone-600 hover:bg-stone-700 hover:text-white'
                }`}
                style={isSelected ? { backgroundColor: accentColor } : undefined}
              >
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[10px] text-stone-600 text-center leading-normal">
          Pilih salah satu dari 9 titik jangkar layar, lalu sesuaikan posisi bebas dengan menarik widget di kanvas.
        </p>
      </div>
    </div>
  );
}

function WidgetScaleControl({
  currentScale = 1.0,
  currentSize = 'MEDIUM',
  accentColor = '#14786C',
  onUpdateScale,
}: {
  currentScale?: number;
  currentSize?: 'SMALL' | 'MEDIUM' | 'LARGE';
  accentColor?: string;
  onUpdateScale: (scale: number, size: 'SMALL' | 'MEDIUM' | 'LARGE') => void;
}) {
  const effectiveScale = currentScale || (currentSize === 'SMALL' ? 0.85 : currentSize === 'LARGE' ? 1.2 : 1.0);
  const percentage = Math.round(effectiveScale * 100);

  const presets = [
    { label: 'Kecil', scale: 0.8, size: 'SMALL' as const },
    { label: 'Standar', scale: 1.0, size: 'MEDIUM' as const },
    { label: 'Besar', scale: 1.2, size: 'LARGE' as const },
    { label: 'Ekstra', scale: 1.4, size: 'LARGE' as const },
  ];

  return (
    <div className="space-y-2.5 p-3.5 bg-stone-50 rounded-xl border border-stone-200">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5" style={{ color: accentColor }} />
          <span>Ukuran & Skala Card (Kanvas 1080p)</span>
        </label>
        <span
          className="text-xs font-mono font-extrabold px-2 py-0.5 rounded bg-white border border-stone-200"
          style={{ color: accentColor }}
        >
          {percentage}%
        </span>
      </div>

      {/* Preset Pill Buttons */}
      <div className="grid grid-cols-4 gap-1.5">
        {presets.map((p) => {
          const isSelected = Math.abs(effectiveScale - p.scale) < 0.05;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onUpdateScale(p.scale, p.size)}
              className={`py-1.5 px-1 rounded-lg text-xs font-bold transition-all border text-center cursor-pointer ${
                isSelected
                  ? 'text-white shadow-xs'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
              }`}
              style={isSelected ? { backgroundColor: accentColor, borderColor: accentColor } : undefined}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Fine-Tuning Slider + Stepper */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            const next = Math.max(0.7, Number((effectiveScale - 0.05).toFixed(2)));
            onUpdateScale(next, next < 0.9 ? 'SMALL' : next > 1.15 ? 'LARGE' : 'MEDIUM');
          }}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 font-bold text-xs cursor-pointer select-none"
          title="Perkecil skala 5%"
        >
          -
        </button>
        <input
          type="range"
          aria-label="Skala widget"
          min={0.7}
          max={1.5}
          step={0.05}
          value={effectiveScale}
          onChange={(e) => {
            const next = parseFloat(e.target.value);
            onUpdateScale(next, next < 0.9 ? 'SMALL' : next > 1.15 ? 'LARGE' : 'MEDIUM');
          }}
          className="flex-1 h-2 bg-stone-200 rounded-lg cursor-pointer"
          style={{ accentColor }}
        />
        <button
          type="button"
          onClick={() => {
            const next = Math.min(1.5, Number((effectiveScale + 0.05).toFixed(2)));
            onUpdateScale(next, next < 0.9 ? 'SMALL' : next > 1.15 ? 'LARGE' : 'MEDIUM');
          }}
          className="w-7 h-7 flex items-center justify-center rounded-lg bg-white border border-stone-200 text-stone-700 hover:bg-stone-100 font-bold text-xs cursor-pointer select-none"
          title="Perbesar skala 5%"
        >
          +
        </button>
      </div>

      <p className="text-[10px] text-stone-600 leading-normal text-center">
        Skala ini diterapkan 1:1 langsung ke tampilan OBS Studio tanpa mengubah tata letak kanvas.
      </p>
    </div>
  );
}

export function WidgetInspector({
  selectedWidgetId,
  config,
  queueLength = 0,
  onUpdateAlertConfig,
  onUpdateGoalConfig,
  onUpdateQrisConfig,
  onResetWidgetOffset,
  onTriggerTestAlert,
  onTriggerSequentialAlerts,
  onTriggerRapidStressTest,
  onTriggerLongEmojiAlert,
  onTriggerDuplicateAlert,
  onClearQueue,
  soundEnabled,
  onToggleSound,
}: WidgetInspectorProps) {
  // Inspector sub-tab: 'basic' | 'style' | 'test'
  const [inspectorTab, setInspectorTab] = React.useState<'basic' | 'style' | 'test'>('basic');

  // Test alert local state
  const [testDonor, setTestDonor] = React.useState('Kawan Baik');
  const [testAmount, setTestAmount] = React.useState(50000);
  const [testMessage, setTestMessage] = React.useState('Semangat live streaming-nya! Kontennya seru banget.');

  const selectedWidget = config.widgets.find((w) => w.id === selectedWidgetId);

  if (!selectedWidget) {
    return (
      <div className="bg-white border border-stone-200/90 rounded-2xl p-6 text-center space-y-3 shadow-xs">
        <Sliders className="w-8 h-8 text-stone-600 mx-auto" />
        <h3 className="text-sm font-bold text-stone-900">Pilih Objek untuk Mengatur</h3>
        <p className="text-xs text-stone-600 max-w-xs mx-auto leading-relaxed">
          Klik widget di kanvas pratinjau atau pilih objek pada tab daftar lapisan untuk menyesuaikan tema visual, penempatan layar, dan simulasi notifikasi.
        </p>
      </div>
    );
  }

  // 1. INSPECTOR FOR DONATION ALERT
  if (selectedWidget.type === 'DONATION_ALERT') {
    const alertConfig = selectedWidget.config;
    const isEnabled = alertConfig.enabled;

    return (
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-4 text-stone-900 shadow-xs">
        {/* Header & Quick Active Toggle */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 leading-tight">Donation Alert</h3>
              <span className="text-[10px] text-stone-600">Notifikasi Pop-up Siaran</span>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            onClick={() => onUpdateAlertConfig({ enabled: !isEnabled })}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              isEnabled
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'bg-stone-100 border-stone-200 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isEnabled ? 'bg-amber-600 animate-pulse' : 'bg-stone-400'
              }`}
            />
            <span>{isEnabled ? 'Tampil di OBS' : 'Disembunyikan'}</span>
          </button>
        </div>

        {/* Structured Sub-Tabs for Inspector */}
        <div className="flex border border-stone-200 bg-stone-100/90 rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setInspectorTab('basic')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'basic'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Dasar</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('style')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'style'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Tampilan</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('test')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'test'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Uji Coba</span>
          </button>
        </div>

        {/* SUB-TAB 1: DASAR (BASIC: ANCHOR & DURATION) */}
        {inspectorTab === 'basic' && (
          <div className="space-y-4 pt-1">
            {/* 9-Point Screen Anchor Positioning */}
            <ScreenAnchorSelector
              activePosition={alertConfig.position || 'TOP_CENTER'}
              accentColor={alertConfig.primaryColor || '#0F5147'}
              onSelectPosition={(pos) => {
                onUpdateAlertConfig({ position: pos });
                if (onResetWidgetOffset) {
                  onResetWidgetOffset(selectedWidget.id);
                }
              }}
            />

            {/* Duration Slider */}
            <div className="space-y-2 p-3 bg-stone-50 rounded-xl border border-stone-200">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span>Durasi Tayang Alert</span>
                </span>
                <span className="font-mono text-primary font-bold">{alertConfig.durationMs / 1000} detik</span>
              </div>
              <input
                type="range"
                aria-label="Durasi alert dalam milidetik"
                min="3000"
                max="10000"
                step="500"
                value={alertConfig.durationMs}
                onChange={(e) => onUpdateAlertConfig({ durationMs: Number(e.target.value) })}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-stone-600">
                <span>3 detik (Cepat)</span>
                <span>10 detik (Lama)</span>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: TAMPILAN (STYLE: PRESETS, COLOR, SOUND) */}
        {inspectorTab === 'style' && (
          <div className="space-y-4 pt-1">
            {/* Widget Scale / Size Control */}
            <WidgetScaleControl
              currentScale={alertConfig.scale}
              currentSize={alertConfig.size}
              accentColor={alertConfig.primaryColor || '#14786C'}
              onUpdateScale={(scale, size) => onUpdateAlertConfig({ scale, size })}
            />

            {/* Preset Theme Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Pilihan Tema Tampilan
              </label>
              <div className="grid grid-cols-1 gap-2">
                {ALERT_PRESETS.map((preset) => {
                  const isSelected = alertConfig.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateAlertConfig({
                          presetId: preset.id,
                          primaryColor: preset.accentDefault,
                        })
                      }
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-primary bg-primary-subtle/40 text-stone-900 shadow-2xs ring-1 ring-primary/40'
                          : 'border-stone-200 bg-stone-50 hover:border-stone-300 text-stone-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <strong className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                          {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                          <span>{preset.name}</span>
                        </strong>
                        <span
                          className="w-3 h-3 rounded-full border border-stone-300 shadow-2xs"
                          style={{ backgroundColor: preset.accentDefault }}
                        />
                      </div>
                      <span className="text-[11px] text-stone-600 line-clamp-1 leading-normal">
                        {preset.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Palette Picker */}
            <div className="space-y-2 p-3 bg-stone-50 rounded-xl border border-stone-200">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-primary" />
                <span>Warna Aksen Border & Sorotan</span>
              </label>
              <div className="flex flex-wrap gap-2.5 items-center">
                {COLOR_PALETTES.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => onUpdateAlertConfig({ primaryColor: color.value })}
                    title={color.name}
                    aria-label={`Pilih warna ${color.name}`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      alertConfig.primaryColor === color.value
                        ? 'scale-125 border-white ring-2 ring-primary shadow-xs'
                        : 'border-transparent hover:scale-110'
                    }`}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
                <input
                  type="color"
                  value={alertConfig.primaryColor}
                  onChange={(e) => onUpdateAlertConfig({ primaryColor: e.target.value })}
                  className="w-7 h-7 p-0 border border-stone-300 rounded-full cursor-pointer bg-transparent"
                  title="Pilih warna kustom hex"
                  aria-label="Pilih warna kustom hex"
                />
              </div>
            </div>

            {/* Audio Chime Settings */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200">
              <div className="flex items-center gap-2">
                {soundEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-stone-600" />}
                <span className="text-xs font-medium text-stone-700">Lonceng Suara Notifikasi</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={()=>playAlertChime()}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-stone-200 text-stone-800 hover:bg-stone-300 transition-colors cursor-pointer"
                >
                  Tes Suara
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    soundEnabled ? 'bg-primary text-white' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {soundEnabled ? 'Aktif' : 'Mati'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: UJI COBA (SIMULATION & STRESS TEST QUEUE) */}
        {inspectorTab === 'test' && (
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between pb-1 border-b border-stone-100">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-amber-600" />
                <span>Simulasi Notifikasi (Test Alert)</span>
              </span>
              {queueLength > 0 && (
                <span className="text-[10px] text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300 font-mono font-bold animate-pulse">
                  Antrean: {queueLength}
                </span>
              )}
            </div>

            {/* Quick Amount Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-stone-600 block font-semibold">Pilih Cepat Nominal Uji:</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[10000, 25000, 50000, 100000, 500000, 1000000].map((amt) => {
                  const isSelected = testAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTestAmount(amt)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-mono font-bold transition-all min-h-[36px] cursor-pointer ${
                        isSelected
                          ? 'bg-primary text-white shadow-2xs'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200 border border-stone-200'
                      }`}
                    >
                      {amt >= 1000000 ? `${amt / 1000000} Jt` : `${amt / 1000} Rb`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Message Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-stone-600 block font-semibold">Pilih Cepat Pesan Uji:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Semangat siarannya!',
                  'GG gameplay seru! 🔥',
                  'Dukungan target sasaran! 🎯',
                  'Kontennya keren banget! 🚀💎',
                ].map((msg) => (
                  <button
                    key={msg}
                    type="button"
                    onClick={() => setTestMessage(msg)}
                    className="text-[10px] px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-700 transition-colors cursor-pointer"
                  >
                    {msg}
                  </button>
                ))}
              </div>
            </div>

            {/* Detailed Inputs */}
            <div className="space-y-2 text-xs pt-1">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-stone-600 block mb-1 text-[11px]">Nama Donatur</label>
                  <input
                    type="text"
                    value={testDonor}
                    onChange={(e) => setTestDonor(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-900 focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-stone-600 block mb-1 text-[11px]">Nominal (Rp)</label>
                  <input
                    type="number"
                    value={testAmount}
                    onChange={(e) => setTestAmount(Number(e.target.value))}
                    className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-900 font-mono focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-stone-600 block mb-1 text-[11px]">Pesan Apresiasi</label>
                <input
                  type="text"
                  value={testMessage}
                  onChange={(e) => setTestMessage(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-900 focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() =>
                onTriggerTestAlert({
                  donorName: testDonor,
                  amount: Number(testAmount) || 25000,
                  message: testMessage,
                })
              }
              className="w-full bg-primary hover:bg-primary-hover text-white font-bold min-h-[44px] rounded-xl shadow-xs"
            >
              Picukan Alert Uji Coba ({formatCurrencyIDR(Number(testAmount) || 25000)})
            </Button>

            {/* Queue & Stress Testing Buttons */}
            <div className="space-y-1.5 pt-2 border-t border-stone-100">
              <span className="text-[11px] text-stone-600 block font-semibold">Pengujian Lanjutan Antrean:</span>
              <Button
                variant="outline"
                size="sm"
                onClick={onTriggerSequentialAlerts}
                className="w-full text-xs justify-center border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 min-h-[38px] rounded-xl"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                Uji 3 Notifikasi Berurutan (Antrean FIFO)
              </Button>

              {onTriggerRapidStressTest && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onTriggerRapidStressTest}
                  className="w-full text-xs justify-center border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 min-h-[38px] rounded-xl"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                  Uji 5 Alert Bertubi-tubi + Cek Deduplikasi
                </Button>
              )}

              {onTriggerLongEmojiAlert && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onTriggerLongEmojiAlert}
                  className="w-full text-xs justify-center border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 min-h-[38px] rounded-xl"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5 text-amber-700" />
                  Uji Pesan Panjang & Multi-byte Emoji
                </Button>
              )}

              {onTriggerDuplicateAlert && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onTriggerDuplicateAlert}
                  className="w-full text-xs justify-center border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-900 min-h-[38px] rounded-xl"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                  Uji Event Duplikat (Cek Deduplikasi)
                </Button>
              )}

              {onClearQueue && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onClearQueue}
                  className="w-full text-xs justify-center border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-700 min-h-[38px] rounded-xl"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5 text-stone-600" />
                  Bersihkan Antrean Notifikasi
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. INSPECTOR FOR STREAM DONATION GOAL
  if (selectedWidget.type === 'DONATION_GOAL') {
    const goalConfig = selectedWidget.config;
    const isEnabled = goalConfig.enabled;
    const { percentage } = calculateProgressPercentage(
      goalConfig.currentAmount,
      goalConfig.targetAmount
    );

    return (
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-4 text-stone-900 shadow-xs">
        {/* Header & Quick Active Toggle */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
              <Target className="w-3.5 h-3.5 text-amber-700" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 leading-tight">Target Donasi (Goal)</h3>
              <span className="text-[10px] text-stone-600">Bilah Capaian Siaran</span>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            onClick={() => onUpdateGoalConfig({ enabled: !isEnabled })}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              isEnabled
                ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                : 'bg-stone-100 border-stone-200 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isEnabled ? 'bg-amber-600 animate-pulse' : 'bg-stone-400'
              }`}
            />
            <span>{isEnabled ? 'Tampil di OBS' : 'Disembunyikan'}</span>
          </button>
        </div>

        {/* Sub-Tabs for Goal Inspector */}
        <div className="flex border border-stone-200 bg-stone-100/90 rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setInspectorTab('basic')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'basic'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Dasar</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('style')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'style'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Tampilan</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('test')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'test'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Simulasi</span>
          </button>
        </div>

        {/* SUB-TAB 1: DASAR (BASIC: ANCHOR, LABEL, TARGET) */}
        {inspectorTab === 'basic' && (
          <div className="space-y-4 pt-1">
            {/* 9-Point Screen Anchor Positioning */}
            <ScreenAnchorSelector
              activePosition={goalConfig.position || 'BOTTOM_CENTER'}
              accentColor={goalConfig.primaryColor || '#4338CA'}
              onSelectPosition={(pos) => {
                onUpdateGoalConfig({ position: pos });
                if (onResetWidgetOffset) {
                  onResetWidgetOffset(selectedWidget.id);
                }
              }}
            />

            {/* Goal Title Input */}
            <div className="space-y-1.5 text-xs">
              <label className="block font-bold uppercase tracking-wider text-stone-600">
                Judul Sasaran Siaran
              </label>
              <input
                type="text"
                value={goalConfig.label}
                onChange={(e) => onUpdateGoalConfig({ label: e.target.value })}
                placeholder="Contoh: Upgrade Mikrofon Siaran"
                className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* Target Amount & Quick Presets */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <label className="font-bold uppercase tracking-wider text-stone-600">
                  Sasaran Target Nominal
                </label>
                <span className="font-mono text-amber-700 font-bold">
                  {formatCurrencyIDR(goalConfig.targetAmount)}
                </span>
              </div>
              <input
                type="number"
                step="100000"
                value={goalConfig.targetAmount}
                onChange={(e) => onUpdateGoalConfig({ targetAmount: Number(e.target.value) })}
                className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 font-mono focus:border-amber-500 focus:outline-none"
              />

              {/* Quick Target Chips */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] text-stone-600 block font-semibold">Pilih Cepat Sasaran:</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1000000, 2500000, 5000000, 10000000, 20000000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onUpdateGoalConfig({ targetAmount: amt })}
                      className={`py-1 text-[11px] font-mono rounded-lg transition-all min-h-[36px] cursor-pointer ${
                        goalConfig.targetAmount === amt
                          ? 'bg-streamer text-white font-bold shadow-2xs'
                          : 'bg-stone-100 hover:bg-stone-200 text-stone-700 border border-stone-200'
                      }`}
                    >
                      {amt / 1000000} Jt
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: TAMPILAN (STYLE: VARIANTS & COLOR) */}
        {inspectorTab === 'style' && (
          <div className="space-y-4 pt-1">
            {/* Widget Scale / Size Control */}
            <WidgetScaleControl
              currentScale={goalConfig.scale}
              currentSize={goalConfig.size}
              accentColor={goalConfig.primaryColor || '#89501B'}
              onUpdateScale={(scale, size) => onUpdateGoalConfig({ scale, size })}
            />

            {/* Goal Variant Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600">
                Pilihan Gaya Tampilan Target
              </label>
              <div className="grid grid-cols-1 gap-2">
                {GOAL_PRESETS.map((preset) => {
                  const currentVariant = goalConfig.variant || 'modern';
                  const isSelected = currentVariant === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateGoalConfig({ variant: preset.id as 'modern' | 'card' | 'compact' })
                      }
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50/50 text-stone-900 shadow-2xs ring-1 ring-amber-400'
                          : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                      }`}
                    >
                      <strong className="block text-xs font-bold text-stone-900 mb-0.5 flex items-center gap-1.5">
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-amber-700" />}
                        <span>{preset.name}</span>
                      </strong>
                      <span className="text-[11px] text-stone-600 line-clamp-1 leading-normal">
                        {preset.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Palette */}
            <div className="space-y-2 text-xs p-3 bg-stone-50 rounded-xl border border-stone-200">
              <label className="block font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-amber-700" />
                <span>Warna Bilah Progres Sasaran</span>
              </label>
              <div className="flex flex-wrap gap-2.5 items-center">
                {COLOR_PALETTES.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => onUpdateGoalConfig({ primaryColor: color.value })}
                    title={color.name}
                    aria-label={`Pilih warna ${color.name}`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      goalConfig.primaryColor === color.value
                        ? 'scale-125 border-white ring-2 ring-amber-600 shadow-xs'
                        : 'border-transparent hover:scale-110'
                    }`}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
                <input
                  type="color"
                  value={goalConfig.primaryColor}
                  onChange={(e) => onUpdateGoalConfig({ primaryColor: e.target.value })}
                  className="w-7 h-7 p-0 border border-stone-300 rounded-full cursor-pointer bg-transparent"
                  title="Pilih warna kustom hex"
                  aria-label="Pilih warna kustom hex"
                />
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 3: SIMULASI (SIMULATION: PROGRESS & SCENARIOS) */}
        {inspectorTab === 'test' && (
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between pb-1 border-b border-stone-100">
              <label className="font-bold uppercase tracking-wider text-stone-700 text-xs flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-700" />
                <span>Simulasi Progres Donasi</span>
              </label>
              <span className="font-mono text-xs font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                {percentage}% Capaian
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="text-[11px] text-stone-600 block">Terkumpul Saat Ini (Nominal Manual):</span>
              <input
                type="number"
                step="50000"
                value={goalConfig.currentAmount}
                onChange={(e) => onUpdateGoalConfig({ currentAmount: Number(e.target.value) })}
                className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>

            {/* Quick Increments */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-stone-600 block font-semibold">Tambah Nominal Cepat:</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[50000, 100000, 250000, 500000].map((increment) => (
                  <button
                    key={increment}
                    type="button"
                    onClick={() =>
                      onUpdateGoalConfig({
                        currentAmount: Math.min(
                          goalConfig.targetAmount,
                          goalConfig.currentAmount + increment
                        ),
                      })
                    }
                    className="py-1.5 px-1.5 text-[11px] rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-semibold min-h-[36px] cursor-pointer"
                  >
                    +{increment >= 1000000 ? `${increment / 1000000} Jt` : `${increment / 1000} Rb`}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Scenario Controls */}
            <div className="flex gap-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => onUpdateGoalConfig({ currentAmount: goalConfig.targetAmount })}
                className="flex-1 py-2 text-xs rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold flex items-center justify-center gap-1.5 transition-colors min-h-[38px] cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-emerald-700" />
                <span>Set 100% (Selebrasi)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateGoalConfig({
                    currentAmount: Math.round(goalConfig.targetAmount / 2),
                  })
                }
                className="px-3 py-2 text-xs rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold transition-colors min-h-[38px] cursor-pointer"
              >
                Set 50%
              </button>
              <button
                type="button"
                onClick={() => onUpdateGoalConfig({ currentAmount: 0 })}
                title="Reset progress ke nol"
                aria-label="Reset progress ke nol"
                className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. INSPECTOR FOR CAMPAIGN QRIS CARD (Cengkring In-Stream)
  if (selectedWidget.type === 'CAMPAIGN_QRIS') {
    const qrisConfig = selectedWidget.config;
    const isEnabled = qrisConfig.enabled;
    const percentage = Math.min(100, Math.round((qrisConfig.currentAmount / qrisConfig.targetAmount) * 100));

    return (
      <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-4 text-stone-900 shadow-xs">
        {/* Header & Quick Active Toggle */}
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-stone-900 leading-tight">Campaign QRIS Card</h3>
              <span className="text-[10px] text-stone-600">Promosi Kemanusiaan Cengkring</span>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            onClick={() => onUpdateQrisConfig && onUpdateQrisConfig({ enabled: !isEnabled })}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              isEnabled
                ? 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                : 'bg-stone-100 border-stone-200 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isEnabled ? 'bg-rose-600 animate-pulse' : 'bg-stone-400'
              }`}
            />
            <span>{isEnabled ? 'Tampil di OBS' : 'Disembunyikan'}</span>
          </button>
        </div>

        {/* Structured Sub-Tabs */}
        <div className="flex border border-stone-200 bg-stone-100/90 rounded-xl p-1 gap-1">
          <button
            type="button"
            onClick={() => setInspectorTab('basic')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'basic'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Konten</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('style')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'style'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Posisi</span>
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('test')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer ${
              inspectorTab === 'test'
                ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Simulasi</span>
          </button>
        </div>

        {/* TAB 1: KONTEN */}
        {inspectorTab === 'basic' && (
          <div className="space-y-3.5 pt-1 text-xs">
            <div className="space-y-1">
              <label className="text-stone-600 font-semibold block">Judul Program Kemanusiaan</label>
              <input
                type="text"
                value={qrisConfig.campaignTitle}
                onChange={(e) => onUpdateQrisConfig && onUpdateQrisConfig({ campaignTitle: e.target.value })}
                className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 font-medium focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-stone-600 font-semibold block">Kategori Program</label>
                <input
                  type="text"
                  value={qrisConfig.category}
                  onChange={(e) => onUpdateQrisConfig && onUpdateQrisConfig({ category: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 font-medium focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-stone-600 font-semibold block">Penerima Manfaat</label>
                <input
                  type="text"
                  value={qrisConfig.beneficiary}
                  onChange={(e) => onUpdateQrisConfig && onUpdateQrisConfig({ beneficiary: e.target.value })}
                  className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 font-medium focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/80 space-y-1">
              <span className="font-bold text-amber-900 block text-[11px]">Pemberitahuan Lisensi Demo:</span>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Widget ini menyertakan label resmi <strong>QRIS DEMO: BUKAN PEMBAYARAN NYATA</strong> dengan QR inert dummy string sesuai standar keamanan finansial.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: POSISI & WARNA */}
        {inspectorTab === 'style' && (
          <div className="space-y-4 pt-1">
            {/* Widget Scale / Size Control */}
            <WidgetScaleControl
              currentScale={qrisConfig.scale}
              currentSize={qrisConfig.size}
              accentColor={qrisConfig.primaryColor || '#914452'}
              onUpdateScale={(scale, size) => onUpdateQrisConfig && onUpdateQrisConfig({ scale, size })}
            />

            <ScreenAnchorSelector
              activePosition={qrisConfig.position || 'BOTTOM_LEFT'}
              accentColor={qrisConfig.primaryColor || '#914452'}
              onSelectPosition={(pos) => {
                if (onUpdateQrisConfig) {
                  onUpdateQrisConfig({ position: pos });
                }
                if (onResetWidgetOffset) {
                  onResetWidgetOffset(selectedWidget.id);
                }
              }}
            />

            <div className="space-y-2 text-xs p-3 bg-stone-50 rounded-xl border border-stone-200">
              <label className="block font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-rose-600" />
                <span>Warna Garis Aksen Widget</span>
              </label>
              <div className="flex flex-wrap gap-2.5 items-center">
                {COLOR_PALETTES.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => onUpdateQrisConfig && onUpdateQrisConfig({ primaryColor: color.value })}
                    title={color.name}
                    aria-label={`Pilih warna ${color.name}`}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      qrisConfig.primaryColor === color.value
                        ? 'scale-125 border-white ring-2 ring-rose-600 shadow-xs'
                        : 'border-transparent hover:scale-110'
                    }`}
                    style={{ backgroundColor: color.value }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SIMULASI NOMINAL */}
        {inspectorTab === 'test' && (
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between pb-1 border-b border-stone-100">
              <label className="font-bold uppercase tracking-wider text-stone-700 text-xs flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-rose-600" />
                <span>Simulasi Progres Kampanye</span>
              </label>
              <span className="font-mono text-xs font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                {percentage}% Capaian
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="text-[11px] text-stone-600 block">Terkumpul Saat Ini (Nominal Manual):</span>
              <input
                type="number"
                step="50000"
                value={qrisConfig.currentAmount}
                onChange={(e) => onUpdateQrisConfig && onUpdateQrisConfig({ currentAmount: Number(e.target.value) })}
                className="w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-stone-900 font-mono focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] text-stone-600 block font-semibold">Tambah Donasi Cepat:</span>
              <div className="grid grid-cols-4 gap-1.5">
                {[50000, 100000, 250000, 500000].map((increment) => (
                  <button
                    key={increment}
                    type="button"
                    onClick={() =>
                      onUpdateQrisConfig &&
                      onUpdateQrisConfig({
                        currentAmount: Math.min(
                          qrisConfig.targetAmount,
                          qrisConfig.currentAmount + increment
                        ),
                      })
                    }
                    className="py-1.5 px-1.5 text-[11px] rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-semibold min-h-[36px] cursor-pointer"
                  >
                    +{increment >= 1000000 ? `${increment / 1000000} Jt` : `${increment / 1000} Rb`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
