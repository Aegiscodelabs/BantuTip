'use client';

import { Ranking } from './Support';
import { rupiah } from './ui';
import Link from '@/components/ui/RouteLink';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  demoCredentials,
  type StreamerSnapshot,
} from '@/lib/integrations/sprint2';
import { sprint2 as sprint2Demo } from '@/lib/integrations/sprint2-client';
import { setDemoRole } from '@/features/demo/session';
import {
  CopyButton,
  ErrorNote,
  Heading,
  Modal,
  ProfileBadge,
  PublicShell,
  QrImage,
  StreamerShell,
  onboardingRoutes,
  originUrl,
  returnPath,
  streamerHome,
  useAction,
} from './ui';

export function StreamerAuth({
  register,
  returnTo,
}: {
  register: boolean;
  returnTo?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void action.run(async () => {
      await sprint2Demo.signIn(email, password, register);
      setDemoRole('streamer');
      router.replace(
        register ? onboardingRoutes[0] : returnPath(returnTo ?? null),
      );
    });
  }
  return (
    <PublicShell auth>
      <div className="s2-auth-content s2-stack">
        <Heading>
          {register ? 'Buat akun Streamer' : 'Masuk sebagai Streamer'}
        </Heading>
        <p>Kelola dukungan, stream, dan payout dalam satu ruang.</p>
        <form onSubmit={submit} className="s2-stack">
          <label>
            Email streamer
            <input
              type="email"
              required
              maxLength={120}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="off"
            />
          </label>
          <label>
            Kata sandi
            <input
              type="password"
              required
              minLength={8}
              maxLength={100}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={register ? 'new-password' : 'off'}
              aria-describedby="s2-auth-help"
            />
          </label>
          <small id="s2-auth-help">
            Gunakan email berakhiran .test dan kata sandi contoh minimal 8
            karakter.
          </small>
          <ErrorNote message={action.error} />
          <button className="s2-button s2-primary" disabled={action.busy}>
            {action.busy
              ? 'Memeriksa…'
              : register
                ? 'Daftar Streamer'
                : 'Masuk'}
          </button>
          <button
            className="s2-button"
            type="button"
            onClick={() => {
              setEmail(
                register ? 'streamer@contoh.test' : demoCredentials.email,
              );
              setPassword(demoCredentials.password);
            }}
          >
            Isi data contoh
          </button>
        </form>
        <small>
          Email dan kata sandi hanya untuk simulasi frontend di browser ini.
        </small>
        <Link className="s2-button" href={register ? '/login' : '/register'}>
          {register
            ? 'Sudah punya akun? Masuk'
            : 'Belum punya akun? Daftar Streamer'}
        </Link>
        <Link
          href={register ? '/register?mode=classic' : '/login?mode=classic'}
        >
          Buka demo Pendukung
        </Link>
      </div>
    </PublicShell>
  );
}

const steps = ['Profil', 'Identitas', 'Tujuan', 'Tinjau'];
const titles = [
  'Profil publik streamer',
  'Identitas payout',
  'Tujuan payout',
  'Tinjau sebelum dikirim',
];

export function SetupProgress({ step }: { step: number }) {
  return (
    <ol className="s2-steps" aria-label="Tahap penyiapan akun">
      {steps.map((label, index) => (
        <li key={label} aria-current={index === step ? 'step' : undefined}>
          {index < step ? (
            <Link href={onboardingRoutes[index]}>{index + 1} {label}</Link>
          ) : (
            `${index + 1} ${label}`
          )}
        </li>
      ))}
    </ol>
  );
}

export function Onboarding({
  step,
  edit = false,
}: {
  step: number;
  edit?: boolean;
}) {
  return (
    <StreamerShell>
      {(data) => (
        <OnboardingForm key={step} data={data} step={step} edit={edit} />
      )}
    </StreamerShell>
  );
}

