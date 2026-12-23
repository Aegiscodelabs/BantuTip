'use client';
import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { Gamepad2 } from 'lucide-react';
import { useState } from 'react';
import { sprint2 } from '@/lib/integrations/sprint2-client';
import type { Period, PublicSnapshot } from '@/lib/integrations/sprint2';
import { useDemoSnapshot } from '../sprint2/ui';
import { TierBadge } from '../sprint2/TierBadge';

import { campaigns, streamers, supporters, rupiah } from './data';

export function CreatorLink() {
  const { snapshot, error } = useDemoSnapshot(sprint2.directory);
  if (!snapshot)
    return (
      <article className="demo-card">
        {error ||
          (snapshot === null ? 'Profil sedang disiapkan.' : 'Memuat kreator…')}
      </article>
    );
  const { profile, total } = snapshot;
  const path = '/streamers/' + profile.slug;
  return (
    <article className="demo-card explore-card">
      <div className="demo-inline explore-card-content">
        <Image
          src="/demo/raka.jpg"
          alt=""
          width={42}
          height={42}
          className="demo-avatar"
        />
        <div>
          <h2>{profile.name}</h2>
          <small>Streamer · Gaming</small>
        </div>
      </div>
      <div className="ck-illustration">
        <Gamepad2 size={88} />
      </div>
      <div className="demo-stack explore-card-content">
        <span className="explore-tag">Streamer</span>
        <h3>Siaran seru dimulai dari komunitas.</h3>
        <p>Kenal lebih dekat dengan {profile.name} dan para pendukungnya.</p>
        <strong>{rupiah(total)} total diterima</strong>
        <div className="explore-actions">
          <Link className="demo-btn demo-btn-outline" href={path}>
            Lihat profil
          </Link>
          <Link className="demo-btn" href={path + '/checkout'}>
            Dukung
          </Link>
        </div>
      </div>
    </article>
  );
}
function directory(snapshot: PublicSnapshot | null, period: Period) {
  const sources = [
    {
      name: 'NaraPlay',
      url: '/streamers/naraplay',
      amounts: streamers.naraplay.amounts,
    },
    ...Object.entries(campaigns).map(([key, c]) => ({
      name: c.name,
      url: '/charity/' + key,
      amounts: c.amounts,
    })),
  ];
  const ranks = snapshot?.periods?.[period] ?? [];
  const rows: {
    name: string;
    slug?: string;
    hidden: boolean;
    amount: number;
    rank: number;
    destinations: { name: string; url: string; amount: number }[];
  }[] = ranks.map((r) => {
    const index = supporters.findIndex((s) => s.slug === r.supporterSlug);
    const other =
      index >= 0 && period === 'all'
        ? sources.map((s) => ({ ...s, amount: s.amounts[index] }))
        : [];
    const destinations = [
      {
        name: snapshot!.profile.name,
        url: '/streamers/' + snapshot!.profile.slug,
        amount: r.amount,
      },
      ...other,
    ];
    return {
      name: supporters[index]?.name ?? r.name,
      slug: r.supporterSlug,
      hidden: r.hidden,
      amount: destinations.reduce((n, s) => n + s.amount, 0),
      destinations,
      rank: 0,
    };
  });
  if (period === 'all')
    sources.forEach((s) =>
      supporters.forEach((p, i) => {
        if (!snapshot && p.slug) {
          const existing = rows.find((r) => r.slug === p.slug);
          if (existing) {
            existing.amount += s.amounts[i];
            existing.destinations.push({ ...s, amount: s.amounts[i] });
            return;
          }
        }
        if (!p.slug || !snapshot)
          rows.push({
            name: p.slug ? p.name : 'Orang Baik',
            slug: p.slug ?? undefined,
            hidden: !p.slug,
            amount: s.amounts[i],
            destinations: [{ ...s, amount: s.amounts[i] }],
            rank: 0,
          });
      }),
    );
  rows.sort((a, b) => b.amount - a.amount);
  rows.forEach((r, i) => {
    r.rank = rows[i - 1]?.amount === r.amount ? rows[i - 1].rank : i + 1;
  });
  return rows;
}
export function RankSearch({ slug }: { slug?: string }) {
  const [q, set] = useState('');
  const [period, choose] = useState<Period>('all');
  const { snapshot, error } = useDemoSnapshot(sprint2.directory);
  if (error || snapshot === undefined)
    return <p data-route-loading={!error||undefined} role="status">{error || 'Memuat peringkat…'}</p>;
  const rows = directory(snapshot, period);
  if (slug) {
    const person = rows.find((r) => r.slug === slug);
    if (!person) return <p>Profil belum tersedia.</p>;
    return (
      <div className="demo-stack demo-public">
        <Link href="/leaderboard">← Peringkat global</Link>
        <div className="demo-card demo-stack">
          <small>#{person.rank} · Semua waktu · Simulasi</small>
          <h1>{person.name}</h1>
          <h2>{rupiah(person.amount)} total dukungan</h2>
        </div>
        <h2>Jejak dukungan</h2>
        <div className="ck-rank-cards">
          {person.destinations.map((d) => (
            <article className="demo-card demo-stack" key={d.url}>
              <Link href={d.url}>{d.name} ↗</Link>
              <strong>{rupiah(d.amount)}</strong>
              {d.url.startsWith('/streamers/') && (
                <div className="s2">
                  <TierBadge amount={d.amount} hidden={false} />
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    );
  }
  const results = rows.filter((r) =>
    r.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const label = (r: (typeof rows)[number]) =>
    r.slug ? (
      <Link href={'/supporters/' + r.slug}>{r.name}</Link>
    ) : (
      <span>{r.name}</span>
    );
  return (
    <div className="demo-stack demo-public">
      <div className="demo-heading">
        <small>PERINGKAT GLOBAL · SIMULASI</small>
        <h1>Para penggerak kebaikan.</h1>
        <p>
          {period === 'all'
            ? 'Dukungan untuk kreator dan aksi sosial.'
            : 'Hanya dukungan bertanggal dari demo di perangkat ini.'}
        </p>
      </div>
      <div className="demo-inline">
        {(['all', 'month', 'session'] as const).map((id, i) => (
          <button
            key={id}
            className={'demo-btn ' + (period === id ? '' : 'demo-btn-outline')}
            aria-pressed={period === id}
            onClick={() => choose(id)}
          >
            {['Semua waktu', 'Bulan ini', 'Sesi'][i]}
          </button>
        ))}
      </div>
      <div className="ck-rank-cards ck-top-three">
        {rows.slice(0, 3).map((r, i) => (
          <article className="demo-card demo-stack" key={i}>
            <small>#{r.rank}</small>
            <h2>{label(r)}</h2>
            <strong>{rupiah(r.amount)}</strong>
            {r.destinations[0].url.startsWith('/streamers/') && (
              <div className="s2 ck-public-tier">
                <TierBadge
                  amount={r.destinations[0].amount}
                  hidden={r.hidden}
                />
                <small>
                  {rupiah(r.destinations[0].amount)} di {r.destinations[0].name}
                </small>
              </div>
            )}
          </article>
        ))}
      </div>
      <section className="demo-card demo-stack">
        <h2>Semua pendukung</h2>
        <input
          type="search"
          value={q}
          aria-label="Cari pendukung"
          placeholder="Cari nama pendukung"
          onChange={(e) => set(e.target.value)}
        />
        {results.map((r, i) => (
          <div key={i} className="ck-public-row">
            <b>{r.rank}</b>
            {label(r)}
            <strong>{rupiah(r.amount)}</strong>
          </div>
        ))}
        {!results.length && (
          <p>
            {rows.length
              ? 'Nama tidak ditemukan.'
              : 'Belum ada dukungan di periode ini.'}
          </p>
        )}
      </section>
    </div>
  );
}
