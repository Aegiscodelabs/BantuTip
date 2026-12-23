'use client';
import { ClipPlayer } from './ClipPlayer';

import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  demoMediaUrl,
  isEmail,
  publicDonation,
  type CheckoutInput,
  type PaymentReceipt,
  type PublicDonation,
  type PublicSnapshot,
  type Rank,
} from '@/lib/integrations/sprint2';
import { sprint2 as sprint2Demo } from '@/lib/integrations/sprint2-client';
import {
  ErrorNote,
  Heading,
  Modal,
  ProfileBadge,
  PublicShell,
  rupiah,
  useAction,
  useDemoSnapshot,
} from './ui';

import { Emblem, TierBadge } from './TierBadge';
import { tierFor } from '@/lib/integrations/tiers';

export function Ranking({
  ranks,
  compact = false,
  overlay = false,
  hideAmount,
}: {
  ranks: Rank[];
  overlay?: boolean;
  hideAmount?: boolean;
  compact?: boolean;
}) {
  return (
    <ol className="s2-ranks">
      {ranks.map((row, index) => (
        <li key={index}>
          <span className="s2-rank-number" aria-label={`Peringkat ${row.rank}`}>
            {row.rank}
          </span>
          <div>
            <strong>{row.name}</strong>
            {!hideAmount &&
              (overlay ? (
                <small>
                  <Emblem index={tierFor(row.amount).index} /> Lv.{' '}
                  {tierFor(row.amount).level}
                </small>
              ) : (
                <TierBadge amount={row.amount} hidden={row.hidden} />
              ))}
            {!compact && (
              <small>
                {row.hidden ? 'Nama disembunyikan' : 'Pendukung publik'}
              </small>
            )}
          </div>
          {!hideAmount && (
            <strong className="s2-rank-amount">{rupiah(row.amount)}</strong>
          )}
        </li>
      ))}
    </ol>
  );
}

export function AlertCard({ donation }: { donation: PublicDonation }) {
  return (
    <div className="s2-alert-card">
      <strong>
        {donation.name} · {rupiah(donation.amount)}
      </strong>
      {donation.message && <p>{donation.message}</p>}
    </div>
  );
}

export function Support({
  slug,
  checkout,
  requestedState,
}: {
  slug: string;
  checkout?: boolean;
  requestedState?: string;
}) {
  const read = useCallback(() => sprint2Demo.publicProfile(slug), [slug]);
  const { snapshot, error } = useDemoSnapshot(read);
  return (
    <PublicShell>
      <ErrorNote message={error} />
      {snapshot === undefined && !error && (
        <p data-route-loading role="status">Memuat halaman dukungan…</p>
      )}
      {snapshot === null && (
        <div className="s2-stack">
          <Heading publicPage>Link dukungan belum aktif</Heading>
          <p>Halaman dukungan belum tersedia.</p>
          {slug === 'rakalive' && (
            <Link
              className="s2-button"
              href="/streamers/rakalive/checkout?mode=classic"
            >
              Buka demo checkout sebelumnya
            </Link>
          )}
          <Link className="s2-button" href="/">
            Kembali ke beranda
          </Link>
        </div>
      )}
      {snapshot &&
        (checkout ? (
          <Checkout data={snapshot} requestedState={requestedState} />
        ) : (
          <SupportProfile data={snapshot} />
        ))}
    </PublicShell>
  );
}

