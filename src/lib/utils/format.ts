/**
 * Utility functions for Indonesian formatting and data calculations.
 */

/**
 * Format currency amount to Indonesian Rupiah (IDR).
 * Example: 50000 -> "Rp 50.000"
 */
export function formatCurrencyIDR(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) {
    return 'Rp 0';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format regular number using Indonesian locale.
 * Example: 10000 -> "10.000"
 */
export function formatNumberID(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return new Intl.NumberFormat('id-ID').format(value);
}

/**
 * Calculate progress percentage for donation goals.
 * Handles edge cases: target <= 0, negative values, and capped/uncapped display.
 */
export function calculateProgressPercentage(current: number, target: number): {
  percentage: number;
  cappedPercentage: number;
  isCompleted: boolean;
} {
  if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(current) || current <= 0) {
    return {
      percentage: 0,
      cappedPercentage: 0,
      isCompleted: false,
    };
  }

  const rawPercentage = (current / target) * 100;
  const percentage = Math.round(rawPercentage);
  const cappedPercentage = Math.min(100, Math.max(0, percentage));
  const isCompleted = current >= target;

  return {
    percentage,
    cappedPercentage,
    isCompleted,
  };
}

/**
 * Clean and truncate untrusted donor strings without HTML rendering.
 * Safely handles multi-byte Unicode emojis without splitting surrogate pairs
 * and strips unprintable ASCII control characters.
 * Never use dangerouslySetInnerHTML on donor name or message.
 */
export function sanitizeDonorText(text: string | undefined | null, maxLength = 200): string {
  if (!text) return '';
  // Strip dangerous unprintable control characters, preserving normal whitespace
  const sanitized = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  const trimmed = sanitized.trim();
  // Array.from safely handles multi-byte Unicode graphemes & surrogate pairs (emojis)
  const chars = Array.from(trimmed);
  if (chars.length <= maxLength) {
    return trimmed;
  }
  return chars.slice(0, maxLength).join('');
}

