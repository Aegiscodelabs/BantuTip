import { describe, it, expect } from 'vitest';
import {
  formatCurrencyIDR,
  formatNumberID,
  calculateProgressPercentage,
  sanitizeDonorText,
} from './format';

describe('formatCurrencyIDR', () => {
  it('formats positive integers to Indonesian Rupiah correctly', () => {
    const formatted = formatCurrencyIDR(50000);
    expect(formatted).toContain('50.000');
    expect(formatted).toContain('Rp');
  });

  it('formats zero correctly', () => {
    const formatted = formatCurrencyIDR(0);
    expect(formatted).toContain('0');
  });

  it('returns Rp 0 for negative or invalid numbers', () => {
    expect(formatCurrencyIDR(-100)).toBe('Rp 0');
    expect(formatCurrencyIDR(NaN)).toBe('Rp 0');
    expect(formatCurrencyIDR(Infinity)).toBe('Rp 0');
  });
});

describe('formatNumberID', () => {
  it('formats numbers with thousand separators', () => {
    expect(formatNumberID(1000000)).toBe('1.000.000');
  });

  it('handles invalid numbers safely', () => {
    expect(formatNumberID(NaN)).toBe('0');
  });
});

describe('calculateProgressPercentage', () => {
  it('calculates standard progress percentage correctly', () => {
    const res = calculateProgressPercentage(2500000, 5000000);
    expect(res.percentage).toBe(50);
    expect(res.cappedPercentage).toBe(50);
    expect(res.isCompleted).toBe(false);
  });

  it('handles target <= 0 safely without division by zero', () => {
    const resZero = calculateProgressPercentage(100000, 0);
    expect(resZero.percentage).toBe(0);
    expect(resZero.cappedPercentage).toBe(0);
    expect(resZero.isCompleted).toBe(false);

    const resNegative = calculateProgressPercentage(100000, -500);
    expect(resNegative.percentage).toBe(0);
    expect(resNegative.cappedPercentage).toBe(0);
    expect(resNegative.isCompleted).toBe(false);
  });

  it('handles negative current amount safely', () => {
    const res = calculateProgressPercentage(-50000, 1000000);
    expect(res.percentage).toBe(0);
    expect(res.cappedPercentage).toBe(0);
    expect(res.isCompleted).toBe(false);
  });

  it('handles completed or exceeded target correctly', () => {
    const res = calculateProgressPercentage(6000000, 5000000);
    expect(res.percentage).toBe(120);
    expect(res.cappedPercentage).toBe(100);
    expect(res.isCompleted).toBe(true);
  });
});

describe('sanitizeDonorText', () => {
  it('trims leading and trailing whitespace', () => {
    expect(sanitizeDonorText('   Budi Santoso   ')).toBe('Budi Santoso');
  });

  it('truncates text that exceeds maximum length', () => {
    const longText = 'A'.repeat(300);
    const sanitized = sanitizeDonorText(longText, 50);
    expect(sanitized.length).toBe(50);
  });

  it('handles empty, null, or undefined gracefully', () => {
    expect(sanitizeDonorText(null)).toBe('');
    expect(sanitizeDonorText(undefined)).toBe('');
    expect(sanitizeDonorText('')).toBe('');
  });

  it('safely preserves emoji and UTF-8 multi-byte characters', () => {
    const textWithEmoji = 'Semangat streaming bang! 🎮🔥🎉';
    expect(sanitizeDonorText(textWithEmoji)).toBe(textWithEmoji);
  });

  it('safely truncates strings with complex emojis without splitting surrogate pairs', () => {
    // 5 emojis
    const emojis = '🎉🔥🚀💎👏';
    const truncated = sanitizeDonorText(emojis, 3);
    expect(truncated).toBe('🎉🔥🚀');
  });

  it('strips dangerous unprintable ASCII control characters', () => {
    const malicious = 'Halo\x00\x07\x1B Dunia\x7F!';
    expect(sanitizeDonorText(malicious)).toBe('Halo Dunia!');
  });

  it('preserves raw text safely without stripping harmless characters', () => {
    const rawInput = '<script>alert("test")</script>';
    // The sanitizer keeps it as a plain string so React can safely escape it as a text node
    expect(sanitizeDonorText(rawInput)).toBe(rawInput);
  });
});

