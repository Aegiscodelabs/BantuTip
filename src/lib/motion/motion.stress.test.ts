import { describe, it, expect, vi } from 'vitest';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  springs,
  gestures,
  reducedMotionTransition,
  type SpringPreset,
} from './tokens';
import { useMotionSafe } from './useMotionSafe';

// Mock framer-motion's useReducedMotion for oracle testing
vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('framer-motion')>();
  return {
    ...actual,
    useReducedMotion: vi.fn(),
  };
});

import { useReducedMotion } from 'framer-motion';

describe('Milestone 1 Empirical Stress Test: Motion Tokens & Physics Invariants', () => {
  it('evaluates tokens.ts in pure Node/SSR environment with no DOM globals', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');

    expect(springs).toBeDefined();
    expect(gestures).toBeDefined();
    expect(reducedMotionTransition).toBeDefined();
  });

  it('validates physical spring parameters and damping ratios', () => {
    const presetNames: SpringPreset[] = ['snappy', 'bouncy', 'gentle', 'meter'];

    presetNames.forEach((preset) => {
      const config = springs[preset];
      expect(config.type).toBe('spring');
      expect(config.stiffness).toBeGreaterThan(0);
      expect(config.damping).toBeGreaterThan(0);
      expect(config.mass).toBeGreaterThan(0);

      // Damping ratio formula: zeta = damping / (2 * sqrt(stiffness * mass))
      const zeta = config.damping / (2 * Math.sqrt(config.stiffness * config.mass));
      expect(zeta).toBeGreaterThan(0);
      expect(Number.isFinite(zeta)).toBe(true);

      if (preset === 'meter') {
        // Meter must be critically damped or overdamped to prevent oscillation in goal fills
        expect(zeta).toBeGreaterThanOrEqual(1.0);
      }

      if (preset === 'snappy') {
        // Snappy must settle rapidly (< 200ms) with high stiffness and damping
        expect(config.stiffness).toBeGreaterThanOrEqual(400);
        expect(config.damping).toBeGreaterThanOrEqual(30);
      }

      if (preset === 'bouncy') {
        // Bouncy must be underdamped (zeta < 0.8) for expressive celebratory overshoot
        expect(zeta).toBeLessThan(0.8);
      }
    });
  });

  it('validates gesture tokens guarantee transform-only properties (no layout thrashing)', () => {
    // Gestures must ONLY use composited transform properties (scale, y, x)
    // NEVER layout-inducing properties (top, left, width, height, margin, padding)
    const forbiddenLayoutKeys = ['top', 'left', 'bottom', 'right', 'width', 'height', 'margin', 'padding'];

    [gestures.buttonTap, gestures.buttonHover, gestures.cardHover].forEach((gesture) => {
      forbiddenLayoutKeys.forEach((key) => {
        expect(gesture).not.toHaveProperty(key);
      });
    });

    expect(gestures.buttonTap.scale).toBe(0.97);
    expect(gestures.buttonHover.scale).toBe(1.02);
    expect(gestures.buttonHover.y).toBe(-1);
    expect(gestures.cardHover.y).toBe(-4);
  });

  it('validates reducedMotionTransition token', () => {
    expect(reducedMotionTransition.duration).toBe(0.15);
    expect(reducedMotionTransition.ease).toBe('linear');
  });

  it('stress tests tokens under 100,000 rapid access cycles', () => {
    const start = performance.now();
    for (let i = 0; i < 100000; i++) {
      const s = springs.snappy;
      const b = springs.bouncy;
      const g = springs.gentle;
      const m = springs.meter;
      const tap = gestures.buttonTap;
      const hov = gestures.buttonHover;
      if (
        s.stiffness !== 500 ||
        b.damping !== 22 ||
        g.mass !== 1 ||
        m.stiffness !== 70 ||
        tap.scale !== 0.97 ||
        hov.y !== -1
      ) {
        throw new Error('Token value mismatch during stress loop');
      }
    }
    const duration = performance.now() - start;
    expect(duration).toBeLessThan(100); // 100k cycles in < 100ms
  });
});

describe('Milestone 1 Empirical Stress Test: Server Component Safety & SSR Simulation', () => {
  it('renders a simulated Server Component importing tokens without hydration failure', () => {
    function MockServerCard(props: { title: string }) {
      return React.createElement(
        'div',
        {
          className: 'bg-card border border-border/80 p-6 rounded-2xl',
          'data-spring': springs.snappy.type,
          'data-stiffness': springs.snappy.stiffness,
          'data-damping': springs.snappy.damping,
          'data-reduced-ease': String(reducedMotionTransition.ease),
        },
        React.createElement('h3', { className: 'text-xl font-semibold' }, props.title),
        React.createElement('p', { className: 'text-muted-foreground' }, 'Tactile paper card')
      );
    }

    const html = renderToStaticMarkup(React.createElement(MockServerCard, { title: 'Charity Card' }));
    expect(html).toContain('data-spring="spring"');
    expect(html).toContain('data-stiffness="500"');
    expect(html).toContain('data-damping="32"');
    expect(html).toContain('data-reduced-ease="linear"');
    expect(html).toContain('Charity Card');
  });

  it('simulates nested server component tree importing all motion presets', () => {
    function MockParentServerComponent() {
      return React.createElement(
        'section',
        { 'data-preset-count': Object.keys(springs).length },
        React.createElement('div', { 'data-meter': springs.meter.stiffness }),
        React.createElement('div', { 'data-bouncy': springs.bouncy.stiffness }),
        React.createElement('div', { 'data-gentle': springs.gentle.stiffness })
      );
    }

    const html = renderToStaticMarkup(React.createElement(MockParentServerComponent));
    expect(html).toContain('data-preset-count="4"');
    expect(html).toContain('data-meter="70"');
    expect(html).toContain('data-bouncy="380"');
    expect(html).toContain('data-gentle="280"');
  });
});

