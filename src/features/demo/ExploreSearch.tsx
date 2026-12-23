'use client';

import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function ExploreSearch({ query, type, topic }: { query: string; type?: string; topic?: string }) {
  const router = useRouter();

  return (
    <form action="/explore" className="demo-field" role="search" onSubmit={event => {
      event.preventDefault();
      const params = new URLSearchParams();
      if (type) params.set('type', type);
      if (topic) params.set('topic', topic);
      const value = String(new FormData(event.currentTarget).get('q') ?? '').trim();
      if (value) params.set('q', value);
      router.push('/explore' + (params.size ? '?' + params.toString() : ''));
    }}>
      <label htmlFor="explore-search">Cari kreator atau kampanye</label>
      {type && <input type="hidden" name="type" value={type} />}
      {topic && <input type="hidden" name="topic" value={topic} />}
      <div className="explore-search">
        <Search size={19} aria-hidden="true" />
        <input key={query} id="explore-search" name="q" type="search" defaultValue={query} maxLength={80} placeholder="Nama kreator atau kampanye" />
        <button type="submit" className="demo-btn demo-btn-outline">Cari</button>
      </div>
    </form>
  );
}
