import { Navbar } from '@/components/marketing/navbar';
import { Footer } from '@/components/marketing/footer';
import { SmoothScrollProvider } from '@/components/marketing/SmoothScrollProvider';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SmoothScrollProvider>
      <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
        <Navbar />
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}

