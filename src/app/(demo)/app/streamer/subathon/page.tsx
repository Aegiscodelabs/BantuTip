'use client';
import { usePathname, useRouter } from 'next/navigation';
import Link from '@/components/ui/RouteLink';
import { useState } from 'react';
import {
  StreamerShell,
  ErrorNote,
  Modal,
  rupiah,
  useAction,
} from '@/features/sprint2/ui';
import type {
  StreamerSnapshot,
  TimerCommand,
} from '@/lib/integrations/sprint2';
import { sprint2 } from '@/lib/integrations/sprint2-client';
import { useClock } from '@/features/sprint2/StudioCanvas';

function clock(n: number) {
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .map((x) => String(x).padStart(2, '0'))
    .join(':');
}

function Console({ data }: { data: StreamerSnapshot }) {
  const l = data.layout;
  const now = useClock();
  const router = useRouter();
  const settings = usePathname().endsWith('/settings');
  const [dialog, show] = useState(settings ? 'Atur durasi dan tarif' : '');
  const [sample, choose] = useState(50000);
  const [minutes, setMinutes] = useState(10);
  const [rules, set] = useState({
    initialMinutes: l.initialMinutes ?? 60,
    goalHours: l.goalHours ?? 6,
    warningMinutes: l.warningMinutes ?? 15,
    capHours: l.capHours ?? 12,
    rate: l.rate ?? 10000,
    secondsPerTip: l.secondsPerTip ?? 30,
  });
  const action = useAction();
  const left = Math.max(
    0,
    Math.ceil(
      (l.until && now
        ? l.until + (l.activity?.bonus ?? 0) - now
        : (l.frozen ?? (l.initialMinutes ?? 60) * 60000)) / 1000,
    ),
  );
  const running = Boolean(l.until && left);
  const active = running || Boolean(l.frozen);
  const finish =
    l.sessionEnd ?? (l.until ? l.until + (l.activity?.bonus ?? 0) : now);
  const elapsed = l.sessionStart
    ? Math.max(
        0,
        Math.floor(
          ((l.pausedAt ?? Math.min(now, finish)) -
            l.sessionStart -
            (l.pausedMs ?? 0)) /
            1000,
        ),
      )
    : 0;
  const earned =
    data.periods?.session.reduce((sum, r) => sum + r.amount, 0) ?? 0;
  const phase = running
    ? left <= (l.warningMinutes ?? 15) * 60
      ? 'warning'
      : 'running'
    : l.frozen
      ? 'paused'
      : l.sessionStart
        ? 'finished'
        : 'ready';
  const send = (cmd: TimerCommand) =>
    void action.run(async () => {
      await sprint2.timer(cmd);
      if (settings) {
        router.push('/app/streamer/subathon');
        return;
      }
      show('');
    });
  const open = (value: string) => {
    action.setError('');
    set({
      initialMinutes: l.initialMinutes ?? 60,
      goalHours: l.goalHours ?? 6,
      warningMinutes: l.warningMinutes ?? 15,
      capHours: l.capHours ?? 12,
      rate: l.rate ?? 10000,
      secondsPerTip: l.secondsPerTip ?? 30,
    });
    show(value);
  };
  const form = (
    <form
      className="s2-stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (dialog === 'Coba nominal') open('');
        else
          send(
            dialog === 'Tambah waktu'
              ? { add: minutes }
              : dialog === 'Akhiri sesi?'
                ? 'end'
                : rules,
          );
      }}
    >
      {dialog === 'Akhiri sesi?' ? (
        <p>Timer akan berhenti. Sesi berikutnya mulai dari durasi awal.</p>
      ) : dialog === 'Tambah waktu' ? (
        <div className="s2-stack">
          <strong>
            {clock(left)} →{' '}
            {clock(Math.min((l.capHours ?? 12) * 3600, left + minutes * 60))}
          </strong>
          <label>
            Menit tambahan
            <input
              type="number"
              min={1}
              max={720}
              value={minutes || ''}
              required
              onChange={(e) => setMinutes(Number(e.target.value))}
            />
          </label>
          <div className="ck-format">
            {[1, 5, 10, 30].map((n) => (
              <button
                type="button"
                className="s2-button"
                key={n}
                aria-pressed={n === minutes}
                onClick={() => setMinutes(n)}
              >
                +{n} menit
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {dialog !== 'Coba nominal' && (
            <div className="ck-rules">
              {(
                [
                  ['initialMinutes', 'Durasi awal (menit)', 720],
                  ['capHours', 'Batas tersisa (jam)', 12],
                  ['goalHours', 'Target siaran (jam)', 24],
                  ['warningMinutes', 'Peringatan sisa (menit)', 120],
                  ['rate', 'Setiap kelipatan (Rp)', 100000000],
                  ['secondsPerTip', 'Tambah waktu (detik)', 3600],
                ] as const
              ).map(([key, title, max]) => (
                <label key={key}>
                  {title}
                  <input
                    type="number"
                    required
                    min={1}
                    max={max}
                    value={rules[key] || ''}
                    onChange={(e) =>
                      set({ ...rules, [key]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
          )}
          <div className="ck-timer-actions">
            {[10000, 50000, 100000].map((v) => (
              <button
                className="s2-button"
                type="button"
                aria-pressed={sample === v}
                onClick={() => choose(v)}
                key={v}
              >
                {rupiah(v)}
              </button>
            ))}
          </div>
          <h2>
            +
            {clock(
              Math.floor(sample / (rules.rate || Infinity)) *
                rules.secondsPerTip,
            )}
          </h2>
          <small>
            Simulasi per transaksi sebelum batas waktu. Timer dan saldo tetap.
          </small>
        </>
      )}
      <ErrorNote message={action.error} />
      <button disabled={action.busy} className="s2-button s2-primary">
        {dialog === 'Coba nominal'
          ? 'Tutup'
          : dialog === 'Akhiri sesi?'
            ? 'Ya, akhiri sesi'
            : dialog === 'Tambah waktu'
              ? 'Tambah waktu'
              : 'Simpan aturan'}
      </button>
    </form>
  );
  if (settings)
    return (
      <div className="s2-stack">
        <Link href="/app/streamer/subathon">← Kembali ke konsol</Link>
        <h1>Atur durasi dan tarif</h1>
        <p>
          Tarif baru berlaku untuk dukungan berikutnya. Durasi awal berlaku saat
          memulai sesi baru.
        </p>
        <section className="s2-card ck-settings">{form}</section>
      </div>
    );
  return (
    <div className="s2-stack">
      <div className="ck-summary">
        <Link href="/app/streamer/obs">← Studio OBS</Link>
        <button
          className="s2-button s2-primary"
          onClick={() => router.push('/app/streamer/subathon/settings')}
        >
          Atur durasi dan tarif
        </button>
      </div>
      <h1>Konsol Subathon</h1>
      <div className="s2-grid s2-main-side">
        <div className="s2-stack">
          <section className="s2-card s2-tint s2-stack" data-phase={phase}>
            <div className="ck-summary">
              <b>
                {running
                  ? '● Berjalan'
                  : l.frozen
                    ? 'Dijeda'
                    : l.frozen === 0 || l.until
                      ? 'Selesai'
                      : 'Siap mulai'}
              </b>
              <small>
                {l.widgets.some((w) => w.id === 'timer' && w.visible)
                  ? 'Tampil di OBS'
                  : 'Widget tersembunyi'}
              </small>
            </div>
            <time className="ck-clock">{clock(left)}</time>
            {l.sessionStart && (
              <div className="ck-session">
                <div>
                  <small>Durasi siaran</small>
                  <b>{clock(elapsed)}</b>
                </div>
                <div>
                  <small>Dukungan sesi</small>
                  <b>{rupiah(earned)}</b>
                </div>
              </div>
            )}
            {running && l.history?.[0] && (
              <strong
                className="ck-bonus"
                key={l.history[0].seconds + '-' + earned}
              >
                +{clock(l.history[0].seconds)} dari {l.history[0].name}
              </strong>
            )}
            {running && left <= (l.warningMinutes ?? 15) * 60 && (
              <strong role="status" className="ck-end">
                Waktu hampir habis · {clock(left)}
              </strong>
            )}
            <small>
              Target siaran {l.goalHours ?? 6} jam · Peringatan{' '}
              {l.warningMinutes ?? 15} menit
            </small>
            {l.sessionStart && active && (
              <progress
                aria-label="Progres sesi"
                value={Math.max(
                  0,
                  (l.pausedAt ?? now) - l.sessionStart - (l.pausedMs ?? 0),
                )}
                max={(l.goalHours ?? 6) * 3600000}
              />
            )}
            <div className="ck-timer-actions">
              <button
                className="s2-button"
                disabled={action.busy}
                onClick={() => send(running ? 'pause' : 'start')}
              >
                {running ? 'Jeda timer' : l.frozen ? 'Lanjutkan' : 'Mulai sesi'}
              </button>
              {active && (
                <>
                  {[1, 5].map((add) => (
                    <button
                      className="s2-button"
                      disabled={action.busy}
                      key={add}
                      onClick={() => send({ add })}
                    >
                      +{add} menit
                    </button>
                  ))}
                  <button
                    className="s2-button"
                    onClick={() => open('Tambah waktu')}
                  >
                    Lainnya
                  </button>
                </>
              )}
            </div>
          </section>
          <section className="s2-card s2-stack">
            <h2>Aturan waktu</h2>
            <p>
              Setiap kelipatan {rupiah(l.rate ?? 10000)} menambah{' '}
              {l.secondsPerTip ?? 30} detik saat timer berjalan dan tampil di
              OBS.
            </p>
            <small>
              Durasi awal {l.initialMinutes ?? 60} menit · Batas waktu tersisa{' '}
              {l.capHours ?? 12} jam
            </small>
            <button className="s2-button" onClick={() => open('Coba nominal')}>
              Uji tambahan waktu
            </button>
          </section>
        </div>
        <section className="s2-card s2-stack">
          <h2>Aktivitas terbaru</h2>
          {l.history?.length ? (
            l.history.map((item, i) => (
              <div key={i} className="ck-summary">
                <div>
                  {item.name}
                  <small>{rupiah(item.amount)}</small>
                </div>
                <b>+{clock(item.seconds)}</b>
              </div>
            ))
          ) : (
            <p>
              Tambahan waktu dari dukungan yang berhasil akan muncul di sini.
            </p>
          )}
          {active && (
            <button
              className="s2-button ck-end"
              onClick={() => open('Akhiri sesi?')}
            >
              Akhiri sesi
            </button>
          )}
        </section>
      </div>
      {!dialog && <ErrorNote message={action.error} />}
      {dialog && (
        <Modal title={dialog} onClose={() => open('')}>
          {form}
        </Modal>
      )}
    </div>
  );
}
export default function Page() {
  return <StreamerShell>{(data) => <Console data={data} />}</StreamerShell>;
}
