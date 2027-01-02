/**
 * Shared motion timings — short, purposeful, reduced-motion friendly.
 * Prefer transform + opacity. Never block the user on animation.
 */

export const motion = {
  screenTransition: 220,
  cardPress: 120,
  buttonPress: 110,
  heroEntrance: 520,
  serviceCardEntrance: 280,
  serviceCardStagger: 50,
  bookingStep: 200,
  success: 520,
  /** List entrance and per-item stagger (aliases of the service-card timings). */
  listEntrance: 280,
  listStagger: 50,
  /** The only animation allowed when Reduce Motion is on: a short fade. */
  reducedMotionFade: 150,
  /** How long a toast stays on screen before it dismisses itself. */
  toastVisible: 4000,
  pressScale: 0.97,
  buttonPressScale: 0.96,
} as const;

export type MotionKey = keyof typeof motion;
