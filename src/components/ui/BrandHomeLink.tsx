import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from './RouteLink';
import { cn } from '@/lib/utils/cn';

export function BrandHomeLink({ className, compact = false, children }: {
  className?: string;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <Link href="/" aria-label="Cengkring · Beranda" className={cn('inline-flex min-h-11 items-center', className)}>
      <Image
        unoptimized
        src={compact ? '/ck/simbol.svg' : '/ck/cengkring.svg'}
        alt=""
        width={compact ? 32 : 176}
        height={compact ? 32 : 48}
        className="block h-auto shrink-0"
        loading="eager"
      />
      {children}
    </Link>
  );
}
