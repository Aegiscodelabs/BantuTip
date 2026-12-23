'use client';

import { PublicNav } from './PublicNav';
import Link from '@/components/ui/RouteLink';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Timer,
  Shield,
  CircleDollarSign,
  Clapperboard,
  House,
  Link2,
  Menu,
  Settings,
  UserRound,
} from 'lucide-react';
import QRCode from 'qrcode';
import { sprint2 as sprint2Demo } from '@/lib/integrations/sprint2-client';
import { formatCurrencyIDR } from '@/lib/utils/format';
import type { Profile, StreamerSnapshot } from '@/lib/integrations/sprint2';
import { setDemoRole } from '@/features/demo/session';

export const onboardingRoutes = [
  '/onboarding/profile',
  '/onboarding/identity',
  '/onboarding/payout',
  '/onboarding/review',
] as const;
export const streamerHome = '/app/profile';
export const rupiah = (amount: number) =>
  formatCurrencyIDR(amount).replace(/\s/g, '');

export function returnPath(value: unknown) {
  const paths = [
    streamerHome,
    '/app/streamer/links',
    '/app/streamer/media',
    '/app/streamer/subathon',
    '/app/streamer/subathon/settings',
    '/app/streamer/obs',
    '/app/balance',
    '/app/payout',
    '/app/security',
    '/app/streamer/profile',
    ...onboardingRoutes,
  ];
  if (value === '/app/profile#link' || value === '/app/balance?view=withdraw')
    return value;
  const pathname = typeof value === 'string' ? value.split(/[?#]/, 1)[0] : '';
  return paths.includes(pathname) ? pathname : streamerHome;
}

export function useDemoSnapshot<T>(read: () => Promise<T>) {
  const [snapshot, setSnapshot] = useState<T>();
  const [error, setError] = useState('');
  useEffect(() => {
    let version = 0;
    const refresh = () => {
      const current = ++version;
      read()
        .then((value) => {
          if (current === version) {
            setSnapshot(value);
            setError('');
          }
        })
        .catch((failure: Error) => {
          if (current === version) setError(failure.message);
        });
    };
    const unsubscribe = sprint2Demo.subscribe(refresh);
    refresh();
    return () => {
      version++;
      unsubscribe();
    };
  }, [read]);
  return { snapshot, error };
}

export function useAction() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(work: () => Promise<unknown>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Tindakan gagal. Coba lagi.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run, setError };
}

export function Brand() {
  return (
    <Link href="/" className="s2-brand" aria-label="Cengkring, beranda">
      <Image src="/ck/cengkring.svg" width={160} height={27} alt="" priority />
    </Link>
  );
}

export function PublicShell({
  children,
  auth = false,
}: {
  children: ReactNode;
  auth?: boolean;
}) {
  return (
    <div className="s2 s2-public">
      {auth ? (
        <header className="s2-public-header">
          <Brand />
          <Link href="/">← Beranda</Link>
        </header>
      ) : (
        <PublicNav />
      )}
      <main className={auth ? 's2-auth-main' : 's2-public-main'}>
        {children}
      </main>
    </div>
  );
}

export function Heading({
  children,
  publicPage = false,
}: {
  children: ReactNode;
  publicPage?: boolean;
}) {
  return (
    <header className="s2-heading">
      <p className="s2-eyebrow">
        {publicPage
          ? 'Demo Sprint 2 · Bukan transaksi nyata'
          : 'Demo Sprint 2 · Data fiktif'}
      </p>
      <h1>{children}</h1>
    </header>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return message ? (
    <p className="s2-error" role="alert">
      {message}
    </p>
  ) : null;
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      dialog?.close();
    };
  }, []);
  function close() {
    ref.current?.close();
    onClose();
  }
  return (
    <dialog
      ref={ref}
      className="s2-dialog"
      aria-labelledby="s2-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="s2-dialog-head">
        <h2 id="s2-dialog-title">{title}</h2>
        <button
          className="s2-button"
          type="button"
          aria-label="Tutup"
          onClick={close}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function QrImage({
  value,
  label,
  size = 180,
  download,
}: {
  value: string;
  label: string;
  size?: number;
  download?: boolean;
}) {
  const [result, setResult] = useState<{ value: string; url?: string }>();
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: 360,
      margin: 3,
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setResult({ value, url });
      })
      .catch(() => {
        if (active) setResult({ value });
      });
    return () => {
      active = false;
    };
  }, [value]);
  if (download && result?.value === value && result.url)
    return (
      <a
        className="s2-button"
        download="cengkring-profil.png"
        href={result.url}
      >
        Unduh QR profil
      </a>
    );
  return result?.value === value && result.url ? (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      className="s2-qr-image"
      src={result.url}
      alt={label}
      width={size}
      height={size}
    />
  ) : (
    <div
      className="s2-qr-image s2-qr-wait"
      style={{ width: size, aspectRatio: '1' }}
    >
      {result?.value === value ? 'QR tidak tersedia' : 'Menyiapkan QR…'}
    </div>
  );
}

