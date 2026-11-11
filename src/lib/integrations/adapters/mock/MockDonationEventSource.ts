import { DonationEvent, DonationEventSource } from '../../contracts';

type EventListener = (event: DonationEvent) => void;

const EVENT_CHANNEL_NAME = 'bantutip_overlay_events';

/**
 * Mock implementation of DonationEventSource.
 * Supports local mock event subscription, simulation, test alert triggers,
 * and cross-tab/cross-window synchronization via BroadcastChannel.
 */
export class MockDonationEventSource implements DonationEventSource {
  private listeners: Map<string, Set<EventListener>> = new Map();
  private activeSlug: string | null = null;
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel(EVENT_CHANNEL_NAME);
        this.channel.onmessage = (messageEvent) => {
          const data = messageEvent.data;
          if (data && data.type === 'DONATION_EVENT' && data.streamerSlug && data.event) {
            this.dispatchLocal(data.streamerSlug, data.event);
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  async connect(streamerSlug: string, onEvent: EventListener): Promise<void> {
    this.activeSlug = streamerSlug;
    if (!this.listeners.has(streamerSlug)) {
      this.listeners.set(streamerSlug, new Set());
    }
    this.listeners.get(streamerSlug)?.add(onEvent);
  }

  disconnect(): void {
    if (this.activeSlug && this.listeners.has(this.activeSlug)) {
      this.listeners.delete(this.activeSlug);
    }
    this.activeSlug = null;
  }

  private dispatchLocal(streamerSlug: string, event: DonationEvent): void {
    const slugListeners = this.listeners.get(streamerSlug);
    if (slugListeners) {
      slugListeners.forEach((listener) => {
        try {
          listener(event);
        } catch (err) {
          console.error('[MockDonationEventSource] Listener error:', err);
        }
      });
    }
  }

  /**
   * Broadcast a mock or test donation event to active listeners locally and across tabs.
   */
  emitMockEvent(streamerSlug: string, event: DonationEvent): void {
    // 1. Dispatch to local listeners in current tab
    this.dispatchLocal(streamerSlug, event);

    // 2. Broadcast across tabs (e.g. from Customizer tab to Overlay / OBS tab)
    if (this.channel) {
      try {
        this.channel.postMessage({
          type: 'DONATION_EVENT',
          streamerSlug,
          event,
        });
      } catch (err) {
        console.warn('[MockDonationEventSource] Broadcast error:', err);
      }
    }
  }

  /**
   * Helper to create a structured test event.
   * Marked explicitly with source: 'TEST'.
   */
  static createTestAlert(
    streamerId: string,
    overrides?: Partial<Omit<DonationEvent, 'eventId' | 'source'>>
  ): DonationEvent {
    return {
      eventId: `test-evt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      streamerId,
      type: 'PERSONAL',
      donorName: overrides?.donorName || 'Kawan Baik',
      amount: overrides?.amount ?? 25000,
      currency: 'IDR',
      message: overrides?.message ?? 'Semangat live streaming-nya! Terus berkarya.',
      createdAt: new Date().toISOString(),
      source: 'TEST',
    };
  }
}

// Global singleton instance for local dev event bus
let globalMockEventSourceInstance: MockDonationEventSource | null = null;

export function getMockDonationEventSource(): MockDonationEventSource {
  if (!globalMockEventSourceInstance) {
    globalMockEventSourceInstance = new MockDonationEventSource();
  }
  return globalMockEventSourceInstance;
}
