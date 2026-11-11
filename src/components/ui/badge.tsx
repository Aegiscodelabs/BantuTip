import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'charity' | 'streamer' | 'warning';
export type BadgeSize = 'sm' | 'md';

export interface BadgeVariantsProps {
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
}

export const badgeBaseStyles =
  'inline-flex items-center gap-1.5 border font-medium tracking-normal select-none';

export const badgeVariantsMap: Record<BadgeVariant, string> = {
  default:
    'bg-primary-subtle text-primary border-primary/25',
  secondary:
    'bg-secondary text-secondary-foreground border-stone-300/70',
  outline:
    'border-border text-foreground bg-card/60 backdrop-blur-xs',
  charity:
    'bg-charity-subtle text-charity border-charity-border',
  streamer:
    'bg-streamer-subtle text-streamer border-streamer-border',
  warning:
    'bg-amber-subtle text-amber-900 border-amber-border',
};

export const badgeSizesMap: Record<BadgeSize, string> = {
  sm: 'rounded-md px-2 py-0.5 text-[11px]',
  md: 'rounded-lg px-2.5 py-1 text-xs',
};

export function badgeVariants({
  variant = 'default',
  size = 'md',
  className,
}: BadgeVariantsProps = {}): string {
  return cn(badgeBaseStyles, badgeVariantsMap[variant], badgeSizesMap[size], className);
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
}

export function Badge({
  className,
  variant = 'default',
  size = 'md',
  ...props
}: BadgeProps) {
  return (
    <span
      className={badgeVariants({ variant, size, className })}
      {...props}
    />
  );
}
