import {
  avatarDataPattern,
  consumeAlert,
  demoCredentials,
  initialDemo,
  defaultLayout,
  isEmail,
  mediaDuration,
  money,
  paymentLifetime,
  publicDonation,
  publicRanks,
  rankPeriods,
  resolvePayment,
  startWithdrawal,
  validateCheckout,
  type CheckoutInput,
  type DemoState,
  type OutputSnapshot,
  type PaymentReceipt,
  type PaymentStatus,
  type Profile,
  type PublicSnapshot,
  type Sprint2Port,
  type StreamerSnapshot,
  type StudioLayout,
} from '../../sprint2';

import { clip } from '../../clip';
import { enableWidget } from '../../placement';
const channelName = 'bantutip-sprint2-change';
const sessionKey = 'bantutip-sprint2-session';
let database: Promise<IDBDatabase> | undefined;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('bantutip-sprint2', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('demo');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(new Error('Penyimpanan demo tidak tersedia.'));
  });
  return database;
}

function notify() {
  window.dispatchEvent(new Event(channelName));
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage('change');
    channel.close();
  }
}

async function transact<T>(
  operation: (state: DemoState) => T,
  write = false,
): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('demo', write ? 'readwrite' : 'readonly');
    const store = tx.objectStore('demo');
    const request = store.get('creator');
    let result: T;
    request.onsuccess = () => {
      try {
        const state: DemoState =
          request.result ?? initialDemo(crypto.randomUUID());
        for (const widget of defaultLayout().widgets) {
          if (!state.layout.widgets.some((w) => w.id === widget.id))
            state.layout.widgets.push({ ...widget, visible: false });
        }
        result = operation(state);
        if (write) store.put(state, 'creator');
      } catch (error) {
        tx.abort();
        reject(error);
      }
    };
    tx.oncomplete = () => {
      resolve(result);
      if (write) notify();
    };
    tx.onabort = () => reject(new Error('Penyimpanan demo gagal. Coba lagi.'));
  });
}

function update<T>(operation: (state: DemoState) => T) {
  if (!sprint2Demo.isSignedIn())
    throw new Error('Masuk kembali untuk melanjutkan.');
  return transact(operation, true);
}

