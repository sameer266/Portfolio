// What stands and lies in the streets: goods in the open shops, things people keep in front of their houses, and the road itself
// with its gutters, covers, patches and weeds. It uses dice of its own, so nothing else in the town moves when it changes.
import * as THREE from "three"
import { Batch, dim, reseed, seedNow, Stamp, type Mat, type V3 } from "./kit"
import { clear, SLABS } from "./places"
import type { SignId } from "./content"
import { picture, PICTURES, sign, THANGKAS } from "./signs"

export type Trade = "cloth" | "thangka" | "mask" | "statue" | "wood" | "bowls" | "bead" | "clay" | "grain" | "basket" | "art"
/** the middle of a house front on the ground, facing (sin ry, cos ry). shop: the ground floor is the open hall that house() builds.
 *  wall: a blank wall that looks on to the street gets a shopfront of its own, w metres wide, on a step as high as the plinth. Without a trade one is chosen */
export type Front = { x: number; z: number; ry: number; w: number; d: number; shop: boolean; plinth: number; trade?: Trade; wall?: boolean; /** has an awning already */ covered?: boolean }

type Dice = (a?: number, b?: number) => number
const dice = (n: number): Dice => { let s = (Math.abs(Math.floor(n)) % 2147483646) + 1; const f: Dice = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) }; f(); f(); return f }
const pick = <T,>(r: Dice, a: readonly T[]): T => a[Math.floor(r() * a.length * 0.9999)]

/** the way from Durbar Square to Taumadhi, see WALK in scripts/town/plan.py */
const LANE: [number, number][] = [[-127, -57], [-119.5, -17], [-106, -18], [-105, -6.6], [-92, -5.7], [-78, -5.0], [-64, -4.9], [-50, -3.6], [-28, -1]]
const DYES: V3[] = [[0.3, 0.02, 0.035], [0.5, 0.11, 0.02], [0.62, 0.32, 0.05], [0.03, 0.07, 0.2], [0.02, 0.15, 0.15], [0.05, 0.13, 0.04], [0.24, 0.03, 0.13], [0.5, 0.42, 0.31], [0.11, 0.06, 0.04], [0.6, 0.55, 0.47], [0.13, 0.13, 0.16], [0.36, 0.13, 0.14]]
const GRAIN: V3[] = [[0.62, 0.56, 0.42], [0.5, 0.3, 0.09], [0.33, 0.04, 0.02], [0.55, 0.32, 0.03], [0.12, 0.07, 0.035], [0.22, 0.24, 0.1]]
const RED: V3 = [0.36, 0.022, 0.03], GILT: V3 = [0.5, 0.3, 0.06]
/** what the board over a shop says */
const NAMES: Record<Trade, SignId[]> = { cloth: ["pashmina", "dhaka", "haku"], thangka: ["thangka", "art"], mask: ["masks", "puppets"], statue: ["statues", "brass"], wood: ["wood"], bowls: ["bowls", "brass"], bead: ["beads", "silver"], clay: ["clay", "juju"], grain: ["spice", "tea"], basket: ["puppets", "open"], art: ["art", "paper"] }
const TRADES: Trade[] = ["cloth", "cloth", "cloth", "thangka", "thangka", "thangka", "mask", "mask", "mask", "statue", "statue", "statue", "wood", "wood", "bowls", "bowls", "bead", "bead", "art", "art", "clay", "grain", "basket"]
const CHEAP: Trade[] = ["cloth", "thangka", "art"], FIGURES = ["deity", "dark", "tara", "elephant", "stupa", "lamp", "bell"] as const, MASKS = ["maskBlue", "maskBlack", "maskRed", "maskOchre", "maskWhite", "maskWood"] as const
const JUTE: V3 = [0.36, 0.26, 0.15], CLAY: V3 = [0.4, 0.15, 0.07], ONE: V3 = [1, 1, 1]

/** the paving as square.ts lays it: flat pieces of 3 m whose corners follow a gentle wave */
const wave = (x: number, z: number) => 0.035 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6)
function road(x: number, z: number) { const S = 3, x0 = Math.floor((x + 231) / S) * S - 231, z0 = Math.floor((z + 141) / S) * S - 141, u = (x - x0) / S, v = (z - z0) / S, a = wave(x0, z0 + S), c = wave(x0 + S, z0); if (u + v >= 1) { const e = wave(x0 + S, z0 + S); return e + (1 - u) * (a - e) + (1 - v) * (c - e) } const d = wave(x0, z0); return d + u * (c - d) + v * (a - d) }
const onSlabs = (x: number, z: number) => x > SLABS.x0 - 0.6 && x < SLABS.x1 + 0.6 && z > SLABS.z0 - 0.6 && z < SLABS.z1 + 0.6

function tube(b: Batch, mat: Mat, a: V3, c: V3, r: number, seg = 6) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...c), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = p.add(q).multiplyScalar(0.5); b.geo(mat, g, m.x, m.y, m.z) }
/** many small blades that lean outwards from one root */
function blades(b: Batch, r: Dice, n: number, h: number, spread: number, c: V3) { for (let i = 0; i < n; i++) { const a = r(0, 6.28), L = h * r(0.45, 1), k = 0.007 + 0.006 * r(), o = r(0, spread * 0.3), ca = Math.cos(a), sa = Math.sin(a), g = r(0.65, 1.3); b.tint = [c[0] * g * r(0.8, 1.5), c[1] * g, c[2] * g]; b.quad("cloth", [ca * o - sa * k, 0, sa * o + ca * k], [ca * o + sa * k, 0, sa * o - ca * k], [ca * (o + spread * 0.5) + sa * k * 0.7, L * 0.7, sa * (o + spread * 0.5) - ca * k * 0.7], [ca * (o + spread), L, sa * (o + spread)], [0, 0, 1, 0, 1, 1, 0, 1], [0.55, 0.55, 1, 1.2]) } b.tint = [...ONE] }

const DIM = 0.55

