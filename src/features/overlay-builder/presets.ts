import * as React from 'react';
import { WidgetPosition } from '@/lib/integrations/contracts';

export interface AlertPreset {
  id: string;
  name: string;
  description: string;
  containerClass: string;
  badgeClass: string;
  accentDefault: string;
  previewClass: string;
}

export const ALERT_PRESETS: AlertPreset[] = [
  {
    id: 'preset-warm',
    name: 'Klasik Hangat',
    description: 'Permukaan putih bersih dengan bayangan lembut dan aksen pine terpercaya.',
    containerClass: 'bg-white text-stone-900 border border-stone-200 shadow-xl rounded-2xl',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    accentDefault: '#0F5147',
    previewClass: 'from-emerald-50 to-white text-stone-900',
  },
  {
    id: 'preset-cyber',
    name: 'Sunset Siaran',
    description: 'Estetika siaran malam bernuansa espresso hangat dengan aksen sunset iris.',
    containerClass: 'bg-[#1C1917] text-stone-100 border border-stone-700 shadow-xl rounded-2xl',
    badgeClass: 'bg-stone-800 text-indigo-300 border-indigo-700/60',
    accentDefault: '#4338CA',
    previewClass: 'from-[#1C1917] to-stone-900 text-white',
  },
  {
    id: 'preset-minimal',
    name: 'Kapsul Organik',
    description: 'Desain kapsul ringkas yang tidak menghalangi gameplay siaran.',
    containerClass: 'bg-stone-900 text-stone-100 border border-stone-700 shadow-lg rounded-full px-6 py-3',
    badgeClass: 'bg-stone-800/80 text-emerald-300 border-stone-700',
    accentDefault: '#10B981',
    previewClass: 'from-stone-900 to-stone-800 text-stone-100',
  },
  {
    id: 'preset-banner',
    name: 'Pita Selebrasi',
    description: 'Gaya pita memanjang dengan garis aksen tegas di tepi kiri dan nuansa pesta.',
    containerClass: 'bg-[#FAF8F5] text-stone-900 border-l-6 shadow-xl rounded-r-2xl rounded-l-xs border-amber-600',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    accentDefault: '#D97706',
    previewClass: 'from-amber-50 to-white text-stone-900',
  },
  {
    id: 'preset-emerald',
    name: 'Botanical Forest',
    description: 'Nuansa hijau botani hangat dengan gaya natural yang segar dan nyaman di mata.',
    containerClass: 'bg-[#15231F] text-stone-100 border border-emerald-700/60 shadow-xl rounded-2xl',
    badgeClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-600/40',
    accentDefault: '#0F5147',
    previewClass: 'from-[#15231F] to-stone-900 text-white',
  },
];

export interface GoalPreset {
  id: string;
  name: string;
  description: string;
}

export const GOAL_PRESETS: GoalPreset[] = [
  {
    id: 'modern',
    name: 'Bilah Modern',
    description: 'Bilah progres membulat bersih dengan persentase dinamis dan shimmer halus.',
  },
  {
    id: 'card',
    name: 'Kartu Statistik',
    description: 'Tampilan kartu lengkap dengan rincian sasaran, status capaian, dan ikon.',
  },
  {
    id: 'compact',
    name: 'Garis Ramping',
    description: 'Desain ultra-tipis hemat ruang untuk sudut siaran dan bingkai kamera.',
  },
];

export const COLOR_PALETTES = [
  { name: 'Teal Bantutip', value: '#0F766E' },
  { name: 'Indigo Siaran', value: '#6366F1' },
  { name: 'Rose Peduli', value: '#E11D48' },
  { name: 'Emerald Segar', value: '#10B981' },
  { name: 'Amber Hangat', value: '#F59E0B' },
  { name: 'Cyan Elektrik', value: '#06B6D4' },
];

export interface GridPositionDef {
  label: string;
  shortLabel: string;
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  transform: string;
}

