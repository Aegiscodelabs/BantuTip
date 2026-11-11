'use client';

import * as React from 'react';
import { motion, type HTMLMotionProps, type Transition, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils/cn';
import { springs, reducedMotionTransition } from '@/lib/motion/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'charity' | 'streamer';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonVariantsProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export const buttonBaseStyles =
  'inline-flex items-center justify-center font-medium transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none cursor-pointer';

export const buttonVariantsMap: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover shadow-xs focus-visible:ring-primary',
  secondary:
    'bg-secondary text-secondary-foreground hover:bg-stone-200/80 active:bg-stone-300/80 border border-border shadow-xs focus-visible:ring-stone-400',
  outline:
    'border border-border bg-card/60 backdrop-blur-xs hover:bg-secondary/70 hover:border-stone-300 text-foreground active:bg-secondary shadow-xs focus-visible:ring-ring',
  ghost:
    'bg-transparent hover:bg-secondary/60 active:bg-secondary text-foreground focus-visible:ring-ring',
  charity:
    'bg-charity text-charity-foreground hover:bg-charity-hover active:bg-charity-hover shadow-xs focus-visible:ring-charity',
  streamer:
    'bg-streamer text-streamer-foreground hover:bg-streamer-hover active:bg-streamer-hover shadow-xs focus-visible:ring-streamer',
};

export const buttonSizesMap: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs rounded-lg',
  md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-xl',
  lg: 'min-h-[48px] px-7 py-3 text-base rounded-xl font-semibold',
};

export function buttonVariants({
  variant = 'primary',
  size = 'md',
  className,
}: ButtonVariantsProps = {}): string {
  return cn(buttonBaseStyles, buttonVariantsMap[variant], buttonSizesMap[size], className);
}

export interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      children,
      disabled,
      type = 'button',
      whileHover,
      whileTap,
      transition,
      ...props
    },
    ref
  ) => {
    const shouldReduceMotion = useReducedMotion();
    const isInteractive = !disabled && !props['aria-disabled'];

    // Tactile spring micro-physics: scale 1.02 and 1px upward lift on hover, scale 0.97 compression on tap.
    // Degrades gracefully to no translation or scaling under prefers-reduced-motion: reduce.
    const defaultWhileHover =
      isInteractive && !shouldReduceMotion ? { scale: 1.02, y: -1 } : undefined;

    const defaultWhileTap =
      isInteractive && !shouldReduceMotion ? { scale: 0.97, y: 0 } : undefined;

    const defaultTransition: Transition = shouldReduceMotion
      ? reducedMotionTransition
      : springs.snappy;

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={disabled}
        aria-disabled={disabled}
        whileHover={whileHover !== undefined ? whileHover : defaultWhileHover}
        whileTap={whileTap !== undefined ? whileTap : defaultWhileTap}
        transition={transition ?? defaultTransition}
        className={buttonVariants({ variant, size, className })}
        {...props}
      >
        {children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
