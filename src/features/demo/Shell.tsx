'use client';

import { useEffect, useRef, useState } from 'react';
import { useLinkStatus } from 'next/link';
import Link from '@/components/ui/RouteLink';
import {PublicNav} from '../sprint2/PublicNav';
import { BrandHomeLink } from '@/components/ui/BrandHomeLink';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { springs, useMotionSafe } from '@/lib/motion';

import { Compass, Trophy, UserRound, Settings, Monitor, LogIn, UserPlus, Menu, X, LogOut, Repeat2 } from 'lucide-react';
import { profilePath, studioPath } from './data';
import { setDemoRole, useDemoRole } from './session';

function NavigationPending() {
  const { pending } = useLinkStatus();
  return pending ? <span className="demo-nav-pending" role="status" aria-label="Membuka halaman" /> : null;
}

export function Wordmark() {
  return <BrandHomeLink className="demo-wordmark" />;
}

export function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const role = useDemoRole();
  const pathname = usePathname();
  const router = useRouter();
  const { shouldReduce } = useMotionSafe();
  const drawer = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [drawerPhase, setDrawerPhase] = useState<'closed' | 'open' | 'closing'>('closed');
  const nextHref = useRef<string | null>(null);
  const guest = role === 'guest' || role === 'loading';
  const badge = guest ? 'Tamu' : role === 'streamer' ? 'Streamer' : 'Pendukung';

  useEffect(() => { drawer.current?.close(); }, [pathname]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)');
    const handleResize = () => { if (desktop.matches) drawer.current?.close(); };
    desktop.addEventListener('change', handleResize);
    return () => desktop.removeEventListener('change', handleResize);
  }, []);

  function openDrawer() {
    nextHref.current = null;
    drawer.current?.showModal();
    setDrawerPhase('open');
  }

  function closeDrawer() {
    if (shouldReduce) drawer.current?.close();
    else setDrawerPhase('closing');
  }

  function navigateFromDrawer(href: string, event: { preventDefault(): void }) {
    if (!drawer.current?.open) return;
    event.preventDefault();
    nextHref.current = href;
    closeDrawer();
  }

  function finishClose() {
    setDrawerPhase('closed');
    const href = nextHref.current;
    nextHref.current = null;
    trigger.current?.focus();
    if (href) router.push(href);
  }

  function navigation() {
    const groups = [
      { label: 'Jelajahi', links: [{ href: '/explore', label: 'Jelajahi', Icon: Compass }, { href: '/leaderboard', label: 'Peringkat', Icon: Trophy }] },
      { label: 'Akun', links: guest
        ? [{ href: '/login', label: 'Masuk', Icon: LogIn }, { href: '/register', label: 'Daftar', Icon: UserPlus }]
        : [{ href: profilePath, label: 'Profil Saya', Icon: UserRound }, { href: '/app/security', label: 'Pengaturan Akun', Icon: Settings }] },
      ...(role === 'streamer' ? [{ label: 'Alat Streamer', links: [{ href: studioPath, label: 'OBS Studio', Icon: Monitor }] }] : []),
    ];
    return <>
      <div className="demo-role"><strong>{badge}</strong><small>Demo · sesi lokal</small></div>
      <nav aria-label="Navigasi Cengkring" className="demo-nav">
        {groups.map(group => <div key={group.label}><h2>{group.label}</h2>{group.links.map(({ href, label, Icon }) =>
          <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onNavigate={event => navigateFromDrawer(href, event)}>
            <Icon size={18} aria-hidden="true" />{label}<NavigationPending />
          </Link>)}</div>)}
      </nav>
      <div className="demo-nav-footer">
        <strong>{guest ? 'Pengunjung' : role === 'streamer' ? 'RakaLive' : 'Aruna Putri'}</strong>
        {!guest && <>
          <Link href="/login?mode=switch" onNavigate={event => navigateFromDrawer("/login?mode=switch", event)}><Repeat2 size={17} aria-hidden="true" />Ganti role demo</Link>
          <button onClick={() => { setDemoRole(undefined, false); window.location.replace('/'); }}><LogOut size={17} aria-hidden="true" />Keluar</button>
        </>}
        <small>Fixture lokal, bukan akun produksi.</small>
      </div>
    </>;
  }

  if(!pathname.startsWith('/app') && !pathname.startsWith('/login') && !pathname.startsWith('/register'))return <div className="demo-design ck-public"><PublicNav/><main className="demo-content">{children}</main></div>;
  return <div className="demo-design demo-shell">
    <a className="demo-skip" href="#konten">Lewati ke konten</a>
    <aside className="demo-sidebar"><Wordmark />{navigation()}</aside>
    <div className={pathname === studioPath ? "demo-workspace demo-workspace-studio" : "demo-workspace"}>
      <header className="demo-top"><span className="demo-desktop-title">{title}</span><div className="demo-mobile-wordmark"><Wordmark /></div><span>{badge}<span className="demo-desktop-title"> · Demo lokal</span></span>
        <button ref={trigger} className="demo-menu" aria-label="Buka menu navigasi" aria-expanded={drawerPhase !== "closed"} aria-controls="demo-mobile-navigation" onClick={openDrawer}><Menu aria-hidden="true" /></button>
      </header>
      <main id="konten" className="demo-content">{children}</main>
    </div>
    <dialog
      ref={drawer}
      id="demo-mobile-navigation"
      className="demo-drawer"
      aria-label="Menu navigasi"
      onCancel={event => { event.preventDefault(); closeDrawer(); }}
      onClose={finishClose}
    >
      <motion.div
        className="demo-drawer-backdrop"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: drawerPhase === 'open' ? 1 : 0 }}
        transition={{ duration: shouldReduce ? 0 : 0.2 }}
        onClick={closeDrawer}
      />
      <motion.div
        className="demo-drawer-inner"
        initial={false}
        animate={{ x: shouldReduce || drawerPhase === 'open' ? '0%' : '-100%' }}
        transition={shouldReduce ? { duration: 0 } : springs.gentle}
        onAnimationComplete={() => { if (drawerPhase === 'closing') drawer.current?.close(); }}
      >
        <div className="demo-drawer-top"><Wordmark /><button aria-label="Tutup menu" onClick={closeDrawer}><X aria-hidden="true" /></button></div>
        {navigation()}
      </motion.div>
    </dialog>
  </div>;
}
