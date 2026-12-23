import { useEffect, useState, type RefObject } from 'react';

type Playback = {
  title?: string;
  artist?: string;
  art?: string;
  position?: number;
  duration?: number;
  error?: string;
};
export function usePlayback(
  frame: RefObject<HTMLIFrameElement | null>,
  src: string | undefined,
  volume: number,
  open: boolean,
) {
  const [status, set] = useState<Playback>({});
  useEffect(() => {
    const iframe = frame.current;
    if (!src || !iframe || !open) return;
    const origin = new URL(src).origin;
    const sound = origin === 'https://w.soundcloud.com';
    const send = (message: object) =>
      iframe.contentWindow?.postMessage(JSON.stringify(message), origin);
    const command = (func: string, value: string | number) =>
      send(
        sound
          ? { method: func, value }
          : { event: 'command', func, args: [value] },
      );
    let connected = false;
    function start() {
      if (sound) {
        for (const event of ['ready', 'play', 'playProgress', 'error'])
          command('addEventListener', event);
        send({ method: 'getCurrentSound' });
      } else {
        send({ event: 'listening', id: 1 });
        command('addEventListener', 'onError');
      }
      command('setVolume', volume);
    }
    function receive(e: MessageEvent) {
      if (e.origin !== origin || e.source !== iframe?.contentWindow) return;
      let msg = e.data;
      if (typeof msg === 'string') {
        try {
          msg = JSON.parse(msg);
        } catch {
          return;
        }
      }
      if (!msg || typeof msg !== 'object') return;
      const kind = msg.event ?? msg.method;
      if (kind === 'error' || kind === 'onError') {
        connected = true;
        set({ error: 'Media tidak tersedia. Periksa akses pemutar.' });
        return;
      }
      if (
        ![
          'ready',
          'play',
          'playProgress',
          'getCurrentSound',
          'getPosition',
          'onReady',
          'infoDelivery',
          'initialDelivery',
        ].includes(kind)
      )
        return;
      if (
        !connected ||
        kind === 'ready' ||
        kind === 'play' ||
        kind === 'onReady'
      ) {
        connected = true;
        command('setVolume', volume);
        if (sound) {
          if (kind === 'ready')
            for (const event of ['play', 'playProgress', 'error'])
              command('addEventListener', event);
          send({ method: 'getCurrentSound' });
        }
      }
      const info = sound ? msg.value : msg.info;
      const update: Playback = { error: undefined };
      const title = sound ? info?.title : info?.videoData?.title;
      if (typeof title === 'string' && title)
        update.title = title.slice(0, 120);
      if (sound && typeof info?.user?.username === 'string')
        update.artist = info.user.username.slice(0, 64);
      if (
        sound &&
        typeof info?.artwork_url === 'string' &&
        /^https:\/\/i[0-9]+\.sndcdn\.com\/[\w.-]+$/.test(info.artwork_url)
      )
        update.art = info.artwork_url;
      const pos =
        kind === 'getPosition'
          ? info
          : sound
            ? info?.currentPosition
            : info?.currentTime;
      if (Number.isFinite(pos))
        update.position = Math.max(0, sound ? pos / 1000 : pos);
      if (Number.isFinite(info?.duration))
        update.duration = sound ? info.duration / 1000 : info.duration;
      if (
        Object.keys(update).length > 1 ||
        kind === 'onReady' ||
        kind === 'ready'
      )
        set((prev) => ({ ...prev, ...update }));
    }
    window.addEventListener('message', receive);
    iframe.addEventListener('load', start);
    start();
    // Some SoundCloud embeds acknowledge readiness before subscribing to progress.
    const poll = sound
      ? setInterval(() => {
          if (connected) send({ method: 'getPosition' });
        }, 1000)
      : undefined;
    const retry = setInterval(() => {
      if (!connected) start();
    }, 900);
    const timeout = setTimeout(() => {
      clearInterval(retry);
      if (!connected)
        set({
          error: 'Pemutar belum merespons. Periksa koneksi atau izin embed.',
        });
    }, 8000);
    return () => {
      window.removeEventListener('message', receive);
      iframe.removeEventListener('load', start);
      clearInterval(retry);
      clearTimeout(timeout);
      clearInterval(poll);
    };
  }, [frame, src, volume, open]);
  return status;
}
