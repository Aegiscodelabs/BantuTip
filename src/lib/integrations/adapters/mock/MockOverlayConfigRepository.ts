import {
  OverlayConfig,
  OverlayConfigRepository,
  OverlayWidgetConfig,
} from '../../contracts';

export const DEFAULT_MOCK_OVERLAY_CONFIG: OverlayConfig = {
  overlayId: 'overlay-mock-default',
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
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        durationMs: 5000,
        animation: 'SLIDE',
      },
    },
    {
      id: 'widget-goal-1',
      type: 'DONATION_GOAL',
      order: 1,
      config: {
        enabled: true,
        label: 'Target Streamer: Upgrade Mikrofon',
        targetAmount: 5000000,
        currentAmount: 2350000,
        primaryColor: '#89501B',
        position: 'BOTTOM_RIGHT',
        size: 'MEDIUM',
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        variant: 'modern',
      },
    },
    {
      id: 'widget-qris-1',
      type: 'CAMPAIGN_QRIS',
      order: 2,
      config: {
        enabled: true,
        campaignTitle: 'Bantuan Pendidikan Anak Pesisir',
        category: 'Pendidikan',
        targetAmount: 25000000,
        currentAmount: 14250000,
        beneficiary: '120 Siswa Pesisir Kepulauan',
        position: 'BOTTOM_LEFT',
        primaryColor: '#914452',
        size: 'MEDIUM',
        scale: 1,
        offsetX: 0,
        offsetY: 0,
        scanInstruction: 'Pindai untuk informasi program sosial kemanusiaan',
      },
    },
  ],
  updatedAt: new Date().toISOString(),
};

const STORAGE_PREFIX = 'bantutip_overlay_config_v4_';
const OLD_STORAGE_PREFIXES = [
  'bantutip_overlay_config_v3_',
  'bantutip_overlay_config_v2_',
  'bantutip_overlay_config_v1_',
];
const BROADCAST_CHANNEL_NAME = 'bantutip_overlay_sync';

/**
 * Self-healing sanitizer and migrator.
 * Guarantees that any config loaded from storage always contains all 3 core widgets
 * (DONATION_ALERT, DONATION_GOAL, CAMPAIGN_QRIS) with valid offsets, scales, and anchors.
 */
