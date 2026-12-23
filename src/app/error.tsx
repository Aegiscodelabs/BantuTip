'use client';

import * as React from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // Log error locally for development diagnostics
    console.error('[Cengkring Error Boundary]:', error);
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full text-center space-y-5">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-50 text-rose-700 text-2xl font-bold">
          !
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Terjadi Kendala Teknis
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Permintaan Anda belum dapat diproses saat ini. Silakan coba kembali beberapa saat lagi.
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    </main>
  );
}