function OnboardingForm({
  data,
  step,
  edit,
}: {
  data: StreamerSnapshot;
  step: number;
  edit: boolean;
}) {
  const router = useRouter();
  const [profile, setProfile] = useState(data.profile);
  const [name, setName] = useState(data.payout.name);
  const [bank, setBank] = useState(data.payout.bank);
  const [digits, setDigits] = useState(data.payout.lastFour);
  const [checked, setChecked] = useState<'matched' | 'mismatch' | null>(
    data.payout.nameCheck ? 'matched' : null,
  );
  const [consent, setConsent] = useState(false);
  const action = useAction();
  const valid = step !== 2 || (/^\d{4}$/.test(digits) && checked === 'matched');

  function changeAvatar(file?: File) {
    if (!file) return;
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 512 * 1024
    ) {
      action.setError('Pilih avatar PNG, JPEG, atau WebP hingga 512 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const avatar = reader.result;
        setProfile((current) => ({ ...current, avatar }));
        action.setError('');
      }
    };
    reader.onerror = () => action.setError('Avatar tidak dapat dibaca.');
    reader.readAsDataURL(file);
  }

  async function persist(exit: boolean) {
    if (step === 0) await sprint2Demo.saveProfile(profile);
    if (step === 1) await sprint2Demo.saveIdentity(name);
    if (
      step === 2 &&
      !(await sprint2Demo.saveDestination(
        bank,
        digits,
        checked === 'matched',
      )) &&
      !exit
    ) {
      throw new Error('Nama tujuan belum cocok. Periksa data dan coba lagi.');
    }
    if (step === 3 && !exit) await sprint2Demo.submitPayout();
    if (exit) {
      setDemoRole();
      router.replace('/login');
      return;
    }
    router.push(edit || step === 3 ? streamerHome : onboardingRoutes[step + 1]);
  }

  if (!edit && step > data.step)
    return (
      <div className="s2-stack ck-task">
        <Heading>{titles[step]}</Heading>
        <div className="s2-card s2-stack">
          <SetupProgress step={data.step} />
          <h2>Lanjutkan dari tahap {steps[data.step]}</h2>
          <p>Setelah data payout dikirim, kamu bisa membuat link dan QR dukungan. Penarikan tersedia setelah verifikasi berhasil.</p>
          <Link
            className="s2-button s2-primary"
            href={onboardingRoutes[data.step]}
          >
            Buka {steps[data.step]}
          </Link>
        </div>
      </div>
    );
  return (
    <div className="s2-stack">
      <Heading>{titles[step]}</Heading>
      {!edit && (
        <>
          <small>Langkah {step + 1} dari 4 · Draft tersimpan lokal</small>
          <SetupProgress step={step} />
        </>
      )}
      <div className="s2-grid s2-main-side">
        <form
          className="s2-card s2-stack"
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(() => persist(false));
          }}
        >
          {step === 0 && (
            <>
              <div className="s2-avatar-editor">
                {!profile.avatar && <i className="ck-wave" />}
                <ProfileBadge profile={profile} />
                <label>
                  Ubah avatar publik
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => changeAvatar(event.target.files?.[0])}
                  />
                </label>
              </div>
              <label>
                Nama tampilan
                <input
                  required
                  maxLength={48}
                  value={profile.name}
                  onChange={(event) =>
                    setProfile({ ...profile, name: event.target.value })
                  }
                />
              </label>
              <label>
                Username
                <input
                  required
                  pattern="[a-z0-9][a-z0-9\-]{2,29}"
                  maxLength={30}
                  readOnly={profile.active}
                  value={profile.slug}
                  onChange={(event) =>
                    setProfile({
                      ...profile,
                      slug: event.target.value.toLowerCase(),
                    })
                  }
                />
              </label>
              <small>/streamers/{profile.slug}</small>
              <label>
                Tentang kamu
                <textarea
                  maxLength={180}
                  rows={3}
                  value={profile.bio}
                  onChange={(event) =>
                    setProfile({ ...profile, bio: event.target.value })
                  }
                />
              </label>
            </>
          )}
          {step === 1 && (
            <>
              <label>
                Nama lengkap penerima payout
                <input
                  required
                  maxLength={60}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              <small>
                Gunakan nama yang sama dengan pemilik tujuan payout.
              </small>
              <button
                type="button"
                className="s2-button"
                onClick={() => setName('Raka Pratama')}
              >
                Isi nama contoh
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <label>
                Bank / e-wallet
                <select
                  value={bank}
                  onChange={(event) => {
                    setBank(event.target.value);
                    setChecked(null);
                  }}
                >
                  <option>BCA</option>
                  <option>GoPay</option>
                </select>
              </label>
              <label>
                Empat digit tujuan contoh
                <input
                  required
                  inputMode="numeric"
                  pattern="[0-9]{4}"
                  maxLength={4}
                  value={digits}
                  onChange={(event) => {
                    setDigits(event.target.value);
                    setChecked(null);
                  }}
                />
              </label>
              <small>
                Gunakan 4831 untuk hasil cocok. Angka lain mensimulasikan data
                tidak cocok.
              </small>
              <button
                type="button"
                className="s2-button"
                disabled={action.busy || !/^\d{4}$/.test(digits)}
                onClick={() =>
                  void action.run(async () => {
                    setChecked(
                      (await sprint2Demo.saveDestination(bank, digits, true))
                        ? 'matched'
                        : 'mismatch',
                    );
                  })
                }
              >
                {action.busy ? 'Memeriksa…' : 'Periksa tujuan · simulasi'}
              </button>
              {checked === 'matched' && (
                <p className="s2-success" role="status">
                  ✓ Nama cocok · cek awal simulasi
                </p>
              )}
              {checked === 'mismatch' && (
                <ErrorNote message="Nama atau tujuan tidak cocok. Gunakan data contoh dan periksa ulang." />
              )}
            </>
          )}
          {step === 3 && (
            <>
              <ProfileBadge profile={data.profile} />
              <div className="s2-tint">
                <strong>{data.payout.name}</strong>
                <p>
                  {data.payout.bank} ••••{data.payout.lastFour}
                </p>
              </div>
              <p>
                Data dikirim untuk verifikasi akhir simulasi. Setelah dikirim,
                kamu bisa membuat link dukungan.
              </p>
              <label className="s2-check">
                <input
                  type="checkbox"
                  required
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                />{' '}
                Data contoh sudah saya tinjau.
              </label>
            </>
          )}
          <ErrorNote message={action.error} />
          <div className="s2-actions">
            {!edit && step > 0 && (
              <Link className="s2-button" href={onboardingRoutes[step - 1]}>
                Kembali
              </Link>
            )}
            <button
              className="s2-button s2-primary"
              disabled={action.busy || !valid}
            >
              {action.busy
                ? 'Menyimpan…'
                : edit
                  ? 'Simpan profil'
                  : step === 3
                    ? 'Kirim data payout'
                    : 'Simpan & lanjut'}
            </button>
          </div>
          {step === 3 && (
            <button
              type="button"
              className="s2-button"
              disabled={action.busy}
              onClick={() =>
                action.setError(
                  'Simulasi pengiriman gagal. Draft tersimpan. Pilih Kirim data payout untuk mencoba lagi.',
                )
              }
            >
              Simulasikan gagal kirim
            </button>
          )}
          {!edit && (
            <button
              type="button"
              className="s2-button"
              disabled={action.busy}
              onClick={() => void action.run(() => persist(true))}
            >
              Simpan draft & keluar
            </button>
          )}
        </form>
        <aside className="s2-card s2-stack">
          <h2>Profil publik dan data payout</h2>
          <p>
            Nama tampilan dan bio muncul di halaman dukungan. Nama lengkap
            penerima dan tujuan payout tetap privat.
          </p>
          <p>
            Gunakan data fiktif. Penarikan tersedia setelah tujuan
            terverifikasi.
          </p>
        </aside>
      </div>
    </div>
  );
}