/** everything that is there more than a few times. Small things of many colours are cut from one white cloth, dyed corner by corner */
function shapes(M: Record<Mat, THREE.Material>, fine: boolean) {
  const r = dice(4711), make = (f: (b: Batch) => void) => { const b = new Batch(); dim(b, DIM, () => f(b)); return Stamp.from(b, M) }, seg = fine ? 16 : 10, ball = new THREE.SphereGeometry(1, fine ? 8 : 6, fine ? 6 : 4), lump = new THREE.IcosahedronGeometry(1, 0), bead = fine ? new THREE.SphereGeometry(1, 6, 4) : new THREE.OctahedronGeometry(1, 0)
  const flowerpot = (b: Batch) => { b.tint = CLAY; b.lathe("cloth", [[0.001, 0.0], [0.095, 0], [0.135, 0.2], [0.155, 0.205], [0.158, 0.245], [0.135, 0.248], [0.125, 0.2]], seg); b.tint = [0.05, 0.03, 0.02]; b.lathe("cloth", [[0.126, 0.212], [0.001, 0.225]], seg) }
  // small figures of cast brass, the height of a hand
  const lotus = (b: Batch) => b.lathe("brass", [[0.001, 0], [0.058, 0], [0.063, 0.012], [0.043, 0.022], [0.06, 0.036], [0.001, 0.041]], fine ? 8 : 6), halo = (b: Batch, y: number, w: number, h: number) => { const n = fine ? 8 : 5, P = (i: number): V3 => { const a = Math.PI * (1.15 - (1.3 * i) / n); return [Math.cos(a) * w, y + Math.sin(a) * h + (i * 2 === n ? 0.016 : 0), -0.02] }; for (let i = 0; i < n; i += 2) b.quad("brass", [0, y, -0.016], P(Math.min(n, i + 2)), P(i + 1), P(i), [0, 0, 1, 0, 1, 1, 0, 1], 0.8); for (let i = 0; i < n; i += 2) b.quad("brass", [0, y, -0.022], P(i), P(i + 1), P(Math.min(n, i + 2)), [0, 0, 1, 0, 1, 1, 0, 1], 0.7) }
  const head = (b: Batch, y: number) => { b.geo("brass", bead, 0, y, 0.004, 0, [0.0165, 0.021, 0.018]); b.lathe("brass", [[0.02, y + 0.009], [0.021, y + 0.018], [0.013, y + 0.029], [0.002, y + 0.052]], fine ? 6 : 4) }
  const seated = (c: V3) => make((b) => { b.tint = c; lotus(b); b.geo("brass", bead, 0, 0.056, 0.012, 0, [0.057, 0.019, 0.044]); b.lathe("brass", [[0.031, 0.055], [0.023, 0.085], [0.034, 0.114], [0.011, 0.129]], fine ? 7 : 5); head(b, 0.146); for (const q of [-1, 1]) { b.geo("brass", lump, q * 0.041, 0.098, 0.002, 0, [0.0095, 0.03, 0.011], 0, q * 0.25); b.geo("brass", lump, q * 0.027, 0.075, 0.03, 0, [0.025, 0.0085, 0.01], 0, q * 0.2) } halo(b, 0.12, 0.05, 0.075) })
  /** a mask cut from one piece of wood: long narrow face, lids half closed. The facets are left by the chisel */
  const mask = (c: V3, line: V3) => make((b) => {
    const nu = fine ? 8 : 6, nv = fine ? 11 : 8, H = 0.13, g = (v: number, k: number) => Math.exp(-((v / k) ** 2)), hw = (y: number) => 0.01 + 0.072 * Math.sin(Math.PI * (0.03 + 0.83 * Math.min(1, Math.max(0, (y + H) / (2 * H))) ** 0.92)) ** 0.72
    const socket = (x: number, y: number) => g(Math.abs(x) - 0.03, 0.017) * g(y - 0.027, 0.014), surf = (x: number, y: number) => { const t = Math.min(1, Math.max(0, (y + H) / (2 * H))), n = y > 0.035 || y < -0.042 ? 0 : (0.035 - y) / 0.077; return 0.056 * Math.sqrt(Math.max(0, 1 - (x / hw(y)) ** 2)) * (0.62 + 0.38 * Math.sin(Math.PI * t)) + 0.032 * n * g(x, 0.008 + 0.008 * n) + 0.008 * g(Math.abs(x) - 0.036, 0.02) * g(y + 0.022, 0.03) - 0.009 * socket(x, y) + 0.007 * g(x, 0.024) * g(y + 0.069, 0.011) + 0.006 * g(y - 0.05, 0.011) }
    const at = (i: number, j: number): V3 => { const y = -H + (2 * H * j) / nv, x = hw(y) * Math.sin(((i / nu) * 2 - 1) * 1.53); return [x, y, surf(x, y)] }, sh = ([x, y]: V3) => 1 - 0.5 * socket(x, y) - 0.35 * g(x, 0.02) * g(y + 0.05, 0.008)
    b.tint = c; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; b.quad("cloth", q[0], q[1], q[2], q[3], [0, 0, 1, 0, 1, 1, 0, 1], q.map(sh)) }
    const m = fine ? 4 : 2, stroke = (x0: number, x1: number, y: (t: number) => number, h: number, col: V3, up = 0.0035) => { b.tint = col; for (let i = 0; i < m; i++) { const P = (t: number, e: number): V3 => { const x = x0 + (x1 - x0) * t, v = y(t); return [x, v + e * h * (0.35 + Math.sin(Math.PI * t) * 0.65), surf(x, v) + up] }, u = i / m, v = (i + 1) / m; b.quad("cloth", P(u, -1), P(v, -1), P(v, 1), P(u, 1), [0, 0, 1, 0, 1, 1, 0, 1]) } }, arch = (t: number) => Math.sin(Math.PI * t)
    for (const q of [-1, 1]) { const [x0, x1] = q < 0 ? [-0.047, -0.014] : [0.014, 0.047], [z0, z1] = q < 0 ? [-0.058, -0.009] : [0.009, 0.058]; stroke(x0, x1, (t) => 0.0255 + 0.002 * arch(t), 0.0034, [0.42, 0.36, 0.26]); stroke(q * 0.03 - 0.005, q * 0.03 + 0.005, () => 0.027, 0.0036, [0.012, 0.01, 0.01], 0.0045); stroke(x0, x1, (t) => 0.0305 + 0.004 * arch(t), 0.0022, [0.012, 0.01, 0.01], 0.005); stroke(z0, z1, (t) => 0.05 + 0.011 * arch(q < 0 ? 1 - t * 0.9 : t * 0.9), 0.0024, line, 0.0035); b.tint = c; b.geo("cloth", lump, q * (hw(0.0) + 0.001), -0.004, 0.006, 0, [0.006, 0.036, 0.008]) }
    stroke(-0.0045, 0.0045, () => 0.071, 0.011, GILT); stroke(-0.024, 0.024, (t) => -0.07 + 0.003 * arch(t), 0.0055, [0.2, 0.03, 0.02]); stroke(-0.026, 0.026, (t) => -0.0695 + 0.002 * arch(t), 0.0011, [0.02, 0.01, 0.01], 0.005); const W = hw(0.1) * 0.97; stroke(-W, W, () => 0.099, 0.013, GILT, 0.006); stroke(-0.006, 0.006, () => 0.099, 0.008, [0.3, 0.03, 0.03], 0.009)
    for (let k = -2; k <= 2; k++) { const x = k * 0.024, z = surf(x, 0.1) + 0.002, y1 = 0.168 - 0.011 * Math.abs(k); b.tint = [GILT[0] * 0.9, GILT[1] * 0.9, GILT[2]]; b.quad("cloth", [x, 0.106, z + 0.003], [x + 0.0125, 0.128, z], [x, y1, z - 0.002], [x - 0.0125, 0.128, z], [0, 0, 1, 0, 1, 1, 0, 1], [0.7, 1, 1.1, 1]) } })
  /** strings of beads, hung over one nail */
  const beads = (cols: V3[]) => make((b) => { const n = fine ? 4 : 3, m = fine ? 7 : 5, one = new THREE.OctahedronGeometry(1, 0); for (let j = 0; j < n; j++) { const c = cols[j % cols.length], L = 0.24 + 0.04 * ((j * 3) % 5); for (const q of [-1, 1]) for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, k = r(0.85, 1.15); b.tint = [c[0] * k, c[1] * k, c[2] * k]; b.geo("cloth", one, q * (0.004 + 0.02 * Math.sin(t * 2.6)) + (j - (n - 1) / 2) * 0.02 * t, -L * t, 0.012 + 0.006 * j, 0, [0.0085, L / m / 1.7, 0.0085]) } } })
  return {
    deity: seated([1, 0.95, 0.9]), dark: seated([0.34, 0.29, 0.25]),
    tara: make((b) => { b.tint = [1.05, 0.95, 0.85]; lotus(b); b.lathe("brass", [[0.03, 0.038], [0.024, 0.08], [0.027, 0.125], [0.019, 0.15], [0.029, 0.182], [0.01, 0.2]], fine ? 7 : 5); head(b, 0.217); b.geo("brass", lump, -0.036, 0.158, 0.004, 0, [0.0085, 0.04, 0.009], 0, -0.12); b.geo("brass", lump, 0.041, 0.17, 0.008, 0, [0.009, 0.026, 0.009], 0, 0.5); b.geo("brass", lump, 0.043, 0.158, 0.026, 0, [0.008, 0.009, 0.026], -0.5); halo(b, 0.205, 0.036, 0.05) }),
    elephant: make((b) => { b.tint = [0.8, 0.72, 0.62]; b.geo("brass", bead, 0, 0.082, -0.012, 0, [0.036, 0.04, 0.062]); b.geo("brass", bead, 0, 0.108, 0.052, 0, [0.026, 0.03, 0.028]); for (const x of [-0.019, 0.019]) { for (const z of [-0.045, 0.024]) b.box("brass", x - 0.0115, x + 0.0115, 0, 0.066, z - 0.0115, z + 0.0115, "yY", [0.7, 1]); b.geo("brass", lump, x * 1.65, 0.106, 0.044, 0, [0.006, 0.027, 0.021]); tube(b, "brass", [x * 0.75, 0.092, 0.072], [x * 0.9, 0.086, 0.098], 0.003, 3) } tube(b, "brass", [0, 0.105, 0.076], [0, 0.056, 0.093], 0.0095, 5); tube(b, "brass", [0, 0.057, 0.092], [0, 0.03, 0.108], 0.0065, 5); b.tint = [1.1, 0.9, 0.7]; b.box("brass", -0.03, 0.03, 0.115, 0.125, -0.035, 0.012, "y") }),
    stupa: make((b) => { b.tint = [1, 0.9, 0.8]; b.box("brass", -0.05, 0.05, 0, 0.02, -0.05, 0.05, "y"); b.box("brass", -0.039, 0.039, 0.02, 0.034, -0.039, 0.039, "y"); b.lathe("brass", [[0.036, 0.034], [0.038, 0.05], [0.031, 0.074], [0.012, 0.086]], fine ? 10 : 6); b.box("brass", -0.013, 0.013, 0.084, 0.1, -0.013, 0.013, "y"); b.lathe("brass", [[0.016, 0.1], [0.012, 0.118], [0.005, 0.146], [0.011, 0.149], [0.001, 0.172]], fine ? 7 : 5) }),
    lamp: make((b) => b.lathe("brass", [[0.001, 0], [0.055, 0], [0.058, 0.01], [0.022, 0.028], [0.01, 0.05], [0.017, 0.072], [0.009, 0.092], [0.011, 0.17], [0.019, 0.18], [0.05, 0.196], [0.054, 0.21], [0.045, 0.204], [0.007, 0.2], [0.006, 0.24], [0.001, 0.262]], fine ? 9 : 6)),
    bell: make((b) => b.lathe("brass", [[0.04, 0], [0.035, 0.012], [0.027, 0.04], [0.021, 0.056], [0.006, 0.062], [0.007, 0.08], [0.013, 0.092], [0.006, 0.104], [0.001, 0.128]], fine ? 10 : 6)),
    maskBlue: mask([0.028, 0.065, 0.21], GILT), maskBlack: mask([0.034, 0.031, 0.032], [0.4, 0.27, 0.09]), maskRed: mask([0.25, 0.028, 0.018], [0.02, 0.012, 0.01]), maskOchre: mask([0.38, 0.2, 0.035], [0.03, 0.015, 0.01]), maskWhite: mask([0.46, 0.42, 0.33], [0.03, 0.02, 0.015]), maskWood: mask([0.15, 0.075, 0.035], [0.05, 0.025, 0.012]),
    coral: beads([[0.42, 0.05, 0.03], [0.5, 0.12, 0.03], [0.24, 0.02, 0.03]]), turquoise: beads([[0.03, 0.24, 0.26], [0.42, 0.38, 0.3], [0.03, 0.09, 0.28]]), seeds: beads([[0.16, 0.075, 0.03], [0.45, 0.27, 0.04], [0.06, 0.035, 0.025]]),
    /* the peacock window of Bhaktapur, cut small in one board */ plaque: make((b) => { const w = 0.17, h = 0.21, n = fine ? 12 : 7; b.tint = [1.5, 1.25, 1]; b.box("wood", -w, w, -h, h, 0, 0.018, "z"); for (const q of [-1, 1]) { b.jamb("vine", q * (w - 0.02) - 0.02, q * (w - 0.02) + 0.02, -h, h, 0.018, 0.034); b.frieze("rope", -w + 0.04, w - 0.04, q * (h - 0.018) - 0.018, q * (h - 0.018) + 0.018, 0.018, 0.034) }
      for (let i = 0; i < n; i++) { const a = -0.35 + (3.84 * i) / n, c = -0.35 + (3.84 * (i + 1)) / n, m = (a + c) / 2, P = (t: number, R: number, z: number): V3 => [Math.cos(t) * R, -0.03 + Math.sin(t) * R * 1.12, z]; b.quad("carve", P(m, 0.03, 0.03), P(a, 0.095, 0.022), P(m, 0.118, 0.032), P(c, 0.095, 0.022), [0.1, 0.53, 0.2, 0.53, 0.2, 0.7, 0.1, 0.7]) }
      b.geo("wood", lump, 0, -0.055, 0.03, 0, [0.024, 0.045, 0.016]); b.geo("wood", lump, 0, 0.0, 0.036, 0, [0.009, 0.03, 0.01]); b.geo("wood", lump, 0.004, 0.032, 0.04, 0, [0.013, 0.012, 0.012]); b.frieze("petals", -0.1, 0.1, -0.15, -0.115, 0.018, 0.03) }),
    clay: make((b) => { b.tint = CLAY; b.lathe("cloth", [[0.001, 0], [0.09, 0.005], [0.17, 0.07], [0.205, 0.16], [0.19, 0.25], [0.13, 0.31], [0.1, 0.335], [0.125, 0.365], [0.128, 0.38], [0.1, 0.375], [0.075, 0.32]], seg) }),
    cup: make((b) => { b.tint = [0.46, 0.18, 0.085]; b.lathe("cloth", [[0.001, 0], [0.03, 0], [0.052, 0.075], [0.056, 0.08], [0.048, 0.078], [0.026, 0.012], [0.001, 0.01]], fine ? 12 : 8) }),
    brass: make((b) => { b.lathe("brass", [[0.001, 0], [0.07, 0], [0.06, 0.02], [0.12, 0.07], [0.14, 0.13], [0.115, 0.19], [0.06, 0.225], [0.055, 0.25], [0.1, 0.285], [0.105, 0.295], [0.085, 0.292], [0.045, 0.25]], seg) }),
    bowl: make((b) => { b.lathe("brass", [[0.001, 0.012], [0.05, 0.012], [0.055, 0], [0.062, 0.014], [0.12, 0.05], [0.145, 0.1], [0.15, 0.105], [0.138, 0.1], [0.11, 0.055], [0.001, 0.026]], seg) }),
    basket: make((b) => { // split bamboo, over and under: every second piece lies a little deeper
      const n = fine ? 13 : 6, m = fine ? 26 : 12, R = (t: number) => 0.15 + 0.09 * Math.sin(t * 1.5), at = (i: number, t: number, o: number): V3 => { const a = (i / m) * Math.PI * 2; return [Math.sin(a) * (R(t) + o), t * 0.3, Math.cos(a) * (R(t) + o)] }
      for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const up = (i + j) % 2, k = (up ? 1.1 : 0.5) * r(0.85, 1.15), o = up ? 0.005 : -0.003; b.tint = [0.46 * k, 0.29 * k, 0.12 * k]; b.quad("cloth", at(i, j / n, o), at(i + 1, j / n, o), at(i + 1, (j + 1) / n, o), at(i, (j + 1) / n, o), [0, 0, 1, 0, 1, 1, 0, 1], [0.7, 1, 1, 0.8]) }
      b.tint = [0.3, 0.17, 0.07]; b.lathe("cloth", [[0.236, 0.294], [0.254, 0.306], [0.24, 0.322], [0.222, 0.31]], m); b.tint = [0.1, 0.062, 0.03]; b.lathe("cloth", [[0.224, 0.31], [0.14, 0.012], [0.001, 0.01]], fine ? 13 : 9) }),
    tulsi: make((b) => { flowerpot(b); b.tint = [0.09, 0.06, 0.03]; const tips: V3[] = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, o = 0.05 + 0.14 * r(), h = r(0.4, 0.68), e: V3 = [Math.cos(a) * o, h, Math.sin(a) * o]; tube(b, "cloth", [Math.cos(a) * 0.02, 0.2, Math.sin(a) * 0.02], e, 0.004, 4); tips.push(e) }
      for (const e of tips) for (let i = 0; i < (fine ? 15 : 7); i++) { const t = r(0.35, 1), a = r(0, 6.28), L = r(0.035, 0.06), g = r(0.6, 1.4), p: V3 = [e[0] * t, 0.2 + (e[1] - 0.2) * t, e[2] * t], c = Math.cos(a), s = Math.sin(a), k = L * 0.32; b.tint = [0.06 * g, 0.14 * g, 0.035 * g]; b.quad("cloth", p, [p[0] + c * L * 0.5 - s * k, p[1] + 0.016, p[2] + s * L * 0.5 + c * k], [p[0] + c * L, p[1] + 0.004, p[2] + s * L], [p[0] + c * L * 0.5 + s * k, p[1] + 0.016, p[2] + s * L * 0.5 - c * k], [0, 0, 1, 0, 1, 1, 0, 1], [0.7, 1, 1.15, 1]) } }),
    marigold: make((b) => { flowerpot(b); b.push(0, 0.2, 0); blades(b, r, fine ? 34 : 16, 0.26, 0.13, [0.06, 0.15, 0.03]); b.pop(); for (let i = 0; i < 13; i++) { const a = i * 2.4, o = 0.035 + 0.012 * i, k = r(0.024, 0.036), g = r(0.8, 1.15), y = 0.46 - o * 0.65 + r(-0.03, 0.03); b.tint = i % 4 ? [0.75 * g, 0.23 * g, 0.008] : [0.78 * g, 0.42 * g, 0.02]; b.geo("cloth", fine ? lump : bead, Math.cos(a) * o, y, Math.sin(a) * o, a, [k, k * 0.72, k]) } }),
    tuft: make((b) => blades(b, r, fine ? 13 : 7, 0.17, 0.09, [0.13, 0.17, 0.045])),
    moss: make((b) => { for (let i = 0; i < (fine ? 3 : 2); i++) { const g = r(0.7, 1.2); b.tint = [0.07 * g, 0.1 * g, 0.028 * g]; b.geo("cloth", lump, r(-0.09, 0.09), 0.002, r(-0.035, 0.035), r(0, 6), [r(0.03, 0.065), 0.013, r(0.02, 0.04)]) } }),
    brick: make((b) => { b.tint = [1.05, 0.72, 0.6]; b.box("dachi", -0.11, 0.11, 0, 0.055, -0.055, 0.055, "y", [0.8, 1]) }),
    corn: make((b) => { for (let i = 0; i < 15; i++) { const a = i * 2.4, y = -0.05 - i * 0.034, g = r(0.8, 1.15); b.tint = [0.68 * g, 0.38 * g, 0.045 * g]; b.geo("cloth", bead, Math.cos(a) * 0.036, y, 0.045 + Math.sin(a) * 0.028, 0, [0.021, 0.066, 0.021], r(-0.35, 0.35), r(-0.5, 0.5)); if (i % 3 === 0) { b.tint = [0.5, 0.42, 0.24]; b.geo("cloth", lump, Math.cos(a) * 0.03, y + 0.07, 0.045, a, [0.028, 0.034, 0.018]) } } b.tint = JUTE; tube(b, "cloth", [0, 0.03, 0.03], [0, -0.55, 0.03], 0.006, 4) }),
    garlic: make((b) => { for (let i = 0; i < 17; i++) { const a = i * 2.4, g = r(0.85, 1.1); b.tint = [0.62 * g, 0.55 * g, 0.47 * g]; b.geo("cloth", bead, Math.cos(a) * 0.034, -0.04 - i * 0.029, 0.045 + Math.sin(a) * 0.026, 0, [0.026, 0.024, 0.026]) } b.tint = [0.4, 0.34, 0.2]; tube(b, "cloth", [0, 0.04, 0.03], [0, -0.52, 0.03], 0.012, 5) }),
    logs: make((b) => { const W = 0.92; let row = 0; for (let y = 0.055; y < 0.74; row++) { const R = 0.052; for (let x = -W / 2 + (row % 2 ? 0.055 : 0); x < W / 2; x += R * 2.02) { if (row > 5 && r() < 0.45) continue; const k = R * r(0.82, 1.04), z = r(0.38, 0.45), n = fine ? 7 : 5, o = r(0, 1), g = r(0.75, 1.2), P = (i: number, q: number): V3 => { const a = o + (i / n) * 6.2832; return [x + Math.cos(a) * k, y + Math.sin(a) * k, q] }
      b.tint = [0.62 * g, 0.52 * g, 0.44 * g]; for (let i = 0; i < n; i++) b.quad("planks", P(i + 1, 0.03), P(i, 0.03), P(i, z), P(i + 1, z), [0, 0, 0.05, 0, 0.05, 0.3, 0, 0.3]); b.tint = [2.3 * g, 1.75 * g, 1.2 * g]; for (let i = 0; i < n; i += 2) b.quad("planks", [x, y, z], P(i, z), P(i + 1, z), P(Math.min(i + 2, n), z), [0, 0, 0.03, 0, 0.03, 0.03, 0, 0.03]) } y += R * 1.78 } }),
    bicycle: make((b) => { // the heavy roadster everybody's father rode
      const n = fine ? 26 : 16, blk: V3 = [0.018, 0.02, 0.02], iron: V3 = [0.2, 0.2, 0.2], R: V3 = [-0.53, 0.34, 0], F: V3 = [0.55, 0.34, 0], K: V3 = [-0.06, 0.29, 0], S: V3 = [-0.22, 0.8, 0], H: V3 = [0.36, 0.83, 0], h: V3 = [0.4, 0.68, 0]; for (const [x] of [R, F]) { b.tint = blk; b.geo("cloth", new THREE.TorusGeometry(0.325, 0.019, 5, n), x, 0.34, 0); b.tint = iron; b.geo("cloth", new THREE.TorusGeometry(0.303, 0.007, 4, n), x, 0.34, 0); for (let i = 0; i < (fine ? 16 : 8); i++) { const a = (i / (fine ? 16 : 8)) * 6.2832; b.quad("cloth", [x + Math.cos(a) * 0.02 - Math.sin(a) * 0.0018, 0.34 + Math.sin(a) * 0.02 + Math.cos(a) * 0.0018, 0], [x + Math.cos(a) * 0.02 + Math.sin(a) * 0.0018, 0.34 + Math.sin(a) * 0.02 - Math.cos(a) * 0.0018, 0], [x + Math.cos(a) * 0.3 + Math.sin(a) * 0.0018, 0.34 + Math.sin(a) * 0.3, 0], [x + Math.cos(a) * 0.3 - Math.sin(a) * 0.0018, 0.34 + Math.sin(a) * 0.3, 0], [0, 0, 1, 0, 1, 1, 0, 1]) } b.tint = blk; b.geo("cloth", new THREE.TorusGeometry(0.355, 0.014, 4, 12, 2.5), x, 0.34, 0, 0, [1, 1, 2.2]) }
      b.tint = [0.02, 0.045, 0.032]; for (const [p, q, k] of [[S, K, 0.015], [K, h, 0.016], [S, H, 0.015], [H, h, 0.018], [K, [R[0], R[1], 0.05], 0.01], [K, [R[0], R[1], -0.05], 0.01], [S, [R[0], R[1], 0.05], 0.008], [S, [R[0], R[1], -0.05], 0.008], [h, [F[0], F[1], 0.045], 0.011], [h, [F[0], F[1], -0.045], 0.011]] as [V3, V3, number][]) tube(b, "cloth", p, q, k)
      b.tint = iron; tube(b, "cloth", H, [0.34, 0.95, 0], 0.012); tube(b, "cloth", [0.34, 0.95, -0.2], [0.34, 0.95, 0.2], 0.011); for (const q of [-1, 1]) { tube(b, "cloth", [0.34, 0.95, q * 0.2], [0.2, 0.93, q * 0.23], 0.011); b.tint = blk; tube(b, "cloth", [0.22, 0.934, q * 0.227], [0.12, 0.92, q * 0.24], 0.017); b.tint = iron } tube(b, "cloth", S, [-0.25, 0.9, 0], 0.011); b.geo("cloth", new THREE.TorusGeometry(0.085, 0.006, 4, 16), K[0], K[1], 0.035); tube(b, "cloth", [K[0], K[1], 0.04], [K[0] + 0.1, K[1] - 0.13, 0.06], 0.008); tube(b, "cloth", [K[0], K[1], -0.04], [K[0] - 0.1, K[1] + 0.13, -0.06], 0.008)
      b.tint = [0.06, 0.028, 0.015]; b.geo("cloth", ball, -0.29, 0.925, 0, 0, [0.13, 0.034, 0.085]); b.geo("cloth", ball, -0.18, 0.925, 0, 0, [0.12, 0.028, 0.035]); b.tint = iron; for (const z of [-0.06, 0, 0.06]) tube(b, "cloth", [-0.8, 0.72, z], [-0.36, 0.72, z], 0.006, 4); for (const q of [-0.06, 0.06]) tube(b, "cloth", [-0.76, 0.72, q], [R[0], R[1], q * 0.8], 0.006, 4) }),
  }
}
type Shapes = ReturnType<typeof shapes>

