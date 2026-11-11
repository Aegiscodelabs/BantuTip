'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Heart, AlertTriangle, ShieldCheck } from 'lucide-react';
import { CampaignQrisConfig } from '@/lib/integrations';
import { formatCurrencyIDR } from '@/lib/utils/format';

interface CampaignQrisWidgetProps {
  config: CampaignQrisConfig;
  className?: string;
}

export function CampaignQrisWidget({ config, className = '' }: CampaignQrisWidgetProps) {
  const {
    campaignTitle,
    category,
    targetAmount,
    currentAmount,
    beneficiary,
    primaryColor = '#E8755B',
    scanInstruction = 'Pindai untuk informasi program sosial kemanusiaan',
  } = config;

  const percentage = Math.min(100, Math.round((currentAmount / targetAmount) * 100));

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 bg-white border border-[#FCD8CC] shadow-xl text-stone-900 select-none max-w-sm w-full space-y-3.5 ${className}`}
      style={{ borderLeftColor: primaryColor, borderLeftWidth: '5px' }}
    >
      {/* 1. Header: BantuCharity Badge & Demo Disclaimer */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF1EB] text-charity border border-[#FCD8CC]">
          <Heart className="w-3 h-3 fill-charity text-charity flex-shrink-0" />
          <span>BantuCharity</span>
        </span>
        <span className="text-[10px] font-mono text-stone-500 font-semibold bg-stone-100 px-2 py-0.5 rounded">
          {category}
        </span>
      </div>

      {/* 2. Campaign Title & Beneficiary */}
      <div className="space-y-1">
        <h4 className="text-sm font-bold text-stone-900 leading-snug line-clamp-2">
          {campaignTitle}
        </h4>
        <p className="text-[11px] text-stone-500 flex items-center gap-1">
          <ShieldCheck className="w-3 h-3 text-primary flex-shrink-0" />
          <span className="truncate">Sasaran: {beneficiary}</span>
        </p>
      </div>

      {/* 3. QR Code & Scan Visual Area */}
      <div className="flex items-center gap-3 bg-[#FFF1EB]/40 p-2.5 rounded-xl border border-[#FCD8CC]/60">
        {/* SVG Inert QR Graphic */}
        <div className="relative w-20 h-20 bg-white rounded-lg p-1.5 border border-stone-200 flex-shrink-0 flex items-center justify-center shadow-2xs">
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full text-stone-900"
            fill="currentColor"
            role="img"
            aria-label="QR Code Demo Informasi Program Sosial (Bukan untuk pembayaran nyata)"
          >
            {/* Top-Left Finder */}
            <rect x="5" y="5" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="6" rx="3" />
            <rect x="13" y="13" width="12" height="12" fill="currentColor" rx="1" />
            {/* Top-Right Finder */}
            <rect x="67" y="5" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="6" rx="3" />
            <rect x="75" y="13" width="12" height="12" fill="currentColor" rx="1" />
            {/* Bottom-Left Finder */}
            <rect x="5" y="67" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="6" rx="3" />
            <rect x="13" y="75" width="12" height="12" fill="currentColor" rx="1" />
            {/* Dummy Inert Pattern */}
            <rect x="40" y="8" width="6" height="6" />
            <rect x="52" y="8" width="6" height="6" />
            <rect x="40" y="24" width="6" height="6" />
            <rect x="48" y="38" width="6" height="6" />
            <rect x="10" y="44" width="6" height="6" />
            <rect x="22" y="48" width="6" height="6" />
            <rect x="40" y="56" width="6" height="6" />
            <rect x="58" y="52" width="6" height="6" />
            <rect x="72" y="42" width="6" height="6" />
            <rect x="84" y="50" width="6" height="6" />
            <rect x="68" y="68" width="6" height="6" />
            <rect x="80" y="76" width="6" height="6" />
            <rect x="70" y="86" width="6" height="6" />
            <rect x="88" y="88" width="6" height="6" />
            <rect x="42" y="76" width="6" height="6" />
            <rect x="52" y="88" width="6" height="6" />
          </svg>
        </div>

        {/* Scan Instruction & Non-Payment Notice */}
        <div className="space-y-1 text-left flex-1 min-w-0">
          <p className="text-[11px] font-medium text-stone-700 leading-tight">
            {scanInstruction}
          </p>
          <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100/90 text-amber-900 border border-amber-300 text-[9px] font-bold tracking-tight">
            <AlertTriangle className="w-2.5 h-2.5 text-amber-600 flex-shrink-0" />
            <span>QRIS DEMO: BUKAN PEMBAYARAN NYATA</span>
          </div>
        </div>
      </div>

      {/* 4. Target & Progress Bar */}
      <div className="space-y-1.5 pt-1">
        <div className="flex justify-between items-baseline text-xs font-semibold">
          <span className="text-stone-600">Terkumpul: <strong className="text-charity">{formatCurrencyIDR(currentAmount)}</strong></span>
          <span className="text-stone-900 font-mono font-bold">{percentage}%</span>
        </div>
        <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden p-0.5 border border-stone-200">
          <motion.div
            className="h-full bg-gradient-to-r from-rose-600 to-rose-400 rounded-full"
            initial={false}
            animate={{ width: `${percentage}%` }}
            transition={{ type: 'spring', damping: 25, stiffness: 120 }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-stone-500 font-mono">
          <span>Target Sasaran</span>
          <span>{formatCurrencyIDR(targetAmount)}</span>
        </div>
      </div>
    </div>
  );
}

