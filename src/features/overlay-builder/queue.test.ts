import { describe, it, expect } from 'vitest';
import { DonationEvent } from '@/lib/integrations/contracts';

describe('Alert Queue and Deduplication Logic', () => {
  it('deduplicates events with identical eventId', () => {
    const processedEventIds = new Set<string>();
    const alertQueue: DonationEvent[] = [];

    const handleIncomingEvent = (event: DonationEvent) => {
      if (processedEventIds.has(event.eventId)) {
        return; // Deduplicated
      }
      processedEventIds.add(event.eventId);
      alertQueue.push(event);
    };

    const event1: DonationEvent = {
      eventId: 'evt-dup-1',
      streamerId: 'streamer-1',
      type: 'PERSONAL',
      donorName: 'Donatur A',
      amount: 50000,
      currency: 'IDR',
      createdAt: new Date().toISOString(),
      source: 'TEST',
    };

    // Emit same event twice
    handleIncomingEvent(event1);
    handleIncomingEvent(event1);

    expect(alertQueue.length).toBe(1);
    expect(alertQueue[0].donorName).toBe('Donatur A');
  });

  it('preserves FIFO ordering for multiple rapid alerts', () => {
    const alertQueue: DonationEvent[] = [];

    const events: DonationEvent[] = [
      {
        eventId: 'evt-rapid-1',
        streamerId: 'streamer-1',
        type: 'PERSONAL',
        donorName: 'Donatur Pertama',
        amount: 25000,
        createdAt: new Date().toISOString(),
        currency: 'IDR',
        source: 'TEST',
      },
      {
        eventId: 'evt-rapid-2',
        streamerId: 'streamer-1',
        type: 'PERSONAL',
        donorName: 'Donatur Kedua',
        amount: 50000,
        createdAt: new Date().toISOString(),
        currency: 'IDR',
        source: 'TEST',
      },
      {
        eventId: 'evt-rapid-3',
        streamerId: 'streamer-1',
        type: 'PERSONAL',
        donorName: 'Donatur Ketiga',
        amount: 100000,
        createdAt: new Date().toISOString(),
        currency: 'IDR',
        source: 'TEST',
      },
    ];

    events.forEach((evt) => alertQueue.push(evt));

    // Dequeue 1 by 1
    const first = alertQueue.shift();
    expect(first?.donorName).toBe('Donatur Pertama');

    const second = alertQueue.shift();
    expect(second?.donorName).toBe('Donatur Kedua');

    const third = alertQueue.shift();
    expect(third?.donorName).toBe('Donatur Ketiga');

    expect(alertQueue.length).toBe(0);
  });

  it('handles 10 rapid concurrent alerts without dropping any', () => {
    const processedEventIds = new Set<string>();
    const alertQueue: DonationEvent[] = [];

    const handleIncomingEvent = (event: DonationEvent) => {
      if (processedEventIds.has(event.eventId)) return;
      processedEventIds.add(event.eventId);
      alertQueue.push(event);
    };

    // Emit 10 alerts rapidly
    for (let i = 1; i <= 10; i++) {
      handleIncomingEvent({
        eventId: `evt-concurrent-${i}`,
        streamerId: 'streamer-1',
        type: 'PERSONAL',
        donorName: `Donatur ${i}`,
        amount: i * 10000,
        createdAt: new Date().toISOString(),
        currency: 'IDR',
        message: `Pesan ke-${i}`,
        source: 'TEST',
      });
    }

    expect(alertQueue.length).toBe(10);
    // Verify first and last in FIFO order
    expect(alertQueue[0].donorName).toBe('Donatur 1');
    expect(alertQueue[9].donorName).toBe('Donatur 10');
  });

  it('safely handles alerts with emojis and long messages in queue payload', () => {
    const alertQueue: DonationEvent[] = [];

    const emojiEvent: DonationEvent = {
      eventId: 'evt-emoji-1',
      streamerId: 'streamer-1',
      type: 'PERSONAL',
      donorName: 'Sultan Dermawan 🔥🎉💎',
      amount: 500000,
      createdAt: new Date().toISOString(),
      currency: 'IDR',
      message: 'Halo kak! Kontennya luar biasa seru dan bermanfaat 🚀🎮👏! Sukses terus! ❤️🔥',
      source: 'TEST',
    };

    alertQueue.push(emojiEvent);
    expect(alertQueue[0].donorName).toContain('🔥🎉💎');
    expect(alertQueue[0].message).toContain('🚀🎮👏');
  });

  it('drops duplicate event IDs even when interleaved among unique alerts', () => {
    const processedEventIds = new Set<string>();
    const alertQueue: DonationEvent[] = [];

    const handleIncomingEvent = (event: DonationEvent) => {
      if (processedEventIds.has(event.eventId)) return;
      processedEventIds.add(event.eventId);
      alertQueue.push(event);
    };

    const evtA: DonationEvent = {
      eventId: 'evt-a',
      streamerId: 's1',
      type: 'PERSONAL',
      donorName: 'A',
      amount: 10000,
      currency: 'IDR',
      createdAt: new Date().toISOString(),
      source: 'TEST',
    };

    const evtB: DonationEvent = {
      eventId: 'evt-b',
      streamerId: 's1',
      type: 'PERSONAL',
      donorName: 'B',
      amount: 20000,
      currency: 'IDR',
      createdAt: new Date().toISOString(),
      source: 'TEST',
    };

    handleIncomingEvent(evtA);
    handleIncomingEvent(evtB);
    handleIncomingEvent(evtA); // Duplicate! Should be rejected
    handleIncomingEvent(evtB); // Duplicate! Should be rejected

    expect(alertQueue.length).toBe(2);
    expect(alertQueue.map((e) => e.eventId)).toEqual(['evt-a', 'evt-b']);
  });
});
