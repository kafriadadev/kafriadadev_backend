/** Motion timings are shared by CORE interactions and their CSS transitions. */
export const CORE_MOTION = {
  fast: 180,
  standard: 260,
  slow: 600,
  heroAutoAdvance: 5000,
  stagger: 40,
  spring: { stiffness: 260, damping: 26 },
  pressScale: 0.97,
} as const;

export const CORE_MOTION_STYLE = {
  "--core-motion-fast": `${CORE_MOTION.fast}ms`,
  "--core-motion-standard": `${CORE_MOTION.standard}ms`,
  "--core-motion-slow": `${CORE_MOTION.slow}ms`,
} as import("react").CSSProperties;