// ---------- goods, all drawn in front of or on a wall at z = 0 ----------
/** a cloth over a rail: soft folds, a woven border and a fringe */
function hanging(b: Batch, r: Dice, x: number, y: number, z: number, w: number, h: number, c: V3, edge: V3, fine: boolean) {
  const n = fine ? Math.max(5, Math.round(w / 0.05)) : 4, o = r(0, 6), fold = Array.from({ length: n + 1 }, (_, i) => Math.sin(o + i * 1.9) * 0.016 + Math.sin(o * 2 + i * 0.8) * 0.01), row: [number, number, V3][] = [[0, 0.04, c], [0.04, 0.72, c], [0.72, 0.77, edge], [0.77, 0.8, c], [0.8, 0.94, edge], [0.94, 1, c]]
  for (const [t0, t1, k] of row) { b.tint = k; for (let i = 0; i < n; i++) { const p = (j: number, t: number): V3 => [x + (j / n - 0.5) * w * (1 - 0.06 * t), y - h * t, z + fold[j] * (0.25 + t)], s = (j: number) => 0.92 + (fold[j] - (fold[j + 1] ?? fold[j - 1])) * 9; b.quad("cloth", p(i, t1), p(i + 1, t1), p(i + 1, t0), p(i, t0), [0, 0, 1, 0, 1, 1, 0, 1], [s(i), s(i + 1), s(i + 1), s(i)]) } }
  if (fine) { b.tint = c; for (let i = 0; i < w / 0.03; i++) { const a = x - w * 0.47 + i * 0.03 * 0.94, j = Math.min(n, Math.max(0, Math.round(((a - x) / w + 0.5) * n))); b.quad("cloth", [a, y - h - 0.05, z + fold[j] * 1.25], [a + 0.008, y - h - 0.05, z + fold[j] * 1.25], [a + 0.012, y - h, z + fold[j] * 1.25], [a - 0.004, y - h, z + fold[j] * 1.25], [0, 0, 1, 0, 1, 1, 0, 1], 0.85) } } b.tint = [...ONE]
}
/** folded shawls, one on the other */
function folded(b: Batch, r: Dice, x: number, y: number, z: number, n: number) { for (let i = 0; i < n; i++) { const h = r(0.035, 0.055), w = r(0.27, 0.31) / 2, d = r(0.17, 0.2) / 2, o = r(-0.012, 0.012); b.tint = pick(r, DYES); b.box("cloth", x - w + o, x + w + o, y, y + h * 0.8, z - d, z + d, "yz", [0.72, 1.05]); b.box("cloth", x - w + o + 0.006, x + w + o - 0.006, y + h * 0.8, y + h, z - d, z + d - 0.008, "yYz", [0.4, 0.4]); y += h } b.tint = [...ONE] }
/** a painted scroll in its brocade, or behind a frame; art: a view of the town instead of a mandala */
function painting(b: Batch, r: Dice, x: number, y: number, z: number, w: number, h: number, frame: boolean, art = false) {
  const f = (c: V3, x0: number, x1: number, y0: number, y1: number, q: number) => { b.tint = c; b.quad("cloth", [x + x0, y + y0, z + q], [x + x1, y + y0, z + q], [x + x1, y + y1, z + q], [x + x0, y + y1, z + q], [0, 0, 1, 0, 1, 1, 0, 1], [0.92, 0.92, 1, 1]) }, W = w / 2, H = h / 2
  if (frame) { b.tint = [1.1, 0.9, 0.75]; b.box("wood", -W + x, W + x, y - H, y + H, z - 0.012, z + 0.004, "z"); for (const q of [-1, 1]) { b.box("wood", x + q * W - 0.018, x + q * W + 0.018, y - H, y + H, z, z + 0.024, "z"); b.box("wood", x - W, x + W, y + q * H - 0.018, y + q * H + 0.018, z, z + 0.022, "z") } } else { f(pick(r, [[0.03, 0.06, 0.2], [0.3, 0.03, 0.04], [0.45, 0.24, 0.04]] as V3[]), -W, W, -H, H, 0.004); b.tint = [0.3, 0.2, 0.1]; for (const q of [-1, 1]) tube(b, "cloth", [x - W - 0.03, y + q * H, z + 0.008], [x + W + 0.03, y + q * H, z + 0.008], 0.011, 5) }
  const n = art ? THANGKAS + Math.floor(r(0, PICTURES - THANGKAS - 0.001)) : Math.floor(r(0, THANGKAS - 0.001)); if (frame) picture(b, n, x, y, z + 0.007, w * 0.97, h * 0.97); else { const p = Math.min(w * 0.78, h * 0.55); f([0.4, 0.05, 0.03], -p * 0.54, p * 0.54, -p * 0.73, p * 0.73, 0.0062); f([0.5, 0.33, 0.08], -p * 0.52, p * 0.52, -p * 0.71, p * 0.71, 0.0074); picture(b, n, x, y, z + 0.0088, p, p * 1.375) } b.tint = [...ONE]
}
/** an open sack with its rim rolled down */
function sack(b: Batch, r: Dice, x: number, y: number, z: number, k: number, fine: boolean) { const n = fine ? 14 : 8, g = r(0.8, 1.15); b.push(x, y, z, r(0, 6), k); b.tint = [JUTE[0] * g, JUTE[1] * g, JUTE[2] * g]; b.lathe("cloth", [[0.001, 0], [0.15, 0.004], [0.19, 0.06], [0.195, 0.2], [0.18, 0.36], [0.205, 0.37], [0.212, 0.41], [0.19, 0.435], [0.165, 0.42]], n); b.tint = pick(r, GRAIN); b.lathe("cloth", [[0.172, 0.405], [0.12, 0.45], [0.05, 0.482], [0.001, 0.49]], n); b.pop(); b.tint = [...ONE] }
function stool(b: Batch, x: number, y: number, z: number, ry: number) { b.push(x, y, z, ry); b.tint = [1.2, 1, 0.85]; b.box("planks", -0.17, 0.17, 0.2, 0.235, -0.12, 0.12); for (const q of [-1, 1]) { b.box("planks", q * 0.135 - 0.015, q * 0.135 + 0.015, 0, 0.2, -0.1, 0.1, "yY", [0.7, 0.9]) } b.box("planks", -0.12, 0.12, 0.08, 0.12, -0.012, 0.012, "xX"); b.pop(); b.tint = [...ONE] }
/** a low stand of boards on trestles; returns the height of its top */
function stand(b: Batch, a: number, c: number, y: number, z0: number, z1: number, h: number, cover?: V3) { b.tint = [1.05, 0.95, 0.85]; b.box("planks", a, c, y + h - 0.035, y + h, z0, z1, ""); for (const x of [a + 0.06, c - 0.06]) for (const z of [z0 + 0.04, z1 - 0.04]) b.box("wood", x - 0.022, x + 0.022, y, y + h - 0.035, z - 0.022, z + 0.022, "yY"); if (cover) { b.tint = cover; b.box("cloth", a - 0.008, c + 0.008, y + h, y + h + 0.006, z0, z1 + 0.008, "yz"); const n = Math.max(3, Math.round((c - a) / 0.16)); for (let i = 0; i < n; i++) { const x0 = a + ((c - a) * i) / n, x1 = a + ((c - a) * (i + 1)) / n, s = i % 2 ? 0.8 : 1.05; b.quad("cloth", [x0, y + h - 0.19, z1 + 0.012 + (i % 2) * 0.014], [x1, y + h - 0.19, z1 + 0.026 - (i % 2) * 0.014], [x1, y + h + 0.004, z1 + 0.01], [x0, y + h + 0.004, z1 + 0.01], [0, 0, 1, 0, 1, 1, 0, 1], s) } } b.tint = [...ONE]; return y + h + (cover ? 0.007 : 0) }

