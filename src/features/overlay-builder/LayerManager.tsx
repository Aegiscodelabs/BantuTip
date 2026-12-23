'use client';

import * as React from 'react';
import { OverlayConfig, WidgetType } from '@/lib/integrations/contracts';
import {
  Eye,
  EyeOff,
  Layers,
  Trash2,
  Plus,
  Sparkles,
  Target,
  RotateCcw,
  BookOpen,
  LayoutGrid,
  Heart,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface LeftPaneProps {
  config: OverlayConfig;
  selectedWidgetId: string | null;
  browserSourceUrl?: string;
  onSelectWidget: (widgetId: string) => void;
  onToggleVisibility: (widgetId: string) => void;
  onRemoveWidget: (widgetId: string) => void;
  onAddWidget: (type: WidgetType) => void;
  onResetPositions: () => void;
}

export function LayerManager({
  config,
  selectedWidgetId,
  onSelectWidget,
  onToggleVisibility,
  onRemoveWidget,
  onAddWidget,
  onResetPositions,
}: LeftPaneProps) {
  const [activeTab, setActiveTab] = React.useState<'library' | 'layers' | 'guide'>('library');

  const hasAlert = config.widgets.some((w) => w.type === 'DONATION_ALERT');
  const hasGoal = config.widgets.some((w) => w.type === 'DONATION_GOAL');
  const hasQris = config.widgets.some((w) => w.type === 'CAMPAIGN_QRIS');

  const alertWidget = config.widgets.find((w) => w.type === 'DONATION_ALERT');
  const goalWidget = config.widgets.find((w) => w.type === 'DONATION_GOAL');
  const qrisWidget = config.widgets.find((w) => w.type === 'CAMPAIGN_QRIS');

  return (
    <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-4 text-stone-900 shadow-xs">
      {/* Segmented Tab Switcher */}
      <div className="flex border border-stone-200 bg-stone-100/90 rounded-xl p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 select-none cursor-pointer ${
            activeTab === 'library'
              ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Pustaka</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('layers')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 select-none cursor-pointer ${
            activeTab === 'layers'
              ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Lapisan ({config.widgets.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('guide')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 select-none cursor-pointer ${
            activeTab === 'guide'
              ? 'bg-white text-stone-900 shadow-2xs border border-stone-200/80'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Panduan</span>
        </button>
      </div>

      {/* TAB 1: PUSTAKA WIDGET (LIBRARY) */}
      {activeTab === 'library' && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
              Pilihan Komponen Widget
            </span>
            <span className="text-[11px] font-mono text-stone-600 bg-stone-100 px-2 py-0.5 rounded">
              {config.widgets.length}/3 Aktif
            </span>
          </div>

          {/* 1. Donation Alert Card */}
          <div
            onClick={() => alertWidget && onSelectWidget(alertWidget.id)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 select-none ${
              hasAlert
                ? 'bg-stone-50/80 border-stone-200 hover:border-primary/50'
                : 'bg-stone-50/40 border-dashed border-stone-300 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-primary border border-amber-200 flex items-center justify-center shadow-2xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-900">Donation Alert</h4>
                  <p className="text-[11px] text-stone-600">Pop-up notifikasi donatur live</p>
                </div>
              </div>

              {hasAlert ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Aktif
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddWidget('DONATION_ALERT');
                  }}
                  className="h-7 text-xs px-2.5 border-primary text-primary hover:bg-primary-subtle"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Tambah
                </Button>
              )}
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Memunculkan animasi donasi interaktif, nama donatur, nominal rupiah, dan pesan dukungan pemirsa di layar siaran.
            </p>
          </div>

          {/* 2. Stream Donation Meter Card */}
          <div
            onClick={() => goalWidget && onSelectWidget(goalWidget.id)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 select-none ${
              hasGoal
                ? 'bg-stone-50/80 border-stone-200 hover:border-streamer/50'
                : 'bg-stone-50/40 border-dashed border-stone-300 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-streamer border border-amber-200 flex items-center justify-center shadow-2xs">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-900">Stream Donation Meter</h4>
                  <p className="text-[11px] text-stone-600">Bilah target capaian siaran</p>
                </div>
              </div>

              {hasGoal ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Aktif
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddWidget('DONATION_GOAL');
                  }}
                  className="h-7 text-xs px-2.5 border-streamer text-streamer hover:bg-streamer-subtle"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Tambah
                </Button>
              )}
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Bilah target dinamis untuk menyemangati komunitas mencapai milestone bersama, seperti peningkatan mikrofon atau siaran khusus.
            </p>
          </div>

          {/* 3. Campaign QRIS Card (Cengkring) */}
          <div
            onClick={() => qrisWidget && onSelectWidget(qrisWidget.id)}
            className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 select-none ${
              hasQris
                ? 'bg-stone-50/80 border-stone-200 hover:border-charity/50'
                : 'bg-stone-50/40 border-dashed border-stone-300 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-charity border border-rose-200 flex items-center justify-center shadow-2xs">
                  <Heart className="w-4 h-4 fill-charity text-charity" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-900">Campaign QRIS Card</h4>
                  <p className="text-[11px] text-stone-600">Promosi aksi sosial Cengkring</p>
                </div>
              </div>

              {hasQris ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                  Aktif
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddWidget('CAMPAIGN_QRIS');
                  }}
                  className="h-7 text-xs px-2.5 border-charity text-charity hover:bg-charity-subtle"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Tambah
                </Button>
              )}
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Menampilkan QR informasi dan capaian aksi sosial kemanusiaan Cengkring saat live streaming dengan lencana non-transaksi resmi.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: LAPISAN WIDGET (LAYERS) */}
      {activeTab === 'layers' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
              Daftar Objek Aktif
            </span>
            <button
              type="button"
              onClick={onResetPositions}
              className="text-[11px] text-stone-600 hover:text-stone-900 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Posisi</span>
            </button>
          </div>

          {config.widgets.length === 0 ? (
            <div className="p-6 text-center text-xs text-stone-600 border border-dashed border-stone-200 rounded-xl space-y-1">
              <p>Belum ada komponen di kanvas.</p>
              <p className="text-[11px] text-stone-600">Pilih tab Pustaka untuk menambahkan komponen.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {config.widgets.map((widget) => {
                const isSelected = selectedWidgetId === widget.id;
                const isEnabled = widget.config.enabled;
                const widgetName =
                  widget.type === 'DONATION_ALERT'
                    ? 'Donation Alert'
                    : widget.type === 'DONATION_GOAL'
                    ? 'Stream Donation Meter'
                    : 'Campaign QRIS Card';

                return (
                  <div
                    key={widget.id}
                    onClick={() => onSelectWidget(widget.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-amber-50/70 border-primary text-stone-900 shadow-2xs'
                        : 'bg-stone-50/60 border-stone-200 hover:bg-stone-50 text-stone-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="cursor-grab text-stone-600 hover:text-stone-600">⋮⋮</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{widgetName}</p>
                        <p className="text-[10px] text-stone-600 font-mono">
                          Posisi: {widget.config.position}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleVisibility(widget.id);
                        }}
                        title={isEnabled ? 'Sembunyikan dari layar siaran' : 'Tampilkan di layar siaran'}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          isEnabled
                            ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                            : 'text-stone-600 bg-stone-100 border-stone-200 hover:text-stone-600'
                        }`}
                      >
                        {isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveWidget(widget.id);
                        }}
                        title="Hapus komponen dari kanvas"
                        className="p-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PANDUAN OBS (GUIDE) */}
      {activeTab === 'guide' && (
        <div className="space-y-3.5 text-xs text-stone-700">
          <div className="pb-2 border-b border-stone-100">
            <span className="font-bold text-stone-900 block">Cara Pasang di OBS Studio:</span>
            <span className="text-[11px] text-stone-600">Cukup 3 langkah praktis tanpa plugin</span>
          </div>

          <div className="space-y-2.5 leading-relaxed">
            <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
              <span className="font-bold text-stone-900 block text-[11px]">1. Salin URL Browser Source</span>
              <p className="text-[11px] text-stone-600">
                Gunakan tombol &quot;Salin URL&quot; di bilah atas untuk menyalin tautan transparan beserta snapshot konfigurasi aktif Anda.
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
              <span className="font-bold text-stone-900 block text-[11px]">2. Tambahkan Sumber di OBS</span>
              <p className="text-[11px] text-stone-600">
                Buka OBS Studio, klik tanda <strong className="text-stone-900">+</strong> pada panel Sources, pilih <strong className="text-stone-900">Browser</strong>, lalu tempelkan URL.
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1">
              <span className="font-bold text-stone-900 block text-[11px]">3. Atur Resolusi 1920x1080</span>
              <p className="text-[11px] text-stone-600">
                Ubah Width menjadi <strong className="text-stone-900">1920</strong> dan Height menjadi <strong className="text-stone-900">1080</strong>. Latar otomatis transparan menyatu dengan siaran.
              </p>
            </div>

            <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <span className="font-bold text-amber-950 block text-[11px]">4. Uji Notifikasi Langsung di OBS</span>
              <p className="text-[11px] text-amber-900/80">
                Alert selamat datang otomatis muncul 1,2 detik setelah Browser Source ditambahkan. Klik kanan sumber &gt; <strong>Interact (Interaksi)</strong> &gt; tekan tombol <strong>[T]</strong> untuk memicu alert baru kapan saja!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
