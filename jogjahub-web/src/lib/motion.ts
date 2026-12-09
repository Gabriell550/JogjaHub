// Spring physics adapted from Design Bookmark Motion Studies (shared/motion.js & tokens.css).

export interface SpringState {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

export interface SpringPreset {
  readonly stiffness: number;
  readonly damping: number;
}

export const SPRING_TOKENS = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  lead: { stiffness: 620, damping: 36 },
  trail: { stiffness: 190, damping: 19 },
  pop: { stiffness: 520, damping: 16 },
  fade: { stiffness: 420, damping: 32 },
  weightWaveLetter: { stiffness: 260, damping: 22 },
  weightWaveFocus: { stiffness: 150, damping: 22 },
} as const satisfies Record<string, SpringPreset>;

export const SPRING_SUBSTEPS = 4;
export const SPRING_MAX_DT = 1 / 30;

export function createSpring(initial: number, stiffness = 400, damping = 30): SpringState {
  return { x: initial, v: 0, t: initial, k: stiffness, c: damping };
}

export function tuneSpring(spring: SpringState, stiffness: number, damping: number, reduceMotion = false): void {
  spring.k = stiffness;
  spring.c = reduceMotion ? 2 * Math.sqrt(stiffness) : damping;
}

export function stepSpring(spring: SpringState, dt: number): void {
  const acceleration = -spring.k * (spring.x - spring.t) - spring.c * spring.v;
  spring.v += acceleration * dt;
  spring.x += spring.v * dt;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
