'use client';
import { useState, useRef } from 'react';
import { AudioLines, Play, Headphones, ChevronDown, Film } from 'lucide-react';
import { clip } from '@/lib/integrations/clip';

import { usePlayback } from './usePlayback';
import './media.css';

export function ClipPlayer({
  url,
  live = false,
  seconds = 20,
  volume = 70,
  sender,
  elapsed = 0,
  sampleAudio = false,
}: {
  url?: string;
  live?: boolean;
  seconds?: number;
  volume?: number;
  sender?: string;
  elapsed?: number;
  sampleAudio?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const player = url ? clip(url, live) : null;
  const mediaDuration = seconds * 1000;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const playback = usePlayback(frameRef, player?.src, volume, open || live);
  const fraction = player
    ? (playback.position ?? 0) / (playback.duration || seconds)
    : elapsed / mediaDuration;
  const progress = Number.isFinite(fraction) ? Math.max(0, Math.min(100, fraction * 100)) : 0;
  if (url && !player)
    return (
      <small>Gunakan link video YouTube atau trek publik SoundCloud.</small>
    );
  const audio = player ? player.name === 'SoundCloud' : sampleAudio;
  const parts = player?.canonical
    .split('/')
    .slice(-2)
    .map((s) => s.replaceAll('-', ' '));
  const track = playback.title || parts?.[1] || 'Sore di Surabaya';
  const artist = playback.artist || parts?.[0] || 'Cengkring Sessions';
  const source = player?.name ?? (audio ? 'Demo audio' : 'Demo video');
  const Icon = audio ? Headphones : player ? Play : Film;
  const duration = Math.max(0, Math.ceil((mediaDuration - elapsed) / 1000));
  const frame = player && (
    <iframe
      ref={frameRef}
      title={'Media Share ' + source}
      src={
        player.src +
        (audio
          ? '&show_related=false&show_comments=false&show_reposts=false&color=%23ba5b23'
          : '&playsinline=1&enablejsapi=1')
      }
      allow="autoplay; encrypted-media; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
  const content = (
    <div
      className={'ck-player ' + (audio ? 'ck-audio' : 'ck-video')}
      data-live={live}
    >
      <div className="ck-now">
        <span className="ck-source">
          <Icon size="1.2em" />
          {source}
        </span>
        <strong>
          {(!audio && playback.title) ||
            (sender ? 'Dari ' + sender : 'Media Share')}
        </strong>
        <b aria-label="Durasi slot siaran">
          {live ? '00:' + String(duration).padStart(2, '0') : seconds + ' dtk'}
        </b>
      </div>
      {audio ? (
        <div className="ck-song">
          <i
            className="ck-record"
            style={
              playback.art
                ? {
                    backgroundImage: 'url(' + playback.art + ')',
                    backgroundSize: 'cover',
                  }
                : undefined
            }
          />
          <div>
            <strong>{track}</strong>
            <span>{artist}</span>
          </div>
          <AudioLines size="2em" />
        </div>
      ) : null}
      <div className="ck-track">
        {playback.error && (
          <span className="ck-play-error" role="status">
            {playback.error}
          </span>
        )}
        {frame ??
          (audio ? (
            <div className="ck-soundbars" aria-hidden>
              {Array.from({ length: 54 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    height:
                      20 +
                      Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.3)) * 80 +
                      '%',
                    animationDelay: -i * 0.13 + 's',
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="ck-reel">
              <Play fill="currentColor" />
              <strong>Cuplikan siaran</strong>
            </div>
          ))}
      </div>
      {live && (
        <div className="ck-airtime" role="progressbar" aria-label="Progres media" aria-valuenow={Math.round(progress)}>
          <i
            style={{
              width: progress + '%',
            }}
          />
        </div>
      )}
    </div>
  );
  return live ? (
    content
  ) : (
    <details
      className="ck-review"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <Icon size={18} />
        Periksa pemutar {source}
        <ChevronDown size={18} />
      </summary>
      {open && content}
      <small>Jika media tidak bisa diputar, ganti link atau lepas media.</small>
    </details>
  );
}
