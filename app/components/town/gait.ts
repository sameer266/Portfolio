// How people walk. The angles of thigh, knee and foot are averages of measured walks: 24 healthy adults, slow (0.86 m/s) and at
// their own pace (1.27 m/s), from the public data of Fukuchi, Fukuchi and Duarte (2018). The feet are planted from them: a foot
// on the ground does not move, but rolls from the heel over the ball. Hip height follows from the leg that carries the weight.
// The run, for the visitor's own figure, comes from the same authors' data of runners (2017), at 2.5 and 3.5 m/s.
import type { V3 } from "./kit"

/** degrees at every 20th of a round that starts when the heel lands; slow walk, then usual walk */
const M: Record<"thigh" | "knee" | "foot", [number[], number[]]> = {
  thigh: [[17.4, 15.6, 13.2, 8.6, 4.1, -0.1, -3.8, -6.8, -9.6, -12.3, -14.5, -16.0, -14.1, -6.8, 2.2, 9.8, 15.3, 18.4, 19.1, 18.1], [19.9, 19.2, 18.1, 13.4, 8.0, 2.6, -2.8, -7.3, -11.1, -14.6, -17.0, -17.9, -14.5, -6.3, 3.5, 11.8, 17.3, 20.5, 21.2, 20.1]],
  knee: [[2, 4.5, 8.4, 8.0, 7.0, 6.0, 5.5, 5.2, 5.1, 5.8, 8.3, 13.3, 24.4, 41.7, 55.8, 59.3, 52.5, 38.2, 19.9, 4.3], [2, 8.0, 15.3, 16.1, 13.8, 10.9, 8.0, 6.1, 5.4, 6.3, 10.0, 17.2, 31.2, 49.1, 61.3, 63.2, 55.8, 40.9, 21.4, 4.1]],
  foot: [[19.6, 7.6, 2.1, 1.0, 0.6, 0.2, -0.2, -0.9, -1.9, -3.8, -7.6, -15.4, -32.1, -53.8, -57.7, -45.8, -28.0, -9.9, 5.9, 17.4], [22.5, 9.4, 1.9, 0.7, 0.4, -0.1, -0.6, -1.5, -2.9, -5.7, -11.6, -23.6, -46.3, -64.9, -62.1, -48.8, -30.9, -11.6, 6.5, 20.0]],
}
/** hip, knee and ankle of runners, averaged over both legs; turned below into angles against the ground */
const HIP = [[32.9, 31.7, 31.7, 29.4, 23.5, 15.5, 7.1, 0.4, -2.9, -2.8, 0.1, 4.1, 10.0, 19.5, 30.1, 38.4, 42.9, 43.1, 39.7, 35.6], [38.0, 35.9, 36.0, 32.4, 23.7, 12.7, 1.9, -4.9, -6.5, -4.7, -1.5, 3.1, 11.6, 24.7, 38.0, 47.3, 51.8, 52.1, 48.4, 42.6]]
const KNEE = [[10.7, 20.7, 35.5, 42.6, 41.3, 34.5, 25.2, 17.3, 15.8, 23.7, 39.9, 58.7, 76.0, 88.4, 92.6, 86.9, 72.9, 52.4, 29.7, 13.1], [11.2, 21.6, 37.3, 43.8, 40.8, 32.1, 21.0, 13.9, 17.8, 32.6, 52.7, 73.4, 91.9, 104.0, 105.9, 97.1, 80.3, 57.9, 33.3, 14.7]]
const ANKLE = [[2.8, 2.1, 10.2, 18.2, 22.4, 20.6, 11.3, -2.6, -14.0, -18.6, -17.9, -15.5, -12.1, -6.9, -2.4, 0.6, 2.1, 2.8, 3.5, 3.7], [4.0, 1.4, 9.2, 18.7, 23.4, 19.3, 4.8, -13.0, -21.4, -20.2, -18.6, -17.4, -13.1, -7.7, -3.6, -0.8, 0.7, 2.5, 4.5, 5.1]]
/** the hip is measured against a pelvis that tips forward, by about this many degrees */
const TIP = 9, both = (f: (i: number, k: number) => number) => [0, 1].map((k) => HIP[k].map((_, i) => f(i, k))) as [number[], number[]]
const RUN: typeof M = { thigh: both((i, k) => HIP[k][i] - TIP), knee: KNEE as [number[], number[]], foot: both((i, k) => HIP[k][i] - KNEE[k][i] + ANKLE[k][i] - TIP + 2) }
/** speeds of the two measured walks, for legs of 0.79 m */
const SLOW = 0.81, USUAL = 1.19, /** part of a round that a foot spends on the ground */ STANCE = 0.62, /** the feet work a little behind the hips, so the body leads */ BACK = 0.06, /** how much the hip rises on the side of the foot that stands, in degrees */ LIST = 4, /** metres the body goes over that foot */ SWAY = 0.021
const RAD = Math.PI / 180, wave = (f: number) => Math.cos(2 * Math.PI * f), turn = (f: number) => ((f % 1) + 1) % 1, ramp = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** a smooth curve through the measured points, which close into a ring */
function read(q: number[], f: number) { const n = q.length, x = turn(f) * n, i = Math.floor(x) % n, t = x - Math.floor(x), a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], d = q[(i + 2) % n]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) }

