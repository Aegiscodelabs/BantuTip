import { CreatorLink } from './RankSearch';
import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { Mic, Check, Droplets, Search } from 'lucide-react';
import { MotionEntrance } from '@/components/ui/MotionEntrance';
import { Shell } from './Shell';
import {
  campaigns,
  rupiah,
  streamers,
  supporters,
  type CampaignSlug,
  type StreamerSlug,
} from './data';
import { ExploreSearch } from './ExploreSearch';

const tabs = [
  ['', 'Semua'],
  ['streamer', 'Streamer'],
  ['charity', 'Aksi sosial'],
] as const;
type Category = (typeof tabs)[number][0];
const topics = [
  ['gaming', 'Gaming'],
  ['musik', 'Musik'],
  ['pendidikan', 'Pendidikan'],
  ['air-bersih', 'Air bersih'],
] as const;
const entries = [
  {
    type: 'streamer',
    slug: 'rakalive',
    topic: 'gaming',
    title: 'Siaran seru dimulai dari komunitas.',
    description:
      'Temukan RakaLive, obrolan santai, dan karya yang tumbuh bersama para pendukung.',
  },
  {
    type: 'charity',
    slug: 'air-bersih-untuk-sumba',
    topic: 'air-bersih',
    title: 'Air Bersih untuk Sumba',
    description: 'Yayasan Mata Air · Akses air untuk 120 keluarga',
  },
  {
    type: 'streamer',
    slug: 'naraplay',
    topic: 'musik',
    title: 'Pilih lagu untuk sesi akustik.',
    description: 'Kenali NaraPlay dan komunitas di balik siarannya.',
  },
  {
    type: 'charity',
    slug: 'sekolah-pelita',
    topic: 'pendidikan',
    title: 'Sekolah Pelita',
    description: 'Yayasan Pelita · Sarana belajar',
  },
] as const;

function exploreHref(type: Category, query = '', topic = '') {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (query) params.set('q', query);
  if (topic) params.set('topic', topic);
  return '/explore' + (params.size ? '?' + params.toString() : '');
}

function StreamerCard({
  slug,
  title,
  description,
}: {
  slug: StreamerSlug;
  title: string;
  description: string;
}) {
  const creator = streamers[slug];
  if (slug === 'rakalive') return <CreatorLink />;
  const href = '/streamers/' + slug;
  return (
    <article className="demo-card explore-card">
      <div className="demo-inline explore-card-content">
        <span className="demo-avatar" aria-hidden="true">
          {creator.initials}
        </span>
        <div>
          <h2>{creator.name}</h2>
          <small>Streamer · Musik</small>
        </div>
      </div>
      <div className="ck-illustration">
        <Mic size={88} />
      </div>
      <div className="demo-stack explore-card-content">
        <span className="explore-tag">Streamer</span>
        <h3>{title}</h3>
        <p>{description}</p>
        <strong>{rupiah(creator.total)} total diterima</strong>
        <div className="explore-actions">
          <Link
            className="demo-btn demo-btn-outline"
            href={href}
            aria-label={'Lihat profil ' + creator.name}
          >
            Lihat profil
          </Link>
          <Link
            className="demo-btn"
            href={href + '/checkout'}
            aria-label={'Dukung ' + creator.name}
          >
            Dukung
          </Link>
        </div>
      </div>
    </article>
  );
}

function CharityCard({
  slug,
  description,
}: {
  slug: CampaignSlug;
  description: string;
}) {
  const campaign = campaigns[slug];
  const href = '/charity/' + slug;
  const percent = Math.round((campaign.total * 100) / campaign.target);
  return (
    <article className="demo-card explore-card explore-charity">
      <div className="ck-illustration">
        {slug === 'sekolah-pelita' ? (
          <Image src="/ck/school.svg" alt="" width={196} height={92} priority />
        ) : (
          <Droplets size={88} />
        )}
      </div>
      <div className="demo-stack explore-card-content">
        <span className="explore-tag">Charity</span>
        <h2>{campaign.name}</h2>
        <p>{description}</p>
        <div>
          <strong className="explore-amount">{rupiah(campaign.total)}</strong>
          <p>terkumpul dari target {rupiah(campaign.target)}</p>
        </div>
        <progress
          value={percent}
          max={100}
          aria-label={'Capaian ' + campaign.name}
        />
        <small>
          {percent}% tercapai ·{' '}
          {campaign.paid === null
            ? 'Laporan belum tersedia'
            : 'Ikuti penggunaan dana'}
        </small>
        <Link
          className="demo-btn demo-btn-outline"
          href={href}
          aria-label={'Lihat kampanye ' + campaign.name}
        >
          Lihat kampanye
        </Link>
        <Link
          href={href + '#transparansi'}
          aria-label={'Lihat penggunaan dana ' + campaign.name}
        >
          Lihat penggunaan dana ↗
        </Link>
      </div>
    </article>
  );
}