export function sanitizeAndMigrateConfig(rawConfig: unknown, streamerSlug: string): OverlayConfig {
  if (!rawConfig || typeof rawConfig !== 'object') {
    return {
      ...DEFAULT_MOCK_OVERLAY_CONFIG,
      streamerId: streamerSlug,
      updatedAt: new Date().toISOString(),
    };
  }

  const record = rawConfig as Record<string, unknown>;
  const existingWidgets = Array.isArray(record.widgets) ? (record.widgets as OverlayWidgetConfig[]) : [];
  const defaultWidgets = DEFAULT_MOCK_OVERLAY_CONFIG.widgets;

  // Guarantee all default widgets exist with safe fallback properties
  const mergedWidgets: OverlayWidgetConfig[] = defaultWidgets.map((def) => {
    const found = existingWidgets.find((w) => w.type === def.type);
    if (!found) {
      return JSON.parse(JSON.stringify(def));
    }

    return {
      ...def,
      ...found,
      id: found.id || def.id,
      order: typeof found.order === 'number' ? found.order : def.order,
      config: {
        ...def.config,
        ...(found.config || {}),
        scale: typeof found.config?.scale === 'number' && !isNaN(found.config.scale) ? found.config.scale : 1,
        offsetX: typeof found.config?.offsetX === 'number' && !isNaN(found.config.offsetX) ? found.config.offsetX : 0,
        offsetY: typeof found.config?.offsetY === 'number' && !isNaN(found.config.offsetY) ? found.config.offsetY : 0,
        enabled: typeof found.config?.enabled === 'boolean' ? found.config.enabled : true,
      },
    } as OverlayWidgetConfig;
  });

  // Preserve any additional widgets if defined
  const additionalWidgets = existingWidgets.filter(
    (w) => !defaultWidgets.some((def) => def.type === w.type)
  );

  return {
    overlayId: (typeof record.overlayId === 'string' && record.overlayId) || `overlay-${streamerSlug}`,
    streamerId: streamerSlug,
    version: typeof record.version === 'number' ? record.version : 1,
    widgets: [...mergedWidgets, ...additionalWidgets],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Encodes an OverlayConfig snapshot into a URL-safe Base64 string for OBS Browser Source URLs.
 */
export function encodeConfigSnapshot(config: OverlayConfig): string {
  try {
    const json = JSON.stringify(config);
    if (typeof window !== 'undefined') {
      return window.btoa(encodeURIComponent(json));
    }
    return Buffer.from(encodeURIComponent(json)).toString('base64');
  } catch (err) {
    console.error('Failed to encode config snapshot:', err);
    return '';
  }
}

/**
 * Decodes an OverlayConfig snapshot from a URL-safe Base64 string.
 */
export function decodeConfigSnapshot(snapshotStr: string): OverlayConfig | null {
  try {
    const raw = snapshotStr.replace(/^#cfg=/, '').replace(/^cfg=/, '');
    if (!raw) return null;
    let json = '';
    if (typeof window !== 'undefined') {
      json = decodeURIComponent(window.atob(raw));
    } else {
      json = decodeURIComponent(Buffer.from(raw, 'base64').toString('utf8'));
    }
    const parsed = JSON.parse(json);
    if (parsed && typeof parsed === 'object') {
      return sanitizeAndMigrateConfig(parsed, parsed.streamerId || 'demo');
    }
    return null;
  } catch (err) {
    console.error('Failed to decode config snapshot:', err);
    return null;
  }
}

/**
 * Unified Local Mock Repository with LocalStorage Persistence & Real-time BroadcastChannel sync.
 */
export class MockOverlayConfigRepository implements OverlayConfigRepository {
  private inMemoryCache: Map<string, OverlayConfig> = new Map();
  private broadcastChannel: BroadcastChannel | null = null;

  constructor() {
    this.inMemoryCache.set('demo', { ...DEFAULT_MOCK_OVERLAY_CONFIG });

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      } catch {
        this.broadcastChannel = null;
      }
    }
  }

  async getConfig(streamerSlug: string): Promise<OverlayConfig> {
    // 1. Try reading from latest localStorage prefix
    if (typeof window !== 'undefined') {
      try {
        let stored = localStorage.getItem(`${STORAGE_PREFIX}${streamerSlug}`);

        // If not found in v4, check older prefixes for smooth migration
        if (!stored) {
          for (const oldPrefix of OLD_STORAGE_PREFIXES) {
            const oldStored = localStorage.getItem(`${oldPrefix}${streamerSlug}`);
            if (oldStored) {
              stored = oldStored;
              // Clean up old key
              try {
                localStorage.removeItem(`${oldPrefix}${streamerSlug}`);
              } catch {}
              break;
            }
          }
        }

        if (stored) {
          const parsed = JSON.parse(stored);
          const sanitized = sanitizeAndMigrateConfig(parsed, streamerSlug);
          this.inMemoryCache.set(streamerSlug, sanitized);
          // Persist sanitized version under latest prefix
          localStorage.setItem(`${STORAGE_PREFIX}${streamerSlug}`, JSON.stringify(sanitized));
          return JSON.parse(JSON.stringify(sanitized));
        }
      } catch (err) {
        console.warn('LocalStorage read error, falling back to memory:', err);
      }
    }

    // 2. Check in-memory cache
    const existing = this.inMemoryCache.get(streamerSlug);
    if (existing) {
      return JSON.parse(JSON.stringify(existing));
    }

    // 3. Fallback to default initialized config
    const initialConfig: OverlayConfig = {
      ...DEFAULT_MOCK_OVERLAY_CONFIG,
      streamerId: streamerSlug,
      updatedAt: new Date().toISOString(),
    };
    this.inMemoryCache.set(streamerSlug, initialConfig);
    return JSON.parse(JSON.stringify(initialConfig));
  }

  async saveConfig(streamerSlug: string, config: OverlayConfig): Promise<OverlayConfig> {
    const sanitized = sanitizeAndMigrateConfig(config, streamerSlug);
    const updated: OverlayConfig = {
      ...sanitized,
      version: (sanitized.version || 0) + 1,
      updatedAt: new Date().toISOString(),
    };

    // 1. Update in-memory
    this.inMemoryCache.set(streamerSlug, updated);

    // 2. Persist to localStorage
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${streamerSlug}`, JSON.stringify(updated));
      } catch (err) {
        console.warn('LocalStorage save error:', err);
      }
    }

    // 3. Broadcast to all open tabs / windows in real time
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({
          type: 'CONFIG_UPDATED',
          streamerSlug,
          config: updated,
        });
      } catch (err) {
        console.warn('BroadcastChannel error:', err);
      }
    }

    return JSON.parse(JSON.stringify(updated));
  }

  async resetConfig(streamerSlug: string): Promise<OverlayConfig> {
    const freshConfig: OverlayConfig = {
      ...DEFAULT_MOCK_OVERLAY_CONFIG,
      streamerId: streamerSlug,
      version: 1,
      updatedAt: new Date().toISOString(),
    };

    this.inMemoryCache.set(streamerSlug, freshConfig);

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`${STORAGE_PREFIX}${streamerSlug}`, JSON.stringify(freshConfig));
      } catch (err) {
        console.warn('LocalStorage reset error:', err);
      }
    }

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({
          type: 'CONFIG_UPDATED',
          streamerSlug,
          config: freshConfig,
        });
      } catch (err) {
        console.warn('BroadcastChannel reset broadcast error:', err);
      }
    }

    return JSON.parse(JSON.stringify(freshConfig));
  }
}
