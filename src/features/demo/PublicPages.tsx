import { RankSearch } from './RankSearch';
import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { Shell } from './Shell';
import {
  campaignPath,
  campaigns,
  evidence,
  rupiah,
  streamers,
  supporters,
  type CampaignSlug,
  type StreamerSlug,
} from './data';

type Entry = {
  person: (typeof supporters)[number];
  amount: number;
  rank: number;
};
function Photo({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={'demo-photo ' + className}>
      <Image src={src} alt={alt} fill priority sizes="(max-width: 767px) 94vw, 640px" />
    </div>
  );
}

function Avatar({ person }: { person: Entry['person'] }) {
  return person.slug === 'arunaputri' ? (
    <Image
      className="demo-avatar"
      src="/demo/aruna.jpg"
      width={56}
      height={56}
      alt=""
    />
  ) : (
    <span className="demo-avatar" aria-hidden="true">
      {person.initials}
    </span>
  );
}

function Donor({ person }: { person: Entry['person'] }) {
  return person.slug ? (
    <Link href={'/supporters/' + person.slug}>{person.name} ↗</Link>
  ) : (
    <strong>Orang Baik</strong>
  );
}

function Rankings({
  entries,
  title,
  description,
  start = 0,
}: {
  entries: Entry[];
  title: string;
  description?: string;
  start?: number;
}) {
  return (
    <section
      id="pendukung"
      className={
        'demo-stack demo-ranking ' + (start ? 'demo-ranking-global' : '')
      }
    >
      <div className="demo-between">
        <h2>
          {start ? (
            <>
              <span className="demo-auth-desktop">{title}</span>
              <span className="demo-auth-mobile">Lanjutkan peringkat</span>
            </>
          ) : (
            title
          )}
        </h2>
        {description && <small>{description}</small>}
      </div>
      <ol>
        {entries.map(({ person, amount, rank }, index) => (
          <li
            key={person.name}
            className={
              'demo-rank-row ' + (index < start ? 'demo-rank-duplicate' : '')
            }
          >
            <span>{rank}</span>
            <Avatar person={person} />
            <div>
              <Donor person={person} />
              <small>Pendukung</small>
            </div>
            <strong>{rupiah(amount)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Podium({
  entries,
  scope,
  global = false,
}: {
  entries: Entry[];
  scope: string;
  global?: boolean;
}) {
  const [top, second, third] = entries;
  return (
    <div className={'demo-podium ' + (global ? 'demo-podium-global' : '')}>
      {(global ? [second, top, third] : [top, second, third]).map(
        ({ person, amount, rank }) =>
          rank !== 1 && !global ? (
            <div className="demo-rank-row" key={person.name}>
              <span>{rank}</span>
              <Avatar person={person} />
              <div>
                <Donor person={person} />
                <small>Pendukung</small>
              </div>
              <strong>{rupiah(amount)}</strong>
            </div>
          ) : (
            <article
              className={
                'demo-card demo-podium-card ' +
                (rank === 1 ? 'demo-winner' : '')
              }
              key={person.name}
            >
              <Avatar person={person} />
              <div>
                <small>
                  {String(rank).padStart(2, '0')} /{' '}
                  {rank === 1 ? 'PENDUKUNG TERATAS' : 'TERIMA KASIH'}
                </small>
                <h3>
                  <Donor person={person} />
                </h3>
                <strong>{rupiah(amount)}</strong>
                <small>{scope}</small>
              </div>
            </article>
          ),
      )}
    </div>
  );
}

export function MissingDemo() {
  return (
    <Shell title="Halaman demo tidak ditemukan">
      <section className="demo-card demo-message">
        <h1>Halaman demo tidak ditemukan.</h1>
        <p>
          URL ini belum memiliki data contoh. Periksa alamat atau kembali ke
          halaman yang tersedia.
        </p>
        <Link className="demo-btn" href="/">
          Kembali ke Beranda
        </Link>
        <Link href="/leaderboard">Lihat peringkat</Link>
      </section>
    </Shell>
  );
}

export function Leaderboard() {
  return (
    <Shell title="Peringkat global">
      <RankSearch />
    </Shell>
  );
}
export function SupporterPage({ person }: { person: Entry['person'] }) {
  return (
    <Shell title={'Profil publik ' + person.name}>
      <RankSearch slug={person.slug ?? undefined} />
    </Shell>
  );
}
export function StreamerPage({
  slug,
  classic,
}: {
  slug: StreamerSlug;
  classic?: boolean;
}) {
  const streamer = streamers[slug];
  const href = '/streamers/' + slug;
  const entries = streamer.order.map((index, rank) => ({
    person: supporters[index],
    amount: streamer.amounts[index],
    rank: rank + 1,
  }));
  return (
    <Shell title={'Profil publik ' + streamer.name}>
      <div className="demo-stack demo-public">
        <small>PRATINJAU · DATA CONTOH</small>
        <div className="demo-split demo-public-hero demo-streamer-hero">
          <section className="demo-card demo-stack demo-streamer-identity">
            <Photo src="/demo/studio.jpg" alt="Ilustrasi studio kreator" />
            <div className="demo-inline">
              {slug === 'rakalive' ? (
                <Image
                  src="/demo/raka.jpg"
                  className="demo-avatar"
                  alt=""
                  width={80}
                  height={80}
                />
              ) : (
                <span className="demo-avatar">{streamer.initials}</span>
              )}
              <div>
                <h1>{streamer.name}</h1>
                <small>Streamer</small>
              </div>
            </div>
            <section className="demo-between">
              <div>
                <h2>{rupiah(streamer.total)}</h2>
                <p>Diterima dari semua donor</p>
              </div>
              <Link
                className="demo-btn"
                href={href + '/checkout' + (classic ? '?mode=classic' : '')}
              >
                Dukung
              </Link>
            </section>
            <div className="demo-streamer-story">
              <h2>Siaran seru, komunitas yang tumbuh.</h2>
              <p>
                Gaming & obrolan tiap malam, pukul 20.00 WIB. Terima kasih sudah
                membuat ruang ini tetap hidup.
              </p>
            </div>
          </section>
          <aside className="demo-card demo-stack demo-streamer-top">
            <h2>Pendukung Teratas</h2>
            <small>Khusus {streamer.name} · semua waktu</small>
            <Podium
              entries={entries}
              scope={'Diberikan khusus ' + streamer.name}
            />
            <a href="#pendukung">Lihat semua pendukung ↓</a>
          </aside>
        </div>
        <Rankings
          title={'Semua pendukung ' + streamer.name}
          description="Total kontribusi per donor hanya untuk streamer ini"
          entries={entries}
        />
        <Link href="/leaderboard">Jelajahi peringkat global ↗</Link>
      </div>
    </Shell>
  );
}

export function Funding({
  slug,
  empty,
}: {
  slug: CampaignSlug;
  empty: boolean;
}) {
  const c = campaigns[slug];
  return (
    <section id="transparansi" className="demo-card demo-funding demo-stack">
      <div>
        <h2>Penggunaan dana</h2>
        <p>
          {c.name} · {c.foundation}
        </p>
        <small>Data simulasi · snapshot 14 Nov 2026, 10.00 WIB</small>
      </div>
      <div className="demo-stats">
        {[
          ['Terkumpul', rupiah(c.total), 'Dari target ' + rupiah(c.target)],
          [
            'Disalurkan',
            empty ? 'Belum tersedia' : rupiah(c.paid ?? 0),
            empty ? 'Status menunggu laporan' : 'Tercatat telah disalurkan',
          ],
          [
            'Belum disalurkan',
            empty ? 'Belum diketahui' : rupiah(c.total - (c.paid ?? 0)),
            empty
              ? 'Tidak dihitung tanpa data laporan'
              : 'Bukan saldo siap ditarik',
          ],
        ].map(([label, value, note]) => (
          <div key={label}>
            <small>{label}</small>
            <h3>{value}</h3>
            <small>{note}</small>
          </div>
        ))}
      </div>
      {empty ? (
        <div className="demo-note">
          <h3>Belum ada laporan penyaluran</h3>
          <p>
            Penyelenggara belum memublikasikan laporan. Jumlah yang disalurkan
            belum diketahui.
          </p>
        </div>
      ) : (
        <>
          <h3>Jejak penyaluran · {rupiah(c.paid ?? 0)}</h3>
          <ol className="demo-timeline">
            {evidence.map((item) => (
              <li key={item.day}>
                <small>{item.day} · Catatan penyelenggara</small>
                <h3>{item.title}</h3>
                <p>{rupiah(item.amount)}</p>
                {item.id ? (
                  <Link href={'/charity/' + slug + '/evidence/' + item.id}>
                    Lihat contoh bukti publik ↗
                  </Link>
                ) : (
                  <small>Bukti publik belum tersedia</small>
                )}
              </li>
            ))}
          </ol>
          <small>Lampiran di halaman ini adalah contoh simulasi.</small>
        </>
      )}
    </section>
  );
}

export function CampaignPage({
  slug,
  empty,
}: {
  slug: CampaignSlug;
  empty: boolean;
}) {
  const c = campaigns[slug];
  const percentage = Math.round((c.total / c.target) * 100);
  const entries = supporters.map((person, index) => ({
    person,
    amount: c.amounts[index],
    rank: c.ranks[index],
  }));
  return (
    <Shell title={c.name}>
      <div className="demo-stack demo-public demo-charity">
        <small>PRATINJAU · SIMULASI DANA & PEMBAYARAN</small>
        <div className="demo-split demo-public-hero">
          <section className="demo-stack">
            <div>
              <h1>{c.name}</h1>
              <p>Oleh {c.foundation} · Kampanye charity</p>
            </div>
            {slug === 'air-bersih-untuk-sumba' ? (
              <Photo
                src="/demo/air.png"
                alt="Ilustrasi kegiatan pengadaan air bersih"
              />
            ) : (
              <Photo
                src="/ck/school.svg"
                alt="Ilustrasi Sekolah Pelita"
                className="ck-school"
              />
            )}
            <div id="cerita" className="demo-campaign-story">
              <h2>{c.title}</h2>
              <p>{c.story}</p>
              <a href="#transparansi">Cerita selengkapnya ↓</a>
            </div>
          </section>
          <aside className="demo-stack demo-charity-side">
            <section className="demo-card demo-stack">
              <h2>{rupiah(c.total)}</h2>
              <p>Terkumpul dari semua donor · target {rupiah(c.target)}</p>
              <progress
                value={percentage}
                max="100"
                aria-label="Capaian kampanye"
              />
              <small>
                {percentage}% tercapai · {c.impact}
              </small>
              <a href="#transparansi">Lihat penggunaan dana ↓</a>
              <Link
                className="demo-btn"
                href={'/charity/' + slug + '/checkout'}
              >
                Donasi
              </Link>
            </section>
            <h2>Kebaikan mereka mengalir.</h2>
            <small>3 pendukung teratas · khusus kampanye ini</small>
            <Podium entries={entries} scope="Diberikan ke kampanye ini" />
            <a href="#pendukung">Lihat semua pendukung ↓</a>
          </aside>
        </div>
        <Funding slug={slug} empty={empty || c.paid === null} />
        <Rankings title="Semua pendukung kampanye" entries={entries} />
        <Link href="/leaderboard">Jelajahi peringkat global ↗</Link>
      </div>
    </Shell>
  );
}

export function EvidencePage({ selected }: { selected: string }) {
  const records = evidence.filter((item) => item.id);
  return (
    <Shell title="Lampiran publik · simulasi">
      <div className="demo-stack demo-public">
        <div className="demo-heading">
          <h1>Lampiran publik</h1>
          <p>SIMULASI · Bukan bukti transaksi atau penyaluran nyata.</p>
          <p>Air Bersih untuk Sumba · Yayasan Mata Air</p>
        </div>
        {records.map((item) => (
          <article
            className="demo-card demo-stack demo-funding"
            key={item.id}
            aria-current={item.id === selected || undefined}
          >
            <small>{item.id} · Contoh lampiran publik</small>
            <h2>{item.title}</h2>
            <p>{item.day}</p>
            <h2>{rupiah(item.amount)}</h2>
            <p>
              Ringkasan penggunaan: {item.title}. Pihak penerima disamarkan.
            </p>
            <small>Status verifikasi: contoh belum diverifikasi.</small>
          </article>
        ))}
        <Link href={campaignPath + '#transparansi'}>
          ← Kembali ke penggunaan dana
        </Link>
      </div>
    </Shell>
  );
}
