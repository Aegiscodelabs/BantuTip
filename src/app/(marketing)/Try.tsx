'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Volume2 } from 'lucide-react';
import { playAlertChime } from '@/features/overlay-builder/audio';
import { Menu, X as Close } from 'lucide-react';
import { usePathname } from 'next/navigation';
export function MenuToggle() {
  const [open, set] = useState(false);
  const path = usePathname();
  useEffect(() => {
    set(false);
  }, [path]);
  return (
    <button
      className="ck-menu"
      aria-controls="ck-nav"
      aria-label="Menu"
      aria-expanded={open}
      onClick={() => set(!open)}
    >
      {open ? <Close /> : <Menu />}
    </button>
  );
}
const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID');
export function Try() {
  const [social, set] = useState(false),
    [amount, pick] = useState(10000),
    [message, edit] = useState('Makasih sudah menemani hari ini!'),
    [anon, hide] = useState(true),
    [name, type] = useState(''),
    [sound, mute] = useState(true),
    [turn, play] = useState(0);
  const reduce = useReducedMotion(),
    preview = useRef<HTMLDivElement>(null);
  return (
    <section id="coba">
      <h2 className="compact">Ke mana dukunganmu?</h2>
      <h2 className="wide">Apa yang terjadi setelah kamu kirim?</h2>
      <p className="compact">Coba kedua jalur tanpa transaksi.</p>
      <p className="wide">
        Coba kedua jalur dengan nominal yang sama. Semua angka di sini hanya
        untuk simulasi.
      </p>
      <div className="ck-work">
        <div className="ck-box">
          <h3>Pilih tujuanmu</h3>
          <div className="ck-row" role="group" aria-label="Tujuan dukungan">
            {['Tip kreator', 'Aksi sosial'].map((v, i) => (
              <button
                key={v}
                aria-pressed={social === !!i}
                onClick={() => {
                  set(!!i);
                  play(0);
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <fieldset>
            <legend>Nominal contoh</legend>
            <div className="ck-row">
              {[10000, 25000, 50000].map((n) => (
                <button
                  key={n}
                  aria-pressed={amount === n}
                  onClick={() => {
                    pick(n);
                    play(0);
                  }}
                >
                  {rp(n)}
                </button>
              ))}
            </div>
          </fieldset>
          {social ? (
            <p>
              Periksa tujuan, penggalang dana, dan rincian pengeluaran sebelum
              berdonasi.
            </p>
          ) : (
            <>
              <label>
                Pesan untuk kreator
                <textarea
                  maxLength={80}
                  value={message}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={anon}
                  onChange={() => hide(!anon)}
                />{' '}
                Sembunyikan nama saya
              </label>
              {!anon && (
                <input
                  aria-label="Nama tampilan"
                  placeholder="Nama tampilan"
                  maxLength={22}
                  value={name}
                  onChange={(e) => type(e.target.value)}
                />
              )}
              <label>
                <input
                  type="checkbox"
                  checked={sound}
                  onChange={() => mute(!sound)}
                />{' '}
                Suara Cengkring
              </label>
            </>
          )}
          <button
            className="yellow"
            onClick={() => {
              if (!social && sound) playAlertChime();
              play((t) => t + 1);
              if (innerWidth < 900)
                preview.current?.scrollIntoView({
                  block: 'center',
                  behavior: reduce ? 'instant' : 'smooth',
                });
            }}
          >
            {social ? 'Simulasikan donasi' : 'Coba kirim tip'}{' '}
            <Volume2 size={19} />
          </button>
        </div>
        <div ref={preview} aria-live="polite">
          {social ? (
            <div className="ck-box">
              <div className="ck-photo water" />
              <h3>Air Bersih untuk Sumba</h3>
              <progress max={40000000} value={24000000 + (turn ? amount : 0)} />
              {rp(24000000 + (turn ? amount : 0))} dari Rp40 juta
            </div>
          ) : (
            <div className="ck-game">
              <small>SIMULASI SIARAN</small>
              <motion.div
                key={turn}
                initial={
                  turn && !reduce ? { opacity: 0, y: -40, scale: 0.8 } : false
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 310, damping: 16 }}
                className="ck-alert yellow"
              >
                <i className="ck-friend" />
                <div>
                  <h3>
                    {anon ? 'Orang Baik' : name.trim() || 'Orang Baik'} ·{' '}
                    {rp(amount)}
                  </h3>
                  {message}
                </div>
              </motion.div>
            </div>
          )}
          <div className="ck-box explanation">
            <h3>
              {social
                ? 'Dana semakin dekat ke target.'
                : 'Pesanmu jadi bagian dari siaran.'}
            </h3>
            <p>
              {social
                ? 'Masih dibutuhkan ' +
                  rp(16000000 - (turn ? amount : 0)) +
                  '. Lihat contoh penggunaan dana di bawah.'
                : turn
                  ? 'Contoh target mikrofon naik dari Rp900.000 menjadi ' +
                    rp(900000 + amount) +
                    '. Saldo asli tetap sama.'
                  : 'Saat kreator menayangkan alert, penonton bisa membaca pesanmu. Email tetap pribadi.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