describe('Milestone 1 Empirical Stress Test: useMotionSafe Hook Oracles', () => {
  it('oracle: handles prefers-reduced-motion: true correctly', () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);

    const { shouldReduce, getTransition, getEntrance } = useMotionSafe();
    expect(shouldReduce).toBe(true);

    // Transitions must fall back to instant linear fade
    const transition = getTransition(springs.bouncy);
    expect(transition).toEqual(reducedMotionTransition);

    // Entrance must have pure opacity with ZERO y-translation or scale transforms
    const entrance = getEntrance(24, 0.9);
    expect(entrance.initial).toEqual({ opacity: 0 });
    expect(entrance.animate).toEqual({ opacity: 1 });
    expect(entrance.exit).toEqual({ opacity: 0 });
    expect((entrance.initial as Record<string, unknown>).y).toBeUndefined();
    expect((entrance.initial as Record<string, unknown>).scale).toBeUndefined();
    expect((entrance.animate as Record<string, unknown>).y).toBeUndefined();
    expect((entrance.animate as Record<string, unknown>).scale).toBeUndefined();
    expect((entrance.exit as Record<string, unknown>).y).toBeUndefined();
    expect((entrance.exit as Record<string, unknown>).scale).toBeUndefined();
  });

  it('oracle: handles prefers-reduced-motion: false correctly', () => {
    vi.mocked(useReducedMotion).mockReturnValue(false);

    const { shouldReduce, getTransition, getEntrance } = useMotionSafe();
    expect(shouldReduce).toBe(false);

    // Transitions must preserve spring physics
    const transition = getTransition(springs.snappy);
    expect(transition).toEqual(springs.snappy);

    // Entrance must provide physical translation and scale
    const entranceDefault = getEntrance();
    expect(entranceDefault.initial).toEqual({ opacity: 0, y: 16, scale: 0.95 });
    expect(entranceDefault.animate).toEqual({ opacity: 1, y: 0, scale: 1 });
    expect(entranceDefault.exit).toEqual({ opacity: 0, y: -8, scale: 0.95 });

    // Custom entrance parameters
    const entranceCustom = getEntrance(30, 0.9);
    expect(entranceCustom.initial).toEqual({ opacity: 0, y: 30, scale: 0.9 });
    expect(entranceCustom.animate).toEqual({ opacity: 1, y: 0, scale: 1 });
    expect(entranceCustom.exit).toEqual({ opacity: 0, y: -15, scale: 0.9 });
  });

  it('oracle: handles SSR null return from useReducedMotion without hydration mismatch', () => {
    vi.mocked(useReducedMotion).mockReturnValue(null);

    const { shouldReduce, getTransition, getEntrance } = useMotionSafe();
    expect(shouldReduce).toBe(false); // Strictly boolean false, never null

    const transition = getTransition(springs.gentle);
    expect(transition).toEqual(springs.gentle);

    const entrance = getEntrance();
    expect(entrance.initial).toHaveProperty('y', 16);
  });

  it('oracle: handles edge cases and extreme inputs in getEntrance parameters', () => {
    vi.mocked(useReducedMotion).mockReturnValue(false);
    const { getEntrance } = useMotionSafe();

    // Zero displacement and unity scale
    const entranceZero = getEntrance(0, 1);
    expect(entranceZero.initial).toEqual({ opacity: 0, y: 0, scale: 1 });
    expect(entranceZero.exit).toEqual({ opacity: 0, y: -0, scale: 1 });

    // Negative displacement (e.g. entrance from top)
    const entranceTop = getEntrance(-20, 0.98);
    expect(entranceTop.initial).toEqual({ opacity: 0, y: -20, scale: 0.98 });
    expect(entranceTop.exit).toEqual({ opacity: 0, y: 10, scale: 0.98 });

    // Large displacement
    const entranceLarge = getEntrance(500, 0.1);
    expect(entranceLarge.initial).toEqual({ opacity: 0, y: 500, scale: 0.1 });
    expect(entranceLarge.exit).toEqual({ opacity: 0, y: -250, scale: 0.1 });
  });

  it('stress tests useMotionSafe under 100,000 invocations for memory/time stability', () => {
    vi.mocked(useReducedMotion).mockReturnValue(false);
    const memStart = process.memoryUsage().heapUsed;
    const start = performance.now();

    for (let i = 0; i < 100000; i++) {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      const { shouldReduce, getTransition, getEntrance } = useMotionSafe();
      const t = getTransition(springs.meter);
      const e = getEntrance(16, 0.95);
      if (shouldReduce || !t || !e) {
        throw new Error('Unexpected stress test failure');
      }
    }

    const duration = performance.now() - start;
    const memEnd = process.memoryUsage().heapUsed;
    const heapDeltaMb = (memEnd - memStart) / (1024 * 1024);

    expect(duration).toBeLessThan(350); // 100,000 calls in < 350ms
    expect(heapDeltaMb).toBeLessThan(30); // Heap delta well bounded under 30MB before GC
  });
});