export function PayoutStatus({ data }: { data: StreamerSnapshot }) {
  const labels = {
    draft: 'Data belum siap',
    checking: 'Sedang diperiksa',
    matched: 'Tujuan terverifikasi',
    mismatch: 'Data perlu diperbaiki',
  };
  return (
    <>
      <strong
        className={data.payout.verification === 'matched' ? 's2-success' : ''}
      >
        {labels[data.payout.verification]}
      </strong>
      {data.payout.lastFour && (
        <p>
          {data.payout.bank} ••••{data.payout.lastFour}
        </p>
      )}
      {data.payout.verification !== 'matched' && (
        <small>Penarikan tersedia setelah tujuan terverifikasi.</small>
      )}
    </>
  );
}

export function StreamerProfile({ data }: { data: StreamerSnapshot }) {
  const action = useAction();
  const [qr, setQr] = useState(false);
  const path = `/streamers/${data.profile.slug}`;
  const url = originUrl(path);
  return (
    <div className="s2-stack">
      <Heading>Halo, {data.profile.name}!</Heading>
      <ProfileBadge profile={data.profile} />
      <section className="s2-card s2-tint ck-summary">
        <div>
          Saldo tersedia<h2>{rupiah(data.available)}</h2>
        </div>
        <Link className="s2-button" href="/app/balance?view=withdraw">
          Tarik saldo
        </Link>
      </section>
      <div className="s2-grid s2-main-side">
        <section className="s2-card s2-stack">
          <h2>Top 3 pendukung</h2>
          <Ranking ranks={data.ranks.slice(0, 3)} compact />
        </section>
        <section className="s2-card s2-stack">
          <h2>Target komunitas</h2>
          <progress
            aria-label="Target komunitas"
            max={data.layout.target}
            value={data.total}
          />
          <p>
            {rupiah(data.total)} dari {rupiah(data.layout.target)}
          </p>
          <Link href="/app/streamer/obs" className="s2-button">
            Buka Studio OBS
          </Link>
        </section>
        <section className="s2-card s2-stack" id="link">
          <h2>Link dukungan</h2>
          {data.profile.active && (
            <Link href="/app/streamer/links">Buka link & QR ↗</Link>
          )}
          {data.profile.active ? (
            <>
              <strong className="s2-success">● Link aktif</strong>
              <p className="s2-tint s2-address">{path}</p>
              <CopyButton value={url} primary>
                Salin link
              </CopyButton>
              <Link
                className="s2-button"
                href={path}
                target="_blank"
                rel="noopener"
              >
                Lihat halaman dukungan
              </Link>
              <button className="s2-button" onClick={() => setQr(true)}>
                Tampilkan QR
              </button>
            </>
          ) : (
            <>
              <p>
                {data.payout.submittedAt
                  ? 'Data payout sudah dikirim. Aktifkan link untuk menerima dukungan simulasi.'
                  : 'Lengkapi dan kirim data payout untuk membuat link dukungan.'}
              </p>
              {data.payout.submittedAt ? (
                <button
                  className="s2-button s2-primary"
                  disabled={action.busy}
                  onClick={() =>
                    void action.run(() => sprint2Demo.activateLink())
                  }
                >
                  Buat link dukungan
                </button>
              ) : (
                <Link
                  className="s2-button s2-primary"
                  href={onboardingRoutes[data.step]}
                >
                  Lengkapi payout
                </Link>
              )}
            </>
          )}
          <ErrorNote message={action.error} />
        </section>
        <section className="s2-card s2-stack">
          <h2>Verifikasi payout</h2>
          <PayoutStatus data={data} />
          <Link className="s2-button" href="/app/payout">
            Lihat pengaturan payout
          </Link>
        </section>
      </div>
      <section className="s2-stack">
        <h2>Aktivitas demo</h2>
        <p>Saldo awal Rp900.000 berasal dari lima dukungan contoh.</p>
        <Link href="/app/streamer/obs" className="s2-button">
          Buka Studio OBS
        </Link>
      </section>
      {qr && (
        <Modal title="QR profil dukungan" onClose={() => setQr(false)}>
          <div className="s2-stack">
            <QrImage
              value={url}
              label={`QR halaman dukungan ${data.profile.name}`}
            />
            <QrImage value={url} label="Unduh QR profil" download />
            <p className="s2-address">{url}</p>
            <CopyButton value={url}>Salin link</CopyButton>
            <small>
              QR membuka halaman dukungan. Buka pada browser dan origin yang
              sama agar data demo tersedia.
            </small>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function PayoutSettings({ data }: { data: StreamerSnapshot }) {
  const action = useAction();
  return (
    <div className="s2-stack">
      <Heading>Pengaturan payout</Heading>
      {!data.payout.submittedAt && <SetupProgress step={data.step} />}
      <section className="s2-card s2-stack">
        <h2>Tujuan payout</h2>
        <PayoutStatus data={data} />
        {!data.payout.submittedAt && (
          <p>Siapkan nama pemilik rekening, bank, dan empat digit terakhir nomor rekening contoh. Setelah dikirim, kamu bisa mengaktifkan link dukungan sambil menunggu verifikasi.</p>
        )}
        {data.payout.name && <p>{data.payout.name}</p>}
        <Link
          href={
            data.payout.submittedAt
              ? onboardingRoutes[1]
              : onboardingRoutes[data.step]
          }
          className="s2-button"
        >
          {data.payout.submittedAt ? 'Ubah data payout' : 'Lengkapi payout'}
        </Link>
      </section>
      {data.payout.verification === 'checking' && (
        <section className="s2-card s2-stack">
          <h2>Hasil verifikasi simulasi</h2>
          <p>Pilih hasil untuk melanjutkan skenario demo.</p>
          <div className="s2-actions">
            <button
              className="s2-button s2-primary"
              disabled={action.busy}
              onClick={() =>
                void action.run(() => sprint2Demo.verifyPayout('matched'))
              }
            >
              Simulasikan nama cocok
            </button>
            <button
              className="s2-button"
              disabled={action.busy}
              onClick={() =>
                void action.run(() => sprint2Demo.verifyPayout('mismatch'))
              }
            >
              Simulasikan data tidak cocok
            </button>
          </div>
        </section>
      )}
      <ErrorNote message={action.error} />
    </div>
  );
}