/** a jacket or a long kurta on its hanger, seen from the front; y = the hook */
function garment(b: Batch, r: Dice, x: number, y: number, z: number, L: number, c: V3, edge: V3, fine: boolean) {
  const n = fine ? 6 : 3, o = r(0, 6), W = (t: number) => 0.17 - 0.025 * Math.sin(Math.min(1, t * 1.6) * Math.PI) + 0.045 * t * t, uv = [0, 0, 1, 0, 1, 1, 0, 1], fold = (i: number) => 0.012 * Math.sin(o + i * 2.1), P = (i: number, t: number): V3 => { const e = (i / n) * 2 - 1; return [x + e * W(t), y - 0.07 - L * t - 0.045 * Math.abs(e) * (1 - t), z + 0.018 * (1 - e * e) + fold(i) * t] }; tube(b, "wood", [x, y, z], [x, y - 0.07, z], 0.004, 4)
  b.tint = c; for (const [t0, t1] of [[0.45, 1], [0, 0.45]]) for (let i = 0; i < n; i++) { const k = 0.94 + (fold(i) - fold(i + 1)) * 12; b.quad("cloth", P(i, t1), P(i + 1, t1), P(i + 1, t0), P(i, t0), uv, [k * 0.88, k * 0.88, k, k]) }
  for (const q of [-1, 1]) { const a: V3 = [x + q * 0.165, y - 0.112, z], e: V3 = [x + q * 0.155, y - 0.235, z - 0.004], f: V3 = [x + q * 0.225, y - 0.45, z + 0.008], h: V3 = [x + q * 0.3, y - 0.43, z + 0.002]; if (q > 0) b.quad("cloth", e, f, h, a, uv, [0.7, 0.9, 1, 1]); else b.quad("cloth", f, e, a, h, uv, [0.9, 0.7, 1, 1]) }
  b.tint = edge; const g = z + 0.024; b.quad("cloth", [x - 0.03, y - 0.075, g], [x, y - 0.17, g + 0.002], [x, y - 0.14, g + 0.002], [x - 0.012, y - 0.073, g], uv); b.quad("cloth", [x, y - 0.17, g + 0.002], [x + 0.03, y - 0.075, g], [x + 0.012, y - 0.073, g], [x, y - 0.14, g + 0.002], uv); b.quad("cloth", [x - 0.008, y - 0.07 - L * 0.8, g + 0.004], [x + 0.008, y - 0.07 - L * 0.8, g + 0.004], [x + 0.006, y - 0.16, g + 0.002], [x - 0.006, y - 0.16, g + 0.002], uv); b.tint = [...ONE]
}
/** red cloth stretched on the wall, with a border */
function panel(b: Batch, a: number, c: number, y0: number, y1: number, z: number) { const f = (k: number, t: V3, o: number) => { b.tint = t; b.quad("cloth", [a + k, y0 + k, z + o], [c - k, y0 + k, z + o], [c - k, y1 - k, z + o], [a + k, y1 - k, z + o], [0, 0, 1, 0, 1, 1, 0, 1], [0.8, 0.8, 1, 1]) }; f(0, GILT, 0); f(0.012, RED, 0.002); b.tint = [...ONE] }
/** a staircase of boards under red cloth, crowded with goods. y = floor, z1 = its front; returns depth and height of every step */
function steps(b: Batch, a: number, c: number, y: number, z1: number, n: number, cloth: V3): [number, number][] {
  const D = 0.19, H = 0.21, h0 = 0.24, out: [number, number][] = []; for (let i = 0; i < n; i++) { const h = h0 + H * i, z = z1 - D * i; b.tint = cloth; const m = Math.max(3, Math.round((c - a) / 0.15)), low = y + (i ? h - H : 0), P = (k: number, up: boolean): V3 => [a + ((c - a) * k) / m, up ? y + h : low, z + (up ? 0 : 0.012 * Math.sin(k * 2.3 + i))]
    for (let k = 0; k < m; k++) b.quad("cloth", P(k, false), P(k + 1, false), P(k + 1, true), P(k, true), [0, 0, 1, 0, 1, 1, 0, 1], [k % 2 ? 0.55 : 0.72, k % 2 ? 0.72 : 0.55, 1, 1]); b.box("cloth", a, c, y + h - 0.002, y + h, z - D, z, "yzxXZ"); b.tint = [...ONE]; b.box("planks", a, c, low, y + h - 0.003, z - D, z - 0.02, "yYZz", [0.4, 0.7]); out.push([z - D / 2, y + h]) } return out
}
const some = (r: Dice, q: Shapes, b: Batch, x: number, y: number, z: number, k = 1) => q[pick(r, FIGURES)].at(b, x, y, z, r(-0.35, 0.35), r(0.85, 1.35) * k)

