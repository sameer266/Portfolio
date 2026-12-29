// How legs walk. The foot comes first: it lands on the heel, lies flat, rolls over the toes and swings forward, and while it is
// on the ground it does not move. Hip height follows from the legs, and the knee from hip and foot. Angles follow published gait
// measurements (knee almost straight when the heel lands and under the body, about 60 degrees in the swing).
import type { V3 } from "./kit"

/** part of a round that a foot spends on the ground */
const STANCE = 0.62, /** the feet work a little behind the hips, so the body leads */ BACK = 0.075
/** how far the toes point up from flat, in degrees, over one round that starts when the heel lands */
const PITCH: [number, number][] = [[0, 17], [0.07, 4], [0.12, 0], [0.36, 0], [0.48, -10], [0.55, -25], [0.62, -46], [0.68, -55], [0.78, -32], [0.88, -2], [0.95, 14], [1, 17]]
const slope = PITCH.map(([x, y], i) => { const [xa, ya] = i ? PITCH[i - 1] : [-0.05, 14], [xb, yb] = PITCH[i + 1] ?? [1.07, 4], a = (y - ya) / (x - xa), b = (yb - y) / (xb - x); return a * b <= 0 ? 0 : (2 * a * b) / (a + b) })
const turn = (f: number) => ((f % 1) + 1) % 1
function pitch(f: number) { let i = 0; while (i < PITCH.length - 2 && f > PITCH[i + 1][0]) i++; const [x0, y0] = PITCH[i], [x1, y1] = PITCH[i + 1], h = x1 - x0, t = (f - x0) / h, u = 1 - t; return ((1 + 2 * t) * u * u * y0 + t * u * u * h * slope[i] + t * t * (3 - 2 * t) * y1 - t * t * u * h * slope[i + 1]) * (Math.PI / 180) }

/** one leg as the model has it. heel and toe: points of the sole, seen from the ankle */
export type Limb = { hip: V3; kn: V3; an: V3; toe: V3; heel: V3; tip: V3 }
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
class Leg {
  readonly thigh: number; readonly shin: number; readonly side: number; readonly hx: number; private flat: number; private h: [number, number]; private t: [number, number]; /** direction from ankle to toes when the sole lies flat */ readonly level: number
  constructor(l: Limb) {
    this.thigh = dist(l.hip, l.kn); this.shin = dist(l.kn, l.an); this.side = Math.sign(l.hip[0]); this.hx = l.hip[0]; this.flat = -Math.atan2(l.tip[1] - l.heel[1], l.tip[2] - l.heel[2]); this.level = this.flat + Math.atan2(l.toe[1] - l.an[1], l.toe[2] - l.an[2])
    const lay = ([, y, z]: V3): [number, number] => [z * Math.cos(this.flat) - y * Math.sin(this.flat), z * Math.sin(this.flat) + y * Math.cos(this.flat)]; this.h = lay(l.heel); this.t = lay(l.tip)
  }
  /** where the ankle is when the sole is tipped by a: forward of its place when flat, and above the ground */
  private roll(a: number): [number, number] { const c = Math.cos(a), s = Math.sin(a), q = a > 0 ? this.h : this.t; return [q[0] - (q[0] * c - q[1] * s), -(q[0] * s + q[1] * c)] }
  /** ankle in front of the hips, ankle above the ground, tip of the sole */
  foot(f: number, stride: number, k: number): [number, number, number] {
    const on = (g: number): [number, number, number] => { const a = pitch(g) * k, r = this.roll(a); return [stride * (STANCE / 2 - BACK - g) + r[0], r[1], a] }; if (f <= STANCE) return on(f)
    const D = 1 - STANCE, t = (f - STANCE) / D, u = 1 - t, a = on(STANCE), b = on(0), va = ((a[0] - on(STANCE - 0.01)[0]) / 0.01) * D, vb = -0.45 * stride * D, p = pitch(f) * k
    return [(1 + 2 * t) * u * u * a[0] + t * u * u * va + t * t * (3 - 2 * t) * b[0] - t * t * u * vb, this.roll(p)[1] + 0.022 * Math.sin(Math.PI * t) ** 2, p]
  }
  /** how high the hip can be with the foot there and the knee bent so many degrees */
  high([z, y]: [number, number, number], bend: number) { const l2 = this.thigh ** 2 + this.shin ** 2 + 2 * this.thigh * this.shin * Math.cos((bend * Math.PI) / 180); return y + Math.sqrt(Math.max(0.01, l2 - z * z)) }
}

export class Gait {
  private legs: Leg[]
  constructor(l: Limb[], /** how far the feet land from the middle */ private track: number) { this.legs = l.map((q) => new Leg(q)) }
  /** Writes thigh, shin and foot of both legs into a pose. at: part of the round, 0 = the left heel lands; stride: metres in one round; from: where the legs start in the pose */
  step(out: Float32Array, at: number, stride: number, sway: number, hips: V3, from: number) {
    const k = Math.min(1.1, Math.max(0.3, stride / 1.15)), f = [turn(at), turn(at + 0.5)], [L] = this.legs, low = L.high(L.foot(0, stride, k), 5), top = Math.min(L.high(L.foot(0.3, stride, k), 8), low + 0.045), feet = this.legs.map((l, i) => l.foot(f[i], stride, k))
    let h = low + (top - low) * (0.5 - 0.5 * Math.cos(4 * Math.PI * (at - 0.05))); feet.forEach((q, i) => { h = Math.min(h, this.legs[i].high(q, 3)) })
    this.legs.forEach((l, i) => {
      const [fz, fy, a] = feet[i]; let x = l.side * this.track - sway - l.hx * hips[0], y = fy - h - l.hx * hips[1], z = fz - l.hx * hips[2]; const d0 = Math.hypot(x, y, z), d = Math.min(d0, (l.thigh + l.shin) * 0.9995); x /= d0; y /= d0; z /= d0
      const c = (l.thigh ** 2 + d * d - l.shin ** 2) / (2 * d), s = Math.sqrt(Math.max(0, l.thigh ** 2 - c * c)); let kx = l.side * 0.08, ky = 0, kz = 1; const q = kx * x + kz * z; kx -= q * x; ky -= q * y; kz -= q * z; const n = Math.hypot(kx, ky, kz), o = from + i * 9, T = [(x * c + (kx / n) * s) / l.thigh, (y * c + (ky / n) * s) / l.thigh, (z * c + (kz / n) * s) / l.thigh]
      out.set(T, o); out.set([(x * d - T[0] * l.thigh) / l.shin, (y * d - T[1] * l.thigh) / l.shin, (z * d - T[2] * l.thigh) / l.shin], o + 3); const w = a + l.level, e = 0.1 * l.side; out.set([e, Math.sin(w), Math.cos(w)], o + 6)
    })
    return h
  }
}
