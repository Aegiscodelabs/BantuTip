import type { Widget, WidgetId } from '@/lib/integrations/sprint2';
import { widgetSize } from './widgetSize';

// Safe anchors for a 1920 × 1080 scene with all eleven sources.
const slots: Record<WidgetId, [number, number, number, number]> = {
  timer: [32, 22, 370, 145],
  combo: [32, 180, 370, 124],
  alert: [420, 22, 850, 220],
  leaderboard: [1290, 22, 600, 310],
  wheel: [24, 320, 450, 360],
  poll: [24, 700, 480, 225],
  media: [532, 268, 690, 483],
  qr: [1280, 350, 600, 300],
  boss: [1260, 684, 630, 182],
  goal: [532, 770, 690, 165],
  ticker: [32, 960, 1856, 98],
};
export function intersects(a: Widget, b: Widget, gap = 0) {
  return (
    a.x < b.x + b.width + gap &&
    b.x < a.x + a.width + gap &&
    a.y < b.y + b.height + gap &&
    b.y < a.y + a.height + gap
  );
}
export function conflicts(list: Widget[]) {
  const active = list.filter((w) => w.visible).map(widgetSize);
  return active.flatMap((a, i) =>
    active
      .slice(i + 1)
      .filter((b) => intersects(a, b))
      .map((b) => [a.id, b.id]),
  );
}
function fit(w: Widget, others: Widget[]) {
  const valid = (a: Widget) =>
    a.x >= 0 &&
    a.y >= 0 &&
    a.x + a.width <= 1920 &&
    a.y + a.height <= 1080 &&
    !others.some((b) => intersects(a, b, 8));
  if (valid(w)) return w;
  const xs = [
    12,
    1908 - w.width,
    w.x,
    ...others.flatMap((b) => [b.x + b.width + 10, b.x - w.width - 10]),
  ];
  const ys = [
    12,
    1068 - w.height,
    w.y,
    ...others.flatMap((b) => [b.y + b.height + 10, b.y - w.height - 10]),
  ];
  const distance = (a: Widget) => Math.hypot(a.x - w.x, a.y - w.y);
  return xs
    .flatMap((x) => ys.map((y) => ({ ...w, x, y })))
    .filter(valid)
    .sort((a, b) => distance(a) - distance(b))[0];
}
export function arrange(list: Widget[]) {
  const placed = list.filter((w) => w.visible && w.locked).map(widgetSize);
  return list.map((w) => {
    if (!w.visible || w.locked) return w;
    const [x, y, width, height] = slots[w.id];
    const slot = widgetSize({ ...w, x, y, width, height });
    const next = fit(slot, placed) ?? slot;
    placed.push(next);
    return next;
  });
}
export function enableWidget(list: Widget[], id: WidgetId) {
  const active = list.filter((w) => w.visible && w.id !== id).map(widgetSize);
  const current = widgetSize(list.find((w) => w.id === id)!);
  const spot = current.locked ? current : fit(current, active);
  const updated = list.map((w) => (w.id === id ? (spot ?? w) : w));
  return spot ? updated : arrange(updated);
}
export function snapPosition(w: Widget, list: Widget[]) {
  function nearest(
    start: number,
    size: number,
    span: number,
    points: number[],
  ) {
    let delta = 9;
    for (const edge of [start, start + size / 2, start + size])
      for (const point of [24, span / 2, span - 24, ...points]) {
        if (Math.abs(point - edge) < Math.abs(delta)) delta = point - edge;
      }
    return Math.round(start + (Math.abs(delta) <= 8 ? delta : 0));
  }
  const others = list.filter((b) => b.id !== w.id && b.visible).map(widgetSize);
  return {
    x: nearest(
      w.x,
      w.width,
      1920,
      others.flatMap((b) => [b.x, b.x + b.width]),
    ),
    y: nearest(
      w.y,
      w.height,
      1080,
      others.flatMap((b) => [b.y, b.y + b.height]),
    ),
  };
}
