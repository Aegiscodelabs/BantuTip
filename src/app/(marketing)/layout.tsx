import { SmoothScrollProvider } from '@/components/marketing/SmoothScrollProvider';
import { DemoSession } from '@/features/demo/session';
import { PublicNav } from '@/features/sprint2/PublicNav';
import Link from './NavLink';
import './clay.css';
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScrollProvider>
      <DemoSession>
        <PublicNav />
      </DemoSession>
      <div className="ck clay">
        {children}
        <footer>
          <Link href="/" className="ck-logo" aria-label="Cengkring" />
          <Link href="/explore">Cari kreator</Link>
          <Link href="/charity">Aksi sosial</Link>
          <Link href="/app/streamer/obs">Studio OBS</Link>
        </footer>
      </div>
    </SmoothScrollProvider>
  );
}
