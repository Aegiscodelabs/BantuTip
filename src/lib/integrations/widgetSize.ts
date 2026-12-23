import type { Widget } from '@/lib/integrations/sprint2';

// Reserve the taller video footprint so a change of source cannot move the widget.
export function widgetSize(w: Widget) {
  if (w.id !== 'media' && w.id !== 'qr') return w;
  const media = w.id === 'media';
  const width = Math.round(
    Math.min(media ? 1520 : 1080, Math.max(media ? 480 : 420, w.width)),
  );
  const height = Math.round(width * (media ? 0.7 : 0.5));
  return {
    ...w,
    width,
    height,
    x: Math.min(w.x, 1920 - width),
    y: Math.min(w.y, 1080 - height),
  };
}
