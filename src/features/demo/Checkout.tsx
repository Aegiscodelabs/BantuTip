'use client';

import { useEffect, useState } from 'react';
import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Clock3, CircleCheck, CircleAlert, QrCode } from 'lucide-react';
import { Shell } from './Shell';
import { MotionEntrance } from '@/components/ui/MotionEntrance';
import { rupiah } from './data';

const states = ['amount','qris','pending','success','expired'] as const;
type State = typeof states[number];
const presets = [25000, 50000, 100000, 250000];
const fee = 1000;
const expiryMs = 15 * 60 * 1000;
const titles = { amount:'Isi dukungan', qris:'Bayar QRIS · simulasi', pending:'Menunggu verifikasi', success:'Terima kasih · simulasi', expired:'QR kedaluwarsa' };
const headlines = { amount:'Dukungan kecil, berarti besar.', qris:'Bayar dengan QRIS.', pending:'Menunggu konfirmasi pembayaran.', success:'Terima kasih, Orang Baik.', expired:'QR sudah kedaluwarsa.' };

export type CheckoutRecipient = {
  name: string;
  subtitle: string;
  thumbnail?: { src: string; width: number; height: number };
  detailRoute: string;
  secondaryAction: { href: string; label: string };
  attemptId: string;
  messageHint: string;
};