/** goods hung on a wall or a cloth from (a, y0) to (c, y1) */
function pinned(b: Batch, q: Shapes, r: Dice, t: Trade, a: number, c: number, y0: number, y1: number, z: number, fine: boolean) {
  const w = c - a, h = y1 - y0, grid = (dx: number, dy: number, f: (x: number, y: number) => void) => { const n = Math.max(1, Math.floor(w / dx)), m = Math.max(1, Math.floor(h / dy)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f(a + (w * (i + 0.5)) / n, y1 - (h * (j + 0.5)) / m) }
  if (t === "thangka" || t === "art") grid(fine ? 0.4 : 0.52, 0.55, (x, y) => painting(b, r, x, y, z, Math.min(w * 0.94, r(0.3, 0.37)), r(0.42, 0.51), t === "art", t === "art"))
  else if (t === "cloth") { const n = Math.max(1, Math.floor(w / 0.26)); for (let i = 0; i < n; i++) hanging(b, r, a + (w * (i + 0.5)) / n, y1, z + 0.02, Math.min(0.28, w), r(0.72, 0.96) * h, pick(r, DYES), pick(r, DYES), fine) }
  else if (t === "bead") grid(0.125, 0.44, (x, y) => q[pick(r, ["coral", "turquoise", "seeds"] as const)].at(b, x, y + 0.2, z, 0, r(0.9, 1.1)))
  else if (t === "wood") grid(0.37, 0.46, (x, y) => (r() < 0.6 ? q.plaque : q.maskWood).at(b, x, y, z, 0, r(0.9, 1)))
  else if (t === "bowls") grid(0.3, 0.32, (x, y) => q.bowl.at(b, x, y, z + 0.11 * 0.8, 0, r(0.7, 0.85), Math.PI / 2))
  else if (t === "grain") grid(0.17, 0.6, (x, y) => q[r() < 0.5 ? "garlic" : "corn"].at(b, x, y + 0.28, z - 0.01, 0, r(0.8, 1)))
  else if (t === "basket") grid(0.4, 0.42, (x, y) => q.basket.at(b, x, y, z, 0, [0.7, 0.4, 0.7], Math.PI / 2))
  else if (t === "clay") grid(0.24, 0.36, (x, y) => q[r() < 0.5 ? "maskOchre" : "maskRed"].at(b, x, y, z, 0, 0.8))
  else grid(0.205, 0.315, (x, y) => q[pick(r, MASKS)].at(b, x + r(-0.01, 0.01), y - 0.015, z, 0, r(0.82, 1), 0, r(-0.05, 0.05)))
}
/** a stand between a and c, its front at z1, with what the shop sells */
function stocked(b: Batch, q: Shapes, r: Dice, t: Trade, a: number, c: number, P: number, z1: number, n: number, fine: boolean) {
  const w = c - a, row = (gap: number, f: (x: number) => void) => { const m = Math.max(1, Math.floor((w - 0.06) / gap)); for (let i = 0; i < m; i++) f(a + 0.03 + ((w - 0.06) * (i + 0.5)) / m + r(-0.015, 0.015)) }
  if (t === "clay") { row(0.38, (x) => q.clay.at(b, x, P, z1 - 0.22, r(0, 6), r(0.85, 1))); row(0.3, (x) => q.clay.at(b, x, P + 0.33, z1 - 0.24, r(0, 6), r(0.5, 0.62))); return }
  if (t === "grain") { row(0.42, (x) => sack(b, r, x, P, z1 - 0.22, r(0.85, 1), fine)); return }
  if (t === "basket") { row(0.48, (x) => { for (let i = 0; i < 3; i++) q.basket.at(b, x, P + i * 0.11, z1 - 0.26, r(0, 6), 0.95 - i * 0.05) }); return }
  const S = steps(b, a, c, P, z1, n, r() < 0.8 ? RED : pick(r, DYES)); S.forEach(([z, y], i) => {
    if (t === "cloth") { row(0.34, (x) => folded(b, r, x, y, z, Math.floor(r(2, 5)))); return }
    if (t === "thangka" || t === "art") { row(fine ? 0.3 : 0.44, (x) => { b.push(x, y + 0.15, z - 0.01, r(-0.12, 0.12), 1, -0.22); painting(b, r, 0, 0, 0, 0.22, 0.29, true, t === "art"); b.pop() }); return }
    if (t === "bowls") { row(i ? 0.25 : 0.21, (x) => (r() < 0.75 ? q.bowl : r() < 0.6 ? q.brass : q.bell).at(b, x, y, z, r(0, 6), r(0.55, 0.72) + 0.12 * i)); return }
    if (t === "bead" && i < 2) { row(0.11, (x) => q[pick(r, ["coral", "turquoise", "seeds"] as const)].at(b, x, y + 0.008, z - 0.09, 0, 0.5, -Math.PI / 2 - 0.05)); return }
    if (t === "mask" && i === n - 1) { row(0.21, (x) => q[pick(r, MASKS)].at(b, x, y + 0.12, z - 0.05, r(-0.15, 0.15), 0.95, -0.25)); return }
    if (t === "wood" && i === n - 1) { row(0.36, (x) => q.plaque.at(b, x, y + 0.19, z - 0.06, r(-0.1, 0.1), 0.92, -0.2)); return }
    row(0.145 + 0.012 * i, (x) => some(r, q, b, x, y, z, 0.82 + 0.14 * i)) })
}
/** the board over the shop, leaning a little towards the street, and now and then a small one across it */
function boards(b: Batch, r: Dice, id: SignId, room: number, P: number, x: number) {
  const w = Math.min(1.98, Math.max(1.6, room * r(0.42, 0.6))), y = P + 2.62; b.push(0, y, 0.2, r(-0.012, 0.012), 1, 0.1, r(-0.008, 0.008)); sign(b, id, Math.min(w, room)); b.pop(); b.tint = [0.05, 0.05, 0.055]; for (const q of [-1, 1]) { const u = (q * Math.min(w, room) * 0.8) / 2; tube(b, "cloth", [u, y + 0.2, 0.17], [u, y + 0.3, 0], 0.008, 4) }
  if (r() < 0.36 && x > 1.4) { const e = r() < 0.5 ? -1 : 1, u = e * (x - 0.3), k = 0.92, Y = P + 2.7; b.tint = [0.05, 0.05, 0.055]; tube(b, "cloth", [u, Y + 0.17, 0], [u, Y + 0.17, 1.02], 0.011, 5); tube(b, "cloth", [u, Y + 0.02, 0], [u, Y + 0.17, 0.3], 0.008, 4); for (const z of [0.2, 0.92]) tube(b, "cloth", [u, Y + 0.1, z], [u, Y + 0.17, z], 0.005, 4); b.tint = [...ONE]; for (const q of [-1, 1]) { b.push(u + q * 0.026, Y, 0.56, (q * Math.PI) / 2); sign(b, id, k); b.pop() } }
  b.tint = [...ONE]
}
/** a cloth awning, sagging between its cords; x = half its width */
function awning(b: Batch, r: Dice, x: number, P: number, folds: number, fine: boolean) {
  const c = pick(r, [[0.05, 0.12, 0.25], [0.42, 0.22, 0.05], [0.28, 0.04, 0.03], [0.38, 0.34, 0.26]] as V3[]), m = fine ? 14 : 7, X = (i: number) => -x + 0.1 + ((2 * x - 0.2) * i) / m, sag = (i: number) => 0.035 * Math.sin((i / m) * Math.PI * folds) ** 2
  for (let i = 0; i < m; i++) { b.tint = i % 2 ? c : [c[0] * 1.12, c[1] * 1.12, c[2] * 1.12]; const p = (j: number, t: number): V3 => [X(j), P + 2.24 - t * 0.27 - sag(j) * Math.sin(t * 2.4), 0.06 + t * 0.47]; for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) b.quad("cloth", p(i, t1), p(i + 1, t1), p(i + 1, t0), p(i, t0), [0, 0, 1, 0, 1, 1, 0, 1], [1, 1, 0.85, 0.85]); const u = p(i, 1), v = p(i + 1, 1); b.quad("cloth", [u[0], u[1] - 0.09, 0.532], [(u[0] + v[0]) / 2, u[1] - 0.12, 0.538], v, u, [0, 0, 1, 0, 1, 1, 0, 1], 0.9); b.quad("cloth", [(u[0] + v[0]) / 2, u[1] - 0.12, 0.538], [v[0], v[1] - 0.09, 0.532], v, v, [0, 0, 1, 0, 1, 1, 0, 1], 0.86) }
  b.tint = JUTE; for (const e of [-1, 1]) tube(b, "cloth", [e * (x - 0.1), P + 1.97, 0.53], [e * (x - 0.06), P + 2.5, 0.05], 0.006, 4); b.tint = [...ONE]
}
/** a bamboo rod on two cords */
function rail(b: Batch, a: number, c: number, y: number, z: number) { b.tint = [1.3, 1.1, 0.9]; tube(b, "planks", [a - 0.06, y, z], [c + 0.06, y, z], 0.014); b.tint = JUTE; for (const e of [a + 0.04, c - 0.04]) tube(b, "cloth", [e, y, z], [e, y + 0.17, Math.min(z, 0.02)], 0.004, 4); b.tint = [...ONE] }

