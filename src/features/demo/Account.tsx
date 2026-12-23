'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { campaignPath, profilePath, safeReturnTo, studioPath, type DemoRole } from './data';
import { Shell, Wordmark } from './Shell';
import { MotionEntrance } from '@/components/ui/MotionEntrance';
import { setDemoRole, useDemoRole } from './session';
import { OverlayStudio } from '@/features/overlay-builder/OverlayStudio';

function Password({ id, label, autoComplete, invalid, placeholder }: { id: string; label: string; autoComplete: string; invalid?: boolean; placeholder?: string }) {
  const [visible, setVisible] = useState(false);
  return <label className="demo-field" htmlFor={id}>{label}
    <span className="demo-password"><input id={id} name={id} required type={visible ? 'text' : 'password'} autoComplete={autoComplete} placeholder={placeholder} aria-invalid={invalid || undefined} />
      <button type="button" aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button>
    </span>
  </label>;
}

export function Auth({ register, mode, returnTo }: { register?: boolean; mode?: string; returnTo?: string }) {
  const router = useRouter();
  const session = useDemoRole();
  const target = safeReturnTo(returnTo);
  const switching = mode === 'switch';
  const focusOnly = switching || target !== profilePath;
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [registered, setRegistered] = useState(false);

  function enter(role: DemoRole) {
    setDemoRole(role);
    router.replace(target);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setMismatch(false);
    if (register && form.get('password') !== form.get('confirm')) {
      setMismatch(true);
      setMessage('Konfirmasi harus sama dengan kata sandi.');
      return;
    }
    setMessage('');
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (register) setRegistered(true);
      else setMessage('Form ini hanya simulasi. Pilih akses demo Pendukung atau Streamer di atas.');
    }, 350);
  }

  return <div className="demo-design demo-auth">
    <header><Wordmark /><Link href="/">← Beranda</Link></header>
    <MotionEntrance as="main" className="demo-card demo-auth-card">
      <h1>{switching ? 'Ganti role demo' : register ? 'Daftar atau jelajahi demo.' : 'Masuk ke Cengkring.'}</h1>
      <p>Demo tanpa email, kata sandi, atau akun produksi. Semua data sesi demo disimpan lokal.</p>
      {target === studioPath && <div className="demo-note">Untuk menggunakan Studio, pilih Streamer.<br />Kembali setelah masuk: {studioPath}</div>}
      <button className="demo-btn" disabled={session === 'loading'} onClick={() => enter('supporter')}>Masuk sebagai Pendukung</button>
      <button className="demo-btn demo-btn-outline" disabled={session === 'loading'} onClick={() => enter('streamer')}>Masuk sebagai Streamer</button>
      {!focusOnly && <section className="demo-auth-form">
        <h2>{register ? 'Form pendaftaran · simulasi' : 'Form masuk · simulasi'}</h2>
        <p>Form ini hanya simulasi dan tidak membuat akun atau sesi produksi.</p>
        {registered ? <div role="status" className="demo-note success">Simulasi pendaftaran selesai. <Link href="/login">Kembali ke Masuk</Link></div> :
          <form onSubmit={submit} className="demo-form">
            <div><h2>{register ? 'Buat akun Cengkring' : <><span className="demo-auth-desktop">Senang bertemu lagi.</span><span className="demo-auth-mobile">Masuk ke Cengkring</span></>}</h2><p>{register ? 'Pilih jenis akun, lalu buat akun Anda.' : 'Masuk untuk melanjutkan dukungan Anda.'}</p></div>
            {register && <fieldset><legend>Jenis akun</legend><div className="demo-choices"><label><input type="radio" name="role" value="supporter" defaultChecked /> Pengguna</label><label><input type="radio" name="role" value="streamer" /> Streamer</label></div></fieldset>}
            <button type="button" className="demo-btn demo-btn-outline" onClick={() => setMessage('Google hanya contoh tampilan. Gunakan salah satu akses demo.')}>
              <Image unoptimized src="/demo/google-g.png" alt="" width={18} height={18} />{register ? 'Daftar' : 'Masuk'} dengan Google
            </button>
            <p className="demo-form-divider">{register ? 'atau daftar dengan email' : 'atau gunakan akun Cengkring'}</p>
            <label className="demo-field">{register ? 'Username' : 'Username atau email'}<input name="identity" required autoComplete="username" placeholder={register ? 'Contoh: rani' : 'Masukkan username atau email'} /></label>
            {register && <label className="demo-field">Email<input name="email" type="email" autoComplete="email" required placeholder="nama@contoh.id" /></label>}
            <Password id="password" label="Kata sandi" placeholder={register ? "Buat kata sandi" : "Masukkan kata sandi"} autoComplete={register ? 'new-password' : 'current-password'} />
            {register && <Password id="confirm" label="Konfirmasi kata sandi" placeholder="Ulangi kata sandi" autoComplete="new-password" invalid={mismatch} />}
            {message && <p className="demo-note warning" role="alert">{message}</p>}
            <button className="demo-btn" disabled={busy}>{busy ? 'Memproses…' : register ? 'Buat akun' : 'Masuk'}</button>
            <p className="demo-auth-alternate">{register ? 'Sudah punya akun?' : 'Belum punya akun?'} <Link href={register ? '/login' : '/register'}>{register ? 'Masuk' : 'Daftar akun'}</Link></p>
          </form>}
      </section>}
      <Link href={register ? '/login' : '/register'}>{register ? 'Kembali ke Masuk' : 'Lihat form pendaftaran ↗'}</Link>
    </MotionEntrance>
  </div>;
}