export function Checkout({ recipient: target, requestedState, classic = false }: { recipient: CheckoutRecipient; requestedState?: string; classic?: boolean }) {
  const state = states.find(item => item === requestedState) ?? 'amount';
  const invalidState = Boolean(requestedState && !states.some(item => item === requestedState));
  const base = target.detailRoute;
  const checkPath = base + (classic ? '/checkout?mode=classic&state=' : '/checkout?state=');
  const href = (next: State) => checkPath + next;
  const back = base + (classic ? '?mode=classic' : '');
  const secondaryHref = classic ? back + '#pendukung' : target.secondaryAction.href;
  const router = useRouter();
  const [amount, setAmount] = useState(50000);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [checkedState, setCheckedState] = useState('');
  const [validation, setValidation] = useState('');
  const key = 'bantutip.checkout.v2.' + base;

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (Number.isInteger(saved?.amount) && saved.amount > 0 && saved.amount <= 100000000) setAmount(saved.amount);
    } catch {}
  }, [key]);
  useEffect(() => {
    if (state !== 'qris') return;
    let deadline = Date.now() + expiryMs;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (typeof saved?.deadline === 'number' && Number.isFinite(saved.deadline)) deadline = saved.deadline;
      else sessionStorage.setItem(key, JSON.stringify({ amount: 50000, deadline }));
    } catch {}
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) router.replace(checkPath + 'expired');
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [state, key, router, checkPath]);

  const recipient = (
    <div className="demo-inline demo-recipient">
      {target.thumbnail && <Image {...target.thumbnail} alt="" priority />}
      <div><h3>{target.name}</h3><small>{target.subtitle}</small></div>
    </div>
  );
  const money = <><div className="demo-between"><span>Dukungan untuk penerima</span><strong>{rupiah(amount)}</strong></div><div className="demo-between"><span>Biaya layanan · simulasi</span><strong>{rupiah(fee)}</strong></div><div className="demo-between demo-total"><span>Total bayar</span><strong>{rupiah(amount + fee)}</strong></div></>;

  return <Shell title={titles[state]}><MotionEntrance key={state} className="demo-stack demo-checkout demo-shared-checkout">
    <small>PRATINJAU · SIMULASI, BUKAN TRANSAKSI</small>
    <ol className="demo-steps">{['Isi dukungan','Bayar','Hasil'].map((step,i) => <li key={step} aria-current={i === (state === 'amount' ? 0 : state === 'success' ? 2 : 1) ? 'step' : undefined}>{i + 1}. {step}</li>)}</ol>
    {invalidState && <p role="status" className="demo-note">State demo tidak dikenal, kembali ke isi dukungan.</p>}
    {state !== "success" && <h1>{headlines[state]}</h1>}
    {state === 'amount' ? <form className="demo-split" onSubmit={event => {
      event.preventDefault();
      if (amount < 1 || amount > 100000000) { setValidation('Masukkan nominal antara Rp1 dan Rp100.000.000 untuk demo ini.'); return; }
      sessionStorage.setItem(key, JSON.stringify({ amount, deadline: Date.now() + expiryMs }));
      router.push(href('qris'));
    }}>
      <div className="demo-stack">
        <div className="demo-checkout-mobile-recipient">{recipient}</div><h2>Pilih nominal dukungan</h2>
        <div className="demo-presets">{presets.map(value => <button type="button" key={value} aria-pressed={amount === value} onClick={() => { setAmount(value); setValidation(''); }}>{rupiah(value)}</button>)}</div>
        <label className="demo-field">Atau isi nominal sendiri<span className="demo-amount-field"><span>Rp</span><input aria-invalid={Boolean(validation)} inputMode="numeric" value={amount ? new Intl.NumberFormat('id-ID').format(amount) : ''} onChange={event => { setAmount(Number(event.target.value.replace(/\D/g,'').slice(0,9))); setValidation(''); }} /></span></label>
        {validation && <p role="alert" className="demo-note warning">{validation}</p>}
        <div className="demo-card demo-anonymous"><label><input type="checkbox" defaultChecked /> Dukungan sebagai anonim</label><p>Tampil sebagai “Orang Baik”. Tidak ada tautan ke profilmu di daftar publik.</p></div>
        <label className="demo-field">Pesan dukungan · opsional<textarea placeholder={target.messageHint} maxLength={180} /></label>
        <h2>Metode pembayaran</h2><div className="demo-card demo-inline demo-qris-method"><QrCode aria-hidden="true" /><div><strong>QRIS · Utama</strong><p>Simulasi untuk aplikasi bank atau e-wallet pendukung.</p></div></div><small>E-wallet langsung · SIMULASI / BELUM AKTIF</small>
      </div>
      <aside className="demo-card demo-funding demo-stack">{recipient}<h2>Ringkasan dukungan</h2>{money}<small>Biaya contoh ditambahkan ke pembayaran.</small><button className="demo-btn">Lanjut ke QRIS</button><small>Tidak ada dana diproses pada pratinjau ini.</small></aside>
    </form> : state === 'success' ? <section className="demo-card demo-stack demo-result">
      <CircleCheck size={34} aria-hidden="true" className="text-emerald-800" /><h1>{headlines.success}</h1><p className="demo-success-status">BERHASIL · SKENARIO SIMULASI</p><p>Dukunganmu untuk {target.name}</p><h2>{rupiah(amount)}</h2>{recipient}<div className="demo-card demo-stack">{money}</div>
      <small>{target.attemptId} · Pembayaran QRIS · simulasi</small><p>Ikuti perkembangan penerima lewat profil atau halaman kampanye.</p>
      <Link href={back} className="demo-btn">Kembali ke penerima</Link><Link className="demo-btn demo-btn-outline" href={secondaryHref}>{target.secondaryAction.label}</Link>
    </section> : <div className="demo-split">
      <section className="demo-stack demo-payment">{recipient}
        <strong className="demo-status">{state === 'qris' ? 'MENUNGGU PEMBAYARAN' : state === 'pending' ? 'BELUM DIKONFIRMASI' : 'KEDALUWARSA · SIMULASI'}</strong>
        <small>Total bayar</small><h2>{rupiah(amount + fee)}</h2><p>Dukungan {rupiah(amount)} + biaya simulasi {rupiah(fee)}</p>
        {state === 'pending' ? <div className="demo-note warning"><Clock3 aria-hidden="true" /><strong>Belum ada konfirmasi penyedia</strong><p>Pemeriksaan demo ini tidak memproses pembayaran.</p></div> :
          <div className="demo-qr" aria-label="Ilustrasi QR nonaktif untuk simulasi"><QrCode size={116} aria-hidden="true" /><strong>SIMULASI</strong><small>{state === 'expired' ? 'QR kedaluwarsa · tidak dapat dipakai' : 'QR nonaktif · tidak dapat dibayar'}</small></div>}
        <small>ID contoh: {target.attemptId} · QRIS</small>
      </section>
      <aside className="demo-stack demo-payment-help">
        {state === 'qris' && <><h2>Buka dari desktop?</h2><p>Di alur produksi, pengguna membuka aplikasi pembayaran dan memindai QR. QR simulasi ini tidak dapat dipakai.</p><h3>Checkout di HP yang sama?</h3><p>Simulasi masa berlaku: {remaining === null ? '15:00' : Math.floor(remaining / 60) + ':' + String(remaining % 60).padStart(2, '0')}.</p><Link className="demo-btn demo-btn-outline" href={href('pending')}>Cek status</Link></>}
        {state === 'pending' && <><h2>Sudah membayar? Tunggu sebentar.</h2><p>Pratinjau ini tetap menunggu konfirmasi simulasi.</p><button className="demo-btn demo-btn-outline" onClick={() => setCheckedState(state)}>Cek status</button>{checkedState === state && <p role="status" className="demo-note">Pemeriksaan contoh: belum terkonfirmasi.</p>}<Link href={href('qris')}>Kembali ke QR</Link></>}
        {state === 'expired' && <><CircleAlert aria-hidden="true" /><h2>Buat QR baru untuk melanjutkan</h2><p>Nominal akan ditinjau ulang sebelum QR pengganti dibuat.</p><Link className="demo-btn" href={href('amount')}>Buat ulang QR · simulasi</Link><Link href={href('pending')}>Cek status pembayaran lama</Link></>}
        <Link href={back}>Kembali ke penerima</Link>
      </aside>
    </div>}
    {state === 'amount' && <Link href={back}>← Kembali ke penerima</Link>}
  </MotionEntrance></Shell>;
}
