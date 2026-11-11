import type { Transition } from 'framer-motion';

/**
 * Spring configuration definition adhering to Framer Motion v14 physics parameters.
 */
export interface SpringPresetConfig {
  readonly type: 'spring';
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
}

/**
 * Centralized spring physics tokens inspired by warm, organic, and tactile micro-physics.
 * Server Component safe: pure objects with zero DOM or React hook dependencies.
 */
export const springs = {
  /**
   * Snappy spring for rapid, tactile interactive feedback.
   * Physics: High stiffness (500), low mass (0.8), high damping (32) for fast settling (<150ms).
   * Intended use: Buttons, tabs, toggle switches, 3x3 anchor grid selector buttons.
   */
  snappy: {
    type: 'spring',
    stiffness: 500,
    damping: 32,
    mass: 0.8,
  },

  /**
   * Bouncy spring with expressive overshoot (~12%) and physical bounce dynamics.
   * Physics: Moderate stiffness (380), light mass (0.7), lower damping (22) for joyful recoil.
   * Intended use: Stream donation alert popups, completion badges, celebratory chimes, milestone banners.
   */
  bouncy: {
    type: 'spring',
    stiffness: 380,
    damping: 22,
    mass: 0.7,
  },

  /**
   * Gentle spring for smooth, organic reveals without visual shock or harsh edges.
   * Physics: Moderate stiffness (280), unit mass (1.0), balanced damping (28) for calm motion.
   * Intended use: Content cards, mobile drawer reveals, modal reveals, accordion expansions.
   */
  gentle: {
    type: 'spring',
    stiffness: 280,
    damping: 28,
    mass: 1,
  },

  /**
   * Fluid meter spring with heavy, viscous damping for liquid-like progress bar fills.
   * Physics: Low stiffness (70), unit mass (1.0), tuned damping (18) for smooth continuous fill over 600-800ms.
   * Intended use: GoalMeter donation progress bar, showcase meter preview, campaign progress indicators.
   */
  meter: {
    type: 'spring',
    stiffness: 70,
    damping: 18,
    mass: 1,
  },
} as const satisfies Record<string, SpringPresetConfig & Transition>;

/**
 * Valid spring preset names.
 */
export type SpringPreset = keyof typeof springs;

/**
 * Standard tactile micro-interaction gestures for buttons and interactive cards.
 */
export const gestures = {
  buttonTap: { scale: 0.97 },
  buttonHover: { scale: 1.02, y: -1 },
  cardHover: { y: -4 },
} as const;

/**
 * Instant linear transition used when prefers-reduced-motion is active.
 */
export const reducedMotionTransition: Transition = {
  duration: 0.15,
  ease: 'linear',
};