/** one open hall with the goods of one trade. The bay before the door in the back wall stays free */
function shop(b: Batch, q: Shapes, r: Dice, f: Front, trade: Trade, id: SignId, fine: boolean) {
  const P = f.plinth, x = f.w / 2, n = Math.max(2, Math.round((f.w - 0.6) / 1.75)), W = (f.w - 0.6) / n, door = f.w * 0.22, craft = !["clay", "grain", "basket"].includes(trade)
  const bays = Array.from({ length: n }, (_, i) => { const a = -x + 0.3 + W * i; return { a: a + 0.14, c: a + W - 0.14, m: a + W / 2, open: door >= a && door < a + W } })
  // red cloth on the piers with the best pieces, or the boards that close the shop at night, stacked against one of them
  if (craft && r() < 0.75) for (const e of [-1, 1]) { const a = e * (x - 0.15) - 0.135; panel(b, a, a + 0.27, P + 0.62, P + 2.16, 0.012); pinned(b, q, r, trade === "statue" ? "mask" : trade, a + 0.012, a + 0.258, P + 0.68, P + 2.12, 0.018, fine) }
  else { const paint = pick(r, [[0.55, 0.85, 0.72], [0.6, 0.8, 1.05], [1.1, 0.9, 0.75], [1.2, 0.62, 0.5]] as V3[]); for (let i = 0; i < 4; i++) { const g = 0.85 + 0.1 * i; b.tint = [paint[0] * g, paint[1] * g, paint[2] * g]; b.push(-x + 0.02 + r(0, 0.03), P, 0.03 + i * 0.03, r(-0.02, 0.02), 1, -0.012); b.box("planks", 0, 0.24, 0, 1.86 - i * 0.02, 0, 0.026, "z", [0.75, 1]); b.pop() } b.tint = [...ONE] }
  if (r() < 0.3) awning(b, r, x, P, n, fine); boards(b, r, id, f.w - 0.5, P, x)
  for (const e of [-1, 1]) if (r() < 0.7) q[r() < 0.55 ? "tulsi" : "marigold"].at(b, e * (x - 0.19), P, 0.36, r(0, 6), r(1.0, 1.2))
  for (const { a, c, m, open } of bays) {
    const w = c - a; if (open) { stool(b, a + 0.22, P, -0.55, r(-0.4, 0.4)); if (craft) { rail(b, a, c, P + 2.02, -0.3); if (trade === "cloth") for (const e of [0.16, w - 0.2]) garment(b, r, a + e, P + 2.0, -0.3, r(0.5, 0.8), pick(r, DYES), pick(r, DYES), fine); else for (let u = a + 0.12; u < c - 0.06; u += 0.23) if (trade === "bead") q[pick(r, ["coral", "turquoise", "seeds"] as const)].at(b, u, P + 2.0, -0.3, 0, 1.1); else if (trade !== "thangka" && trade !== "art") q[pick(r, MASKS)].at(b, u, P + 1.86, -0.3, 0, r(0.85, 1)); pinned(b, q, r, trade === "statue" ? "bowls" : trade, a + w * 0.72, c, P + 0.9, P + 1.9, -1.47, false) } continue }
    if (trade === "cloth") {
      rail(b, a, c, P + 2.02, 0.15); if (r() < 0.5) for (let i = 0, k = Math.max(2, Math.floor(w / 0.4)); i < k; i++) garment(b, r, a + (w * (i + 0.5)) / k, P + 2.0, 0.17, r(0.55, 0.9), pick(r, DYES), pick(r, DYES), fine); else for (let u = a + 0.02; u < c - 0.12;) { const k = Math.min(r(0.2, 0.36), c - u); hanging(b, r, u + k / 2, P + 2.02, 0.15 + r(-0.012, 0.03), k * 1.06, r(0.72, 1.1), pick(r, DYES), pick(r, DYES), fine); u += k } rail(b, a, c, P + 1.95, -0.9); for (let u = a + 0.05; u < c - 0.2; u += 0.31) hanging(b, r, u + 0.15, P + 1.95, -0.9, 0.3, r(1.0, 1.35), pick(r, DYES), pick(r, DYES), false)
      const y = stand(b, a + 0.02, c - 0.02, P, -0.02, 0.4, 0.42, pick(r, DYES)); for (let u = a + 0.2; u < c - 0.16; u += 0.335) folded(b, r, u, y, 0.2, Math.floor(r(3, 8)))
    } else if (trade === "clay") {
      const y2 = stand(b, a + 0.02, c - 0.02, P, -0.5, -0.02, 0.42); for (let u = a + 0.2; u < c - 0.12; u += 0.4) { q.clay.at(b, u, P, 0.27, r(0, 6), r(0.85, 1.0)); q.clay.at(b, u + r(-0.02, 0.02), y2, -0.25, r(0, 6), r(0.75, 0.95)); if (r() < 0.55) q.clay.at(b, u + 0.02, y2 + 0.32, -0.25, r(0, 6), r(0.55, 0.65)) } for (let i = 0; i < (fine ? 12 : 5); i++) q.cup.at(b, a + 0.1 + ((w - 0.2) * i) / (fine ? 11 : 4), P, 0.465 + r(-0.02, 0.01), r(0, 6), r(0.9, 1.2))
      q[r() < 0.5 ? "tulsi" : "marigold"].at(b, c - 0.16, P, -0.75, r(0, 6), 1.05)
    } else if (trade === "grain") {
      for (let u = a + 0.24, i = 0; u < c - 0.16; u += 0.43, i++) { sack(b, r, u, P, 0.24, r(0.9, 1.05), fine); sack(b, r, u + r(-0.03, 0.03), P, -0.32, r(1.1, 1.25), false) } rail(b, a, c, P + 2.02, 0.04); for (let u = a + 0.12; u < c - 0.05; u += 0.2) q[r() < 0.6 ? "garlic" : "corn"].at(b, u, P + 1.98, 0.02, r(-0.3, 0.3), r(0.8, 1.05)); if (r() < 0.6) q.basket.at(b, m, P, -0.85, r(0, 6), 1.3)
    } else if (trade === "basket") {
      for (let u = a + 0.26; u < c - 0.16; u += 0.5) { let y = P; for (let i = 0, k = Math.floor(r(2, 5)); i < k; i++) { q.basket.at(b, u + r(-0.02, 0.02), y, 0.25, r(0, 6), 1 - i * 0.05); y += 0.11 } q.basket.at(b, u, P, -0.36, r(0, 6), r(1.2, 1.6)) } rail(b, a, c, P + 2.02, 0.06); for (let u = a + 0.24; u < c - 0.15; u += 0.46) q.basket.at(b, u, P + 1.76, 0.05, 0, [0.85, 0.55, 0.85], Math.PI / 2 + r(-0.1, 0.1)); const y = stand(b, a + 0.05, c - 0.05, P, -0.98, -0.62, 0.62); for (let u = a + 0.22; u < c - 0.1; u += 0.38) q.basket.at(b, u, y, -0.8, r(0, 6), 0.78)
    } else {
      stocked(b, q, r, trade, a + 0.01, c - 0.01, P, 0.57, 3, fine); rail(b, a, c, P + 2.03, 0.13)
      if (trade === "thangka" || trade === "art") { const k = Math.max(2, Math.floor(w / 0.48)); for (let i = 0; i < k; i++) { const h = r(0.6, 0.78); painting(b, r, a + (w * (i + 0.5)) / k, P + 2.02 - h / 2, 0.13, Math.min(0.42, (w / k) * 0.86), h, trade === "art", trade === "art") } pinned(b, q, r, trade, a, c, P + 1.3, P + 1.95, -1.47, false) }
      else if (trade === "bead") for (let u = a + 0.07; u < c - 0.03; u += 0.15) q[pick(r, ["coral", "turquoise", "seeds"] as const)].at(b, u, P + 2.02, 0.13, 0, r(1.0, 1.25))
      else { for (let u = a + 0.11; u < c - 0.06; u += 0.215) (trade === "bowls" ? (r() < 0.5 ? q.bowl : q.bell) : q[pick(r, MASKS)]).at(b, u, P + (trade === "bowls" ? 1.86 : 1.87), trade === "bowls" ? 0.16 : 0.12, 0, trade === "bowls" ? 0.72 : r(0.88, 1.05), trade === "bowls" ? Math.PI / 2 : 0.06); pinned(b, q, r, trade === "wood" ? "wood" : "mask", a + 0.1, c - 0.1, P + 1.3, P + 1.9, -1.47, false) }
    }
  }
}