export function Explore({
  type,
  q,
  topic,
}: {
  type?: string;
  q?: string;
  topic?: string;
}) {
  const category = tabs.find(([key]) => key === type)?.[0] ?? '';
  const query = typeof q === 'string' ? q.trim().slice(0, 80) : '';
  const activeTopic = topics.find(([key]) => key === topic)?.[0] ?? '';
  const filtered = entries.filter((entry) => {
    const name =
      entry.type === 'streamer'
        ? streamers[entry.slug].name
        : campaigns[entry.slug].name;
    const topicName = topics.find(([key]) => key === entry.topic)?.[1];
    return (
      (!category || entry.type === category) &&
      (!activeTopic || entry.topic === activeTopic) &&
      [name, entry.title, entry.description, topicName]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  const featured = !category && !query && !activeTopic;
  const visible = filtered;
  const topicFilters = topics.filter(
    ([key]) =>
      !category ||
      key === activeTopic ||
      (category === 'streamer'
        ? key === 'gaming' || key === 'musik'
        : key === 'pendidikan' || key === 'air-bersih'),
  );

  return (
    <Shell title="Jelajahi">
      <div className="explore demo-stack">
        <div className="demo-heading">
          <small>Jelajahi</small>
          <h1>
            {category === 'streamer'
              ? 'Temukan teman siaranmu.'
              : category === 'charity'
                ? 'Dukunganmu, dampak nyata.'
                : 'Jelajahi'}
          </h1>
          <p>Temukan kreator dan aksi sosial yang ingin kamu dukung.</p>
        </div>
        <ExploreSearch query={query} type={category} topic={activeTopic} />
        <nav aria-label="Kategori Jelajahi" className="explore-categories">
          {tabs.map(([key, label]) => (
            <Link
              key={label}
              href={exploreHref(key, query, activeTopic)}
              aria-current={category === key ? 'page' : undefined}
            >
              {label}
              {category === key && <Check size={15} aria-hidden="true" />}
            </Link>
          ))}
        </nav>
        <nav aria-label="Topik Jelajahi" className="explore-topics">
          {topicFilters.map(([key, label]) => (
            <Link
              key={key}
              href={exploreHref(
                category,
                query,
                activeTopic === key ? '' : key,
              )}
              aria-current={activeTopic === key ? 'page' : undefined}
            >
              {key === 'air-bersih' && (
                <Droplets size={14} aria-hidden="true" />
              )}
              {label}
              {activeTopic === key && <Check size={14} aria-hidden="true" />}
            </Link>
          ))}
        </nav>
        <p role="status" className={featured ? 'sr-only' : 'explore-count'}>
          {filtered.length}{' '}
          {category === 'streamer'
            ? 'kreator'
            : category === 'charity'
              ? 'kampanye'
              : 'hasil'}{' '}
          dalam kurasi demo
        </p>
        <MotionEntrance
          key={category + ':' + activeTopic + ':' + query}
          className={visible.length ? 'explore-columns' : 'explore-empty'}
        >
          {visible.length ? (
            <>
              <div
                className={
                  featured
                    ? 'explore-feed demo-stack'
                    : 'explore-feed explore-feed-grid'
                }
              >
                {visible.map((entry) =>
                  entry.type === 'streamer' ? (
                    <StreamerCard
                      key={entry.slug}
                      slug={entry.slug}
                      title={entry.title}
                      description={entry.description}
                    />
                  ) : (
                    <CharityCard
                      key={entry.slug}
                      slug={entry.slug}
                      description={entry.description}
                    />
                  ),
                )}
                <p className="explore-end">
                  Kamu sudah melihat kurasi ini. Pilih topik lain untuk lanjut.
                </p>
              </div>
              <aside
                className="demo-stack"
                aria-label="Lebih banyak untuk dijelajahi"
              >
                <section className="demo-card demo-stack explore-prompt">
                  <h2>Banyak cara untuk ikut berarti.</h2>
                  <p>Kenali penerimanya. Pilih dukungan yang terasa dekat.</p>
                  <Link
                    className="demo-btn demo-btn-outline"
                    href={exploreHref('streamer')}
                  >
                    Jelajahi streamer
                  </Link>
                  <Link
                    className="demo-btn demo-btn-outline"
                    href={exploreHref('charity')}
                  >
                    Jelajahi charity
                  </Link>
                </section>
                <section className="demo-card demo-stack">
                  <h2>Kenali para pendukung</h2>
                  <small>
                    Total diberikan ke banyak penerima · semua waktu
                  </small>
                  {supporters
                    .filter((person) => person.slug)
                    .map((person) => (
                      <Link
                        key={person.slug}
                        href={'/supporters/' + person.slug}
                        className="demo-inline"
                      >
                        <span className="demo-avatar" aria-hidden="true">
                          {person.initials}
                        </span>
                        <span>
                          {person.name} ↗
                          <small className="block">
                            {rupiah(person.total)}
                          </small>
                        </span>
                      </Link>
                    ))}
                  <Link
                    className="demo-btn demo-btn-outline"
                    href="/leaderboard"
                  >
                    Lihat peringkat
                  </Link>
                </section>
                <section className="demo-card demo-stack">
                  <h2>Kenalan berikutnya</h2>
                  <p>NaraPlay · Streamer</p>
                  <small>
                    {rupiah(streamers.naraplay.total)} total diterima
                  </small>
                  <Link
                    className="demo-btn demo-btn-outline"
                    href="/streamers/naraplay"
                  >
                    Lihat NaraPlay
                  </Link>
                </section>
              </aside>
            </>
          ) : (
            <section className="demo-card demo-stack">
              <Search aria-hidden="true" />
              <h2>
                {query
                  ? 'Belum ada hasil untuk “' + query + '”.'
                  : 'Belum ada hasil untuk pilihan ini.'}
              </h2>
              <p>
                Coba nama atau topik lain. Kreator dan kampanye pada demo ini
                berasal dari data lokal.
              </p>
              {query && (
                <Link
                  className="demo-btn demo-btn-outline"
                  href={exploreHref(category, '', activeTopic)}
                >
                  Hapus pencarian
                </Link>
              )}
              {activeTopic && (
                <Link href={exploreHref(category, query)}>
                  Hapus filter topik
                </Link>
              )}
            </section>
          )}
        </MotionEntrance>
      </div>
    </Shell>
  );
}
