import { describe, expect, it } from 'vitest';
import {
  canWithdraw,
  consumeAlert,
  initialDemo,
  money,
  publicDonation,
  publicRanks,
  rankPeriods,
  resolvePayment,
  startWithdrawal,
  withdrawalAmount,
  type DemoState,
} from './sprint2';

function pending(
  state: DemoState,
  id: string,
  amount: number,
  name: string,
  hidden: boolean,
  identity: string,
  hasMedia = false,
) {
  state.payments[id] = {
    ...publicDonation({ amount, name, hidden, message: 'Semangat, Raka!' }),
    id,
    identity,
    hasMedia,
    expiresAt: 2000,
    status: 'pending',
  };
}

describe('Sprint 2 local ledger', () => {
  it('applies a successful payment and queues its public alert and media once after reload', () => {
    const state = initialDemo('fixture');
    pending(state, 'PAY-S2-100', 100_000, 'Maya', true, 'private-key', true);
    resolvePayment(state, 'PAY-S2-100', 'success', 1000);
    const reloaded: DemoState = JSON.parse(JSON.stringify(state));
    resolvePayment(reloaded, 'PAY-S2-100', 'success', 1250);
    expect(money(reloaded)).toEqual({
      available: 1_000_000,
      total: 1_000_000,
      holding: 0,
    });
    expect(
      publicRanks(reloaded.contributions).map((entry) => entry.rank),
    ).toEqual([1, 2, 3, 4, 4, 6]);
    expect(reloaded.alerts).toEqual([
      {
        id: 'PAY-S2-100',
        name: 'Orang Baik',
        hidden: true,
        amount: 100_000,
        message: 'Semangat, Raka!',
      },
    ]);
    expect(reloaded.media).toHaveLength(1);
    expect(consumeAlert(reloaded, 'PAY-S2-100', true, 1500)).toBe(true);
    expect(consumeAlert(reloaded, 'PAY-S2-100', true, 1500)).toBe(false);
    expect(reloaded.emittedAlertIds).toEqual(['PAY-S2-100']);
  });

  it('keeps failed, expired, and unknown attempts out of the ledger', () => {
    const state = initialDemo('fixture');
    pending(state, 'failed', 100_000, '', false, 'a');
    pending(state, 'expired', 100_000, '', false, 'b');
    resolvePayment(state, 'failed', 'failed', 1000);
    resolvePayment(state, 'failed', 'success', 1200);
    resolvePayment(state, 'expired', 'success', 2000);
    resolvePayment(state, 'unknown', 'success', 1000);
    expect(money(state).total).toBe(900_000);
    expect(state.payments.expired.status).toBe('expired');
    expect(state.alerts).toEqual([]);
  });

  it('isolates anonymous display entries and keeps contributor identity out of public rows', () => {
    const state = initialDemo('fixture');
    state.contributions = [];
    pending(state, 'one', 30_000, 'Deni', false, 'deni-key');
    pending(state, 'two', 20_000, 'Deni', true, 'deni-key');
    pending(state, 'three', 20_000, 'Tama', true, 'tama-key');
    ['one', 'two', 'three'].forEach((id) =>
      resolvePayment(state, id, 'success', 1000),
    );
    expect(publicRanks(state.contributions)).toEqual([
      { name: 'Deni', amount: 30_000, hidden: false, rank: 1 },
      { name: 'Orang Baik', amount: 20_000, hidden: true, rank: 2 },
      { name: 'Orang Baik', amount: 20_000, hidden: true, rank: 2 },
    ]);
    expect(
      state.contributions
        .filter((item) => item.identity === 'deni-key')
        .reduce((sum, item) => sum + item.amount, 0),
    ).toBe(50_000);
    expect(
      publicDonation({
        amount: 10_000,
        name: 'deni@contoh.test',
        hidden: false,
        message: 'Halo deni@contoh.test',
      }),
    ).toMatchObject({
      name: 'Orang Baik',
      message: 'Halo [email disembunyikan]',
    });
  });

  it('verifies the payout gate, recalculation, hold, and one-time release', () => {
    const state = initialDemo('fixture');
    expect(canWithdraw(state.payout, 0, 900_000)).toBe(false);
    state.payout.submittedAt = 1;
    state.payout.verification = 'matched';
    expect(() => startWithdrawal(state, 25, 1_000_000, 'stale')).toThrow(
      'Saldo berubah',
    );
    expect(
      [10, 50, 100, 25].map((percentage) =>
        withdrawalAmount(900_000, percentage),
      ),
    ).toEqual([90_000, 450_000, 900_000, 225_000]);
    startWithdrawal(state, 25, 900_000, 'first');
    expect(money(state)).toMatchObject({
      available: 675_000,
      holding: 225_000,
    });
    expect(() => startWithdrawal(state, 25, 675_000, 'duplicate')).toThrow(
      'Penarikan belum tersedia',
    );
    state.withdrawals[0].status = 'failed';
    expect(money(state)).toMatchObject({ available: 900_000, holding: 0 });
    startWithdrawal(state, 50, 900_000, 'second');
    state.withdrawals[0].status = 'success';
    expect(money(state)).toEqual({
      available: 450_000,
      holding: 0,
      total: 900_000,
    });
  });
});

it('counts widget activity once across reloads', () => {
  const state = initialDemo('fixture');
  state.layout.widgets.forEach((w) => {
    w.visible = true;
  });
  state.layout.until = 50000;
  pending(state, 'payment', 50000, 'Anon', true, 'internal');
  state.payments.payment.message = 'A vote';
  resolvePayment(state, 'payment', 'success', 1000);
  const restored: DemoState = JSON.parse(JSON.stringify(state));
  resolvePayment(restored, 'payment', 'success', 1100);
  expect(restored.layout.activity).toMatchObject({
    bonus: 150000,
    a: 1,
    b: 0,
    turns: 1,
    damage: 50,
    streak: 1,
  });
});
it('applies the custom rate per successful payment and limits the remaining time', () => {
  const state = initialDemo('fixture');
  Object.assign(state.layout, {
    until: 3591000,
    rate: 20000,
    secondsPerTip: 45,
    capHours: 1,
  });
  pending(state, 'capped', 55000, 'Private', true, 'internal');
  resolvePayment(state, 'capped', 'success', 1000);
  expect(state.layout.activity?.bonus).toBe(10000);
  expect(state.layout.history).toEqual([
    { name: 'Orang Baik', amount: 55000, seconds: 10 },
  ]);
  state.layout.until = undefined;
  pending(state, 'paused', 55000, 'Private', true, 'internal');
  resolvePayment(state, 'paused', 'success', 1001);
  expect(state.layout.history).toHaveLength(1);
});
it('keeps sessions distinct from calendar months and excludes undated seeds', () => {
  const state = initialDemo('fixture');
  const start = new Date(2026, 6, 8).getTime();
  state.layout.sessionStart = start;
  state.layout.sessionEnd = start + 5000;
  const base = state.contributions[0];
  state.contributions.push(
    ...[start - 1, start, start + 5000].map((paidAt, i) => ({
      ...base,
      paidAt,
      id: String(i),
      amount: 10000,
    })),
  );
  const rows = rankPeriods(state, new Date(start + 6000));
  expect(rows.session.map((r) => r.amount)).toEqual([10000]);
  expect(rows.month.map((r) => r.amount)).toEqual([30000]);
  expect(rows.all[0].amount).toEqual(base.amount + 30000);
});