export function CopyButton({
  value,
  children,
  primary = false,
}: {
  value: string;
  children: ReactNode;
  primary?: boolean;
}) {
  const [feedback, setFeedback] = useState('');
  return (
    <div className="s2-copy">
      <button
        type="button"
        className={primary ? 's2-button s2-primary' : 's2-button'}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setFeedback('Tersalin.');
          } catch {
            setFeedback('Salin alamat yang ditampilkan secara manual.');
          }
        }}
      >
        {children}
      </button>
      {feedback && <small role="status">{feedback}</small>}
    </div>
  );
}

export function originUrl(path: string) {
  return typeof window === 'undefined'
    ? path
    : new URL(path, window.location.origin).href;
}

export function ProfileBadge({ profile }: { profile: Profile }) {
  const image =
    profile.avatar ||
    (profile.slug === 'rakalive' ? '/demo/raka.jpg' : undefined);
  return (
    <div className="s2-profile-badge">
      {image ? (
        <Image
          className="s2-avatar"
          src={image}
          alt=""
          width={52}
          height={52}
          unoptimized
        />
      ) : (
        <span className="s2-avatar" aria-hidden="true">
          {profile.name.slice(0, 2).toUpperCase()}
        </span>
      )}
      <div>
        <strong>{profile.name}</strong>
        <small>@{profile.slug} · Streamer</small>
      </div>
    </div>
  );
}

