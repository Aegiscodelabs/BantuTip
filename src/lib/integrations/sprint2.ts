import { clip } from './clip';
export const anonymousName = 'Orang Baik';
export const demoCredentials = {
  email: 'raka@contoh.test',
  password: 'BantuTipDemo2',
};
export const paymentLifetime = 15 * 60 * 1000;
export const mediaDuration = 20_000;
export const demoMediaUrl = 'https://media.contoh.test/clip-demo';

export type Profile = {
  name: string;
  slug: string;
  bio: string;
  active: boolean;
  avatar?: string;
};
export const avatarDataPattern =
  /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i;
export type Payout = {
  name: string;
  bank: string;
  lastFour: string;
  nameCheck: boolean;
  submittedAt?: number;
  verification: 'draft' | 'checking' | 'matched' | 'mismatch';
};
export type CheckoutInput = {
  amount: number;
  email: string;
  name: string;
  message: string;
  hidden: boolean;
  consent: boolean;
  mediaUrl: string;
};
export type PaymentStatus = 'pending' | 'success' | 'failed' | 'expired';
export type PublicDonation = {
  name: string;
  hidden: boolean;
  amount: number;
  message: string;
};
export type PaymentReceipt = PublicDonation & {
  id: string;
  status: PaymentStatus;
  expiresAt: number;
  hasMedia: boolean;
  clipUrl?: string;
};
type Contribution = PublicDonation & {
  paidAt?: number;
  id: string;
  identity: string;
};
export type Withdrawal = {
  id: string;
  amount: number;
  percent: number;
  status: 'processing' | 'success' | 'failed';
};
export type MediaStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'playing'
  | 'finished';
export type MediaItem = {
  clipUrl?: string;
  id: string;
  name: string;
  amount: number;
  status: MediaStatus;
  durationMs?: number;
  endsAt?: number;
};
export type AlertItem = PublicDonation & { id: string };
export type WidgetId =
  | 'timer'
  | 'poll'
  | 'boss'
  | 'wheel'
  | 'combo'
  | 'ticker'
  | 'alert'
  | 'goal'
  | 'leaderboard'
  | 'qr'
  | 'media';
export type Widget = {
  locked?: boolean;
  speed?:number;
  hitPoints?:number;
  choices?:string[];
  caption?:string;
  id: WidgetId;
  visible: boolean;
  title: string;
  color: string;
  font: 'brand' | 'system';
  x: number;
  y: number;
  width: number;
  height: number;
  preset?: string;
  effect?: 'scale' | 'slide' | 'fade';
};
export type Activity = {
  bonus: number;
  a: number;
  b: number;
  streak: number;
  last: number;
  spin: number;
  turns: number;
  damage: number;
};
export const blankActivity: Activity = {
  bonus: 0,
  a: 0,
  b: 0,
  streak: 0,
  last: 0,
  spin: 0,
  turns: 0,
  damage: 0,
};
export type TimerRules = {
  goalHours?: number;
  warningMinutes?: number;
  rate: number;
  secondsPerTip: number;
  initialMinutes: number;
  capHours: number;
};
export type TimerCommand =
  | TimerRules
  | 'start'
  | 'pause'
  | 'end'
  | { add: number };
export type Period = 'all' | 'month' | 'session';
export type StudioLayout = {
  period?: Period;
  sessionStart?: number;
  sessionEnd?: number;
  pausedAt?: number;
  pausedMs?: number;
  alertVolume?: number;
  mediaVolume?: number;
  mediaSeconds?: number;
  goalHours?: number;
  warningMinutes?: number;
  capHours?: number;
  history?: { name: string; amount: number; seconds: number }[];
  rate?: number;
  secondsPerTip?: number;
  initialMinutes?: number;
  activity?: Activity;
  until?: number;
  frozen?: number;
  hideAmount?: boolean;
  widgets: Widget[];
  target: number;
  alertSeconds: number;
  mediaEnabled: boolean;
};
export type Rank = {
  supporterSlug?: string;
  rank: number;
  name: string;
  hidden: boolean;
  amount: number;
};
export type PublicSnapshot = {
  mediaSeconds?: number;
  target?: number;
  profile: Profile;
  recent?: Pick<Rank, 'name' | 'amount'>[];
  ranks: Rank[];
  periods?: Record<Period, Rank[]>;
  total: number;
  mediaEnabled: boolean;
};
export type OutputSnapshot = PublicSnapshot & {
  layout: StudioLayout;
  media: MediaItem | undefined;
  broadcast?: { alert: AlertItem; startedAt: number; endsAt: number };
};
export type StreamerSnapshot = {
  profile: Profile;
  payout: Payout;
  step: number;
  available: number;
  holding: number;
  total: number;
  withdrawals: Withdrawal[];
  alerts: AlertItem[];
  media: MediaItem[];
  layout: StudioLayout;
  recent?: Pick<Rank, 'name' | 'amount'>[];
  ranks: Rank[];
  periods?: Record<Period, Rank[]>;
  broadcast?: OutputSnapshot['broadcast'];
};

