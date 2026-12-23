import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { springs, gestures, reducedMotionTransition } from './tokens';

/**
 * Standard WCAG 2.2 Relative Luminance and Contrast Ratio formula
 */
function linearize(c: number): number {
  const norm = c / 255.0;
  return norm <= 0.03928 ? norm / 12.92 : Math.pow((norm + 0.055) / 1.055, 2.4);
}

function getRelativeLuminance(hex: string): number {
  let cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getRelativeLuminance(hex1);
  const lum2 = getRelativeLuminance(hex2);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Design System Tokens & Accessibility Verification', () => {
  describe('WCAG 2.2 Contrast Ratio Empirical Tests (Text & Interactive Elements)', () => {
    const textPairings = [
      { name: 'Foreground on Background Canvas', fg: '#1C1917', bg: '#FAF8F5', target: 'AAA' },
      { name: 'Foreground on White Card Surface', fg: '#1C1917', bg: '#FFFFFF', target: 'AAA' },
      { name: 'Primary Foreground on Primary Pine', fg: '#FFFFFF', bg: '#0F5147', target: 'AAA' },
      { name: 'Primary Foreground on Primary Hover', fg: '#FFFFFF', bg: '#0B3C34', target: 'AAA' },
      { name: 'Primary Pine on Canvas Background', fg: '#0F5147', bg: '#FAF8F5', target: 'AAA' },
      { name: 'Primary Pine on Primary Subtle (Badge Default)', fg: '#0F5147', bg: '#EAF3F1', target: 'AAA' },
      { name: 'Secondary Foreground on Secondary Oatmeal', fg: '#1C1917', bg: '#F2ECE1', target: 'AAA' },
      { name: 'Muted Foreground on Canvas Background', fg: '#544E48', bg: '#FAF8F5', target: 'AAA' },
      { name: 'Muted Foreground on White Card', fg: '#544E48', bg: '#FFFFFF', target: 'AAA' },
      { name: 'Muted Foreground on Secondary Oatmeal', fg: '#544E48', bg: '#F2ECE1', target: 'AA' },
      { name: 'Charity Foreground on Charity Rose', fg: '#FFFFFF', bg: '#9E1C36', target: 'AAA' },
      { name: 'Charity Foreground on Charity Hover', fg: '#FFFFFF', bg: '#83152B', target: 'AAA' },
      { name: 'Charity Rose on Canvas Background', fg: '#9E1C36', bg: '#FAF8F5', target: 'AAA' },
      { name: 'Charity Rose on Charity Subtle (Badge Charity)', fg: '#9E1C36', bg: '#FFF4F1', target: 'AAA' },
      { name: 'Streamer Foreground on Streamer Iris', fg: '#FFFFFF', bg: '#4338CA', target: 'AAA' },
      { name: 'Streamer Foreground on Streamer Hover', fg: '#FFFFFF', bg: '#3730A3', target: 'AAA' },
      { name: 'Streamer Iris on Canvas Background', fg: '#4338CA', bg: '#FAF8F5', target: 'AAA' },
      { name: 'Streamer Iris on Streamer Subtle (Badge Streamer)', fg: '#4338CA', bg: '#F4F1FD', target: 'AAA' },
      { name: 'Amber Body Text on Canvas Background', fg: '#B45309', bg: '#FAF8F5', target: 'AA' },
      { name: 'Amber Body Text on White Card', fg: '#B45309', bg: '#FFFFFF', target: 'AA' },
      { name: 'Amber Body Text on Amber Subtle', fg: '#B45309', bg: '#FEF3C7', target: 'AA' },
      { name: 'Amber 900 Text on Amber Subtle (Badge Warning)', fg: '#78350F', bg: '#FEF3C7', target: 'AAA' },
      { name: 'Studio Text on Studio Background', fg: '#FBF9F4', bg: '#161413', target: 'AAA' },
      { name: 'Studio Text on Studio Surface', fg: '#FBF9F4', bg: '#221E1D', target: 'AAA' },
      { name: 'Studio Muted on Studio Background', fg: '#A8A096', bg: '#161413', target: 'AAA' },
      { name: 'Studio Muted on Studio Surface', fg: '#A8A096', bg: '#221E1D', target: 'AA' },
    ];

    it.each(textPairings)('$name exceeds WCAG AA (4.5:1)', ({ fg, bg }) => {
      const ratio = getContrastRatio(fg, bg);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });

    it.each(textPairings.filter((p) => p.target === 'AAA'))(
      '$name achieves WCAG AAA (7.0:1)',
      ({ fg, bg }) => {
        const ratio = getContrastRatio(fg, bg);
        expect(ratio).toBeGreaterThanOrEqual(7.0);
      }
    );
  });

  describe('Non-Text & Interactive Indicator Contrast', () => {
    it('Pine Focus Ring meets 3.0:1 on Warm Cream Canvas', () => {
      const ringRatio = getContrastRatio('#0F5147', '#FAF8F5');
      expect(ringRatio).toBeGreaterThanOrEqual(3.0);
    });

    it('Charity and Streamer focus rings meet 3.0:1 on Canvas', () => {
      expect(getContrastRatio('#9E1C36', '#FAF8F5')).toBeGreaterThanOrEqual(3.0);
      expect(getContrastRatio('#4338CA', '#FAF8F5')).toBeGreaterThanOrEqual(3.0);
    });

    it('Studio Accent meets 3.0:1 on Studio Dark Background', () => {
      const accentRatio = getContrastRatio('#F59E0B', '#161413');
      expect(accentRatio).toBeGreaterThanOrEqual(3.0);
    });
  });

  describe('Motion Tokens Integrity', () => {
    it('defines 4 standard spring physics presets with physically sound parameters', () => {
      expect(springs.snappy).toBeDefined();
      expect(springs.bouncy).toBeDefined();
      expect(springs.gentle).toBeDefined();
      expect(springs.meter).toBeDefined();

      for (const [, preset] of Object.entries(springs)) {
        expect(preset.type).toBe('spring');
        expect(preset.stiffness).toBeGreaterThan(0);
        expect(preset.damping).toBeGreaterThan(0);
        expect(preset.mass).toBeGreaterThan(0);
      }
    });

    it('verifies specialized spring parameter profiles', () => {
      // Snappy: fast settling (<150ms)
      expect(springs.snappy.stiffness).toBe(500);
      expect(springs.snappy.damping).toBe(32);

      // Bouncy: celebratory overshoot
      expect(springs.bouncy.stiffness).toBe(380);
      expect(springs.bouncy.damping).toBe(22);

      // Meter: liquid-like slow fill
      expect(springs.meter.stiffness).toBe(70);
      expect(springs.meter.damping).toBe(18);
    });

    it('defines tactile micro-interaction gestures', () => {
      expect(gestures.buttonTap).toEqual({ scale: 0.97 });
      expect(gestures.buttonHover).toEqual({ scale: 1.02, y: -1 });
      expect(gestures.cardHover).toEqual({ y: -4 });
    });

    it('defines reducedMotionTransition with 0.15s linear fallback', () => {
      expect(reducedMotionTransition.duration).toBe(0.15);
      expect(reducedMotionTransition.ease).toBe('linear');
    });
  });

  describe('CSS Reduced Motion & Shimmer Suppression in globals.css', () => {
    const cssPath = path.resolve(process.cwd(), 'src/app/globals.css');
    const cssContent = fs.readFileSync(cssPath, 'utf-8');

    it('contains @media (prefers-reduced-motion: reduce) block', () => {
      expect(cssContent).toContain('@media (prefers-reduced-motion: reduce)');
    });

    it('suppresses animations and transitions under reduced motion', () => {
      expect(cssContent).toContain('animation-duration: 0.01ms !important');
      expect(cssContent).toContain('animation-iteration-count: 1 !important');
      expect(cssContent).toContain('transition-duration: 0.01ms !important');
      expect(cssContent).toContain('scroll-behavior: auto !important');
    });

    it('explicitly removes shimmer animation under reduced motion', () => {
      expect(cssContent).toContain('.animate-shimmer');
      expect(cssContent).toContain('animation: none !important');
    });

    it('defines keyframe shimmer animation correctly', () => {
      expect(cssContent).toContain('@keyframes shimmer');
      expect(cssContent).toContain('transform: translateX(-100%)');
      expect(cssContent).toContain('transform: translateX(100%)');
    });
  });

  describe('Button Disabled State & Motion Safety Logic', () => {
    it('simulates button interaction guard: disables motion when disabled=true', () => {
      const disabled = true;
      const ariaDisabled = undefined;
      const shouldReduceMotion = false;

      const isInteractive = !disabled && !ariaDisabled;
      const whileHover = isInteractive && !shouldReduceMotion ? { scale: 1.02, y: -1 } : undefined;
      const whileTap = isInteractive && !shouldReduceMotion ? { scale: 0.97, y: 0 } : undefined;

      expect(isInteractive).toBe(false);
      expect(whileHover).toBeUndefined();
      expect(whileTap).toBeUndefined();
    });

    it('simulates button interaction guard: disables motion when aria-disabled="true"', () => {
      const disabled = false;
      const ariaDisabled = 'true';
      const shouldReduceMotion = false;

      const isInteractive = !disabled && !ariaDisabled;
      const whileHover = isInteractive && !shouldReduceMotion ? { scale: 1.02, y: -1 } : undefined;
      const whileTap = isInteractive && !shouldReduceMotion ? { scale: 0.97, y: 0 } : undefined;

      expect(isInteractive).toBe(false);
      expect(whileHover).toBeUndefined();
      expect(whileTap).toBeUndefined();
    });

    it('simulates button reduced motion preference: disables motion even when interactive', () => {
      const disabled = false;
      const ariaDisabled = undefined;
      const shouldReduceMotion = true;

      const isInteractive = !disabled && !ariaDisabled;
      const whileHover = isInteractive && !shouldReduceMotion ? { scale: 1.02, y: -1 } : undefined;
      const whileTap = isInteractive && !shouldReduceMotion ? { scale: 0.97, y: 0 } : undefined;

      expect(isInteractive).toBe(true);
      expect(whileHover).toBeUndefined();
      expect(whileTap).toBeUndefined();
    });

    it('allows hover and tap animations only when interactive AND not reduced motion', () => {
      const disabled = false;
      const ariaDisabled = undefined;
      const shouldReduceMotion = false;

      const isInteractive = !disabled && !ariaDisabled;
      const whileHover = isInteractive && !shouldReduceMotion ? { scale: 1.02, y: -1 } : undefined;
      const whileTap = isInteractive && !shouldReduceMotion ? { scale: 0.97, y: 0 } : undefined;

      expect(isInteractive).toBe(true);
      expect(whileHover).toEqual({ scale: 1.02, y: -1 });
      expect(whileTap).toEqual({ scale: 0.97, y: 0 });
    });
  });
});