export function AnimatedAmount({ amount }: { amount: number }) {
  const [shown, setShown] = useState(amount);
  const previous = useRef(amount);
  useEffect(() => {
    const from = previous.current;
    if (from === amount) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      previous.current = amount;
      setShown(amount);
      return;
    }
    let frame = 0;
    const start = performance.now();
    function tick(t: number) {
      const fraction = Math.max(0, Math.min(1, (t - start) / 340));
      previous.current = Math.round(
        amount + (from - amount) * (1 - fraction) ** 3,
      );
      setShown(previous.current);
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [amount]);
  return <span aria-label={rupiah(amount)}>{rupiah(shown)}</span>;
}
export function BalanceTiles({ data }: { data: StreamerSnapshot }) {
  return (
    <dl className="s2-tiles">
      {[
        ['Saldo tersedia', data.available],
        ['Sedang ditarik', data.holding],
        ['Total dukungan diterima', data.total],
      ].map(([label, value]) => (
        <div className="s2-card" key={label}>
          <dt>{label}</dt>
          <dd>
            <AnimatedAmount amount={Number(value)} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

const navGroups = [
  {
    name: 'Utama',
    links: [
      ['Ringkasan', streamerHome, House],
      ['Profil publik', '/app/streamer/profile', UserRound],
      ['Link dukungan', '/app/streamer/links', Link2],
    ],
  },
  {
    name: 'Siaran',
    links: [
      ['Studio OBS', '/app/streamer/obs', Clapperboard],
      ['Subathon', '/app/streamer/subathon', Timer],
      ['Media Share', '/app/streamer/media', Clapperboard],
    ],
  },
  {
    name: 'Keuangan',
    links: [
      ['Saldo & penarikan', '/app/balance', CircleDollarSign],
      ['Pengaturan payout', '/app/payout', Settings],
    ],
  },
  { name: 'Akun', links: [['Keamanan', '/app/security', Shield]] },
] as const;

function StreamerNav({
  profile,
  close,
}: {
  profile: Profile;
  close?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  return (
    <>
      <div className="s2-account">
        <strong>Streamer</strong>
        <small>{profile.name} · Demo lokal</small>
      </div>
      <nav aria-label="Navigasi streamer">
        {navGroups.map((group) => (
          <div key={group.name}>
            <p>{group.name}</p>
            {group.links.map(([label, href, Icon]) => (
              <Link
                key={href}
                href={href}
                aria-current={
                  pathname === href || pathname.startsWith(href + '/')
                    ? 'page'
                    : undefined
                }
                onClick={close}
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <button
        type="button"
        className="s2-button s2-logout"
        onClick={() => {
          setDemoRole();
          router.replace('/login');
        }}
      >
        Keluar
      </button>
    </>
  );
}

const readStreamer = () => sprint2Demo.streamer();

const StreamerData = createContext<StreamerSnapshot | null>(null);
export const useWorkspaceData = () => useContext(StreamerData);

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<boolean>();
  useEffect(() => setActive(sprint2Demo.isSignedIn()), []);
  if (active === undefined)
    return (
      <div className="s2 s2-loading" role="status">
        Membuka ruang streamer…
      </div>
    );
  if (!active) return children;
  return <SharedData>{children}</SharedData>;
}
function SharedData({ children }: { children: ReactNode }) {
  const { snapshot, error } = useDemoSnapshot(readStreamer);
  if (!snapshot)
    return (
      <div className="s2 s2-loading" role={error?"alert":"status"}>
        {error || 'Memuat ruang streamer…'}
      </div>
    );
  return (
    <StreamerData.Provider value={snapshot}>
      {error && <ErrorNote message={error} />}
      {children}
    </StreamerData.Provider>
  );
}

function Workspace({
  children,
}: {
  children: (data: StreamerSnapshot) => ReactNode;
}) {
  const snapshot = useWorkspaceData();
  const [menu, setMenu] = useState(false);
  if (!snapshot) return null;
  return (
    <div className="s2 s2-workspace">
      <header className="ck-creator-bar">
        <Brand />
        <b>Ruang kreator</b>
        <span>@{snapshot.profile.slug}</span>
        <Link className="s2-button" href="/app/streamer/obs">
          Buka OBS ↗
        </Link>
      </header>
      <aside className="s2-sidebar">
        <StreamerNav profile={snapshot.profile} />
      </aside>
      <header className="s2-mobile-header">
        <Brand />
        <button
          type="button"
          className="s2-button"
          onClick={() => setMenu(true)}
          aria-label="Menu streamer"
        >
          <Menu size={20} />
        </button>
      </header>
      {menu && (
        <Modal title="Menu streamer" onClose={() => setMenu(false)}>
          <div className="s2-mobile-menu">
            <StreamerNav
              profile={snapshot.profile}
              close={() => setMenu(false)}
            />
          </div>
        </Modal>
      )}
      <main className="s2-workspace-main">{children(snapshot)}</main>
    </div>
  );
}

export function StreamerShell({
  children,
}: {
  children: (data: StreamerSnapshot) => ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const shared = useWorkspaceData();
  const [signedIn, setSignedIn] = useState(Boolean(shared));
  useEffect(() => {
    if (sprint2Demo.isSignedIn()) setSignedIn(true);
    else
      router.replace(
        `/login?returnTo=${encodeURIComponent(returnPath(pathname + window.location.search + window.location.hash))}`,
      );
  }, [pathname, router]);
  return signedIn ? (
    shared ? (
      <Workspace>{children}</Workspace>
    ) : (
      <SharedData>
        <Workspace>{children}</Workspace>
      </SharedData>
    )
  ) : (
    <div className="s2 s2-loading" role="status">
      Membuka ruang streamer…
    </div>
  );
}
