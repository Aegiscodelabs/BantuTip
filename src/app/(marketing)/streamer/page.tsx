import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Tv, Sparkles, Target, ArrowRight, CheckCircle2, Sliders, ExternalLink } from 'lucide-react';

export const metadata = {
  title: 'BantuStreamer: Dukungan & Widget Interaktif Siaran - Bantutip',
  description:
    'Apresiasi kreator favorit dengan interaksi langsung. Pasang widget Donation Alert dan target donasi yang ramah di OBS Studio.',
};

export default function StreamerPage() {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-16">
      {/* Header */}
      <div className="text-center space-y-5 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-streamer-subtle text-streamer border border-streamer-border text-xs font-bold shadow-2xs select-none">
          <Tv className="w-3.5 h-3.5 text-streamer" />
          <span>Apresiasi Kreator & Ekosistem Siaran Bantutip</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-[1.15]">
          Dekatkan Interaksi dengan <br className="hidden sm:inline" />
          <span className="text-streamer">Penonton Setia Anda.</span>
        </h1>

        <p className="text-base sm:text-lg text-stone-600 leading-relaxed font-normal">
          Ubah setiap bentuk apresiasi pemirsa menjadi momen siaran yang hangat. Dilengkapi widget notifikasi donasi interaktif dan target capaian yang mudah dipasang di OBS Studio tanpa konfigurasi teknis yang rumit.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/overlay/demo/customize"
            className="inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded-xl bg-streamer text-white font-semibold text-sm hover:bg-streamer-hover transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-streamer focus-visible:ring-offset-2"
          >
            <Sliders className="w-4 h-4 mr-2" />
            <span>Buka Studio Kustomisasi OBS</span>
          </Link>
          <Link
            href="/overlay/demo"
            target="_blank"
            className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-card text-foreground border border-stone-300 font-semibold text-sm hover:bg-stone-100 transition-colors shadow-2xs"
          >
            <span>Pratinjau Browser Source</span>
            <ExternalLink className="w-4 h-4 ml-2 text-stone-500" />
          </Link>
        </div>
      </div>

      {/* Feature Deep Dive Cards */}
      <div className="grid md:grid-cols-2 gap-8">
        {/* Widget 1: Donation Alert */}
        <Card className="flex flex-col border-stone-200 shadow-xs hover:border-streamer-border transition-all rounded-2xl overflow-hidden bg-card">
          <CardHeader className="space-y-2.5 p-6 pb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-streamer-subtle text-streamer border border-streamer-border/60 text-xs font-bold w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Widget Siaran 1</span>
            </div>
            <CardTitle className="text-xl sm:text-2xl text-foreground font-extrabold">
              Donation Alert Interaktif
            </CardTitle>
            <CardDescription className="text-stone-600 leading-relaxed text-xs sm:text-sm">
              Notifikasi kemunculan donasi otomatis saat pemirsa mengirimkan dukungan langsung ke kanal siaran Anda.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 space-y-4 px-6 text-sm text-stone-600">
            {/* Live Visual Simulation Preview */}
            <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 text-center space-y-2 shadow-inner">
              <span className="text-[10px] font-mono text-stone-400 uppercase tracking-wider block">
                Simulasi Tampilan di Layar
              </span>
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] text-stone-900 shadow-md border border-stone-200 space-y-1">
                <span className="text-[11px] font-bold text-streamer bg-streamer-subtle px-2 py-0.5 rounded-full inline-block">
                  Apresiasi Masuk Live
                </span>
                <p className="font-extrabold text-sm text-stone-900">
                  <span className="text-primary font-bold">KawanBaik</span> mendonasikan{' '}
                  <span className="text-streamer font-bold">Rp 50.000</span>
                </p>
                <p className="text-xs italic text-stone-600">
                  &ldquo;Semangat terus live-nya bang, seru banget! 🔥🚀&rdquo;
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm pt-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-streamer flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Antrean Otomatis FIFO:</strong> Mencegah alert tertimpa saat banyak pemirsa berdonasi bersamaan.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-streamer flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Dukungan Emoji & Teks Aman:</strong> Pesan donatur disanitasi ketat, mendukung multi-byte emoji tanpa distorsi teks.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-streamer flex-shrink-0 mt-0.5" />
                <span>
                  <strong>9 Titik Jangkar Layar:</strong> Tempelkan alert di posisi mana pun sesuai layout game atau obrolan Anda.
                </span>
              </li>
            </ul>
          </CardContent>

          <CardFooter className="p-6 pt-3 border-t border-stone-100 bg-stone-50/50">
            <Link
              href="/overlay/demo/customize"
              className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl bg-streamer-subtle text-streamer hover:bg-streamer/20 font-bold text-xs sm:text-sm transition-colors border border-streamer-border/50"
            >
              <span>Uji Coba Alert di Studio</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </CardFooter>
        </Card>

        {/* Widget 2: Stream Donation Meter / Goal */}
        <Card className="flex flex-col border-stone-200 shadow-xs hover:border-streamer-border transition-all rounded-2xl overflow-hidden bg-card">
          <CardHeader className="space-y-2.5 p-6 pb-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-streamer-subtle text-streamer border border-streamer-border/60 text-xs font-bold w-fit">
              <Target className="w-3.5 h-3.5" />
              <span>Widget Siaran 2</span>
            </div>
            <CardTitle className="text-xl sm:text-2xl text-foreground font-extrabold">
              Stream Donation Meter (Target Siaran)
            </CardTitle>
            <CardDescription className="text-stone-600 leading-relaxed text-xs sm:text-sm">
              Bilah target capaian bersama untuk memotivasi komunitas pendukung mencapai sasaran siaran Anda.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex-1 space-y-4 px-6 text-sm text-stone-600">
            {/* Live Visual Simulation Preview */}
            <div className="p-4 rounded-xl bg-stone-900 border border-stone-800 text-center space-y-2 shadow-inner">
              <span className="text-[10px] font-mono text-stone-400 uppercase tracking-wider block">
                Simulasi Tampilan di Layar
              </span>
              <div className="p-3.5 rounded-xl bg-stone-950 border border-stone-800 text-left space-y-2">
                <div className="flex justify-between items-center text-xs font-bold text-stone-200">
                  <span className="flex items-center gap-1.5 text-stone-300">
                    <Target className="w-3.5 h-3.5 text-primary" /> Target: Upgrade Mikrofon
                  </span>
                  <span className="text-indigo-400 font-mono">47%</span>
                </div>
                <div className="w-full h-2.5 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
                  <div className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 rounded-full w-[47%]" />
                </div>
                <div className="flex justify-between text-[11px] text-stone-400">
                  <span>Rp 2.350.000 terkumpul</span>
                  <span>Target Rp 5.000.000</span>
                </div>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm pt-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-streamer flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Persentase Dinamis:</strong> Kalkulasi persentase akurat dengan batas aman jika target nol atau terlampaui.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-streamer flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Judul Sasaran Bebas:</strong> Sesuaikan label target untuk upgrade perlengkapan, streaming marathon, atau target harian.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-streamer flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Tiga Varian Desain:</strong> Pilihan gaya Modern, Glass Card, dan Compact Bar sesuai kebutuhan tampilan overlay.
                </span>
              </li>
            </ul>
          </CardContent>

          <CardFooter className="p-6 pt-3 border-t border-stone-100 bg-stone-50/50">
            <Link
              href="/overlay/demo/customize"
              className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl bg-streamer-subtle text-streamer hover:bg-streamer/20 font-bold text-xs sm:text-sm transition-colors border border-streamer-border/50"
            >
              <span>Atur Target di Studio</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </CardFooter>
        </Card>
      </div>

      {/* OBS Studio Integration Steps */}
      <div className="p-6 sm:p-8 rounded-2xl bg-card border border-stone-200/90 text-foreground space-y-4 shadow-xs">
        <div className="flex items-center gap-2 pb-2 border-b border-stone-200">
          <Tv className="w-5 h-5 text-streamer" />
          <h3 className="font-extrabold text-base sm:text-lg text-foreground">
            Cara Menambahkan Browser Source ke OBS Studio
          </h3>
        </div>

        <ol className="grid sm:grid-cols-3 gap-4 text-xs sm:text-sm leading-relaxed text-stone-600">
          <li className="p-4 rounded-xl bg-stone-50 border border-stone-200/70 space-y-1.5">
            <span className="font-extrabold text-streamer block text-sm">Langkah 1</span>
            <p>Salin URL Browser Source dari bilah atas Studio Kustomisasi OBS.</p>
          </li>
          <li className="p-4 rounded-xl bg-stone-50 border border-stone-200/70 space-y-1.5">
            <span className="font-extrabold text-streamer block text-sm">Langkah 2</span>
            <p>Di OBS Studio, klik tombol tambah (+) pada panel Sources lalu pilih <strong>Browser</strong>.</p>
          </li>
          <li className="p-4 rounded-xl bg-stone-50 border border-stone-200/70 space-y-1.5">
            <span className="font-extrabold text-streamer block text-sm">Langkah 3</span>
            <p>Tempel URL, atur ukuran <strong>1920 × 1080</strong>, lalu klik OK. Latar otomatis transparan!</p>
          </li>
        </ol>
      </div>

      {/* Return to Home / Navigation */}
      <div className="text-center pt-4">
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[48px] px-7 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors shadow-xs"
        >
          ← Kembali ke Beranda Bantutip
        </Link>
      </div>
    </main>
  );
}
