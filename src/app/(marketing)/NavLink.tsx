'use client';

import { useLinkStatus } from 'next/link';
import Link from '@/components/ui/RouteLink';
import { usePathname } from 'next/navigation';
import type { ComponentProps } from 'react';

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="ck-pending" role="status" aria-label="Membuka halaman" />
  ) : null;
}

export default function NavLink({
  children,
  ...props
}: ComponentProps<typeof Link>) {
  const path = usePathname();
  return (
    <Link {...props} aria-current={path === props.href ? 'page' : undefined}>
      {children}
      <Pending />
    </Link>
  );
}