export const GRID_POSITIONS: Record<WidgetPosition, GridPositionDef> = {
  TOP_LEFT: {
    label: 'Kiri Atas',
    shortLabel: '↖',
    top: '60px',
    left: '80px',
    transform: 'none',
  },
  TOP_CENTER: {
    label: 'Tengah Atas',
    shortLabel: '↑',
    top: '60px',
    left: '50%',
    transform: 'translateX(-50%)',
  },
  TOP_RIGHT: {
    label: 'Kanan Atas',
    shortLabel: '↗',
    top: '60px',
    right: '80px',
    transform: 'none',
  },
  CENTER_LEFT: {
    label: 'Kiri Tengah',
    shortLabel: '←',
    top: '50%',
    left: '80px',
    transform: 'translateY(-50%)',
  },
  CENTER: {
    label: 'Pusat Layar',
    shortLabel: '•',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
  },
  CENTER_RIGHT: {
    label: 'Kanan Tengah',
    shortLabel: '→',
    top: '50%',
    right: '80px',
    transform: 'translateY(-50%)',
  },
  BOTTOM_LEFT: {
    label: 'Kiri Bawah',
    shortLabel: '↙',
    bottom: '60px',
    left: '80px',
    transform: 'none',
  },
  BOTTOM_CENTER: {
    label: 'Tengah Bawah',
    shortLabel: '↓',
    bottom: '60px',
    left: '50%',
    transform: 'translateX(-50%)',
  },
  BOTTOM_RIGHT: {
    label: 'Kanan Bawah',
    shortLabel: '↘',
    bottom: '60px',
    right: '80px',
    transform: 'none',
  },
};

export const GRID_POSITION_KEYS: WidgetPosition[] = [
  'TOP_LEFT',
  'TOP_CENTER',
  'TOP_RIGHT',
  'CENTER_LEFT',
  'CENTER',
  'CENTER_RIGHT',
  'BOTTOM_LEFT',
  'BOTTOM_CENTER',
  'BOTTOM_RIGHT',
];

/**
 * Returns clean CSS anchor properties for an absolute-positioned widget on a 1920x1080 canvas.
 * Sets only the relevant axes (top OR bottom, left OR right) and ignores 'auto'.
 */
export function getAnchorStyle(posDef: GridPositionDef): React.CSSProperties {
  const style: React.CSSProperties = {
    position: 'absolute',
  };
  if (posDef.top && posDef.top !== 'auto') style.top = posDef.top;
  if (posDef.bottom && posDef.bottom !== 'auto') style.bottom = posDef.bottom;
  if (posDef.left && posDef.left !== 'auto') style.left = posDef.left;
  if (posDef.right && posDef.right !== 'auto') style.right = posDef.right;
  return style;
}

/**
 * Calculates deterministic CSS transform combining grid origin centering, user drag offset (X/Y), and widget scale.
 */
export function getWidgetTransform(
  baseTransform: string,
  offsetX: number = 0,
  offsetY: number = 0,
  scale: number = 1,
  size: 'SMALL' | 'MEDIUM' | 'LARGE' = 'MEDIUM'
): string {
  const sizeMultiplier = size === 'SMALL' ? 0.85 : size === 'LARGE' ? 1.2 : 1;
  const finalScale = Number(((scale || 1) * sizeMultiplier).toFixed(3));

  const parts: string[] = [];
  if (baseTransform && baseTransform !== 'none') {
    parts.push(baseTransform);
  }
  if (offsetX !== 0 || offsetY !== 0) {
    parts.push(`translate(${offsetX}px, ${offsetY}px)`);
  }
  if (finalScale !== 1) {
    parts.push(`scale(${finalScale})`);
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Returns the CSS transform-origin matching the widget's grid anchor.
 */
export function getTransformOrigin(pos?: WidgetPosition): string {
  switch (pos) {
    case 'TOP_LEFT':
      return 'top left';
    case 'TOP_CENTER':
      return 'top center';
    case 'TOP_RIGHT':
      return 'top right';
    case 'CENTER_LEFT':
      return 'center left';
    case 'CENTER':
      return 'center center';
    case 'CENTER_RIGHT':
      return 'center right';
    case 'BOTTOM_LEFT':
      return 'bottom left';
    case 'BOTTOM_CENTER':
      return 'bottom center';
    case 'BOTTOM_RIGHT':
      return 'bottom right';
    default:
      return 'center center';
  }
}