async function fingerprint(salt: string, text: string) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${salt}:${text}`),
  );
  return Array.from(new Uint8Array(bytes), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

function salt() {
  return transact((state) => state.salt, true);
}

const normalized = (value: string) => value.trim().toLowerCase();

async function signIn(email: string, password: string, register: boolean) {
  email = normalized(email);
  if (
    !isEmail(email) ||
    !email.endsWith('.test') ||
    password.length < 8 ||
    password.length > 100
  ) {
    throw new Error(
      'Gunakan email .test dan kata sandi contoh minimal 8 karakter.',
    );
  }
  const seed = await salt();
  const emailKey = await fingerprint(seed, email);
  const passwordKey = await fingerprint(seed, `${emailKey}:${password}`);
  await transact((state) => {
    if (register) {
      if (state.account || email === demoCredentials.email)
        throw new Error('Akun demo sudah ada. Silakan masuk.');
      state.account = { emailKey, passwordKey };
      return;
    }
    const matches = state.account
      ? state.account.emailKey === emailKey &&
        state.account.passwordKey === passwordKey
      : email === demoCredentials.email &&
        password === demoCredentials.password;
    if (!matches) throw new Error('Email atau kata sandi demo tidak cocok.');
  }, register);
  sessionStorage.setItem(sessionKey, 'streamer');
}

function publicSnapshot(state: DemoState, slug: string): PublicSnapshot | null {
  if (
    state.profile.slug !== slug ||
    (!state.profile.active && slug !== 'rakalive')
  )
    return null;
  const published = state.profile.active
    ? state.profile
    : { ...initialDemo('public').profile, active: true };
  return {
    target: state.layout.target,
    mediaSeconds: state.layout.mediaSeconds,
    profile: published,
    recent: state.contributions
      .slice(-5)
      .reverse()
      .map(({ name, amount }) => ({ name, amount })),
    ranks: publicRanks(state.contributions),
    periods: rankPeriods(state),
    total: money(state).total,
    mediaEnabled: state.layout.mediaEnabled,
  };
}

function receipt(payment: DemoState['payments'][string]): PaymentReceipt {
  const { id, name, hidden, message, amount, hasMedia, expiresAt, status } =
    payment;
  return { id, name, hidden, message, amount, hasMedia, expiresAt, status };
}

const paymentKey = (slug: string) => `bantutip-sprint2-attempt:${slug}`;

// A Go adapter can replace the local transaction and session transport behind these operations.
export const sprint2Demo: Sprint2Port = {
  subscribe(listener: () => void) {
    const channel =
      typeof BroadcastChannel === 'undefined'
        ? null
        : new BroadcastChannel(channelName);
    channel?.addEventListener('message', listener);
    window.addEventListener(channelName, listener);
    return () => {
      channel?.close();
      window.removeEventListener(channelName, listener);
    };
  },
  signIn,
  isSignedIn: () => sessionStorage.getItem(sessionKey) === 'streamer',
  signOut: () => sessionStorage.removeItem(sessionKey),
  streamer(): Promise<StreamerSnapshot> {
    if (!this.isSignedIn())
      return Promise.reject(new Error('Masuk untuk membuka ruang streamer.'));
    return transact((state) => {
      const {
        profile,
        payout,
        step,
        withdrawals,
        alerts,
        media,
        layout,
        broadcast,
      } = state;
      return {
        profile,
        payout,
        step,
        withdrawals,
        alerts,
        media,
        layout,
        broadcast,
        recent: state.contributions
          .slice(-5)
          .reverse()
          .map(({ name, amount }) => ({ name, amount })),
        ranks: publicRanks(state.contributions),
        periods: rankPeriods(state),
        ...money(state),
      };
    });
  },
  directory: () =>
    transact((state) => publicSnapshot(state, state.profile.slug)),
  publicProfile: (slug: string) =>
    transact((state) => publicSnapshot(state, slug)),
  output: (slug?: string): Promise<OutputSnapshot | null> =>
    transact((state) => {
      const snapshot = publicSnapshot(state, slug ?? state.profile.slug);
      if (!snapshot) return null;
      const now = Date.now();
      return {
        ...snapshot,
        ranks:
          snapshot.periods?.[state.layout.period ?? 'all'] ?? snapshot.ranks,
        periods: undefined,
        layout: { ...state.layout, history: undefined },
        media: state.media.find(
          (item) => item.status === 'playing' && (item.endsAt ?? 0) > now,
        ),
        broadcast:
          state.broadcast && state.broadcast.endsAt > now
            ? state.broadcast
            : undefined,
      };
    }),
  saveProfile(profile: Omit<Profile, 'active'>) {
    return update((state) => {
      const name = profile.name.trim();
      const slug = normalized(profile.slug);
      if (!name || name.length > 48 || name.includes('@'))
        throw new Error('Masukkan nama publik sampai 48 karakter.');
      if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(slug))
        throw new Error('Gunakan 3–30 huruf kecil, angka, atau tanda hubung.');
      if (['admin', 'demo', 'checkout', 'support', 'naraplay'].includes(slug))
        throw new Error('Username ini sudah digunakan.');
      if (
        profile.avatar &&
        (profile.avatar.length > 700_000 ||
          !avatarDataPattern.test(profile.avatar))
      )
        throw new Error('Avatar harus PNG, JPEG, atau WebP hingga 512 KB.');
      state.profile = {
        ...state.profile,
        name,
        slug: state.profile.active ? state.profile.slug : slug,
        bio: profile.bio.trim().slice(0, 180),
        avatar: profile.avatar,
      };
      state.step = Math.max(state.step, 1);
    });
  },
  saveIdentity(name: string) {
    return update((state) => {
      name = name.trim();
      if (!name || name.length > 60)
        throw new Error('Masukkan nama penerima contoh.');
      if (name !== state.payout.name)
        state.payout = {
          ...state.payout,
          name,
          nameCheck: false,
          verification: 'draft',
        };
      state.step = Math.max(state.step, 2);
    });
  },
  saveDestination(bank: string, lastFour: string, check: boolean) {
    return update((state) => {
      if (!['BCA', 'GoPay'].includes(bank) || !/^\d{4}$/.test(lastFour))
        throw new Error('Masukkan empat digit tujuan contoh.');
      const changed =
        state.payout.bank !== bank || state.payout.lastFour !== lastFour;
      const nameCheck =
        check &&
        normalized(state.payout.name).replace(/\s+/g, ' ') === 'raka pratama' &&
        lastFour === '4831';
      state.payout = {
        ...state.payout,
        bank,
        lastFour,
        nameCheck,
        verification: changed ? 'draft' : state.payout.verification,
      };
      if (nameCheck) state.step = Math.max(state.step, 3);
      return nameCheck;
    });
  },
  submitPayout: () =>
    update((state) => {
      if (!state.payout.nameCheck)
        throw new Error('Periksa tujuan payout sebelum mengirim.');
      if (
        state.payout.verification === 'checking' ||
        state.payout.verification === 'matched'
      )
        return;
      state.payout.submittedAt = Date.now();
      state.payout.verification = 'checking';
    }),
  verifyPayout: (result: 'matched' | 'mismatch') =>
    update((state) => {
      if (state.payout.submittedAt && state.payout.verification === 'checking')
        state.payout.verification = result;
    }),
  activateLink: () =>
    update((state) => {
      if (!state.payout.submittedAt)
        throw new Error('Kirim data payout terlebih dahulu.');
      state.profile.active = true;
    }),
  async createPayment(slug: string, input: CheckoutInput) {
    validateCheckout(input);
    const identity = await fingerprint(await salt(), normalized(input.email));
    const result = await transact((state) => {
      if (!publicSnapshot(state, slug))
        throw new Error('Link dukungan belum aktif.');
      const lastId = sessionStorage.getItem(paymentKey(slug));
      const last = lastId && state.payments[lastId];
      if (last && last.status === 'pending' && last.expiresAt > Date.now())
        return receipt(last);
      const id =
        input.amount === 100_000 && !state.payments['PAY-S2-100']
          ? 'PAY-S2-100'
          : `PAY-${crypto.randomUUID()}`;
      const payment = {
        ...publicDonation(input),
        identity,
        id,
        expiresAt: Date.now() + paymentLifetime,
        clipUrl: state.layout.mediaEnabled
          ? clip(input.mediaUrl)?.canonical
          : undefined,
        status: 'pending' as const,
        hasMedia: Boolean(input.mediaUrl && state.layout.mediaEnabled),
      };
      state.payments[id] = payment;
      sessionStorage.setItem(paymentKey(slug), id);
      return receipt(payment);
    }, true);
    return result;
  },
  async payment(slug: string, outcome?: Exclude<PaymentStatus, 'pending'>) {
    const id = sessionStorage.getItem(paymentKey(slug));
    if (!id) return null;
    const current = await transact((state) => {
      const payment =
        state.profile.slug === slug ? state.payments[id] : undefined;
      return payment ? receipt(payment) : null;
    });
    if (
      !current ||
      current.status !== 'pending' ||
      (!outcome && current.expiresAt > Date.now())
    )
      return current;
    return transact((state) => {
      resolvePayment(state, id, outcome ?? 'expired', Date.now());
      return receipt(state.payments[id]);
    }, true);
  },
  clearAttempt: (slug: string) => sessionStorage.removeItem(paymentKey(slug)),
  timer: (command) =>
    update((state) => {
      const l = state.layout;
      const now = Date.now();
      const remaining = l.until
        ? Math.max(0, l.until + (l.activity?.bonus ?? 0) - now)
        : l.frozen;
      if (typeof command === 'object' && 'rate' in command) {
        if (
          ![
            command.rate,
            command.secondsPerTip,
            command.initialMinutes,
            command.capHours,
          ].every((n) => Number.isSafeInteger(n) && n > 0) ||
          (command.goalHours ?? 6) > 24 ||
          (command.warningMinutes ?? 15) > 120 ||
          ![command.goalHours ?? 6, command.warningMinutes ?? 15].every(
            (n) => Number.isInteger(n) && n > 0,
          ) ||
          command.capHours > 12 ||
          command.initialMinutes > command.capHours * 60 ||
          command.secondsPerTip > 3600 ||
          command.rate > 100000000 ||
          (remaining ?? 0) > command.capHours * 3600000
        )
          throw new Error(
            'Periksa tarif, durasi awal, dan batas waktu tersisa.',
          );
        Object.assign(l, command);
        return;
      }
      if (command === 'start') {
        if (l.until && remaining) return;
        if (!remaining) {
          l.history = [];
          l.sessionStart = now;
          l.sessionEnd = undefined;
          l.pausedMs = 0;
        } else if (l.pausedAt)
          l.pausedMs = (l.pausedMs ?? 0) + now - l.pausedAt;
        l.pausedAt = undefined;
        l.until = now + (remaining || (l.initialMinutes ?? 60) * 60000);
        l.frozen = undefined;
        if (!l.widgets.some((w) => w.id === 'timer' && w.visible))
          l.widgets = enableWidget(
            l.widgets.map((w) =>
              w.id === 'timer' ? { ...w, visible: true } : w,
            ),
            'timer',
          );
      } else if (command === 'pause' || command === 'end') {
        l.until = undefined;
        l.frozen = command === 'pause' ? remaining : 0;
        if (l.frozen) l.pausedAt = now;
        else l.sessionEnd = now;
      } else {
        if (
          !Number.isSafeInteger(command.add) ||
          command.add < 1 ||
          command.add > 720 ||
          !remaining
        )
          throw new Error('Mulai sesi dan masukkan 1–720 menit.');
        const value = Math.min(
          (l.capHours ?? 12) * 3600000,
          remaining + command.add * 60000,
        );
        if (l.until) l.until = now + value;
        else l.frozen = value;
      }
      if (l.activity) l.activity.bonus = 0;
    }),
  saveLayout: ({
    widgets,
    target,
    alertSeconds,
    mediaEnabled,
    hideAmount,
    period,
    mediaVolume,
    alertVolume,
    mediaSeconds,
  }: StudioLayout) =>
    update((state) => {
      Object.assign(state.layout, {
        widgets,
        target,
        alertSeconds,
        mediaEnabled,
        hideAmount,
        period,
        mediaVolume,
        alertVolume,
        mediaSeconds,
      });
    }),
  alert: (id: string, show: boolean) =>
    update((state) => consumeAlert(state, id, show, Date.now())),
  media: (id: string, action: 'approve' | 'reject' | 'play' | 'stop') =>
    update((state) => {
      const now = Date.now();
      state.media.forEach((item) => {
        if (item.status === 'playing' && (item.endsAt ?? 0) <= now)
          item.status = 'finished';
      });
      const item = state.media.find((entry) => entry.id === id);
      if (!item) return;
      if (item.status === 'pending' && action === 'approve')
        item.status = 'approved';
      if (item.status === 'pending' && action === 'reject')
        item.status = 'rejected';
      if (
        item.status === 'approved' &&
        action === 'play' &&
        state.layout.mediaEnabled &&
        !state.media.some((entry) => entry.status === 'playing')
      ) {
        item.status = 'playing';
        item.durationMs = state.layout.mediaSeconds
          ? state.layout.mediaSeconds * 1000
          : mediaDuration;
        item.endsAt = now + item.durationMs;
      }
      if (item.status === 'playing' && action === 'stop')
        item.status = 'finished';
    }),
  withdraw: (percent: number, available: number) =>
    update((state) => {
      startWithdrawal(state, percent, available, `WDR-${crypto.randomUUID()}`);
    }),
  resolveWithdrawal: (id: string, status: 'success' | 'failed') =>
    update((state) => {
      const row = state.withdrawals.find((withdrawal) => withdrawal.id === id);
      if (row?.status === 'processing') row.status = status;
    }),
};
