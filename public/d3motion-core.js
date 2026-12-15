/**
 * d3motion-core.js - Zero-dependency Spring Physics, Deterministic Motion & d3Motion Export Kit
 * Compatible with interactive web UIs and deterministic 60/120 FPS export on https://d3motion.pro/web
 */

// ---------------------------------------------------------------------------
// 1. Math & Deterministic Easing (Pure functions of p in [0, 1])
// ---------------------------------------------------------------------------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, p) => a + (b - a) * p
export const seg = (t, a, b) => clamp((t - a) / (b - a))
export const md = (k, n) => ((k % n) + n) % n

// From-rest damped spring (zeta ~0.55, ~12% overshoot, normalized to 1 at p=1)
const sprRaw = (p) => 1 - Math.exp(-6.5 * p) * (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p))
export const spring = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sprRaw(p) / sprRaw(1))

// Critically damped (zero overshoot, zero initial velocity - ideal for crossfades & color mixes)
export const soft = (p) => {
  const f = (q) => 1 - Math.exp(-7 * q) * (1 + 7 * q)
  return p <= 0 ? 0 : p >= 1 ? 1 : f(p) / f(1)
}

// Ease-out expo (use for small opacity reveals, never large color fills)
export const expo = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : (1 - Math.pow(2, -10 * p)) / (1 - Math.pow(2, -10)))

// Quintic in-out (camera pans, long travel)
export const io = (p) => {
  p = clamp(p)
  return p < 0.5 ? 16 * p ** 5 : 1 - Math.pow(-2 * p + 2, 5) / 2
}

// ---------------------------------------------------------------------------
// 2. Interactive Spring Solver (Pointer-driven UI)
// ---------------------------------------------------------------------------
export const SPRING_PRESETS = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  lead: { stiffness: 620, damping: 36 },
  trail: { stiffness: 190, damping: 19 },
  pop: { stiffness: 520, damping: 16 },
  fade: { stiffness: 420, damping: 32 },
}

export function createSpring(initial = 0, preset = 'settle') {
  const cfg = { ...(typeof preset === 'string' ? SPRING_PRESETS[preset] || SPRING_PRESETS.settle : preset) }
  let x = initial
  let v = 0
  let target = initial

  return {
    get value() {
      return x
    },
    get velocity() {
      return v
    },
    setTarget(next, overridePreset) {
      target = next
      if (overridePreset) {
        const c = typeof overridePreset === 'string' ? SPRING_PRESETS[overridePreset] : overridePreset
        if (c) {
          cfg.stiffness = c.stiffness
          cfg.damping = c.damping
        }
      }
    },
    snap(next) {
      x = next
      target = next
      v = 0
    },
    step(dt = 1 / 60) {
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)))
      const h = dt / steps
      for (let i = 0; i < steps; i++) {
        const force = -cfg.stiffness * (x - target) - cfg.damping * v
        v += force * h
        x += v * h
      }
      return x
    },
    isSettled(eps = 0.001) {
      return Math.abs(x - target) < eps && Math.abs(v) < eps
    },
  }
}
