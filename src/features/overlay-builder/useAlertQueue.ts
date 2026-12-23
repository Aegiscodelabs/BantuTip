'use client';

import * as React from 'react';
import { DonationEvent } from '@/lib/integrations';

export type QueueState = 'IDLE' | 'ENTERING' | 'VISIBLE' | 'EXITING';

interface UseAlertQueueOptions {
  defaultDurationMs?: number;
  onAlertStart?: (alert: DonationEvent) => void;
  onAlertEnd?: (alert: DonationEvent) => void;
}

export function useAlertQueue(options: UseAlertQueueOptions = {}) {
  const { defaultDurationMs = 5000, onAlertStart, onAlertEnd } = options;

  const [queue, setQueue] = React.useState<DonationEvent[]>([]);
  const [currentAlert, setCurrentAlert] = React.useState<DonationEvent | null>(null);
  const [queueState, setQueueState] = React.useState<QueueState>('IDLE');

  // Stable references for callbacks and duration to prevent timer resets on re-render
  const onStartRef = React.useRef(onAlertStart);
  onStartRef.current = onAlertStart;

  const onEndRef = React.useRef(onAlertEnd);
  onEndRef.current = onAlertEnd;

  const durationRef = React.useRef(defaultDurationMs);
  durationRef.current = defaultDurationMs;

  // Bounded deduplication history (maximum 200 event IDs to prevent memory leaks)
  const seenEventIdsRef = React.useRef<string[]>([]);
  const seenSetRef = React.useRef<Set<string>>(new Set());

  // Timers
  const durationTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const exitSafetyTimerRef = React.useRef<NodeJS.Timeout | null>(null);

  const clearTimers = React.useCallback(() => {
    if (durationTimerRef.current) {
      clearTimeout(durationTimerRef.current);
      durationTimerRef.current = null;
    }
    if (exitSafetyTimerRef.current) {
      clearTimeout(exitSafetyTimerRef.current);
      exitSafetyTimerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  /**
   * Enqueues a new donation event. Deduplicates if eventId has already been seen.
   */
  const enqueue = React.useCallback((event: DonationEvent) => {
    if (seenSetRef.current.has(event.eventId)) {
      return false; // Deduplicated
    }

    // Add to bounded dedupe set
    seenSetRef.current.add(event.eventId);
    seenEventIdsRef.current.push(event.eventId);
    if (seenEventIdsRef.current.length > 200) {
      const oldestId = seenEventIdsRef.current.shift();
      if (oldestId) {
        seenSetRef.current.delete(oldestId);
      }
    }

    setQueue((prev) => [...prev, event]);
    return true;
  }, []);

  /**
   * Clears all pending alerts in queue.
   */
  const clearQueue = React.useCallback(() => {
    setQueue([]);
    // If currently visible or entering, trigger exit
    if (queueState === 'VISIBLE' || queueState === 'ENTERING') {
      clearTimers();
      setQueueState('EXITING');
      setCurrentAlert(null);
      // Wait for exit safety
      exitSafetyTimerRef.current = setTimeout(() => {
        setQueueState('IDLE');
      }, 500);
    } else if (queueState === 'IDLE') {
      setCurrentAlert(null);
    }
  }, [queueState, clearTimers]);

  /**
   * Called by Framer Motion's AnimatePresence onExitComplete
   */
  const handleExitComplete = React.useCallback(() => {
    if (exitSafetyTimerRef.current) {
      clearTimeout(exitSafetyTimerRef.current);
      exitSafetyTimerRef.current = null;
    }
    // Transition back to IDLE when exit finishes
    setQueueState((prev) => {
      if (prev === 'EXITING') {
        setCurrentAlert(null);
        return 'IDLE';
      }
      return prev;
    });
  }, []);

  const hasQueuedItems = queue.length > 0;
  const currentEventId = currentAlert?.eventId || null;

  // State Machine Driver Effect
  React.useEffect(() => {
    // 1. If IDLE and items exist in queue, consume the next item (FIFO)
    if (queueState === 'IDLE' && hasQueuedItems) {
      setQueue((prev) => {
        if (prev.length === 0) return prev;
        const nextItem = prev[0];
        setCurrentAlert(nextItem);
        setQueueState('VISIBLE');
        if (onStartRef.current) {
          onStartRef.current(nextItem);
        }
        return prev.slice(1);
      });
      return;
    }

    // 2. If VISIBLE, start duration countdown locked to durationRef
    if (queueState === 'VISIBLE' && currentAlert) {
      const activeAlertItem = currentAlert;
      const duration = durationRef.current;

      durationTimerRef.current = setTimeout(() => {
        if (onEndRef.current) {
          onEndRef.current(activeAlertItem);
        }
        setQueueState('EXITING');
        setCurrentAlert(null);

        // Safety fallback timer: if onExitComplete fails to trigger within 700ms, recover to IDLE
        exitSafetyTimerRef.current = setTimeout(() => {
          setQueueState('IDLE');
        }, 700);
      }, duration);

      return () => {
        if (durationTimerRef.current) {
          clearTimeout(durationTimerRef.current);
          durationTimerRef.current = null;
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueState, hasQueuedItems, currentEventId]);

  return {
    queue,
    queueCount: queue.length,
    currentAlert,
    queueState,
    enqueue,
    clearQueue,
    handleExitComplete,
  };
}

