import { describe, it, expect, vi } from 'vitest';
import { MockDonationEventSource } from './MockDonationEventSource';
import { DonationEvent } from '../../contracts';

describe('MockDonationEventSource', () => {
  it('subscribes listeners and broadcasts mock events', async () => {
    const eventSource = new MockDonationEventSource();
    const listener = vi.fn();

    await eventSource.connect('streamer-test', listener);

    const testEvent: DonationEvent = {
      eventId: 'evt-1',
      streamerId: 'streamer-test',
      type: 'PERSONAL',
      donorName: 'Donatur Hebat',
      amount: 50000,
      currency: 'IDR',
      message: 'Semangat!',
      createdAt: new Date().toISOString(),
      source: 'TEST',
    };

    eventSource.emitMockEvent('streamer-test', testEvent);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(testEvent);
  });

  it('creates test alert with source marked as TEST', () => {
    const testAlert = MockDonationEventSource.createTestAlert('streamer-test', {
      donorName: 'Test User',
      amount: 100000,
      message: 'Pesan uji coba',
    });

    expect(testAlert.source).toBe('TEST');
    expect(testAlert.donorName).toBe('Test User');
    expect(testAlert.amount).toBe(100000);
    expect(testAlert.message).toBe('Pesan uji coba');
    expect(testAlert.eventId).toMatch(/^test-evt-/);
  });

  it('disconnects listeners properly', async () => {
    const eventSource = new MockDonationEventSource();
    const listener = vi.fn();

    await eventSource.connect('streamer-test', listener);
    eventSource.disconnect();

    const testEvent = MockDonationEventSource.createTestAlert('streamer-test');
    eventSource.emitMockEvent('streamer-test', testEvent);

    expect(listener).not.toHaveBeenCalled();
  });
});

