import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export type CardVariant = 'default' | 'warm' | 'charity' | 'streamer' | 'studio' | 'interactive';

export interface CardVariantsProps {
  variant?: CardVariant;
  className?: string;
}

export const cardBaseStyles = 'rounded-2xl transition-all';

export const cardVariantsMap: Record<CardVariant, string> = {
  default:
    'border border-border/80 bg-card text-card-foreground shadow-[0_1px_3px_rgba(28,25,23,0.04),0_6px_16px_rgba(28,25,23,0.03)]',
  warm:
    'border border-border/60 bg-secondary/60 text-secondary-foreground shadow-xs',
  charity:
    'border border-charity-border/80 bg-[#FFF9F7] text-foreground shadow-xs',
  streamer:
    'border border-streamer-border/80 bg-[#FAF9FE] text-foreground shadow-xs',
  studio:
    'border border-studio-border bg-studio-surface text-studio-text shadow-sm',
  interactive:
    'border border-border/80 bg-card text-card-foreground shadow-xs hover:border-stone-300 hover:shadow-md cursor-pointer',
};

export function cardVariants({
  variant = 'default',
  className,
}: CardVariantsProps = {}): string {
  return cn(cardBaseStyles, cardVariantsMap[variant], className);
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: React.ElementType;
  variant?: CardVariant;
}

export function Card({
  className,
  variant = 'default',
  as: Component = 'div',
  ...props
}: CardProps) {
  return (
    <Component
      className={cardVariants({ variant, className })}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-xl font-semibold leading-tight tracking-tight text-foreground', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm text-muted-foreground leading-relaxed', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-6 pt-0', className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center p-6 pt-0', className)} {...props} />;
}