export interface Sprint2Port {
  subscribe(listener: () => void): () => void;
  signIn(email: string, password: string, register: boolean): Promise<void>;
  isSignedIn(): boolean;
  signOut(): void;
  streamer(): Promise<StreamerSnapshot>;
  directory(): Promise<PublicSnapshot | null>;
  publicProfile(slug: string): Promise<PublicSnapshot | null>;
  output(slug?: string): Promise<OutputSnapshot | null>;
  saveProfile(profile: Omit<Profile, 'active'>): Promise<void>;
  saveIdentity(name: string): Promise<void>;
  saveDestination(
    bank: string,
    lastFour: string,
    check: boolean,
  ): Promise<boolean>;
  submitPayout(): Promise<void>;
  verifyPayout(result: 'matched' | 'mismatch'): Promise<void>;
  activateLink(): Promise<void>;
  createPayment(slug: string, input: CheckoutInput): Promise<PaymentReceipt>;
  payment(
    slug: string,
    outcome?: Exclude<PaymentStatus, 'pending'>,
  ): Promise<PaymentReceipt | null>;
  clearAttempt(slug: string): void;
  timer(command: TimerCommand): Promise<void>;
  saveLayout(layout: StudioLayout): Promise<void>;
  alert(id: string, show: boolean): Promise<boolean>;
  media(
    id: string,
    action: 'approve' | 'reject' | 'play' | 'stop',
  ): Promise<void>;
  withdraw(percent: number, available: number): Promise<void>;
  resolveWithdrawal(id: string, status: 'success' | 'failed'): Promise<void>;
}

export type DemoState = {
  salt: string;
  account?: { emailKey: string; passwordKey: string };
  profile: Profile;
  payout: Payout;
  step: number;
  payments: Record<string, PaymentReceipt & { identity: string }>;
  contributions: Contribution[];
  appliedPaymentIds: string[];
  emittedAlertIds: string[];
  alerts: AlertItem[];
  withdrawals: Withdrawal[];
  media: MediaItem[];
  layout: StudioLayout;
  broadcast?: OutputSnapshot['broadcast'];
};

export const widgetNames: Record<WidgetId, string> = {
  timer: 'Subathon',
  poll: 'Polling',
  boss: 'Boss bar',
  wheel: 'Roda tantangan',
  combo: 'Kombo',
  ticker: 'Teks berjalan',
  alert: 'Alert donasi',
  goal: 'Target donasi',
  leaderboard: 'Leaderboard',
  qr: 'QR profil',
  media: 'Media Share',
};

export function defaultLayout(): StudioLayout {
  const widgets: Widget[] = [
    {
      id: 'alert',
      title: 'Dukungan baru',
      x: 436,
      y: 125,
      width: 880,
      height: 220,
    },
    {
      id: 'goal',
      title: 'Target komunitas',
      x: 54,
      y: 855,
      width: 720,
      height: 165,
    },
    {
      id: 'leaderboard',
      title: 'Pendukung Teratas',
      x: 1270,
      y: 355,
      width: 600,
      height: 320,
    },
    {
      id: 'qr',
      title: 'Dukung streamer',
      x: 1280,
      y: 710,
      width: 590,
      height: 320,
    },
    { id: 'timer', title: 'Subathon', x: 35, y: 59, width: 370, height: 155 },
    {
      id: 'ticker',
      title: 'Terima kasih sudah menemani siaran!',
      x: 130,
      y: 960,
      width: 1660,
      height: 100,
    },
    {
      id: 'boss',
      title: 'Raja Ngaret',
      x: 700,
      y: 810,
      width: 620,
      height: 158,
    },
    { id: 'combo', title: 'KOMBO!', x: 50, y: 278, width: 330, height: 129 },
    {
      id: 'poll',
      title: 'Horor / Balapan',
      x: 30,
      y: 490,
      width: 510,
      height: 217,
    },
    {
      id: 'wheel',
      title: 'Tantangan',
      x: 1300,
      y: 336,
      width: 450,
      height: 360,
    },
    {
      id: 'media',
      title: 'Media Share',
      x: 422,
      y: 355,
      width: 680,
      height: 476,
    },
  ].map((widget) => ({
    ...widget,
    id: widget.id as WidgetId,
    color: '#ffd05a',
    font: 'brand',
    visible: ['timer', 'alert', 'qr', 'goal', 'leaderboard'].includes(
      widget.id,
    ),
  }));
  return { widgets, target: 2_000_000, alertSeconds: 6, mediaEnabled: true };
}

