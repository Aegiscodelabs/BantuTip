import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Compass, HeartHandshake } from 'lucide-react';

export function UnifiedVision() {
  return (
    <section className="py-20 sm:py-28 max-w-5xl mx-auto px-4 sm:px-6">
      <div className="rounded-3xl bg-[#0D3B34] border border-emerald-900/40 text-stone-100 p-8 sm:p-14 relative overflow-hidden space-y-10 shadow-xl">
        <div className="relative space-y-5 max-w-3xl">
          <Badge
            variant="outline"
            className="bg-emerald-950/60 text-emerald-200 border-emerald-800/60 text-xs px-3.5 py-1 font-semibold tracking-wide"
          >
            <Compass className="w-3.5 h-3.5 mr-1 text-emerald-400" />
            Filosofi & Nilai Inti Bantutip
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.18]">
            Dua Bentuk Kepedulian dalam Satu Semangat Kebaikan.
          </h2>
          <p className="text-emerald-100/90 text-base sm:text-lg leading-relaxed font-normal">
            Dukungan memiliki banyak rupa. Saat seseorang membantu sesama yang terkena musibah atau kekurangan, itu adalah wujud kepedulian sosial. Saat penonton mengapresiasi kreator yang menghibur dan mengedukasi hari mereka, itu adalah wujud rasa terima kasih.
          </p>
          <p className="text-emerald-100/90 text-base sm:text-lg leading-relaxed font-normal">
            Bantutip hadir menjembatani kedua niat baik tersebut tanpa memisahkannya ke dalam ekosistem yang terpecah. Satu tempat yang aman, mudah dipahami pemula, dan mengutamakan kejelasan untuk setiap pihak.
          </p>
        </div>

        {/* 3 Core Principles */}
        <div className="relative grid sm:grid-cols-3 gap-8 pt-8 border-t border-emerald-900/50">
          <div className="space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-900/60 text-emerald-300 flex items-center justify-center font-bold text-sm border border-emerald-800/50 shadow-xs">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-base sm:text-lg text-white">Transparansi Nyata</h3>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed font-normal">
              Tiap kontribusi tercatat secara runtut. Baik sasaran kampanye sosial maupun target siaran dapat dipantau bersama secara terbuka tanpa klaim palsu.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-900/60 text-emerald-300 flex items-center justify-center font-bold text-sm border border-emerald-800/50 shadow-xs">
              <Compass className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-base sm:text-lg text-white">Ramah & Aksesibel</h3>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed font-normal">
              Tidak membutuhkan keahlian teknis yang rumit. Mulai dari berdonasi hingga memasang widget di OBS hanya membutuhkan beberapa klik mudah.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-900/60 text-emerald-300 flex items-center justify-center font-bold text-sm border border-emerald-800/50 shadow-xs">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-base sm:text-lg text-white">Bermakna Positif</h3>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed font-normal">
              Memberi dorongan moral bagi pegiat kemanusiaan dan memicu semangat kreator untuk terus menghadirkan karya terbaik bagi komunitas.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