function SecurityForm() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  return <form className="demo-card demo-form" onSubmit={event => {
    event.preventDefault();
    setSuccess(false);
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (fields.get('new') !== fields.get('confirm-new')) {
      setMessage('Konfirmasi harus sama dengan kata sandi baru.');
      return;
    }
    setBusy(true);
    setMessage('');
    window.setTimeout(() => { form.reset(); setBusy(false); setSuccess(true); }, 350);
  }}>
    <h2>Ganti kata sandi</h2><p>Gunakan kata sandi yang unik dan belum dipakai di akun lain.</p>
    <Password id="current" label="Kata sandi saat ini" placeholder="Masukkan kata sandi" autoComplete="current-password" />
    <Password id="new" label="Kata sandi baru" placeholder="Buat kata sandi baru" autoComplete="new-password" />
    <Password id="confirm-new" label="Konfirmasi kata sandi baru" placeholder="Ulangi kata sandi baru" autoComplete="new-password" invalid={Boolean(message)} />
    <small>Syarat panjang final mengikuti aturan backend.</small>
    {message && <p className="demo-note warning" role="alert">{message}</p>}
    {success && <p className="demo-note success" role="status">Simulasi berhasil. Tidak ada kata sandi yang disimpan.</p>}
    <button className="demo-btn" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan kata sandi'}</button>
  </form>;
}

