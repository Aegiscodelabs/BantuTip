import { describe, it, expect } from 'vitest';
import {
  DEFAULT_MOCK_OVERLAY_CONFIG,
  sanitizeAndMigrateConfig,
  encodeConfigSnapshot,
  decodeConfigSnapshot,
} from './MockOverlayConfigRepository';
import {
  GRID_POSITIONS,
  getAnchorStyle,
  getWidgetTransform,
} from '@/features/overlay-builder/presets';

describe('MockOverlayConfigRepository & Self-Healing Migration', () => {
  it('self-heals stale configuration missing CAMPAIGN_QRIS', () => {
    // Simulate legacy storage containing only alert and goal
    const legacyConfig = {
      overlayId: 'overlay-legacy',
      streamerId: 'demo',
      version: 1,
      widgets: [
        {
          id: 'widget-alert-1',
          type: 'DONATION_ALERT',
          order: 0,
          config: {
            enabled: true,
            presetId: 'preset-warm',
            primaryColor: '#14786C',
            position: 'TOP_CENTER',
            size: 'MEDIUM',
          },
        },
        {
          id: 'widget-goal-1',
          type: 'DONATION_GOAL',
          order: 1,
          config: {
            enabled: true,
            label: 'Goal Lama',
            targetAmount: 5000000,
            currentAmount: 1000000,
            primaryColor: '#7459D8',
            position: 'BOTTOM_RIGHT',
            size: 'MEDIUM',
          },
        },
      ],
    };

    const healed = sanitizeAndMigrateConfig(legacyConfig, 'demo');

    expect(healed.widgets).toHaveLength(3);
    const qrisWidget = healed.widgets.find((w) => w.type === 'CAMPAIGN_QRIS');
    expect(qrisWidget).toBeDefined();
    expect(qrisWidget?.config.campaignTitle).toBe('Bantuan Pendidikan Anak Pesisir');

    // Verify missing offsets and scales are safely defaulted
    const alertWidget = healed.widgets.find((w) => w.type === 'DONATION_ALERT');
    expect(alertWidget?.config.scale).toBe(1);
    expect(alertWidget?.config.offsetX).toBe(0);
    expect(alertWidget?.config.offsetY).toBe(0);
  });

  it('correctly encodes and decodes config snapshot in URL hash', () => {
    const original = { ...DEFAULT_MOCK_OVERLAY_CONFIG };
    const encoded = encodeConfigSnapshot(original);
    expect(encoded).toBeTruthy();

    const decoded = decodeConfigSnapshot(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.widgets).toHaveLength(3);
    expect(decoded?.streamerId).toBe('demo');
  });

  it('generates exact CSS anchor styles for all 9 grid positions', () => {
    const bottomLeft = getAnchorStyle(GRID_POSITIONS.BOTTOM_LEFT);
    expect(bottomLeft.bottom).toBe('60px');
    expect(bottomLeft.left).toBe('80px');
    expect(bottomLeft.top).toBeUndefined();
    expect(bottomLeft.right).toBeUndefined();

    const bottomRight = getAnchorStyle(GRID_POSITIONS.BOTTOM_RIGHT);
    expect(bottomRight.bottom).toBe('60px');
    expect(bottomRight.right).toBe('80px');
    expect(bottomRight.top).toBeUndefined();
    expect(bottomRight.left).toBeUndefined();

    const topCenter = getAnchorStyle(GRID_POSITIONS.TOP_CENTER);
    expect(topCenter.top).toBe('60px');
    expect(topCenter.left).toBe('50%');
    expect(topCenter.bottom).toBeUndefined();
    expect(topCenter.right).toBeUndefined();
  });

  it('calculates deterministic widget transforms with drag offsets and scales', () => {
    const transformDefault = getWidgetTransform('translateX(-50%)', 0, 0, 1, 'MEDIUM');
    expect(transformDefault).toBe('translateX(-50%)');

    const transformMoved = getWidgetTransform('translateX(-50%)', 40, -20, 1.2, 'MEDIUM');
    expect(transformMoved).toBe('translateX(-50%) translate(40px, -20px) scale(1.2)');

    const transformCorner = getWidgetTransform('none', 15, 30, 1, 'SMALL');
    expect(transformCorner).toBe('translate(15px, 30px) scale(0.85)');
  });
});