export function initialDemo(salt: string): DemoState {
  return {
    salt,
    profile: {
      name: 'RakaLive',
      slug: 'rakalive',
      bio: 'Gaming & obrolan bersama komunitas. Terima kasih sudah ikut menghidupkan siaran ini.',
      active: false,
    },
    payout: {
      name: '',
      bank: 'BCA',
      lastFour: '',
      nameCheck: false,
      verification: 'draft',
    },
    step: 0,
    payments: {},
    appliedPaymentIds: [],
    emittedAlertIds: [],
    alerts: [],
    withdrawals: [],
    media: [],
    layout: defaultLayout(),
    contributions: [
      ['Bima', 400_000],
      ['Citra', 225_000],
      ['Aruna', 125_000],
      [anonymousName, 100_000],
      [anonymousName, 50_000],
    ].map(([name, amount], index) => ({
      id: `history-${index}`,
      identity: `fixture-${index}`,
      name: String(name),
      amount: Number(amount),
      hidden: name === anonymousName,
      message: '',
    })),
  };
}

export function publicDonation(
  input: Pick<CheckoutInput, 'amount' | 'name' | 'hidden' | 'message'>,
): PublicDonation {
  const name = input.name.trim().slice(0, 48);
  const hidden = input.hidden || !name || /[^\s@]+@[^\s@]+\.[^\s@]+/.test(name);
  return {
    hidden,
    name: hidden ? anonymousName : name,
    amount: input.amount,
    message: input.message
      .trim()
      .slice(0, 160)
      .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email disembunyikan]'),
  };
}

export function isEmail(email: string) {
  return (
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    email.trim().length <= 120
  );
}

export function validateCheckout(input: CheckoutInput) {
  if (
    !Number.isSafeInteger(input.amount) ||
    input.amount < 10_000 ||
    input.amount > 10_000_000
  ) {
    throw new Error('Masukkan nominal Rp10.000 sampai Rp10.000.000.');
  }
  if (!isEmail(input.email))
    throw new Error('Masukkan alamat email yang valid.');
  if (!input.consent)
    throw new Error('Setujui penggunaan data untuk melanjutkan.');
  if (
    input.mediaUrl &&
    input.mediaUrl.trim() !== demoMediaUrl &&
    !clip(input.mediaUrl)
  )
    throw new Error('Gunakan tautan YouTube atau SoundCloud publik.');
}

export function rankPeriods(state: DemoState, now = new Date()) {
  const month = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const since = state.layout.sessionStart;
  const end =
    state.layout.sessionEnd ??
    (state.layout.until
      ? state.layout.until + (state.layout.activity?.bonus ?? 0)
      : Infinity);
  return {
    all: publicRanks(state.contributions),
    month: publicRanks(
      state.contributions.filter(
        (c) => c.paidAt !== undefined && c.paidAt >= month,
      ),
    ),
    session: publicRanks(
      state.contributions.filter(
        (c) =>
          c.paidAt !== undefined &&
          since !== undefined &&
          c.paidAt >= since &&
          c.paidAt < end,
      ),
    ),
  };
}
export function publicRanks(contributions: Contribution[]): Rank[] {
  const entries = new Map<string, Omit<Rank, 'rank'>>();
  contributions.forEach(({ id, identity, name, hidden, amount }) => {
    const key = hidden ? `hidden:${id}` : `public:${identity}`;
    const previous = entries.get(key);
    const slug =
      !hidden &&
      ['bimasatria', 'citradewi', 'arunaputri'].find(
        (_, i) => identity === 'fixture-' + i && id === 'history-' + i,
      );
    entries.set(key, {
      ...(slug ? { supporterSlug: slug } : {}),
      name,
      hidden,
      amount: amount + (previous?.amount ?? 0),
    });
  });
  const sorted = [...entries.values()].sort((a, b) => b.amount - a.amount);
  let rank = 0;
  return sorted.map((entry, index) => {
    if (entry.amount !== sorted[index - 1]?.amount) rank = index + 1;
    return { ...entry, rank };
  });
}