/** a shopfront on a bare wall: a step, a carved door frame with its leaves folded back, red cloth on both sides hung with goods, and stands before it */
function front(b: Batch, q: Shapes, r: Dice, f: Front, trade: Trade, id: SignId, fine: boolean) {
  const P = f.plinth, x = Math.min(f.w, 5.6) / 2, D = Math.min(0.6, x - 0.3), H = 2.06, z = 0.76
  if (P > 0.06) { b.box("dachi", -x, x, -0.1, P - 0.06, 0, z - 0.03, "yz", [0.7, 1]); b.box("paving", -x - 0.02, x + 0.02, P - 0.06, P, 0, z, "yz") }
  b.quad("glow", [-D, P, 0.012], [D, P, 0.012], [D, P + H, 0.012], [-D, P + H, 0.012], [0, 0, 1, 0, 1, 1, 0, 1]); for (const e of [-1, 1]) { b.jamb("vine", e * (D + 0.09) - 0.075, e * (D + 0.09) + 0.075, P, P + H, 0, 0.09); b.jamb("rope", e * (D + 0.01) - 0.02, e * (D + 0.01) + 0.02, P, P + H, 0, 0.11) }
  b.frieze("petals", -D - 0.24, D + 0.24, P + H, P + H + 0.1, 0, 0.14); b.frieze("vine", -D - 0.4, D + 0.4, P + H + 0.1, P + H + 0.24, 0, 0.18); b.box("stone", -D - 0.1, D + 0.1, P, P + 0.05, 0, 0.3, "yz")
  { const c = pick(r, [[0.5, 0.75, 0.7], [1.15, 0.5, 0.42], [1.1, 0.9, 0.75]] as V3[]); for (const e of [-1, 1]) { b.push(e * (D + 0.13), P + 0.02, 0.1, e * -1.15); b.tint = c; b.box("planks", e < 0 ? -0.46 : 0, e < 0 ? 0 : 0.46, 0, H - 0.06, -0.018, 0.018, "", [0.75, 1]); b.tint = [...ONE]; for (const y of [0.3, 1.0, 1.7]) b.box("wood", e < 0 ? -0.44 : 0.02, e < 0 ? -0.02 : 0.44, y, y + 0.05, -0.028, 0.028, "xX"); b.pop() } }
  // what can be made out in the dark of the shop
  if (trade === "cloth") for (const e of [-0.5, 0.05, 0.55]) garment(b, r, e * D, P + 1.98, 0.03, r(0.5, 0.75), pick(r, DYES), pick(r, DYES), false); else pinned(b, q, r, trade, -D * 0.85, D * 0.85, P + 1.25, P + 1.98, 0.02, false)
  const a = D + 0.34, c = x - 0.06; for (const e of [-1, 1]) if (c - a > 0.24) { const [u, v] = e < 0 ? [-c, -a] : [a, c]; panel(b, u, v, P + 0.75, P + 2.12, 0.012); pinned(b, q, r, trade === "statue" ? "mask" : trade, u + 0.02, v - 0.02, P + 0.86, P + 2.08, 0.018, fine); if (v - u > 0.4) stocked(b, q, r, trade, u - 0.02, v + 0.02, P, z - 0.05, 3, fine); else q.marigold.at(b, (u + v) / 2, P, 0.36, r(0, 6), 1.2) }
  if (r() < 0.35 && !f.covered) awning(b, r, x, P + 0.1, 3, fine); boards(b, r, id, 2 * x - 0.1, P + 0.06, x)
}

/** a house without a shop. Its door is a fifth of the width to the left or the right of the middle (house() throws a die), so both places stay free */
function home(b: Batch, q: Shapes, r: Dice, f: Front, bike: boolean) {
  const P = f.plinth, x = f.w / 2, wide = f.w > 4.4, D = 0.96, inner = (wide ? f.w * 0.2 : 0) + D, side = x - 0.12 - inner, mid = wide ? f.w * 0.2 - D : 0, flip = r() < 0.5 ? 1 : -1
  const plants = (at: number, n: number, gap: number) => { for (let i = 0; i < n; i++) q[r() < 0.5 ? "tulsi" : "marigold"].at(b, at + (i - (n - 1) / 2) * gap, P, r(0.17, 0.3), r(0, 6), r(0.85, 1.15)) }
  const bench = (at: number, w: number) => { b.tint = [1.05, 0.84, 0.75]; b.box("dachi", at - w / 2, at + w / 2, P - 0.01, P + 0.34, 0, 0.36, "yYz", [0.75, 1]); b.tint = [1.1, 1.05, 1]; b.box("stone", at - w / 2 - 0.02, at + w / 2 + 0.02, P + 0.34, P + 0.4, 0, 0.4, "z"); b.tint = [...ONE] }
  let ridden = !bike; for (const e of [flip, -flip]) { const c = e * (inner + side / 2), t = r()
    if (side > 1.0 && t < 0.34) { q.logs.at(b, c, P, 0, 0, [Math.min(1.1, side / 0.98), r(0.7, 1.05), 1]) } else if (side > 0.85 && t < 0.6) { bench(c, Math.min(1.3, side - 0.05)); if (r() < 0.5) q.basket.at(b, c + 0.1, P + 0.4, 0.19, r(0, 6), 0.72) } else if (side > 0.3 && t < 0.92) plants(c, Math.max(1, Math.min(3, Math.floor(side / 0.36))), 0.36)
    if (side > 0.24 && r() < 0.45) for (let i = 0, k = Math.floor(r(1, 1 + side / 0.24)); i < Math.min(3, k); i++) q[r() < 0.6 ? "corn" : "garlic"].at(b, e * (x - 0.2 - i * 0.17), P + 2.22, 0.02, 0, r(0.85, 1.05)) }
  if (mid > 0.86 && !ridden) { const back = r() < 0.5; q.bicycle.at(b, 0, P, 0.38, back ? Math.PI : 0, 0.96, back ? 0.13 : -0.13); ridden = true } else if (mid > 0.2 && r() < 0.5) plants(0, 1, 0)
  if (r() < 0.3) for (let i = 0; i < 3 + r(0, 4); i++) q.brick.at(b, flip * (x - 0.2) + r(-0.12, 0.12), P + (i > 2 ? 0.056 : 0), 0.37 + r(-0.05, 0.05), r(0, 3.1))
}

// ---------- the road ----------
/** a flat piece on the paving, cut fine enough to follow it. p gives the place on the ground for u and v from 0 to 1 */
function lay(b: Batch, mat: Mat, p: (u: number, v: number) => [number, number], nu: number, nv: number, up: number, uv: (x: number, z: number) => [number, number], sh: (u: number, v: number) => number = () => 1) {
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const c = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([a, e]) => [a / nu, e / nv]), q = c.map(([a, e]) => { const [x, z] = p(a, e); return [x, road(x, z) + up, z] as V3 }); b.quad(mat, q[0], q[1], q[2], q[3], q.flatMap((e) => uv(e[0], e[2])), c.map(([a, e]) => sh(a, e))) }
}
const T = 1.68 * Math.SQRT2, brickUv = (x: number, z: number): [number, number] => [(x - z) / T, (-x - z) / T], plain = (x: number, z: number): [number, number] => [x / 1.8, z / 1.8]