export function PrivateScreen({ page }: { page: 'profile' | 'security' | 'studio' }) {
  const role = useDemoRole();
  const path = usePathname();
  const router = useRouter();
  const [profileTab, setProfileTab] = useState<'summary' | 'profile'>('summary');
  useEffect(() => { if (new URLSearchParams(window.location.search).get('tab') === 'profile') setProfileTab('profile'); }, []);
  const [showActivity, setShowActivity] = useState(false);
  const title = page === 'studio' ? 'Studio OBS' : page === 'security' ? 'Pengaturan Akun' : 'Profil privat ' + (role === 'streamer' ? 'Streamer' : 'Pendukung');

  useEffect(() => {
    if (role === 'guest') router.replace('/login?returnTo=' + encodeURIComponent(safeReturnTo(path)));
  }, [role, path, router]);

  if (role === 'guest' || role === 'loading') return <Shell title={title}><p role="status">Memuat sesi demo…</p></Shell>;
  if (page === 'studio') return <Shell title={title}>{role === 'streamer'
    ? <OverlayStudio streamerSlug="demo" embedded />
    : <section className="demo-card demo-message"><h1>Khusus Streamer</h1><p>Kamu sedang memakai demo Pendukung. Beralih ke demo Streamer untuk membuka OBS Studio.</p><button className="demo-btn" onClick={() => setDemoRole('streamer')}>Beralih ke demo Streamer</button><Link href={profilePath}>Kembali ke Profil Saya</Link></section>}</Shell>;

  const streamer = role === 'streamer';
  const name = streamer ? 'RakaLive' : 'Aruna Putri';
  const publicPath = streamer ? '/streamers/rakalive' : '/supporters/arunaputri';
  const account = <div className="demo-card demo-stack"><h2>Informasi akun</h2><p><small>Email pribadi</small><br />{streamer ? 'raka' : 'aruna'}@contoh.test</p><p><small>Bergabung</small><br />{streamer ? '24 Oktober 2026' : '12 November 2026'}</p><p><small>Jenis akun</small><br />{streamer ? 'Streamer' : 'Pengguna'}</p><small>Email hanya terlihat oleh kamu.</small></div>;
  return <Shell title={title}>
    <div className="demo-stack">
      <div className="demo-heading"><small>{page === 'security' ? 'AKUN / KEAMANAN' : streamer ? 'AKUN / RUANG KREATOR' : 'AKUN / DUKUNGAN SAYA'}</small>
        <h1>{page === 'security' ? 'Akun tenang. Dukungan jalan.' : streamer ? 'Ruang untuk terus berkarya.' : 'Dukunganmu punya cerita.'}</h1>
        <p>Pratinjau {page === 'security' ? 'keamanan · metode login dan sesi berikut adalah contoh.' : 'profil · seluruh aktivitas dan nominal adalah data contoh.'}</p>
        {page === 'profile' && <Link className="demo-btn demo-btn-outline" href={publicPath}>Lihat profil publik ↗</Link>}
      </div>
      <nav className="demo-tabs" aria-label="Bagian akun">
        {page === 'profile' ? <><button aria-pressed={profileTab === 'summary'} onClick={() => setProfileTab('summary')}>Ringkasan</button><button aria-pressed={profileTab === 'profile'} onClick={() => setProfileTab('profile')}>Profil</button></> : <><Link href={profilePath}>Ringkasan</Link><Link href={profilePath + '?tab=profile'}>Profil</Link></>}
        <Link href="/app/security" aria-current={page === 'security' ? 'page' : undefined}>Keamanan</Link>
      </nav>
      {page === 'security' ? <div className="demo-split"><SecurityForm /><aside className="demo-stack">
        <div className="demo-card demo-stack"><h2>Metode masuk</h2><p>Google · belum ditautkan</p><button className="demo-btn demo-btn-outline" disabled>Hubungkan Google</button><small>Penautan Google belum tersedia di demo.</small></div>
        <div className="demo-card demo-stack"><h2>Sesi login</h2><p>Chrome · Windows</p><small>Perangkat ini · data contoh</small><details><summary>Lihat sesi login</summary><p>Perangkat yang tercantum adalah contoh untuk demo.</p></details></div><div className="demo-card demo-identity"><h2>Jaga aksesmu tetap milikmu.</h2><ul><li>Jangan bagikan kode verifikasi.</li><li>Periksa alamat situs sebelum masuk.</li><li>Gunakan kata sandi berbeda untuk setiap akun.</li></ul></div>
      </aside></div> : <>
        <section className="demo-card demo-identity"><div className="demo-inline"><span className="demo-avatar">{streamer ? 'RL' : 'AP'}</span><div><h2>{name}</h2><p>@{streamer ? 'rakalive' : 'arunaputri'}</p></div></div><p>{streamer ? 'Kreator / Streamer' : 'Pendukung'} · Profil privat</p><p>{streamer ? 'Satu siaran. Banyak dukungan. Lihat bagaimana komunitasmu ikut melangkah.' : 'Dari kepedulian kecil, ada cerita yang bisa terus berjalan. Terima kasih sudah menjadi bagian di dalamnya.'}</p></section>
        {profileTab === 'profile' ? <MotionEntrance key="profile">{account}</MotionEntrance> : <MotionEntrance key="summary" className="demo-stack">
          <div className="demo-stats">{(streamer ? [['Rp12,5 jt','Total diterima'],['4','Pendukung'],['47%','Target tercapai']] : [['Rp25 jt','Total dukungan'],['7','Dukungan'],['4','Tujuan didukung']]).map(([value,label]) => <div className="demo-card" key={label}><strong>{value}</strong><small>{label}</small></div>)}</div>
          <div className="demo-split"><section className="demo-stack">
            <div className="demo-card demo-stack">
              <h2>{streamer ? 'Target berikutnya' : 'Yang kamu ikut hidupkan'}</h2>
              {streamer ? <><h3>Upgrade mikrofon siaran</h3><p>Suara yang lebih jernih untuk cerita yang lebih dekat.</p><progress value={47} max={100} aria-label="Target mikrofon" /><p>Rp2.350.000 dari target Rp5.000.000</p><Link href={studioPath}>Kelola target ↗</Link></> : <>
                <Link className="demo-row" href={campaignPath}>Air Bersih untuk Sumba <strong>Rp10 jt</strong></Link>
                <Link className="demo-row" href="/streamers/rakalive">RakaLive · siaran komunitas <strong>Rp5 jt</strong></Link>
                <Link href="/explore">Jelajahi tujuan lain ↗</Link></>}
            </div>
            <div className="demo-card demo-stack"><h2>{streamer ? 'Dukungan terbaru' : 'Aktivitas terbaru'}</h2>
              {(streamer ? ['Bima Satria · Rp50 rb', 'Citra Dewi · Rp25 rb', 'Aruna Putri · Rp100 rb', 'Pendukung anonim · Rp50 rb'] : ['Donasi berhasil · Rp10 jt', 'Apresiasi terkirim · Rp5 jt', 'Donasi berhasil · Rp6 jt', 'Apresiasi terkirim · Rp4 jt']).slice(0, showActivity ? 4 : 3).map((line, index) => <p className="demo-row" key={line}>{line}<small>{12 - index} Nov</small></p>)}
              <button className="demo-btn demo-btn-outline" onClick={() => setShowActivity(!showActivity)}>{showActivity ? 'Tampilkan lebih sedikit' : 'Lihat semua aktivitas'}</button>
            </div>
          </section><aside className="demo-stack">{account}<div className="demo-card demo-stack"><h2>{streamer ? 'Alat kreator' : 'Akses cepat'}</h2><Link className="demo-btn" href={streamer ? studioPath : "/explore?type=charity"}>{streamer ? 'Buka Studio OBS' : 'Temukan kampanye'}</Link><Link className="demo-btn demo-btn-outline" href={streamer ? "/streamers/rakalive" : "/explore?type=streamer"}>{streamer ? 'Halaman dukungan' : 'Dukung kreator'}</Link><Link className="demo-btn demo-btn-outline" href="/app/security">Keamanan akun</Link></div></aside></div>
        </MotionEntrance>}
      </>}
    </div>
  </Shell>;
}
