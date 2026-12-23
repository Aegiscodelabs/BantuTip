'use client';
import { Monitor, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { StreamerShell } from '@/features/sprint2/ui';
import { PrivateScreen } from '@/features/demo/Account';
import { useDemoRole, setDemoRole } from '@/features/demo/session';
export default function Page() {
  const role = useDemoRole();
  const router = useRouter();
  if (role !== 'streamer' && role !== 'guest' && role !== 'loading')
    return <PrivateScreen page="security" />;
  return (
    <StreamerShell>
      {({ profile }) => (
        <div className="s2-stack ck-task">
          <h1>Keamanan</h1>
          <p>Kelola akses akun demo di perangkat ini.</p>
          <section className="s2-card s2-stack">
            <h2>Sesi saat ini</h2>
            <div className="ck-device">
              <Monitor />
              <div>
                <strong>{profile.name}</strong>
                <small>Browser ini · Sesi demo lokal</small>
              </div>
            </div>
            <p className="ck-session-note">Gunakan data contoh. Riwayat simulasi tetap tersimpan di browser ini setelah kamu keluar.</p>
            <h3>Selesai menggunakan perangkat ini?</h3>
            <p>Keluar untuk menutup akses ruang kreator di browser ini.</p>
            <button
              className="s2-button s2-primary"
              onClick={() => {
                setDemoRole();
                router.replace('/login');
              }}
            >
              <LogOut size={18} />
              Keluar
            </button>
          </section>
        </div>
      )}
    </StreamerShell>
  );
}
