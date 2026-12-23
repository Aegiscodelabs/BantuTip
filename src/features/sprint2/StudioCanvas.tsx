'use client';
import { ClipPlayer } from './ClipPlayer';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { blankActivity } from '@/lib/integrations/sprint2';
import { widgetSize } from '@/lib/integrations/widgetSize';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bell, QrCode, Target, Trophy } from 'lucide-react';
import {
  mediaDuration,
  type AlertItem,
  type MediaItem,
  type Profile,
  type Rank,
  type StudioLayout,
  type Widget,
  type WidgetId,
} from '@/lib/integrations/sprint2';
import { originUrl, QrImage, rupiah } from './ui';
import { Ranking } from './Support';

import { defaultChoices } from './widgetOptions';
export function useClock() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 200);
    return () => clearInterval(timer);
  }, []);
  return now;
}

type Props = {
  layout: StudioLayout;
  total: number;
  profile: Profile;
  recent?: Pick<Rank, 'name' | 'amount'>[];
  ranks: Rank[];
  alert?: AlertItem;
  media?: MediaItem;
  sampleAudio?: boolean;
  selected?: WidgetId;
  gesture?: { current: 'start' | 'moving' | null };
  edit?: (id: WidgetId, patch: Partial<Widget>) => void;
  select?: (id: WidgetId) => void;
  now: number;
  clean?: boolean;
  output?: boolean;
  testing?: boolean;
  alertDuration?: number;
  background?: 'checker' | 'dark' | 'room' | 'game' | 'light';
  safeArea?: boolean;
};

