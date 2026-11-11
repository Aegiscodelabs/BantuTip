import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { CharitySimulateButton } from '@/components/marketing/CharitySimulateButton';
import { Heart, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'BantuCharity: Inisiatif Kebaikan Sosial & Kemanusiaan - Bantutip',
  description:
    'Salurkan dukungan nyata untuk sesama melalui kampanye sosial yang bermakna dan transparan bersama BantuCharity.',
};

const SAMPLE_CHARITY_CAMPAIGNS = [
  {
    id: 'charity-1',
    title: 'Bantuan Pendidikan Anak Pesisir',
    category: 'Pendidikan',
    objective: 'Penyediaan perlengkapan belajar, buku bacaan, dan renovasi ruang kelas komunitas pesisir.',
    target: 'Rp 25.000.000',
    collected: 'Rp 14.250.000',
    progress: 57,
    donorCount: '48 Pendukung Dermawan',
  },
  {
    id: 'charity-2',
    title: 'Pangan Sehat Lansia Prasejahtera',
    category: 'Kemanusiaan',
    objective: 'Penyaluran paket bahan makanan pokok bergizi bagi lansia prasejahtera setiap pekan.',
    target: 'Rp 18.000.000',
    collected: 'Rp 11.700.000',
    progress: 65,
    donorCount: '62 Pendukung Dermawan',
  },
  {
    id: 'charity-3',
    title: 'Bibit Pohon Penghijauan Hulu Sungai',
    category: 'Lingkungan',
    objective: 'Penanaman bibit pohon pelindung untuk mencegah erosi dan menjaga kelestarian mata air.',
    target: 'Rp 12.000.000',
    collected: 'Rp 6.600.000',
    progress: 55,
    donorCount: '31 Pendukung Dermawan',
  },
];

export default function CharityPage() {
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 space-y-16">
      {/* Hero Section */}
      <div className="text-center space-y-5 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-charity-subtle text-charity border border-charity-border text-xs font-bold shadow-2xs select-none">
          <Heart className="w-3.5 h-3.5 fill-charity text-charity" />
          <span>Inisiatif Sosial & Kemanusiaan Bantutip</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight leading-[1.15]">
          Setiap Uluran Tangan <br className="hidden sm:inline" />
          <span className="text-charity">Menghadirkan Makna.</span>
        </h1>

        <p className="text-base sm:text-lg text-stone-600 leading-relaxed font-normal">
          Wadah gotong royong terpercaya bagi masyarakat yang ingin berbagi kebaikan. Dukung inisiatif kemanusiaan, pendidikan, dan lingkungan dengan tujuan terarah serta kabar perkembangan yang dapat dipantau bersama.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#inisiatif-aktif"
            className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-xl bg-charity text-white font-semibold text-sm hover:bg-charity-hover transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charity focus-visible:ring-offset-2"
          >
            <span>Lihat Contoh Inisiatif</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </a>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[48px] px-6 py-2.5 rounded-xl bg-card text-foreground border border-stone-300 font-semibold text-sm hover:bg-stone-100 transition-colors shadow-2xs"
          >
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>

      {/* 3 Core Pillars */}
      <div className="grid sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-card border border-stone-200/90 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-charity-subtle text-charity font-extrabold flex items-center justify-center text-sm border border-charity-border">
            01
          </div>
          <h2 className="text-lg font-bold text-foreground">Sasaran Terukur</h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
            Setiap inisiatif memuat rincian sasaran yang jelas sehingga donatur dapat memahami secara tepat peruntukan dukungan yang disalurkan.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-card border border-stone-200/90 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-charity-subtle text-charity font-extrabold flex items-center justify-center text-sm border border-charity-border">
            02
          </div>
          <h2 className="text-lg font-bold text-foreground">Fokus Penerima Manfaat</h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
            Menjangkau kebutuhan esensial penerima manfaat secara nyata tanpa klaim berlebihan dan tanpa prosedur berbelit.
          </p>
        </div>

        <div className="p-6 rounded-2xl bg-card border border-stone-200/90 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-xl bg-charity-subtle text-charity font-extrabold flex items-center justify-center text-sm border border-charity-border">
            03
          </div>
          <h2 className="text-lg font-bold text-foreground">Keterbukaan Berkala</h2>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-normal">
            Pembaruan kabar dan dokumentasi pelaksanaan kegiatan dibagikan secara berkala kepada seluruh donatur pendukung.
          </p>
        </div>
      </div>

      {/* Sample Campaigns Section */}
      <div id="inisiatif-aktif" className="space-y-6 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Contoh Inisiatif Kebaikan
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-1">
              Pratinjau program aksi sosial kemanusiaan yang aktif di BantuCharity.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-subtle text-amber-900 border border-amber-border text-xs font-bold w-fit">
            <Sparkles className="w-3.5 h-3.5 text-amber-warm" />
            Data Pratinjau Demo
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {SAMPLE_CHARITY_CAMPAIGNS.map((item) => (
            <Card
              key={item.id}
              className="flex flex-col border-stone-200 hover:border-charity-border transition-all shadow-xs rounded-2xl overflow-hidden bg-card"
            >
              <CardHeader className="space-y-2 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-charity-subtle text-charity border border-charity-border/60">
                    {item.category}
                  </span>
                  <span className="text-[11px] text-stone-500 font-medium">{item.donorCount}</span>
                </div>
                <CardTitle className="text-base sm:text-lg text-foreground font-bold leading-snug">
                  {item.title}
                </CardTitle>
                <CardDescription className="text-xs text-stone-600 line-clamp-3 leading-relaxed">
                  {item.objective}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 space-y-3 px-5 pb-4 text-xs">
                {/* Progress bar */}
                <div className="space-y-1.5 pt-2 border-t border-stone-100">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-stone-700">Terkumpul {item.collected}</span>
                    <span className="font-bold text-charity font-mono">{item.progress}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden border border-stone-200/60">
                    <div
                      className="h-full bg-gradient-to-r from-rose-700 to-rose-500 rounded-full"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-stone-500 text-right">
                    Target: {item.target}
                  </div>
                </div>
              </CardContent>

              <CardFooter className="p-5 pt-3 border-t border-stone-100 bg-stone-50/50">
                <CharitySimulateButton campaignTitle={item.title} />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>

      {/* Trust & Transparency Note */}
      <div className="p-6 sm:p-8 rounded-2xl bg-amber-subtle/40 border border-amber-border/70 text-stone-800 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-amber-warm" />
          <h3 className="font-bold text-sm sm:text-base text-stone-900">
            Catatan Transparansi & Kepercayaan
          </h3>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-stone-700">
          Bantutip menjunjung tinggi kejujuran informasi. Dalam versi rilis MVP 2 saat ini, alur transaksi pembayaran dan sistem pengelolaan dana masih berjalan dalam simulasi tampilan antarmuka (frontend preview). Tidak ada dana riil yang dipotong atau dihimpun hingga sistem pembayaran resmi terhubung secara sah.
        </p>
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
