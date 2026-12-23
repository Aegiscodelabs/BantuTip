'use client';

import * as React from 'react';
import { ReactLenis } from 'lenis/react';
import { useMotionSafe } from '@/lib/motion';

interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

/**
 * Lenis smooth scrolling provider scoped strictly to public marketing layouts.
 * Automatically respects user reduced-motion preferences.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const { shouldReduce } = useMotionSafe();
  if (shouldReduce) return <>{children}</>;

  return (
    <ReactLenis
      root
      options={{
        lerp: 0.18,
        smoothWheel: true,
        autoRaf: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}

