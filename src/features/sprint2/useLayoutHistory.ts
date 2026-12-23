import { useState, useRef } from 'react';
import type { StudioLayout } from '@/lib/integrations/sprint2';

export function useLayoutHistory(initial: StudioLayout) {
  const [history, update] = useState({
    past: [] as StudioLayout[],
    current: initial,
    future: [] as StudioLayout[],
  });
  const gesture = useRef<'start' | 'moving' | null>(null);
  function change(fn: (layout: StudioLayout) => StudioLayout) {
    const merge = gesture.current === 'moving';
    if (gesture.current) gesture.current = 'moving';
    update((h) => {
      const current = fn(h.current);
      return {
        past: merge ? h.past : [...h.past.slice(-39), h.current],
        current,
        future: [],
      };
    });
  }
  function undo() {
    update((h) =>
      h.past.length
        ? {
            past: h.past.slice(0, -1),
            current: h.past[h.past.length - 1],
            future: [h.current, ...h.future],
          }
        : h,
    );
  }
  function redo() {
    update((h) =>
      h.future.length
        ? {
            past: [...h.past, h.current],
            current: h.future[0],
            future: h.future.slice(1),
          }
        : h,
    );
  }
  return { ...history, change, undo, redo, gesture };
}