export function money(state: DemoState) {
  const total = state.contributions.reduce((sum, row) => sum + row.amount, 0);
  const holding = state.withdrawals
    .filter((row) => row.status === 'processing')
    .reduce((sum, row) => sum + row.amount, 0);
  const withdrawn = state.withdrawals
    .filter((row) => row.status === 'success')
    .reduce((sum, row) => sum + row.amount, 0);
  return { total, holding, available: total - holding - withdrawn };
}

export function resolvePayment(
  state: DemoState,
  id: string,
  outcome: Exclude<PaymentStatus, 'pending'>,
  now: number,
) {
  const payment = state.payments[id];
  if (!payment || payment.status !== 'pending') return;
  payment.status = now >= payment.expiresAt ? 'expired' : outcome;
  if (payment.status !== 'success' || state.appliedPaymentIds.includes(id))
    return;
  const { name, hidden, amount, message, identity } = payment;
  const alert = { id, name, hidden, amount, message };
  const enabled = (key: WidgetId) =>
    state.layout.widgets.some((w) => w.visible && w.id === key);
  const activity = (state.layout.activity ??= { ...blankActivity });
  if (
    enabled('timer') &&
    state.layout.until &&
    state.layout.until + activity.bonus > now
  ) {
    const before = activity.bonus;
    activity.bonus = Math.min(
      now + (state.layout.capHours ?? 12) * 3600000 - state.layout.until,
      activity.bonus +
        Math.floor(amount / (state.layout.rate ?? 10000)) *
          (state.layout.secondsPerTip ?? 30) *
          1000,
    );
    if (activity.bonus > before)
      state.layout.history = [
        { name, amount, seconds: Math.floor((activity.bonus - before) / 1000) },
        ...(state.layout.history ?? []),
      ].slice(0, 20);
  }
  if (enabled('poll')) {
    if (/^a\b/i.test(message)) activity.a++;
    if (/^b\b/i.test(message)) activity.b++;
  }
  if (enabled('combo')) {
    activity.streak = now - activity.last < 5000 ? activity.streak + 1 : 1;
    activity.last = now;
  }
  if (enabled('wheel') && amount >= 25000) {
    activity.spin = (activity.spin + 1) % 8;
    activity.turns++;
  }
  if (enabled('boss')) activity.damage += Math.floor(amount / 1000);
  state.appliedPaymentIds.push(id);
  state.contributions.push({ ...alert, identity, paidAt: now });
  state.alerts.push(alert);
  if (payment.hasMedia)
    state.media.push({
      id,
      name,
      amount,
      ...(payment.clipUrl ? { clipUrl: payment.clipUrl } : {}),
      status: 'pending',
    });
}

export function consumeAlert(
  state: DemoState,
  id: string,
  show: boolean,
  now: number,
) {
  if (state.alerts[0]?.id !== id || state.emittedAlertIds.includes(id))
    return false;
  if (show && state.broadcast && state.broadcast.endsAt > now) return false;
  const alert = state.alerts.shift()!;
  state.emittedAlertIds.push(id);
  if (show)
    state.broadcast = {
      alert,
      startedAt: now,
      endsAt: now + state.layout.alertSeconds * 1000,
    };
  return true;
}

export function canWithdraw(
  payout: Payout,
  holding: number,
  available: number,
) {
  return Boolean(
    payout.submittedAt &&
    payout.verification === 'matched' &&
    holding === 0 &&
    available > 0,
  );
}

export function withdrawalAmount(available: number, percent: number) {
  return Number.isInteger(percent) && percent >= 1 && percent <= 100
    ? Math.floor((available * percent) / 100)
    : 0;
}

export function startWithdrawal(
  state: DemoState,
  percent: number,
  expectedAvailable: number,
  id: string,
) {
  const { available, holding } = money(state);
  if (!canWithdraw(state.payout, holding, available))
    throw new Error('Penarikan belum tersedia.');
  if (available !== expectedAvailable)
    throw new Error(
      'Saldo berubah. Tinjau nominal terbaru sebelum mengonfirmasi lagi.',
    );
  const amount = withdrawalAmount(available, percent);
  if (!amount) throw new Error('Pilih persentase dari 1 sampai 100.');
  state.withdrawals.unshift({ id, amount, percent, status: 'processing' });
}
