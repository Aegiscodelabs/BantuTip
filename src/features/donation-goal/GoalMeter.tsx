'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { DonationGoalConfig } from '@/lib/integrations/contracts';
import { formatCurrencyIDR, calculateProgressPercentage, sanitizeDonorText } from '@/lib/utils/format';
import { Target, CheckCircle2, TrendingUp, Sparkles } from 'lucide-react';

interface GoalMeterProps {
  config: DonationGoalConfig;
  variant?: 'modern' | 'card' | 'compact';
}

export function GoalMeter({ config, variant = 'modern' }: GoalMeterProps) {
  const shouldReduceMotion = useReducedMotion();
  const { percentage, cappedPercentage, isCompleted } = calculateProgressPercentage(
    config.currentAmount,
    config.targetAmount
  );

  const cleanLabel = sanitizeDonorText(config.label, 50) || 'Target Capaian Siaran';
  const primaryColor = config.primaryColor || '#0F766E';

  // Variant 1: Compact (Thin bar for corners)
  if (variant === 'compact') {
    return (
      <div className="w-full bg-[#1C1917] rounded-xl border border-stone-700/80 p-3 shadow-lg text-white space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="truncate pr-2 text-stone-200">{cleanLabel}</span>
          <span className="font-mono text-teal-400 font-bold">{percentage}%</span>
        </div>
        <div className="w-full h-2 bg-stone-900 rounded-full overflow-hidden border border-stone-800">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: primaryColor }}
            initial={{ width: 0 }}
            animate={{ width: `${cappedPercentage}%` }}
            transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', damping: 20, stiffness: 60 }}
          />
        </div>
      </div>
    );
  }

  // Variant 2: Card (Warm dark streaming aesthetic card)
  if (variant === 'card') {
    return (
      <div className="w-full bg-[#1C1917] rounded-2xl border border-stone-800 p-5 shadow-lg text-white space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center text-indigo-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-stone-400 uppercase tracking-wider font-bold block">Target Siaran</span>
              <h4 className="text-sm font-bold text-white truncate max-w-[220px]">{cleanLabel}</h4>
            </div>
          </div>
          <div
            className="px-3 py-1 rounded-full text-xs font-mono font-extrabold border"
            style={{
              backgroundColor: `${primaryColor}20`,
              borderColor: `${primaryColor}60`,
              color: primaryColor,
            }}
          >
            {percentage}%
          </div>
        </div>

        {/* Progress track */}
        <div className="w-full h-3.5 bg-stone-900 rounded-full overflow-hidden border border-stone-800 p-0.5">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: primaryColor }}
            initial={{ width: 0 }}
            animate={{ width: `${cappedPercentage}%` }}
            transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', damping: 20, stiffness: 70 }}
          />
        </div>

        <div className="flex justify-between items-center text-xs font-mono">
          <span className="text-stone-400">Terkumpul: <strong className="text-white font-bold">{formatCurrencyIDR(config.currentAmount)}</strong></span>
          <span className="text-stone-400">Sasaran: <strong className="text-white font-bold">{formatCurrencyIDR(config.targetAmount)}</strong></span>
        </div>

        {isCompleted && (
          <div className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-emerald-950/80 border border-emerald-600/60 text-emerald-300 text-xs font-bold rounded-lg">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>Target Tercapai! Terima Kasih Komunitas!</span>
          </div>
        )}
      </div>
    );
  }

  // Variant 3: Modern (Warm white elevated pill card)
  return (
    <div className="w-full bg-white rounded-2xl border border-stone-200/90 p-4 sm:p-5 shadow-lg text-stone-900 space-y-3.5 transition-shadow">
      {/* Header Info */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500 uppercase tracking-wider">
            <Target className="w-3.5 h-3.5 text-primary" />
            <span>Target Donasi Siaran</span>
          </div>
          <h4 className="text-sm sm:text-base font-bold text-stone-900 truncate max-w-[260px] sm:max-w-xs">
            {cleanLabel}
          </h4>
        </div>

        {/* Percentage badge */}
        <div
          className="flex-shrink-0 text-xs font-extrabold px-2.5 py-1 rounded-full shadow-2xs flex items-center gap-1"
          style={{
            backgroundColor: `${primaryColor}15`,
            color: primaryColor,
          }}
        >
          {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>{percentage}%</span>
        </div>
      </div>

      {/* Progress Track */}
      <div
        className="w-full h-4 bg-stone-100 rounded-full overflow-hidden border border-stone-200/80 p-0.5 relative"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={cleanLabel}
      >
        <motion.div
          className="h-full rounded-full relative overflow-hidden"
          style={{ backgroundColor: primaryColor }}
          initial={{ width: 0 }}
          animate={{ width: `${cappedPercentage}%` }}
          transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', damping: 22, stiffness: 70 }}
        >
          {/* Subtle light shimmer stripe */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
        </motion.div>
      </div>

      {/* Metrics Row */}
      <div className="flex items-center justify-between text-xs text-stone-600 font-medium pt-0.5">
        <div>
          <span className="text-stone-500 block text-[10px] uppercase font-bold tracking-wider">Terkumpul</span>
          <strong className="text-stone-900 text-sm font-bold font-mono">
            {formatCurrencyIDR(config.currentAmount)}
          </strong>
        </div>
        <div className="text-right">
          <span className="text-stone-500 block text-[10px] uppercase font-bold tracking-wider">Sasaran</span>
          <strong className="text-stone-900 text-sm font-bold font-mono">
            {formatCurrencyIDR(config.targetAmount)}
          </strong>
        </div>
      </div>

      {/* Completion Banner */}
      {isCompleted && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-2 py-1.5 px-3 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-lg border border-emerald-200"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>Target Tercapai! Terima Kasih Seluruh Donatur!</span>
        </motion.div>
      )}
    </div>
  );
}
