'use client';
import { SetupProgress } from '@/features/sprint2/StreamerAccount';
import Link from '@/components/ui/RouteLink';
import {
  StreamerShell,
  onboardingRoutes,
  QrImage,
  CopyButton,
  originUrl,
} from '@/features/sprint2/ui';
export default function Page() {
  return (
    <StreamerShell>
      {({ profile, payout, step }) => {
        const path = '/streamers/' + profile.slug;
        const url = originUrl(path);
        return (
          <div className="s2-stack">
            <h1>Link dukungan</h1>
            <p>Bagikan halamanmu lewat tautan atau kode QR.</p>
            {profile.active ? (
              <div className="s2-grid s2-equal ck-links">
                <section className="s2-card s2-stack">
                  <QrImage value={url} size={320} label="Buka profil kreator" />
                  <QrImage value={url} label="Unduh QR" download />
                </section>
                <section className="s2-card s2-stack s2-tint">
                  <i className="ck-wave" />
                  <h2>{profile.name}</h2>
                  <p className="s2-address">{url}</p>
                  <CopyButton value={url}>Salin link</CopyButton>
                  <Link className="s2-button" href={path}>
                    Lihat halaman ↗
                  </Link>
                </section>
              </div>
            ) : (
              <section className="s2-card s2-stack">
                <h2>Link belum aktif</h2>
                {!payout.submittedAt && <SetupProgress step={step} />}
                <p>{payout.submittedAt
                  ? 'Data payout sudah dikirim. Aktifkan link dari ringkasan untuk menampilkan QR profil di sini.'
                  : 'Kirim data payout untuk membuka link dan QR profil. Pendukung bisa memindai QR untuk memilih nominal dan menulis pesan.'}</p>
                <Link className="s2-button s2-primary" href={payout.submittedAt ? '/app/profile#link' : onboardingRoutes[step]}>
                  {payout.submittedAt ? 'Lanjutkan aktivasi' : 'Lengkapi payout'}
                </Link>
              </section>
            )}
          </div>
        );
      }}
    </StreamerShell>
  );
}
