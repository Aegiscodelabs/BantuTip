'use client';
import { useState } from 'react';
import Link from '@/components/ui/RouteLink';
import { usePathname } from 'next/navigation';
import { Menu, Tv, X } from 'lucide-react';
import { useDemoRole } from '../demo/session';
export function PublicNav() {
  const path = usePathname();
  const role = useDemoRole();
  const guest = role === 'guest' || role === 'loading';
  const [open, set] = useState(false);
  return (
    <header
      className="ck-public-nav"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          set(false);
          event.currentTarget.querySelector('button')?.focus();
        }
      }}
    >
      <Link
        href="/"
        aria-label="Cengkring, beranda"
        className="ck-public-brand"
      />
      <button
        type="button"
        aria-label={open ? "Tutup menu" : "Buka menu"}
        aria-controls="public-menu"
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="public-menu" aria-label="Navigasi utama" data-open={open}>
        {[
          ['Cari kreator', '/explore'],
          ['Untuk kreator', '/streamer'],
          ['Aksi sosial', '/charity'],
          ['Peringkat', '/leaderboard'],
        ].map(([name, href]) => (
          <Link
            key={href}
            href={href}
            onClick={() => set(false)}
            aria-current={path === href ? 'page' : undefined}
          >
            {name}
          </Link>
        ))}
        <Link className="ck-mobile-studio" href="/app/streamer/obs" onClick={() => set(false)}>Buka Studio</Link>
      </nav>
      <div className="ck-nav-actions">
        <Link href={guest ? '/login' : '/app/profile'}>
          {guest ? 'Masuk' : 'Profil saya'}
        </Link>
        <Link href="/app/streamer/obs">
          <Tv size={16} aria-hidden />
          Buka Studio
        </Link>
      </div>
    </header>
  );
}