/** one leg as the model has it. heel, ball and tip: points of the sole, seen from the ankle */
export type Limb = { hip: V3; kn: V3; an: V3; toe: V3; heel: V3; ball: V3; tip: V3 }
/** a walk of the moment: how much of the usual walk is in it, metres in one round, size of the movements */
type Walk = { u: number; stride: number; k: number; /** both feet leave the ground */ run?: boolean }
const stance = (w: Walk) => (w.run ? 0.4 - 0.035 * w.u : STANCE), back = (w: Walk) => (w.run ? 0.12 + 0.03 * w.u : BACK * w.k), sway = (w: Walk) => (w.run ? 0.008 : SWAY)
/** the weight goes from one foot to the other while both are down */
const LOAD = (g: number) => ramp(g, -0.05, 0.09) * (1 - ramp(g, 0.45, 0.59))
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const angle = (j: keyof typeof M, f: number, w: Walk, T = w.run ? RUN : M) => (read(T[j][0], f) + (read(T[j][1], f) - read(T[j][0], f)) * w.u) * (j === "knee" ? Math.min(1, w.k) : w.k) * RAD
class Leg {
  readonly thigh: number; readonly shin: number; readonly side: number; readonly hx: number; private h: [number, number]; private b: [number, number]; private t: [number, number]; /** direction from ankle to toes when the sole lies flat */ readonly level: number
  constructor(l: Limb, private track: number) {
    this.thigh = dist(l.hip, l.kn); this.shin = dist(l.kn, l.an); this.side = Math.sign(l.hip[0]); this.hx = l.hip[0]; const flat = -Math.atan2(l.tip[1] - l.heel[1], l.tip[2] - l.heel[2]); this.level = flat + Math.atan2(l.toe[1] - l.an[1], l.toe[2] - l.an[2])
    const lay = ([, y, z]: V3): [number, number] => [z * Math.cos(flat) - y * Math.sin(flat), z * Math.sin(flat) + y * Math.cos(flat)]; this.h = lay(l.heel); this.b = lay(l.ball); this.t = lay(l.tip)
  }
  /** where the ankle is when the sole is tipped by a: forward of its place when flat, and above the ground. The foot turns about the heel, then the ball, and leaves from the toes */
  private roll(a: number, f: number): [number, number] { const c = Math.cos(a), s = Math.sin(a), e = 0.7 * ramp(f, 0.46, 0.6) + 0.3 * ramp(f, 0.62, 0.7), q = a > 0 ? this.h : [this.b[0] + (this.t[0] - this.b[0]) * e, this.b[1] + (this.t[1] - this.b[1]) * e]; return [q[0] - (q[0] * c - q[1] * s), -(q[0] * s + q[1] * c)] }
  /** a foot on the ground: ankle in front of the hips, ankle above the ground, tip of the sole */
  private on(f: number, w: Walk): V3 { const a = angle("foot", f, w), S = stance(w), r = this.roll(a, (f * STANCE) / S); return [w.stride * (S / 2 - f) - back(w) + r[0], r[1], a] }
  /** how high the middle of the hips is over that foot, with the knee bent as measured */
  private carry(f: number, w: Walk) { const [z, y] = this.on(f, w), l2 = this.thigh ** 2 + this.shin ** 2 + 2 * this.thigh * this.shin * Math.cos(angle("knee", f, w)), x = this.track - sway(w) * wave(f - 0.31) - Math.abs(this.hx); return y + Math.sqrt(Math.max(0.01, l2 - z * z - x * x)) - this.rise(f, w) }
  /** the hip joint of this leg above the middle of the hips */
  private rise(f: number, w: Walk) { return Math.abs(this.hx) * LIST * w.k * RAD * wave(f - 0.16) }
  /** height of the hips over the round of this leg: both legs count by the weight they bear */
  high(f: number, w: Walk) { if (w.run) { /* lowest in the middle of a step, highest between two; how high on the whole, the bent leg says */ let m = 0; for (let i = 1; i < 6; i++) m += this.carry((stance(w) * i) / 6, w) / 5; return m + 0.012 + 0.034 * wave(2 * (f - 0.42)) }
    let h = 0, sum = 0; for (const g of [turn(f), turn(f + 0.5)]) { const load = g < STANCE ? LOAD(g) : 0; if (load > 0) { h += load * this.carry(g, w); sum += load } } return h / sum }
  /** the ankle as the measured angles have it, seen from the hip */
  private free(f: number, w: Walk): [number, number] { const a = angle("thigh", f, w), b = a - angle("knee", f, w); return [this.thigh * Math.sin(a) + this.shin * Math.sin(b), -this.thigh * Math.cos(a) - this.shin * Math.cos(b)] }
  foot(f: number, w: Walk, hip: number): V3 {
    const S = stance(w); if (f <= S) return this.on(f, w)
    // through the air as measured, moved a little so that it leaves and meets the ground where it must
    const a = this.on(S, w), b = this.on(1, w), p = this.free(f, w), p0 = this.free(S, w), p1 = this.free(1, w), t = ramp(f, S, 1), pitch = angle("foot", f, w); b[0] = w.stride * (S / 2) - back(w) + this.roll(b[2], 0)[0]; b[1] = this.roll(b[2], 0)[1]
    const z = p[0] + (a[0] - p0[0]) * (1 - t) + (b[0] - p1[0]) * t, y = p[1] + hip + this.rise(f, w) + (a[1] - p0[1] - this.high(S, w) - this.rise(S, w)) * (1 - t) + (b[1] - p1[1] - this.high(1, w) - this.rise(1, w)) * t, clear = 0.016 * Math.sin((Math.PI * (f - S)) / (1 - S))
    return [z, Math.max(y, this.roll(pitch, (f * STANCE) / S)[1] + clear), pitch]
  }
}

