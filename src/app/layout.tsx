import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import 'lenis/dist/lenis.css';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Bantutip: Platform Donasi & Dukungan Bermakna',
  description:
    'Satu ekosistem terpadu untuk kebaikan bersama. Dukung aksi sosial lewat BantuCharity dan apresiasi kreator favorit lewat BantuStreamer.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#14786C',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`scroll-smooth ${plusJakartaSans.variable}`}>
      <body className="min-h-screen font-sans bg-background text-foreground antialiased selection:bg-primary-subtle selection:text-primary">
        {children}
      </body>
    </html>
  );
}
