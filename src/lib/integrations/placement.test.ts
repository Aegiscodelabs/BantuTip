import { describe, it, expect } from 'vitest';
import { arrange, conflicts, enableWidget, snapPosition } from './placement';
import { defaultLayout } from './sprint2';
describe('Studio scene', () => {
  it('accommodates all sources regardless of activation order', () => {
    for (let i = 0; i < 11; i++) {
      let list = defaultLayout().widgets;
      for (const w of [...list.slice(i), ...list.slice(0, i)]) {
        if (!w.visible)
          list = enableWidget(
            list.map((a) => (a.id === w.id ? { ...a, visible: true } : a)),
            w.id,
          );
      }
      for (const scene of [list, arrange(list)]) {
        expect(conflicts(scene)).toEqual([]);
        expect(
          scene.every(
            (w) =>
              w.visible &&
              w.x >= 0 &&
              w.y >= 0 &&
              w.x + w.width <= 1920 &&
              w.y + w.height <= 1080,
          ),
        ).toBe(true);
      }
    }
  });
  it('respects locks and snaps near a margin', () => {
    const widgets = defaultLayout().widgets;
    const locked = { ...widgets[0], visible: true, locked: true, x: 27, y: 21 };
    expect(arrange([locked, ...widgets.slice(1)])[0]).toEqual(locked);
    expect(snapPosition(locked, [])).toEqual({ x: 24, y: 24 });
  });
});