export class Gait {
  private legs: Leg[]; private size: number
  constructor(l: Limb[], /** how far the feet land from the middle */ private track: number) { this.legs = l.map((q) => new Leg(q, track)); this.size = (this.legs[0].thigh + this.legs[0].shin) / 0.79 }
  /** metres covered in one round at v metres a second: who walks slower takes shorter steps as well as fewer */
  stride(v: number) { return 1.13 * this.size * Math.pow(Math.max(0.15, v / Math.sqrt(this.size)), 0.53) }
  /** the same for running */
  leap(v: number) { return this.size * (0.62 + 0.52 * Math.max(1.6, v / Math.sqrt(this.size))) }
  /** Writes the whole body into a pose of 18 directions (see rig.ts). at: part of the round, 0 = the left heel lands; v: speed; lively: how far the arms swing, 1 = usual; stride: metres in one round, if the stairs decide it */
  step(out: Float32Array, at: number, v: number, lively: number, given?: number) {
    const s = v / Math.sqrt(this.size), u = Math.min(1, Math.max(0, (s - SLOW) / (USUAL - SLOW))), stride = given ?? this.stride(v), w: Walk = { u, stride, k: Math.min(1.06, Math.max(0.35, stride / this.size / (1.01 + 0.23 * u))) }, f = [turn(at), turn(at + 0.5)], c = (lag: number, n = 1) => Math.cos(2 * Math.PI * n * (at - lag)), put = (i: number, x: number, y: number, z: number) => { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z }
    // the hip of the leading leg goes forward (3 to 6 degrees), and drops on the side of the leg in the air; the shoulders turn the other way
    const yaw = (3.8 + 2 * u) * w.k * RAD * c(0.03), list = LIST * w.k * RAD * c(0.16), lead = -0.75 * yaw
    put(0, Math.cos(yaw), list, Math.sin(yaw)); put(1, -list, 1, 0.02); put(2, Math.cos(lead), -0.35 * list, Math.sin(lead)); put(3, 0.35 * list, 1, 0.045 + 0.008 * c(0.08, 2)); put(4, 0, -0.03, 1); put(5, 0, 1, 0.03)
    // each arm swings against the leg of its side, bends as it comes forward, and the hand follows a little late
    const swing = (9 + 8 * u) * w.k * lively, low = 3 * u; for (const [i, sg] of [[6, 1], [9, -1]] as const) { const a = (-swing * sg * c(0.03) + 1) * RAD, e = a + (13 + low + 0.55 * swing * (1 - sg * c(0.07))) * RAD, h = a + (17 + low + 0.6 * swing * (1 - sg * c(0.12))) * RAD; put(i, sg * 0.13, -Math.cos(a), Math.sin(a)); put(i + 1, -sg * 0.03, -Math.cos(e), Math.sin(e)); put(i + 2, -sg * 0.05, -Math.cos(h), Math.sin(h)) }
    return this.stand(out, f, w, SWAY * c(0.31) /* the weight goes over the foot that stands */, [Math.cos(yaw), list, Math.sin(yaw)])
  }
  /** the same for running: the body leans forward, the elbows are bent and drive the step */
  run(out: Float32Array, at: number, v: number) {
    const s = v / Math.sqrt(this.size), w: Walk = { u: Math.min(1, Math.max(0, s - 2.5)), stride: this.leap(v), k: 1, run: true }, f = [turn(at), turn(at + 0.5)], c = (lag: number, n = 1) => Math.cos(2 * Math.PI * n * (at - lag)), put = (i: number, x: number, y: number, z: number) => { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z }
    const yaw = 6 * RAD * c(0.03), list = LIST * RAD * c(0.12), lead = -1.3 * yaw; put(0, Math.cos(yaw), list, Math.sin(yaw)); put(1, -list, 1, 0.1); put(2, Math.cos(lead), -0.4 * list, Math.sin(lead)); put(3, 0.4 * list, 1, 0.17 + 0.012 * c(0.1, 2)); put(4, 0, -0.04, 1); put(5, 0, 1, 0.04)
    for (const [i, sg] of [[6, 1], [9, -1]] as const) { const a = (-7 - 30 * sg * c(0.03)) * RAD, e = a + (92 - 12 * sg * c(0.06)) * RAD, h = e + 6 * RAD; put(i, sg * 0.2, -Math.cos(a), Math.sin(a)); put(i + 1, -sg * 0.24, -Math.cos(e), Math.sin(e)); put(i + 2, -sg * 0.24, -Math.cos(h), Math.sin(h)) }
    return this.stand(out, f, w, 0.008 * c(0.2), [Math.cos(yaw), list, Math.sin(yaw)])
  }
  /** both legs, from the hips to the toes; returns how high the hips are */
  private stand(out: Float32Array, f: number[], w: Walk, sway: number, hips: V3) {
    const h = this.legs[0].high(f[0], w); out[54] = (sway * 0.82) / (this.size * 0.79); out[55] = 0; out[56] = 0
    this.legs.forEach((l, i) => {
      const [fz, fy, a] = l.foot(f[i], w, h); let x = l.side * this.track - sway - l.hx * hips[0], y = fy - h - l.hx * hips[1], z = fz - l.hx * hips[2]; const d0 = Math.hypot(x, y, z), d = Math.min(d0, (l.thigh + l.shin) * 0.9995); x /= d0; y /= d0; z /= d0
      const c = (l.thigh ** 2 + d * d - l.shin ** 2) / (2 * d), s = Math.sqrt(Math.max(0, l.thigh ** 2 - c * c)); let kx = l.side * 0.08, ky = 0, kz = 1; const q = kx * x + kz * z; kx -= q * x; ky -= q * y; kz -= q * z; const n = Math.hypot(kx, ky, kz), o = (12 + i * 3) * 3, T = [(x * c + (kx / n) * s) / l.thigh, (y * c + (ky / n) * s) / l.thigh, (z * c + (kz / n) * s) / l.thigh]
      out.set(T, o); out.set([(x * d - T[0] * l.thigh) / l.shin, (y * d - T[1] * l.thigh) / l.shin, (z * d - T[2] * l.thigh) / l.shin], o + 3); const e = a + l.level; out.set([0.1 * l.side, Math.sin(e), Math.cos(e)], o + 6)
    })
    return h
  }
}
