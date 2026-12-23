import { Play, Heart, Tv, ArrowUpRight } from 'lucide-react';
import Link from '@/components/ui/RouteLink';
import { Try } from './Try';
export default function Home() {
  return (
    <main className="home-clay">
      <section className="ck-hero yellow">
        <div>
          <small>KREATOR　 /　 AKSI SOSIAL</small>
          <h1>
            Kirim dukungan.
            <br />
            Ikuti ceritanya.
          </h1>
          <p className="wide">
            Cengkring menghubungkanmu dengan kreator dan aksi sosial yang kamu
            pedulikan. Kirim tip yang bisa muncul di siaran atau ikuti
            penggunaan dana dari aksi yang kamu dukung.
          </p>
          <p className="compact">
            Cengkring menghubungkanmu dengan kreator dan aksi sosial. Kirim tip
            ke siaran atau ikuti penggunaan dana donasimu.
          </p>
          <div className="ck-actions">
            <a className="ck-btn black" href="#coba">
              Coba cara kerja <Play size={19} />
            </a>
            <Link className="ck-btn" href="/charity">
              Jelajahi aksi sosial <Heart size={18} />
            </Link>
          </div>
        </div>
        <div className="ck-art">
          <div>
            <div className="ck-photo" />
            <b>Tip untuk kreator</b>
            <small>DUKUNGAN MASUK</small>
          </div>
          <div>
            <div className="ck-photo water" />
            <b>Dana aksi sosial</b>
            <progress value={60} max={100} />
          </div>
          <i className="ck-friend" />
        </div>
      </section>
      <div className="ck-band">
        {['Pilih tujuan', 'Kirim tip atau donasi', 'Lihat perkembangannya'].map(
          (v, i) => (
            <span key={v}>
              <b>0{i + 1}</b> {v}
            </span>
          ),
        )}
      </div>
      <Try />
      <section className="white">
        <h2 className="wide">Satu tempat, dua cara ikut ambil bagian.</h2>
        <h2 className="compact">Pilih tujuanmu</h2>
        <p>
          Kreator bisa mengejar target bersama penonton. Penggalang dana bisa
          membagikan kabar dan rincian biaya.
        </p>
        <div className="ck-pair">
          {[false, true].map((v) => (
            <article
              key={String(v)}
              className={'ck-box ' + (v ? 'mint' : 'lilac')}
            >
              <div className={'ck-photo ' + (v ? 'water' : '')}>
                <small>CONTOH {v ? 'AKSI' : 'TARGET'}</small>
              </div>
              <h3 className="compact">
                {v ? 'Air Bersih untuk Sumba' : 'Target mikrofon'}
              </h3>
              <h3 className="wide">
                {v
                  ? 'Air bersih untuk 120 keluarga'
                  : 'Suara lebih jelas saat siaran'}
              </h3>
              <p>
                {v
                  ? 'Cek berapa dana yang dipakai untuk sumur, pompa, dan pengiriman material di Sumba.'
                  : 'Tip dari banyak penonton bisa membantu kreator mengganti mikrofon untuk siaran berikutnya.'}
              </p>
              <progress value={v ? 60 : 45} max={100} />
              {v
                ? 'Rp24 juta dari Rp40 juta / 60%'
                : 'Rp900.000 dari Rp2 juta / 45%'}
              <Link
                className="ck-btn"
                href={v ? '/charity/air-bersih-untuk-sumba' : '/streamer'}
              >
                {v ? 'Lihat contoh laporan' : 'Pelajari fitur kreator'}{' '}
                <ArrowUpRight size={18} />
              </Link>
            </article>
          ))}
        </div>
      </section>
      <section className="ck-pair lilac">
        <div>
          <h2 className="wide">Punya komunitas sendiri?</h2>
          <h2 className="compact">Kamu kreator?</h2>
          <p>Buat link dan QR dukungan. Atur alert, lalu uji di Studio OBS.</p>
          <Link className="ck-btn" href="/app/streamer/obs">
            Coba Studio OBS <Tv size={18} />
          </Link>
        </div>
        <div className="ck-alert black">
          <i className="ck-friend" />
          <div>
            Target mikrofon
            <progress value={45} max={100} />
            Rp900.000 / 45%
          </div>
        </div>
      </section>
      <section className="questions">
        <h2>Sebelum kamu mulai</h2>
        {[
          [
            'Bagaimana cara mulai mendukung?',
            'Buka link atau QR kreator, isi nominal dan email, lalu cek pratinjau sebelum membayar. Kamu bisa lanjut tanpa akun.',
          ],
          [
            'Apa yang dilihat penonton lain?',
            'Nama, nominal dan pesan yang ditayangkan. Jika anonim, namamu tampil sebagai Orang Baik.',
          ],
          [
            'Apakah simulasi ini memotong saldo?',
            'Tidak. Semua pembayaran di demo ini fiktif.',
          ],
        ].map(([q, a], i) => (
          <details key={q} name="support-faq" open={i === 0}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
