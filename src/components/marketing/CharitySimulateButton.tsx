'use client';

import * as React from 'react';

interface CharitySimulateButtonProps {
  campaignTitle: string;
}

export function CharitySimulateButton({ campaignTitle }: CharitySimulateButtonProps) {
  const [hasInteracted, setHasInteracted] = React.useState(false);

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        onClick={() => setHasInteracted(true)}
        className="w-full inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl bg-charity text-white font-semibold text-xs sm:text-sm hover:bg-charity-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charity focus-visible:ring-offset-2 shadow-xs"
      >
        {hasInteracted ? 'Simulasi Dipilih ✓' : 'Dukung Inisiatif (Simulasi)'}
      </button>
      {hasInteracted && (
        <p className="text-[11px] text-stone-600 text-center leading-normal bg-charity-subtle p-2 rounded-lg border border-charity-border/60">
          Anda memilih simulasi untuk <strong>{campaignTitle}</strong>. Transaksi finansial sesungguhnya akan hadir pada fase integrasi backend resmi.
        </p>
      )}
    </div>
  );
}