function SupportProfile({ data }: { data: PublicSnapshot }) {
  const { profile, total } = data;
  const [period, filter] = useState<'all' | 'session' | 'month'>('all');
  const ranks = data.periods?.[period] ?? data.ranks;
  const [notice, notify] = useState('Bagikan halaman');
  const [query, search] = useState('');
  return (
    <div className="s2-stack">
      <div className="s2-grid s2-main-side ck-support">
        <section className="s2-stack">
          <Image
            className="s2-profile-cover"
            src="/ck/studio.png"
            alt=""
            width={824}
            height={360}
            priority
            unoptimized
          />
          <h1 className="sr-only">Dukung {profile.name}</h1>
          <ProfileBadge profile={profile} />
        </section>
        <section className="s2-card s2-stack">
          <h2>
            {data.profile.slug === 'rakalive'
              ? 'Bantu upgrade mic'
              : 'Target komunitas'}
          </h2>
          <p>{profile.bio}</p>
          <progress
            max={data.target ?? 2000000}
            value={total}
            aria-label="Capaian dukungan"
          />
          <p>
            {rupiah(total)} dari {rupiah(data.target ?? 2000000)}
          </p>
          <Link
            className="s2-button s2-primary"
            href={`/streamers/${profile.slug}/checkout`}
          >
            Dukung {profile.name}
          </Link>
          <button
            className="s2-button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                notify('Link tersalin');
              } catch {
                notify('Salin alamat dari browser');
              }
            }}
          >
            {notice}
          </button>
        </section>
      </div>
      <div className="ck-summary s2-card">
        <strong>{rupiah(total)} terkumpul</strong>
        <span>Data simulasi</span>
        <a href="#pendukung">Lihat semua pendukung ↓</a>
      </div>
      <div className="ck-summary">
        <h2>Peringkat pendukung</h2>
        <div className="ck-format">
          {(
            [
              ['all', 'Semua waktu'],
              ['month', 'Bulan ini'],
              ['session', 'Sesi Subathon'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              className="s2-button"
              aria-pressed={period === key}
              onClick={() => filter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {!ranks.length && <p>Belum ada dukungan di periode ini.</p>}
      <div className="ck-podium">
        {ranks.slice(0, 3).map((row) => (
          <div key={row.rank} className="s2-card">
            <Ranking ranks={[row]} compact />
          </div>
        ))}
      </div>
      <section id="pendukung" className="s2-card s2-stack">
        <h2>Semua pendukung</h2>
        <input
          type="search"
          aria-label="Cari pendukung"
          placeholder="Cari nama pendukung"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <Ranking
          ranks={ranks.filter((r) =>
            r.name.toLowerCase().includes(query.trim().toLowerCase()),
          )}
        />
        <small>Entri anonim ditampilkan terpisah.</small>
      </section>
    </div>
  );
}

const initialInput: CheckoutInput = {
  amount: 100_000,
  name: '',
  email: '',
  message: '',
  hidden: false,
  consent: false,
  mediaUrl: '',
};

function Checkout({
  data,
  requestedState,
}: {
  data: PublicSnapshot;
  requestedState?: string;
}) {
  const slug = data.profile.slug;
  const path = `/streamers/${slug}`;
  const [input, setInput] = useState(initialInput);
  const [media, setMedia] = useState(false);
  const [preview, setPreview] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [view, setView] = useState<string | undefined>(requestedState);
  const [payment, setPayment] = useState<PaymentReceipt | null>();
  const [now, setNow] = useState(0);
  const action = useAction();
  const donation = publicDonation(input);

  useEffect(() => {
    let live = true;
    const read = () => {
      setNow(Date.now());
      sprint2Demo
        .payment(slug)
        .then((record) => {
          if (live) setPayment(record);
        })
        .catch(() => {
          if (live) setPayment(null);
        });
    };
    read();
    const unsubscribe = sprint2Demo.subscribe(read);
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      live = false;
      unsubscribe();
      clearInterval(timer);
    };
  }, [slug]);
  const seconds = payment
    ? Math.max(0, Math.ceil((payment.expiresAt - now) / 1000))
    : 0;
  useEffect(() => {
    if (payment?.status !== 'pending' || seconds > 0 || !now) return;
    sprint2Demo
      .payment(slug)
      .then(setPayment)
      .catch(() => setPayment(null));
  }, [payment?.status, seconds, now, slug]);

  function setPaymentView(state?: string) {
    setView(state);
    window.history.replaceState(
      null,
      '',
      `${path}/checkout${state ? `?state=${state}` : ''}`,
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isEmail(input.email)) {
      setFieldError('Masukkan alamat email yang valid.');
      return;
    }
    setFieldError('');
    void action.run(async () => {
      const attempt = await sprint2Demo.createPayment(slug, {
        ...input,
        mediaUrl: media ? input.mediaUrl : '',
      });
      setPayment(attempt);
      setPaymentView('pending');
    });
  }

  function newAttempt() {
    sprint2Demo.clearAttempt(slug);
    setPayment(null);
    setPaymentView();
  }

  if (payment === undefined) return <p role="status">Memeriksa dukungan…</p>;
  if (payment || view) {
    const status = payment?.status;
    const title =
      payment?.status === 'success'
        ? `Terima kasih, ${payment.name}.`
        : status === 'failed'
          ? 'Pembayaran belum berhasil'
          : status === 'expired'
            ? 'QR sudah kedaluwarsa'
            : status === 'pending'
              ? 'Bayar dengan QRIS'
              : 'Pembayaran belum dikonfirmasi';
    const outcome = (value: 'success' | 'failed' | 'expired') =>
      void action.run(async () => {
        const record = await sprint2Demo.payment(slug, value);
        setPayment(record);
        setPaymentView(record?.status);
      });
    if (payment?.status === 'pending')
      return (
        <div className="s2-stack">
          <Heading publicPage>Bayar dengan QRIS</Heading>
          <div className="s2-tint">
            <ProfileBadge profile={data.profile} />
          </div>
          <div className="s2-grid s2-payment-grid">
            <section className="s2-card s2-tint s2-stack">
              <p className="s2-eyebrow">Ringkasan · Simulasi</p>
              <strong className="s2-total">{rupiah(payment.amount)}</strong>
              <small>
                Dukungan {rupiah(payment.amount)} · Biaya demo {rupiah(0)}
              </small>
              <div className="s2-fake-qr">
                <Image
                  src="/sprint2/qris-placeholder.png"
                  alt=""
                  width={117}
                  height={117}
                  unoptimized
                />
                <strong>SIMULASI · TIDAK DAPAT DIBAYAR</strong>
              </div>
              <small>
                {payment.id} · Penerima {data.profile.name}
              </small>
              <p>Nama publik: {payment.name}</p>
              {payment.message && <p>Pesan: {payment.message}</p>}
            </section>
            <section className="s2-stack">
              <h2>QRIS simulasi</h2>
              <p>
                QR demo berlaku 15 menit. Sisa waktu{' '}
                <strong>
                  {Math.floor(seconds / 60)}:
                  {String(seconds % 60).padStart(2, '0')}
                </strong>
                .
              </p>
              <button
                className="s2-button s2-primary"
                disabled={action.busy}
                onClick={() =>
                  void action.run(async () => {
                    setPayment(await sprint2Demo.payment(slug));
                  })
                }
              >
                Cek status
              </button>
              <p role="status">Menunggu konfirmasi simulasi.</p>
              <Link className="s2-button" href={path}>
                Kembali ke {data.profile.name}
              </Link>
              <section className="s2-card s2-soft s2-stack">
                <h2>Hasil simulasi</h2>
                <div className="s2-actions">
                  <button
                    className="s2-button"
                    disabled={action.busy}
                    onClick={() => outcome('success')}
                  >
                    Simulasikan berhasil
                  </button>
                  <button
                    className="s2-button"
                    disabled={action.busy}
                    onClick={() => outcome('failed')}
                  >
                    Simulasikan gagal
                  </button>
                  <button
                    className="s2-button"
                    disabled={action.busy}
                    onClick={() => outcome('expired')}
                  >
                    Simulasikan kedaluwarsa
                  </button>
                </div>
              </section>
              <ErrorNote message={action.error} />
            </section>
          </div>
        </div>
      );
    return (
      <div className="s2-stack">
        <Heading publicPage>{title}</Heading>
        <div className="s2-tint">
          <ProfileBadge profile={data.profile} />
        </div>
        <div className="s2-grid s2-main-side">
          <section className="s2-card s2-soft s2-stack">
            {payment?.status === 'success' && (
              <>
                <p className="s2-success" role="status">
                  ✓ Dukungan simulasi berhasil dicatat.
                </p>
                <AlertCard donation={payment} />
              </>
            )}
            {status === 'failed' && (
              <p className="ck-end">
                Simulasi pembayaran gagal. Kontribusi tidak tercatat.
              </p>
            )}
            {status === 'expired' && (
              <p className="ck-end">
                Waktu pembayaran habis. Buat QR baru untuk melanjutkan.
              </p>
            )}
            {!status && (
              <p>Belum ada pembayaran terkonfirmasi untuk sesi ini.</p>
            )}
            <button className="s2-button s2-primary" onClick={newAttempt}>
              {status === 'expired'
                ? 'Buat QR baru'
                : status === 'failed'
                  ? 'Coba lagi'
                  : 'Isi dukungan baru'}
            </button>
            <Link
              className="s2-button"
              href={status === 'success' ? `${path}#pendukung` : path}
            >
              Kembali ke {data.profile.name}
            </Link>
            <ErrorNote message={action.error} />
          </section>
          <aside className="s2-card s2-soft s2-stack">
            <h2>Ringkasan</h2>
            {payment && (
              <>
                <p>
                  Total bayar <strong>{rupiah(payment.amount)}</strong>
                </p>
                <small>Referensi {payment.id}</small>
              </>
            )}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="s2-stack">
      <Heading publicPage>Dukung {data.profile.name}</Heading>
      <p className="s2-step-text">1 Isi dukungan · 2 QRIS · 3 Hasil</p>
      <form className="s2-grid s2-checkout-grid" onSubmit={submit}>
        <section className="s2-card s2-stack">
          <h2>Nominal dukungan</h2>
          <div className="s2-options">
            {[25_000, 50_000, 100_000].map((amount) => (
              <button
                type="button"
                className="s2-button"
                aria-pressed={input.amount === amount}
                key={amount}
                onClick={() => setInput({ ...input, amount })}
              >
                {input.amount === amount && '✓ '}
                {rupiah(amount)}
              </button>
            ))}
          </div>
          <label>
            Nominal lain (Rp)
            <input
              type="number"
              required
              min={10_000}
              max={10_000_000}
              value={input.amount || ''}
              onChange={(event) =>
                setInput({ ...input, amount: Number(event.target.value) })
              }
            />
          </label>
          <label>
            Nama · opsional
            <input
              maxLength={48}
              value={input.name}
              onChange={(event) =>
                setInput({ ...input, name: event.target.value })
              }
            />
          </label>
          <small>Nama kosong tampil sebagai Orang Baik.</small>
          <label>
            Email · wajib
            <input
              type="email"
              required
              maxLength={120}
              autoComplete="off"
              aria-invalid={Boolean(fieldError)}
              aria-describedby="s2-donor-email-help"
              value={input.email}
              onChange={(event) => {
                setFieldError('');
                setInput({ ...input, email: event.target.value });
              }}
            />
          </label>
          <small id="s2-donor-email-help">
            {fieldError ||
              'Email dipakai untuk pengelompokan internal. Contoh: maya@contoh.test.'}
          </small>
          <label>
            Pesan dukungan
            <textarea
              maxLength={160}
              rows={2}
              value={input.message}
              onChange={(event) =>
                setInput({ ...input, message: event.target.value })
              }
            />
          </label>
          <div className="s2-tint">
            <label className="s2-check">
              <input
                type="checkbox"
                checked={input.hidden}
                onChange={(event) =>
                  setInput({ ...input, hidden: event.target.checked })
                }
              />{' '}
              Sembunyikan nama saya
            </label>
            <small>Tampilan publik: {donation.name}</small>
          </div>
          <button
            type="button"
            className="s2-button"
            onClick={() => setPreview(true)}
          >
            Lihat tampilan di stream
          </button>
          <label className="s2-check">
            <input
              type="checkbox"
              required
              checked={input.consent}
              onChange={(event) =>
                setInput({ ...input, consent: event.target.checked })
              }
            />{' '}
            Saya setuju data contoh dipakai untuk simulasi ini.
          </label>
          <ErrorNote message={action.error} />
        </section>
        <aside className="s2-card s2-soft s2-stack s2-summary">
          <h2>Pratinjau alert</h2>
          <AlertCard donation={donation} />{' '}
          {data.mediaEnabled && (
            <label className="s2-check">
              <input
                type="checkbox"
                checked={media}
                onChange={(event) => setMedia(event.target.checked)}
              />{' '}
              Media Share · opsional
            </label>
          )}
          {data.mediaEnabled && media && (
            <>
              <label>
                Link YouTube atau SoundCloud
                <input
                  type="url"
                  required
                  value={input.mediaUrl}
                  onChange={(event) =>
                    setInput({ ...input, mediaUrl: event.target.value })
                  }
                />
              </label>
              {input.mediaUrl && input.mediaUrl !== demoMediaUrl && (
                <ClipPlayer
                  key={input.mediaUrl}
                  url={input.mediaUrl}
                  seconds={data.mediaSeconds}
                />
              )}
              <button
                type="button"
                className="s2-button"
                onClick={() => setInput({ ...input, mediaUrl: demoMediaUrl })}
              >
                Gunakan Demo highlight · {data.mediaSeconds ?? 20} detik
              </button>
            </>
          )}
          <h2>Ringkasan</h2>
          <dl>
            <div>
              <dt>Dukungan</dt>
              <dd>{rupiah(input.amount)}</dd>
            </div>
            <div>
              <dt>Biaya demo</dt>
              <dd>{rupiah(0)}</dd>
            </div>
            <div>
              <dt>Total bayar</dt>
              <dd>
                <strong>{rupiah(input.amount)}</strong>
              </dd>
            </div>
          </dl>
          <strong className="s2-step-text">QRIS · metode utama simulasi</strong>
          <p>Nama pada stream: {donation.name}</p>
          <button className="s2-button s2-primary" disabled={action.busy}>
            {action.busy ? 'Menyiapkan…' : 'Lanjut ke QRIS'}
          </button>
          <Link className="s2-button" href={path}>
            Kembali ke {data.profile.name}
          </Link>
          <small>
            Pratinjau tidak mengirim dukungan. QR pada langkah berikutnya tidak
            dapat dibayar.
          </small>
        </aside>
      </form>
      {preview && (
        <Modal title="Pratinjau alert" onClose={() => setPreview(false)}>
          <AlertCard donation={donation} />
          <p>Pratinjau ini belum mengirim dukungan.</p>
        </Modal>
      )}
    </div>
  );
}
