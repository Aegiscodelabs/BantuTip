/**
 * Frontend integration entry point.
 * Centralizes contracts, adapters, and repositories.
 */

export * from './contracts';
export * from './adapters/mock/MockOverlayConfigRepository';
export * from './adapters/mock/MockDonationEventSource';

import { MockOverlayConfigRepository } from './adapters/mock/MockOverlayConfigRepository';
import { getMockDonationEventSource } from './adapters/mock/MockDonationEventSource';
import { OverlayConfigRepository, DonationEventSource } from './contracts';

// Default mock repositories for MVP 2 local development
let configRepoInstance: OverlayConfigRepository | null = null;

export function getOverlayConfigRepository(): OverlayConfigRepository {
  if (!configRepoInstance) {
    configRepoInstance = new MockOverlayConfigRepository();
  }
  return configRepoInstance;
}

export function getDonationEventSource(): DonationEventSource {
  return getMockDonationEventSource();
}

