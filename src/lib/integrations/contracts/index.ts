/**
 * Domain types and integration contracts for Bantutip MVP 2.
 * Reference: docs/integrations/API-CONTRACT.md
 */

export type DonationKind = 'PERSONAL' | 'FUNDRAISING';

export type DonationEvent = {
  eventId: string;
  streamerId: string;
  type: DonationKind;
  donorName: string;
  amount: number;
  currency: string;
  message?: string;
  campaignId?: string;
  createdAt: string; // ISO-8601 timestamp
  source: 'LIVE' | 'TEST';
};

export type WidgetType = 'DONATION_ALERT' | 'DONATION_GOAL' | 'CAMPAIGN_QRIS';

export type WidgetPosition =
  | 'TOP_LEFT'
  | 'TOP_CENTER'
  | 'TOP_RIGHT'
  | 'CENTER_LEFT'
  | 'CENTER'
  | 'CENTER_RIGHT'
  | 'BOTTOM_LEFT'
  | 'BOTTOM_CENTER'
  | 'BOTTOM_RIGHT';

export type DonationAlertConfig = {
  enabled: boolean;
  presetId: string;
  primaryColor: string;
  position: WidgetPosition;
  size: 'SMALL' | 'MEDIUM' | 'LARGE';
  scale?: number; // 0.7 to 1.6 (default 1.0)
  durationMs: number;
  animation: 'FADE' | 'SLIDE' | 'SCALE';
  offsetX?: number; // Logical offset in 1920x1080 canvas coordinates
  offsetY?: number;
};

export type DonationGoalConfig = {
  enabled: boolean;
  label: string;
  targetAmount: number;
  currentAmount: number;
  primaryColor: string;
  position: WidgetPosition;
  size: 'SMALL' | 'MEDIUM' | 'LARGE';
  scale?: number; // 0.7 to 1.6 (default 1.0)
  variant?: 'modern' | 'card' | 'compact';
  offsetX?: number; // Logical offset in 1920x1080 canvas coordinates
  offsetY?: number;
};

export type CampaignQrisConfig = {
  enabled: boolean;
  campaignTitle: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  beneficiary: string;
  position: WidgetPosition;
  primaryColor: string;
  size: 'SMALL' | 'MEDIUM' | 'LARGE';
  scale?: number; // 0.7 to 1.6 (default 1.0)
  scanInstruction?: string;
  offsetX?: number; // Logical offset in 1920x1080 canvas coordinates
  offsetY?: number;
};

export type OverlayWidgetConfig =
  | { id: string; type: 'DONATION_ALERT'; order: number; config: DonationAlertConfig }
  | { id: string; type: 'DONATION_GOAL'; order: number; config: DonationGoalConfig }
  | { id: string; type: 'CAMPAIGN_QRIS'; order: number; config: CampaignQrisConfig };

export type OverlayConfig = {
  overlayId: string;
  streamerId: string;
  version: number;
  widgets: OverlayWidgetConfig[];
  updatedAt: string;
};

export interface OverlayConfigRepository {
  getConfig(streamerSlug: string): Promise<OverlayConfig>;
  saveConfig(streamerSlug: string, config: OverlayConfig): Promise<OverlayConfig>;
  resetConfig?(streamerSlug: string): Promise<OverlayConfig>;
}

export interface DonationEventSource {
  connect(streamerSlug: string, onEvent: (event: DonationEvent) => void): Promise<void>;
  disconnect(): void;
}

export type ApiError = {
  code: string;
  message: string;
  requestId?: string;
  details?: unknown;
};

