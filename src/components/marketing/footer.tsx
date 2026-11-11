import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-stone-300/70 bg-[#F2ECE1]/60 backdrop-blur-xs text-stone-700 py-12 px-4 sm:px-6 transition-colors">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
        {/* Brand Narrative & Mission */}
        <div className="space-y-3.5 max-w-md">
          <div className="flex items-center gap-2.5 font-bold text-xl text-stone-900 select-none">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-primary text-primary-foreground font-extrabold text-sm shadow-2xs">
              B
            </span>
            <span className="tracking-tight text-foreground font-extrabold">Bantutip</span>
          </div>
          <p className="text-sm text-stone-600 leading-relaxed max-w-sm">
            Menghubungkan dukungan sosial melalui BantuCharity dan apresiasi kreator melalui BantuStreamer dalam satu ekosistem yang ramah, hangat, dan transparan.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-stone-200/80 border border-stone-300/60 text-xs font-medium text-stone-700">
            <span>Fase MVP 2: Pratinjau Antarmuka & Overlay OBS</span>
          </div>
        </div>

        {/* Structured Navigation Groups */}
        <div className="flex flex-col sm:flex-row gap-8 sm:gap-14 text-sm">
          <div className="space-y-2.5">
            <p className="font-semibold text-stone-900 tracking-tight">Navigasi Program</p>
            <ul className="space-y-2 text-stone-600">
              <li>
                <Link
                  href="/charity"
                  className="hover:text-charity transition-colors min-h-[32px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charity rounded-md"
                >
                  BantuCharity (Aksi Sosial)
                </Link>
              </li>
              <li>
                <Link
                  href="/streamer"
                  className="hover:text-streamer transition-colors min-h-[32px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-streamer rounded-md"
                >
                  BantuStreamer (Kreator)
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-stone-900 tracking-tight">Alat Siaran</p>
            <ul className="space-y-2 text-stone-600">
              <li>
                <Link
                  href="/overlay/demo/customize"
                  className="hover:text-primary transition-colors min-h-[32px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                >
                  Studio Kustomisasi OBS
                </Link>
              </li>
              <li>
                <Link
                  href="/overlay-preview"
                  className="hover:text-primary transition-colors min-h-[32px] flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                >
                  Pratinjau Pengujian
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Sub-footer Disclaimer & Legal */}
      <div className="max-w-6xl mx-auto mt-10 pt-6 border-t border-stone-300/60 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-stone-500">
        <p>© 2026 Bantutip. Seluruh hak cipta dilindungi.</p>
        <p className="text-stone-500">
          Pengujian notifikasi berjalan lokal tanpa transaksi finansial nyata.
        </p>
      </div>
    </footer>
  );
}
