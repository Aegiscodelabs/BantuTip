'use client';

import { AnimatedAmount } from './ui';
import Link from '@/components/ui/RouteLink';
import { useState } from 'react';
import {
  canWithdraw,
  withdrawalAmount,
  type StreamerSnapshot,
} from '@/lib/integrations/sprint2';
import { sprint2 as sprint2Demo } from '@/lib/integrations/sprint2-client';
import {
  BalanceTiles,
  ErrorNote,
  Heading,
  Modal,
  rupiah,
  useAction,
} from './ui';
import { PayoutStatus } from './StreamerAccount';

const withdrawalLabels = {
  processing: 'Diproses',
  success: 'Berhasil',
  failed: 'Gagal',
};

export function Balance({
  data,
  initialWithdraw,
}: {
  data: StreamerSnapshot;
  initialWithdraw: boolean;
}) {
  const allowed = canWithdraw(data.payout, data.holding, data.available);
  const [editing, setEditing] = useState(initialWithdraw);
  const [choice, setChoice] = useState<number | 'custom'>(10);
  const [custom, setCustom] = useState('');
  const [confirmation, setConfirmation] = useState<number>();
  const action = useAction();
  const percent = choice === 'custom' ? Number(custom) : choice;
  const amount = withdrawalAmount(data.available, percent);
  const showForm = editing && allowed;
  const processing = data.withdrawals.find(
    (row) => row.status === 'processing',
  );
  const latest = data.withdrawals[0];
  function setView(value: boolean) {
    setEditing(value);
    window.history.replaceState(
      null,
      '',
      value ? '/app/balance?view=withdraw' : '/app/balance',
    );
  }
  return (
    <div className="s2-stack">
      <Heading>{showForm ? 'Atur penarikan' : 'Saldo & penarikan'}</Heading>
      {!showForm && <BalanceTiles data={data} />}
      {showForm ? (
        <form
          className="s2-grid s2-main-side"
          onSubmit={(event) => {
            event.preventDefault();
            setConfirmation(data.available);
          }}
        >
          <section className="s2-card s2-stack">
            <h2>Saldo tersedia {rupiah(data.available)}</h2>
            <fieldset className="s2-stack">
              <legend>Pilih persentase</legend>
              <div className="s2-options s2-options-four">
                {([10, 50, 100, 'custom'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className="s2-button"
                    aria-pressed={choice === value}
                    onClick={() => setChoice(value)}
                  >
                    {value === 'custom' ? 'Lainnya' : `${value}%`}
                  </button>
                ))}
              </div>
              {choice === 'custom' && (
                <label>
                  Persentase lain
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    step={1}
                    value={custom}
                    onChange={(event) => setCustom(event.target.value)}
                  />
                </label>
              )}
            </fieldset>
            <small>
              1–100%. Nominal mengikuti saldo tersedia saat konfirmasi.
            </small>
            <div className="s2-tint">
              <p>Nominal penarikan</p>
              <strong className="s2-total">
                <AnimatedAmount amount={amount} />
              </strong>
            </div>
          </section>
          <section className="s2-card s2-stack">
            <h2>Ke tujuan tersimpan</h2>
            <PayoutStatus data={data} />
            <p>{data.payout.name}</p>
            <p>Biaya demo {rupiah(0)}</p>
            <p>
              Sisa saldo tersedia{' '}
              <strong>{rupiah(data.available - amount)}</strong>
            </p>
            <button
              className="s2-button s2-primary"
              disabled={!amount || action.busy}
            >
              Lanjutkan penarikan
            </button>
            <button
              className="s2-button"
              type="button"
              onClick={() => setView(false)}
            >
              Batal
            </button>
          </section>
        </form>
      ) : (
        <div className="s2-grid s2-equal">
          <section className="s2-card s2-stack">
            <h2>Tujuan payout</h2>
            <PayoutStatus data={data} />
            {data.payout.name && <p>{data.payout.name}</p>}
            <Link className="s2-button" href="/app/payout">
              Lihat pengaturan payout
            </Link>
          </section>
          <section className="s2-card s2-stack">
            <h2>
              {processing
                ? 'Penarikan sedang diproses'
                : latest?.status === 'failed'
                  ? 'Penarikan gagal'
                  : latest?.status === 'success'
                    ? 'Penarikan berhasil'
                    : 'Tarik saldo dukungan'}
            </h2>
            {processing ? (
              <>
                <p role="status">
                  {rupiah(processing.amount)} ditahan selama proses simulasi.
                </p>
                <details className="s2-stack">
                  <summary>Kontrol hasil simulasi</summary>
                  <div className="s2-actions">
                    <button
                      className="s2-button s2-primary"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(() =>
                          sprint2Demo.resolveWithdrawal(
                            processing.id,
                            'success',
                          ),
                        )
                      }
                    >
                      Simulasikan berhasil
                    </button>
                    <button
                      className="s2-button"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(() =>
                          sprint2Demo.resolveWithdrawal(
                            processing.id,
                            'failed',
                          ),
                        )
                      }
                    >
                      Simulasikan gagal
                    </button>
                  </div>
                </details>
              </>
            ) : (
              <>
                {latest?.status === 'failed' && (
                  <p role="status">
                    Tujuan sementara tidak tersedia. {rupiah(latest.amount)}{' '}
                    sudah kembali ke saldo tersedia.
                  </p>
                )}
                {latest?.status === 'success' && (
                  <p role="status">
                    {rupiah(latest.amount)} ditarik dalam simulasi.
                  </p>
                )}
                {!allowed && (
                  <small>
                    {data.available <= 0
                      ? 'Saldo tersedia habis.'
                      : 'Verifikasi tujuan payout terlebih dahulu.'}
                  </small>
                )}
                <button
                  className="s2-button s2-primary"
                  disabled={!allowed}
                  onClick={() => setView(true)}
                >
                  {latest?.status === 'failed' ? 'Coba lagi' : 'Tarik saldo'}
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {!showForm && (
        <>
          <section className="s2-card s2-stack">
            <h2>Riwayat</h2>
            <ul className="s2-history">
              {data.withdrawals.map((row) => (
                <li key={row.id}>
                  <div>
                    <strong>Penarikan {row.percent}%</strong>
                    <small>{withdrawalLabels[row.status]}</small>
                  </div>
                  <strong>{rupiah(row.amount)}</strong>
                </li>
              ))}
              {data.total > 900_000 && (
                <li>
                  <div>
                    <strong>Dukungan simulasi baru</strong>
                    <small>Pembayaran berhasil</small>
                  </div>
                  <strong>+{rupiah(data.total - 900_000)}</strong>
                </li>
              )}
              <li>
                <div>
                  <strong>Saldo historis demo</strong>
                  <small>5 dukungan sebelum skenario</small>
                </div>
                <strong>+{rupiah(900_000)}</strong>
              </li>
            </ul>
          </section>
          <small>
            Total diterima, goal, dan leaderboard tetap mengikuti jumlah
            dukungan berhasil.
          </small>
        </>
      )}
      {confirmation === undefined && <ErrorNote message={action.error} />}
      {confirmation !== undefined && (
        <Modal
          title="Konfirmasi penarikan"
          onClose={() => {
            setConfirmation(undefined);
            action.setError('');
          }}
        >
          <div className="s2-stack">
            <strong className="s2-total">
              {rupiah(withdrawalAmount(confirmation, percent))}
            </strong>
            <p>
              {percent}% dari {rupiah(confirmation)} ke {data.payout.bank} ••••
              {data.payout.lastFour}.
            </p>
            <p>
              Nominal ditahan selama penarikan diproses. Biaya simulasi{' '}
              {rupiah(0)}.
            </p>
            <ErrorNote message={action.error} />
            <div className="s2-actions">
              <button
                className="s2-button"
                disabled={action.busy}
                onClick={() => {
                  setConfirmation(undefined);
                  action.setError('');
                }}
              >
                Batal
              </button>
              <button
                className="s2-button s2-primary"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    try {
                      await sprint2Demo.withdraw(percent, confirmation);
                      setConfirmation(undefined);
                      setView(false);
                    } catch (failure) {
                      setConfirmation(undefined);
                      throw failure;
                    }
                  })
                }
              >
                {action.busy ? 'Mengirim…' : 'Konfirmasi penarikan'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