/** an open gutter along the foot of a house: two rows of stone with a dark bed between, and what grows there */
function gutter(b: Batch, q: Shapes, r: Dice, f: Front, fine: boolean) {
  const c = Math.cos(f.ry), s = Math.sin(f.ry), at = (x: number, z: number): [number, number] => [f.x + x * c + z * s, f.z - x * s + z * c], n = Math.max(1, Math.round(f.w / 0.62)), L = f.w / n
  for (let i = 0; i < n; i++) { const a = -f.w / 2 + i * L, [mx, mz] = at(a + L / 2, 0.87); if (onSlabs(mx, mz) || !clear(mx, mz, 0.1)) continue
    b.tint = [0.2, 0.18, 0.155]; lay(b, "rock", (u, v) => at(a + u * L, 0.74 + v * 0.2), 2, 1, 0.008, plain, (_, v) => 0.75 + 0.35 * v)
    for (const [z0, z1] of [[0.7, 0.755], [0.925, 1.0]]) { const g = r(0.6, 0.9), h = 0.013 + r(0, 0.007); b.tint = [g, g * 0.95, g * 0.87]; lay(b, "rock", (u, v) => at(a + 0.008 + u * (L - 0.016), z0 + v * (z1 - z0)), 2, 1, h, plain) }
    for (let k = 0; k < (fine ? 2 : 1); k++) if (r() < 0.55) { const [x, z] = at(a + r(0, L), r(0.7, 0.75)); q[r() < 0.6 ? "tuft" : "moss"].at(b, x, road(x, z) + 0.004, z, r(0, 6), r(0.55, 1.2)) } }
  for (let i = 0; i < (fine ? 5 : 2); i++) { const [x, z] = at(r(-0.5, 0.5) * f.w, r(0.012, 0.03)); if (r() < 0.6) q[r() < 0.35 ? "tuft" : "moss"].at(b, x, f.plinth, z, f.ry, r(0.45, 0.8)) } b.tint = [...ONE]
}
/** a cast-iron lid in a stone ring */
function lid(b: Batch, x: number, z: number, R: number) { const n = 20, ring = (r0: number, r1: number, up: number) => lay(b, "rock", (u, v) => { const a = -u * 6.2832, k = r0 + (r1 - r0) * v; return [x + Math.cos(a) * k, z + Math.sin(a) * k] }, n, 1, up, plain)
  b.tint = [0.62, 0.6, 0.56]; ring(R * 1.0, R * 1.28, 0.012); b.tint = [0.075, 0.07, 0.068]; ring(0.004, R * 0.94, 0.01); b.tint = [0.02, 0.018, 0.016]; ring(R * 0.93, R * 1.01, 0.0085); b.tint = [0.15, 0.135, 0.125]; ring(R * 0.8, R * 0.88, 0.0135); const y = road(x, z) + 0.009; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const a = i * R * 0.22, c = j * R * 0.22; if (Math.hypot(a, c) < R * 0.72) b.box("rock", x + a - 0.018, x + a + 0.018, y, y + 0.007, z + c - 0.018, z + c + 0.018, "y") } b.tint = [...ONE] }
/** a square stone with slots, over the old drain */
function grate(b: Batch, x: number, z: number, ry: number) { const c = Math.cos(ry), s = Math.sin(ry), at = (u: number, v: number): [number, number] => [x + u * c + v * s, z - u * s + v * c], piece = (x0: number, x1: number, z0: number, z1: number, up: number) => lay(b, "rock", (u, v) => at(x0 + (x1 - x0) * u, z0 + (z1 - z0) * v), 2, 2, up, plain)
  b.tint = [0.1, 0.09, 0.08]; piece(-0.36, 0.36, -0.36, 0.36, 0.008); b.tint = [0.56, 0.55, 0.52]; for (const q of [-1, 1]) piece(Math.min(q * 0.23, q * 0.34), Math.max(q * 0.23, q * 0.34), -0.34, 0.34, 0.014); for (let i = 0; i < 6; i++) piece(-0.23, 0.23, -0.34 + i * 0.12, -0.34 + i * 0.12 + 0.08, 0.014); b.tint = [...ONE] }

function paveDetails(b: Batch, r: Dice, fine: boolean) {
  const free = (x: number, z: number, room: number) => !onSlabs(x, z) && clear(x, z, room)
  // places in both squares and all along the way between them
  const spots: [number, number, number][] = []; for (let i = 0; i < LANE.length - 1; i++) { const [a, c] = [LANE[i], LANE[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = r(0.5, 2); t < L; t += r(1.6, 3)) { const k = t / L, o = r(-1, 1) * (i < 2 ? 3 : 0.75); spots.push([a[0] + (c[0] - a[0]) * k - ((c[1] - a[1]) / L) * o, a[1] + (c[1] - a[1]) * k + ((c[0] - a[0]) / L) * o, i < 3 ? 1 : 0.55]) } }
  for (let i = 0; i < 46; i++) spots.push([r(-172, -100), r(-66, -40), 1.25]); for (let i = 0; i < 14; i++) spots.push([r(-33, -19), r(-14, 34), 1.1]); for (let i = 0; i < 8; i++) spots.push([r(-15, 8), r(21.8, 38), 1])
  spots.forEach(([x, z, k], i) => { if ((!fine && i % 2) || !free(x, z, 0.15)) return; const ry = r(0, 3.1), c = Math.cos(ry), s = Math.sin(ry)
    if (r() < 0.72) { // trodden or stained: the same bricks, darker or paler towards the middle
      const R = r(0.55, 1.35) * k, o = r(0, 6), tone = r() < 0.6 ? r(0.6, 0.78) : r(1.12, 1.24), warm = r(0.92, 1.04); b.tint = [1, 1, 1]; const P = (u: number, v: number): [number, number] => { const a = -u * 6.2832, e = R * v * (1 + 0.22 * Math.sin(a * 2 + o) + 0.12 * Math.sin(a * 5 + o * 2)); return [x + Math.cos(a) * e * 1.25 * c + Math.sin(a) * e * s, z - Math.cos(a) * e * 1.25 * s + Math.sin(a) * e * c] }; if (![0, 0.25, 0.5, 0.75].every((u) => free(...P(u, 1), 0))) return
      b.tint = [1, warm, warm * 0.98]; lay(b, "paving", P, fine ? 14 : 8, fine ? 4 : 2, 0.006, brickUv, (_, v) => tone + (1 - tone) * v * v * v)
    } else { // mended: newer bricks laid the other way
      const w = r(0.45, 0.95) * k, d = r(0.4, 0.8) * k, g = r(0.86, 1.12), P = (u: number, v: number): [number, number] => { const a = (u - 0.5) * 2 * w, e = (v - 0.5) * 2 * d; return [x + a * c + e * s, z - a * s + e * c] }; if (![[0, 0], [1, 0], [1, 1], [0, 1]].every(([u, v]) => free(...P(u, v), 0))) return
      b.tint = [1.08 * g, 0.92 * g, 0.84 * g]; lay(b, "paving", P, Math.ceil(w * 7), Math.ceil(d * 7), 0.007, (X, Z) => { const [u, v] = [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c]; return [(u - v) / T + 0.3, (u + v) / T] }) } })
  b.tint = [...ONE]
  // lids and grates beside the row of slabs down the middle
  let turn = 0; for (let i = 0; i < LANE.length - 1; i++) { const [a, c] = [LANE[i], LANE[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), ry = Math.atan2(-(c[1] - a[1]), c[0] - a[0]); for (let t = 5; t < L - 1; t += 13) { const k = t / L; for (const e of turn++ % 2 ? [0.72, -0.72] : [-0.72, 0.72]) { const x = a[0] + (c[0] - a[0]) * k - ((c[1] - a[1]) / L) * e, z = a[1] + (c[1] - a[1]) * k + ((c[0] - a[0]) / L) * e; if (!free(x, z, 0.36)) continue; if (turn % 2) lid(b, x, z, 0.27); else grate(b, x, z, ry); break } } }
  for (const [x, z, ry] of [[-140.6, -52.4, 0.23], [-152.8, -46.6, 0.23], [-112.4, -53.6, 0.23], [-105.8, -60.6, 0.23], [-20.6, -9.4, 0], [-22.4, 18.6, 0], [-4.2, 21.95, 0]]) if (free(x, z, 0.4)) { if (ry) grate(b, x, z, ry); else lid(b, x, z, 0.3) }
}

/** b is built later by whoever owns it; what is there many times becomes instanced meshes in the scene */
export function buildStreet(scene: THREE.Object3D, M: Record<Mat, THREE.Material>, b: Batch, fronts: Front[], tier: number): void {
  const mark = seedNow(), t0 = b.tint, fine = tier > 1, q = shapes(M, fine); b.tint = [...ONE]
  // a long street must not cost more than the budget: when it is spent, the shops at the end of the list sell cloth and pictures, which are cheap, and the houses get only their gutter; the very last shops have no more than their board
  const cost = Object.values(q).map((s) => [s, s.parts.reduce((n, p) => n + (p.geo.index ?? p.geo.attributes.position).count / 3, 0)] as const), spent = () => cost.reduce((n, [s, k]) => n + s.list.length * k, 0), most = fine ? 260000 : 90000, count = () => { let n = 0; for (const v of b.buf.values()) n += v.p.length / 9; return n }, start = count(), full = fine ? 150000 : 65000
  // no two shops of one trade, and no two boards alike, close together
  const open: { x: number; z: number; t: Trade; id: SignId }[] = [], near = (f: Front, d: number) => open.filter((o) => Math.hypot(o.x - f.x, o.z - f.z) < d)
  dim(b, DIM, () => fronts.forEach((f, i) => { const r = dice(Math.round(f.x * 10) * 7919 + Math.round(f.z * 10) * 104729 + 17), late = spent() > most, bare = late && count() - start > full; b.push(f.x, 0, f.z, f.ry)
    if (f.shop || f.wall) { const by = near(f, 13).map((o) => o.t); const from = late ? CHEAP : TRADES; let t = f.trade ?? pick(r, from); for (let k = 0; k < 14 && !f.trade && by.includes(t); k++) t = pick(r, from); const used = near(f, 24).map((o) => o.id), names = NAMES[t], id = names.find((n) => !used.includes(n)) ?? pick(r, names); open.push({ x: f.x, z: f.z, t, id }); if (bare) boards(b, r, id, f.w - 0.5, f.plinth, 0); else (f.wall ? front : shop)(b, q, r, f, t, id, fine && !late) }
    else if (!late) home(b, q, r, f, i % 4 === 1)
    b.pop(); if (!f.wall) gutter(b, q, r, f, fine) }))
  paveDetails(b, dice(90210), fine); for (const s of Object.values(q)) if (s.list.length) s.buildIn(scene, 40)
  b.tint = t0; reseed(mark)
}
