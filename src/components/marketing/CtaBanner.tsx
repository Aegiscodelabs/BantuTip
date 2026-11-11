'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Heart, Tv, ArrowRight, HeartHandshake } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { springs, gestures, reducedMotionTransition, useMotionSafe } from '@/lib/motion';

export function CtaBanner() {
  const { shouldReduce: shouldReduceMotion } = useMotionSafe();

  const motionHover = shouldReduceMotion ? undefined : gestures.buttonHover;
  const motionTap = shouldReduceMotion ? undefined : gestures.buttonTap;
  const motionTransition = shouldReduceMotion ? reducedMotionTransition : springs.snappy;

  return (
    <section className="py-16 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6">
      <div className="rounded-3xl border border-emerald-900/60 bg-gradient-to-br from-[#0F5147] via-[#0D433A] to-[#0A332C] p-8 sm:p-16 text-center space-y-8 shadow-2xl relative overflow-hidden text-white">
        {/* Subtle decorative glow */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[350px] w-[600px] bg-emerald-400/10 blur-[100px]" />

        <div className="space-y-4 max-w-3xl mx-auto relative z-10">
          <Badge
            variant="outline"
            className="bg-emerald-950/70 text-emerald-200 border-emerald-700/60 text-xs px-3.5 py-1 font-semibold tracking-wide"
          >
            <HeartHandshake className="w-3.5 h-3.5 mr-1.5 text-emerald-400" />
            Mulai Langkah Kebaikan Hari Ini
          </Badge>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Satu Wadah untuk Kebaikan Sosial dan Kreativitas Siaran.
          </h2>

          <p className="text-emerald-100/90 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto font-normal">
            Bergabunglah mendukung inisiatif kemanusiaan yang bermakna atau apresiasi kreator favorit Anda sekarang. Semuanya mudah diakses dalam satu ekosistem ramah dan terpercaya.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2 relative z-10">
          {/* BantuCharity Tactical Button */}
          <motion.div
            whileHover={motionHover}
            whileTap={motionTap}
            transition={motionTransition}
          >
            <Link
              href="/charity"
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-charity text-white font-bold text-sm sm:text-base hover:bg-charity-hover shadow-lg shadow-charity/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charity focus-visible:ring-offset-2"
            >
              <Heart className="w-4 h-4 mr-2 fill-white" />
              <span>Dukung BantuCharity</span>
            </Link>
          </motion.div>

          {/* BantuStreamer Tactical Button */}
          <motion.div
            whileHover={motionHover}
            whileTap={motionTap}
            transition={motionTransition}
          >
            <Link
              href="/overlay/demo/customize"
              className="inline-flex items-center justify-center min-h-[48px] px-6 py-3 rounded-xl bg-white text-stone-900 font-bold text-sm sm:text-base hover:bg-stone-100 shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2"
            >
              <Tv className="w-4 h-4 mr-2 text-streamer" />
              <span>Coba Studio Kustomisasi OBS</span>
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
