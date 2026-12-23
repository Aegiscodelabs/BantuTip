'use client';

import { defaultChoices } from './widgetOptions';
import { useState } from 'react';
import { Crosshair, Palette, Play } from 'lucide-react';
import {
  ALERT_PRESETS,
  GOAL_PRESETS,
} from '@/features/overlay-builder/presets';
import {
  widgetNames,
  type StudioLayout,
  type Widget,
} from '@/lib/integrations/sprint2';

const anchors = [
  ['↖', 'Kiri atas', 0, 0],
  ['↑', 'Tengah atas', 0.5, 0],
  ['↗', 'Kanan atas', 1, 0],
  ['←', 'Kiri tengah', 0, 0.5],
  ['·', 'Tengah', 0.5, 0.5],
  ['→', 'Kanan tengah', 1, 0.5],
  ['↙', 'Kiri bawah', 0, 1],
  ['↓', 'Tengah bawah', 0.5, 1],
  ['↘', 'Kanan bawah', 1, 1],
] as const;
const tabs = [
  ['position', 'Posisi', Crosshair],
  ['style', 'Tampilan', Palette],
  ['test', 'Simulasi', Play],
] as const;

export const limit = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function StudioInspector({
  widget,
  moderation = false,
  layout,
  update,
  updateLayout,
  testName,
  testMessage,
  setTestName,
  setTestMessage,
  simulate,
  test,
}: {
  widget: Widget;
  moderation?: boolean;
  layout: StudioLayout;
  update: (patch: Partial<Widget>) => void;
  updateLayout: (patch: Partial<StudioLayout>) => void;
  testName: string;
  testMessage: string;
  setTestName: (value: string) => void;
  setTestMessage: (value: string) => void;
  simulate: () => void;
  test: () => void;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('style');
  const presets: ReadonlyArray<{
    id: string;
    name: string;
    accentDefault?: string;
  }> =
    widget.id === 'alert'
      ? ALERT_PRESETS.map((item) =>
          item.id === 'preset-warm'
            ? { ...item, name: 'Cengki', accentDefault: '#ffd05a' }
            : item,
        )
      : widget.id === 'goal'
        ? GOAL_PRESETS
        : [];
  const preset =
    widget.preset ?? (widget.id === 'alert' ? 'preset-warm' : 'modern');
  return (
    <section
      className="s2-obs-panel s2-obs-inspector s2-stack"
      aria-label="Pengaturan widget"
    >
      <div className="s2-obs-section-title">
        <div>
          <small>Inspector</small>
          <h2>{widgetNames[widget.id]}</h2>
        </div>
        <button
          type="button"
          className="s2-button s2-obs-visibility"
          aria-pressed={widget.visible}
          onClick={() => update({ visible: !widget.visible })}
        >
          {widget.visible ? 'Tampil' : 'Tersembunyi'}
        </button>
      </div>
      {!moderation && (
        <div className="s2-obs-segment" aria-label="Grup pengaturan">
          {tabs.map(([id, title, Icon]) => (
            <button
              type="button"
              className="s2-button"
              aria-pressed={tab === id}
              key={id}
              onClick={() => setTab(id)}
            >
              <Icon size={15} aria-hidden="true" />
              {title}
            </button>
          ))}
        </div>
      )}
      {!moderation && (
        <button
          className="s2-button"
          aria-pressed={!!widget.locked}
          onClick={() => update({ locked: !widget.locked })}
        >
          {widget.locked ? 'Buka kunci posisi' : 'Kunci posisi'}
        </button>
      )}
      {widget.id === 'timer' && (
        <small>Atur tarif dan jalankan timer di Konsol Subathon.</small>
      )}
      {widget.id === 'media' && (
        <>
          <label className="s2-check">
            <input
              type="checkbox"
              checked={layout.mediaEnabled}
              onChange={(event) =>
                updateLayout({ mediaEnabled: event.target.checked })
              }
            />
            Terima kiriman Media Share
          </label>
          <label>
            Durasi tayang
            <select
              value={layout.mediaSeconds ?? 20}
              onChange={(e) =>
                updateLayout({ mediaSeconds: Number(e.target.value) })
              }
            >
              {[10, 20, 30, 45].map((n) => (
                <option key={n} value={n}>
                  {n} detik
                </option>
              ))}
            </select>
          </label>
          <label>
            Volume media · {layout.mediaVolume ?? 70}%
            <input
              type="range"
              value={layout.mediaVolume ?? 70}
              onChange={(e) =>
                updateLayout({ mediaVolume: Number(e.target.value) })
              }
            />
          </label>
        </>
      )}
      {widget.id === 'alert' && (
        <label>
          Volume denting · {layout.alertVolume ?? 100}%
          <input
            type="range"
            value={layout.alertVolume ?? 100}
            onChange={(e) =>
              updateLayout({ alertVolume: Number(e.target.value) })
            }
          />
        </label>
      )}
      {widget.id === 'leaderboard' && (
        <label>
          Periode peringkat
          <select
            value={layout.period ?? 'all'}
            onChange={(e) =>
              updateLayout({
                period:
                  e.target.value === 'month'
                    ? 'month'
                    : e.target.value === 'session'
                      ? 'session'
                      : 'all',
              })
            }
          >
            <option value="all">Semua waktu</option>
            <option value="month">Bulan ini</option>
            <option value="session">Sesi Subathon</option>
          </select>
        </label>
      )}
      {widget.id === 'leaderboard' && (
        <label>
          <input
            type="checkbox"
            checked={!layout.hideAmount}
            onChange={() => updateLayout({ hideAmount: !layout.hideAmount })}
          />{' '}
          Tampilkan nominal
        </label>
      )}
      {tab === 'position' && (
        <>
          <label>
            Judul
            <input
              maxLength={48}
              value={widget.title}
              onChange={(event) => update({ title: event.target.value })}
            />
          </label>
          <fieldset disabled={widget.locked} className="s2-stack">
            <legend>Jangkar kanvas</legend>
            <div className="s2-obs-anchors">
              {anchors.map(([symbol, name, x, y]) => {
                const position = {
                  x: Math.round(24 + x * Math.max(0, 1872 - widget.width)),
                  y: Math.round(24 + y * Math.max(0, 1032 - widget.height)),
                };
                return (
                  <button
                    className="s2-button"
                    type="button"
                    key={name}
                    aria-label={name}
                    title={name}
                    aria-pressed={
                      widget.x === position.x && widget.y === position.y
                    }
                    onClick={() => update(position)}
                  >
                    {symbol}
                  </button>
                );
              })}
            </div>
          </fieldset>
          {widget.id === 'goal' && (
            <>
              <label>
                Target (Rp)
                <input
                  type="number"
                  min={1}
                  max={1_000_000_000}
                  value={layout.target}
                  onChange={(event) =>
                    updateLayout({
                      target: limit(
                        Number(event.target.value),
                        1,
                        1_000_000_000,
                      ),
                    })
                  }
                />
              </label>
              <div className="s2-obs-quick">
                {[1, 2, 5, 10].map((value) => (
                  <button
                    type="button"
                    className="s2-button"
                    key={value}
                    aria-pressed={layout.target === value * 1_000_000}
                    onClick={() => updateLayout({ target: value * 1_000_000 })}
                  >
                    {value} jt
                  </button>
                ))}
              </div>
            </>
          )}
          {!widget.locked && (
            <details>
              <summary>Posisi dan ukuran dalam piksel</summary>
              {(widget.id === 'qr' || widget.id === 'media') && (
                <small>
                  Tinggi otomatis mengikuti lebar agar proporsi tetap terjaga.
                </small>
              )}
              <div className="s2-options s2-options-two">
                {(
                  [
                    ['x', 'Posisi X'],
                    ['y', 'Posisi Y'],
                    ['width', 'Lebar'],
                    ['height', 'Tinggi'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      readOnly={
                        key === 'height' &&
                        (widget.id === 'media' || widget.id === 'qr')
                      }
                      value={widget[key]}
                      onChange={(event) =>
                        update({ [key]: Number(event.target.value) })
                      }
                    />
                  </label>
                ))}
              </div>
            </details>
          )}
        </>
      )}
      {!moderation && tab === 'style' && (
        <>
          {widget.id === 'qr' && (
            <label>
              Ajakan pindai
              <input
                placeholder="Pindai untuk buka profil"
                value={widget.caption ?? ''}
                maxLength={26}
                onChange={(e) => update({ caption: e.target.value })}
              />
            </label>
          )}
          {widget.id === 'ticker' && (
            <label>
              Waktu lintasan · {widget.speed ?? 13} detik
              <input
                type="range"
                min={8}
                max={35}
                value={widget.speed ?? 13}
                onChange={(e) => update({ speed: Number(e.target.value) })}
              />
            </label>
          )}
          {widget.id === 'boss' && (
            <label>
              HP awal
              <select
                value={widget.hitPoints ?? 1000}
                onChange={(e) => update({ hitPoints: Number(e.target.value) })}
              >
                {[500, 1000, 2500, 5000, 10000].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          {widget.id === 'poll' && (
            <>
              {['A', 'B'].map((v, i) => (
                <label key={v}>
                  Pilihan {v}
                  <input
                    value={widget.title.split('/')[i] ?? ''}
                    maxLength={18}
                    onChange={(e) => {
                      const t = widget.title.split('/');
                      t[i] = e.target.value.replaceAll('/', '');
                      update({ title: t.join('/') });
                    }}
                  />
                </label>
              ))}
              <small>Awali pesan dukungan dengan A atau B untuk memilih.</small>
            </>
          )}
          {widget.id === 'wheel' && (
            <details>
              <summary>Delapan tantangan</summary>
              {defaultChoices.map((v, i) => (
                <label key={v}>
                  Bidang {i + 1}
                  <input
                    maxLength={9}
                    placeholder={v}
                    value={widget.choices?.[i] ?? v}
                    onChange={(e) => {
                      const choices = [...(widget.choices ?? defaultChoices)];
                      choices[i] = e.target.value;
                      update({ choices });
                    }}
                  />
                </label>
              ))}
            </details>
          )}
          {presets.length > 0 && (
            <fieldset className="s2-stack">
              <legend>Tema widget</legend>
              <div className="s2-obs-presets">
                {presets.map((item) => (
                  <button
                    type="button"
                    className="s2-button"
                    key={item.id}
                    aria-pressed={preset === item.id}
                    onClick={() =>
                      update({
                        preset: item.id,
                        color: item.accentDefault ?? widget.color,
                      })
                    }
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {widget.id === 'alert' && (
            <label>
              Animasi masuk
              <select
                value={widget.effect ?? 'scale'}
                onChange={(event) => {
                  const effect = event.target.value;
                  update({
                    effect:
                      effect === 'slide' || effect === 'fade'
                        ? effect
                        : 'scale',
                  });
                }}
              >
                <option value="scale">Membal</option>
                <option value="slide">Geser naik</option>
                <option value="fade">Fade</option>
              </select>
            </label>
          )}
          <label>
            Font
            <select
              value={widget.font}
              onChange={(event) =>
                update({
                  font: event.target.value === 'system' ? 'system' : 'brand',
                })
              }
            >
              <option value="brand">Nunito</option>
              <option value="system">Sistem</option>
            </select>
          </label>
          <fieldset className="s2-stack">
            <legend>Palet aksen</legend>
            <div className="s2-obs-colors">
              {[
                { name: 'Madu', value: '#ffd05a' },
                { name: 'Bronze', value: '#efddc7' },
                { name: 'Vanila', value: '#ffedbb' },
                { name: 'Oat', value: '#fcf8ef' },
                { name: 'Burgundy lembut', value: '#f3dde0' },
              ].map(({ name, value }) => (
                <button
                  className="s2-obs-swatch"
                  type="button"
                  key={value}
                  aria-label={name}
                  title={name}
                  aria-pressed={
                    widget.color.toLowerCase() === value.toLowerCase()
                  }
                  style={{ backgroundColor: value }}
                  onClick={() => update({ color: value })}
                />
              ))}
            </div>
            <label>
              Warna sendiri
              <input
                type="color"
                value={widget.color}
                onChange={(event) => update({ color: event.target.value })}
              />
            </label>
          </fieldset>
        </>
      )}
      {tab === 'test' && widget.id !== 'alert' && (
        <>
          <p>
            Contoh ini hanya tampil di kanvas selama enam detik. Layout dan
            saldo tetap sama.
          </p>
          <button className="s2-button s2-primary" onClick={simulate}>
            Coba {widgetNames[widget.id]}
          </button>
        </>
      )}
      {tab === 'test' && widget.id === 'alert' && (
        <>
          <label>
            Nama contoh
            <input
              maxLength={48}
              value={testName}
              onChange={(event) => setTestName(event.target.value)}
            />
          </label>
          <label>
            Pesan contoh
            <textarea
              maxLength={160}
              value={testMessage}
              onChange={(event) => setTestMessage(event.target.value)}
            />
          </label>
          <label>
            Durasi alert (detik)
            <input
              type="number"
              min={2}
              max={15}
              value={layout.alertSeconds}
              onChange={(event) =>
                updateLayout({
                  alertSeconds: limit(Number(event.target.value), 2, 15),
                })
              }
            />
          </label>
          <button type="button" className="s2-button s2-primary" onClick={test}>
            Putar alert uji di kanvas
          </button>
          <small>Uji alert hanya diputar di kanvas Studio.</small>
        </>
      )}
    </section>
  );
}
