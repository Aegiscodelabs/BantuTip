import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import 'lenis/dist/lenis.css';
import './globals.css';
import './ck.css';
import './workspace.css';
import { RouteMotion } from '@/components/ui/RouteLink';
import './navigation.css';

const plusJakartaSans = localFont({
  src: '../../public/demo/plus-jakarta-sans.woff2',
  weight: '400 800',
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Cengkring: Platform Donasi & Dukungan Bermakna',
  icons: {
    icon: [
      { url: '/brand/cengkring-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/ck/simbol.svg', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: { url: '/brand/cengkring-180.png', sizes: '180x180' },
  },
  description:
    'Dukung kreator favorit dan ikut aksi sosial bersama Cengkring.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FFD05A',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body className="min-h-screen font-sans bg-background text-foreground antialiased selection:bg-primary-subtle selection:text-primary">
        <RouteMotion />
        {children}
      </body>
    </html>
  );
}