function AlertOverlay({
  widget,
  alert,
  duration,
  testing,
  preview,
}: {
  widget: Widget;
  alert?: AlertItem;
  duration: number;
  testing?: boolean;
  preview: boolean;
}) {
  const reduced = useReducedMotion();
  const effect = widget.effect ?? 'scale';
  const start =
    effect === 'slide'
      ? { opacity: 0, y: 52 }
      : effect === 'fade'
        ? { opacity: 0 }
        : { opacity: 0, scale: 0.78, y: 16 };
  const skin = widget.preset ?? 'preset-warm';
  const rgb = [1, 3, 5]
    .map((i) => parseInt(widget.color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const dark = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 < 0.18;
  const ink = skin === 'preset-warm' ? (dark ? 'white' : '#211c15') : undefined;
  return (
    <>
      <AnimatePresence>
        {alert && (
          <motion.div
            key={alert.id}
            className="s2-obs-alert"
            style={{ color: ink }}
            data-preset={skin}
            data-alert-id={alert.id}
            initial={reduced ? false : start}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    opacity: 0,
                    scale: 0.96,
                    y: -12,
                    transition: { duration: 0.2 },
                  }
            }
            transition={
              reduced
                ? { duration: 0 }
                : effect === 'fade'
                  ? { duration: 0.34 }
                  : { type: 'spring', stiffness: 240, damping: 17 }
            }
          >
            <span className="s2-obs-alert-icon">
              <Bell size={34} aria-hidden="true" />
            </span>
            <div className="s2-obs-alert-copy">
              <small>{testing ? 'Uji alert' : widget.title}</small>
              <strong>
                {alert.name} <span>· {rupiah(alert.amount)}</span>
              </strong>
              {alert.message && <p>{alert.message}</p>}
            </div>
            <span
              aria-hidden="true"
              className="s2-obs-alert-timer"
              style={{ animationDuration: `${duration}ms` }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      {!alert && preview && (
        <div className="s2-obs-standby ck-sample" style={{ color: ink }}>
          <span className="s2-obs-alert-icon" />
          <div>
            <strong>Orang Baik · Rp100.000</strong>
            <small>Contoh alert dukungan</small>
          </div>
        </div>
      )}
    </>
  );
}

export function StudioCanvas({
  layout,
  total,
  profile,
  ranks,
  recent,
  alert,
  media,
  sampleAudio,
  selected,
  edit,
  gesture,
  select,
  now,
  clean,
  output,
  testing,
  alertDuration,
  background = 'checker',
  safeArea,
}: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const [guides, guide] = useState<{ x: number; y: number }>();
  const [scale, setScale] = useState(0);
  const drag = useRef<{
    widget: Widget;
    x: number;
    y: number;
    resize: boolean;
  } | null>(null);
  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const resize = () =>
      setScale(
        Math.min(element.clientWidth / 1920, element.clientHeight / 1080),
      );
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => observer.disconnect();
  }, []);
  const act = layout.activity ?? blankActivity;
  const remaining = layout.until
    ? Math.max(0, layout.until + act.bonus - now)
    : (layout.frozen ?? (layout.initialMinutes ?? 60) * 60000);
  const seconds = Math.min(
    (layout.capHours ?? 12) * 3600,
    Math.ceil(remaining / 1000),
  );
  const clock = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  const target = Math.max(layout.target, 1);
  const percentage = Math.floor(Math.min(total / target, 1) * 100);
  const elapsed =
    media?.endsAt && now
      ? Math.max(0, (media.durationMs ?? mediaDuration) - (media.endsAt - now))
      : 0;
  return (
    <div
      className={`s2-canvas ${output ? 's2-canvas-output' : ''}`}
      data-background={output ? undefined : background}
      ref={holder}
      aria-label={
        output ? 'Output widget publik' : 'Kanvas pratinjau 1920 × 1080'
      }
    >
      {safeArea && !output && (
        <div className="s2-obs-safe-area" aria-hidden="true" />
      )}
      <div
        className="s2-canvas-stage"
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {guides && (
          <>
            <i
              className="ck-guide"
              style={{ left: guides.x, height: '100%', width: 2 }}
            />
            <i
              className="ck-guide"
              style={{ top: guides.y, width: '100%', height: 2 }}
            />
          </>
        )}
        {layout.widgets.map((original, index) => {
          const widget = widgetSize(original);
          const challenges = defaultChoices.map(
            (name, i) => widget.choices?.[i]?.trim() || name,
          );
          const health = widget.hitPoints ?? 1000;
          if (
            !widget.visible &&
            !(
              widget.id === 'media' &&
              selected === 'media' &&
              !output &&
              !clean
            ) &&
            !(testing && widget.id === 'alert')
          )
            return null;
          if (
            widget.id === 'media' &&
            (!media || !layout.mediaEnabled) &&
            (clean || output || selected !== 'media')
          )
            return null;
          if (widget.id === 'qr' && !profile.active && (output || clean))
            return null;
          return (
            <div
              key={widget.id}
              className={`s2-canvas-widget s2-canvas-${widget.id}${selected === widget.id ? ' s2-canvas-selected' : ''}`}
              data-preset={widget.preset}
              style={
                {
                  left: widget.x,
                  top: widget.y,
                  width: widget.width,
                  height: widget.height,
                  zIndex: layout.widgets.length - index,
                  '--widget-accent': widget.color,
                  fontFamily:
                    widget.font === 'system'
                      ? 'system-ui'
                      : 'Nunito,sans-serif',
                } as CSSProperties
              }
              onPointerDown={
                edit
                  ? (event) => {
                      select?.(widget.id);
                      if (widget.locked) return;
                      if (gesture) gesture.current = 'start';
                      event.currentTarget.setPointerCapture(event.pointerId);
                      drag.current = {
                        widget,
                        x: event.clientX,
                        y: event.clientY,
                        resize: (
                          event.target as HTMLElement
                        ).classList.contains('s2-resize-handle'),
                      };
                    }
                  : undefined
              }
              onPointerMove={
                edit
                  ? (event) => {
                      const start = drag.current;
                      if (!start || !scale) return;
                      guide({
                        x: widget.x + widget.width / 2,
                        y: widget.y + widget.height / 2,
                      });
                      const dx = Math.round((event.clientX - start.x) / scale);
                      const dy = Math.round((event.clientY - start.y) / scale);
                      edit(
                        widget.id,
                        start.resize
                          ? {
                              width: start.widget.width + dx,
                              height: start.widget.height + dy,
                            }
                          : { x: start.widget.x + dx, y: start.widget.y + dy },
                      );
                    }
                  : undefined
              }
              onLostPointerCapture={() => {
                guide(undefined);
                drag.current = null;
                if (gesture) gesture.current = null;
              }}
            >
              {widget.id === 'alert' && (
                <AlertOverlay
                  widget={widget}
                  alert={alert}
                  duration={alertDuration ?? layout.alertSeconds * 1000}
                  testing={testing}
                  preview={!output && !clean}
                />
              )}
              {widget.id === 'timer' && (
                <>
                  <strong>
                    {widget.title}{' '}
                    {layout.until
                      ? seconds === 0
                        ? 'Selesai'
                        : seconds === (layout.capHours ?? 12) * 3600
                          ? 'Batas tercapai'
                          : ''
                      : layout.frozen === 0
                        ? 'Selesai'
                        : layout.frozen
                          ? 'Dijeda'
                          : 'Siap'}
                  </strong>
                  <b
                    style={{
                      font: 'bold 48px monospace',
                      color:
                        seconds < (layout.warningMinutes ?? 15) * 60
                          ? '#b02016'
                          : 'inherit',
                    }}
                  >
                    {clock}
                  </b>
                </>
              )}
              {widget.id === 'poll' && (
                <>
                  <strong>
                    {widget.title.includes('/')
                      ? 'Pilihan penonton'
                      : widget.title}
                  </strong>
                  {['A', 'B'].map((v, i) => (
                    <span key={v}>
                      <b>
                        {v} ·{' '}
                        {widget.title.split('/')[i]?.trim() || 'Pilihan ' + v}
                      </b>
                      <em>
                        {Math.round(
                          ((i ? act.b : act.a) * 100) / (act.a + act.b || 1),
                        )}
                        %
                      </em>
                      <progress
                        value={i ? act.b : act.a}
                        max={act.a + act.b || 1}
                      />
                    </span>
                  ))}
                </>
              )}
              {widget.id === 'combo' && (
                <strong>
                  {now - act.last < 5000 ? act.streak : 0}× {widget.title}
                </strong>
              )}
              {widget.id === 'ticker' && (
                <strong
                  className="ck-scroll"
                  style={{ animationDuration: (widget.speed ?? 13) + 's' }}
                >
                  {widget.title}　
                  {(recent ?? ranks)
                    .slice(0, 5)
                    .map(
                      (row) =>
                        row.name +
                        (layout.hideAmount ? '' : ' · ' + rupiah(row.amount)),
                    )
                    .join('　✦　')}
                </strong>
              )}
              {widget.id === 'boss' && (
                <>
                  <strong>
                    {widget.title} • {Math.max(0, health - act.damage)} HP
                  </strong>
                  <progress
                    value={Math.max(0, health - act.damage)}
                    max={health}
                  />
                </>
              )}
              {widget.id === 'wheel' && (
                <>
                  <div className="ck-spin">
                    <i
                      key={act.turns}
                      className="ck-wheel"
                      style={{ transform: 'rotate(' + -45 * act.spin + 'deg)' }}
                    >
                      {challenges.map((label, i) => (
                        <span
                          key={i}
                          style={{ transform: 'rotate(' + 45 * i + 'deg)' }}
                        >
                          {label}
                        </span>
                      ))}
                    </i>
                  </div>
                  <strong>
                    {act.turns ? challenges[act.spin] : widget.title}
                  </strong>
                </>
              )}
              {widget.id === 'goal' && (
                <>
                  <div className="s2-obs-goal-title">
                    <Target size={26} aria-hidden="true" />
                    <strong>{widget.title}</strong>
                    <b>{percentage}%</b>
                  </div>
                  <progress
                    value={Math.min(total, target)}
                    max={target}
                    aria-label={widget.title}
                  />
                  <div className="s2-obs-goal-amounts">
                    <span>{rupiah(total)}</span>
                    <span>{rupiah(layout.target)}</span>
                  </div>
                </>
              )}
              {widget.id === 'leaderboard' && (
                <>
                  <div className="s2-obs-goal-title">
                    <Trophy size={26} aria-hidden="true" />
                    <strong>{widget.title}</strong>
                  </div>
                  {!ranks.length && (
                    <small>Belum ada dukungan di periode ini</small>
                  )}
                  <Ranking
                    ranks={ranks.slice(0, 3)}
                    compact
                    overlay
                    hideAmount={layout.hideAmount}
                  />
                </>
              )}
              {widget.id === 'qr' && (
                <div
                  className="ck-frame ck-profile-code"
                  style={{ transform: 'scale(' + widget.width / 800 + ')' }}
                >
                  <div className="ck-qr-copy">
                    <strong>{widget.title}</strong>
                    <span>
                      {widget.caption?.trim() || 'Pindai untuk buka profil'}
                    </span>
                    <b>@{profile.slug}</b>
                  </div>
                  {profile.active ? (
                    <QrImage
                      value={originUrl(`/streamers/${profile.slug}`)}
                      label="QR untuk membuka halaman dukungan"
                      size={352}
                    />
                  ) : (
                    <div className="s2-obs-qr-empty">
                      <QrCode size={60} aria-hidden="true" />
                      <small>Link belum aktif</small>
                    </div>
                  )}
                </div>
              )}
              {widget.id === 'media' && (
                <div
                  className="ck-frame"
                  style={{ transform: 'scale(' + widget.width / 800 + ')' }}
                >
                  <ClipPlayer
                    key={media?.id ?? String(sampleAudio)}
                    live
                    seconds={
                      media?.durationMs
                        ? media.durationMs / 1000
                        : layout.mediaSeconds
                    }
                    volume={layout.mediaVolume ?? 70}
                    sampleAudio={sampleAudio}
                    url={media?.clipUrl}
                    sender={media?.name ?? 'Orang Baik'}
                    elapsed={media ? elapsed : 7600}
                  />
                </div>
              )}
              {edit && !widget.locked && selected === widget.id && (
                <span aria-hidden="true" className="s2-resize-handle" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
