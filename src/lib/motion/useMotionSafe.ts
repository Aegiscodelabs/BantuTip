'use client';

import { useReducedMotion } from 'framer-motion';
import type { MotionProps, Transition } from 'framer-motion';
import { reducedMotionTransition } from './tokens';

/**
 * Clean extract of Framer Motion's target and transition object type,
 * strictly excluding string variant labels and boolean values.
 */
export type MotionTarget = Exclude<
  NonNullable<MotionProps['initial']>,
  string | string[] | boolean
>;

/**
 * Typed entrance and exit definition for motion components.
 */
export interface MotionEntranceDefinition {
  initial: MotionTarget;
  animate: MotionTarget;
  exit: MotionTarget;
}

/**
 * Return interface for the useMotionSafe hook.
 */
export interface UseMotionSafeReturn {
  /**
   * Whether the user prefers reduced motion (based on OS/browser preference).
   * Guaranteed boolean (never null) to avoid SSR hydration mismatches.
   */
  shouldReduce: boolean;

  /**
   * Returns a 0.15s linear transition if reduced motion is preferred,
   * otherwise returns the requested spring transition physics.
   */
  getTransition: (springTransition: Transition) => Transition;

  /**
   * Returns a pure opacity crossfade if reduced motion is preferred,
   * otherwise returns an expressive y-translation + scale spring entrance.
   *
   * @param fromY Initial y-axis displacement in pixels (default: 16)
   * @param fromScale Initial scale factor (default: 0.95)
   */
  getEntrance: (fromY?: number, fromScale?: number) => MotionEntranceDefinition;
}

/**
 * React hook providing accessible, motion-hygiene-compliant animation configurations.
 * Conforms to Antislop R-19, R-39, and WCAG 2.2 prefers-reduced-motion guidelines.
 */
export function useMotionSafe(): UseMotionSafeReturn {
  const reducedPreference = useReducedMotion();
  const shouldReduce = Boolean(reducedPreference);

  const getTransition = (springTransition: Transition): Transition => {
    if (shouldReduce) {
      return reducedMotionTransition;
    }
    return springTransition;
  };

  const getEntrance = (
    fromY: number = 16,
    fromScale: number = 0.95
  ): MotionEntranceDefinition => {
    if (shouldReduce) {
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
      };
    }
    return {
      initial: { opacity: 0, y: fromY, scale: fromScale },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: -Math.round(fromY / 2), scale: fromScale },
    };
  };

  return {
    shouldReduce,
    getTransition,
    getEntrance,
  };
}

