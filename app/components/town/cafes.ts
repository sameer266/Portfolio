// Where people sit down to eat and drink: the Namaste Restaurant beside Nyatapola, after the owner's photographs, the tea house
// at the bend of the lane, and the restaurants on the flat roofs. The front is z = 0 and looks to +z, the ground is y = 0.
import * as THREE from "three"
import { caps, dim, house, reseed, seedNow, slope, valance, type Batch, type Openings, type Stamps, type V3 } from "./kit"
import { sign } from "./signs"

/** the sizes these houses were drawn for */
export const NAMASTE = { w: 6, d: 6 }, TEAHOUSE = { w: 6.6, d: 6 }

type Dice = (a?: number, b?: number) => number
const dice = (n: number): Dice => { let s = (Math.abs(Math.floor(n * 7919)) % 2147483000) + 1; const f: Dice = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) }; f(); f(); return f }
const ONE: V3 = [1, 1, 1], EARTH: V3 = [0.4, 0.15, 0.07], REDS: V3[] = [[0.42, 0.03, 0.045], [0.36, 0.028, 0.06]], GREEN: V3 = [0.03, 0.16, 0.08], IRON: V3 = [0.07, 0.07, 0.075], UV = [0, 0, 1, 0, 1, 1, 0, 1]
/** runs f in another colour */
const tinted = (b: Batch, c: V3, f: () => void) => { const t = b.tint; b.tint = c; f(); b.tint = t }
/** what is drawn here leaves the dice and the colour as they were; plain colours are dimmed to sit beside the brick */
function apart(b: Batch, seed: number, f: (r: Dice) => void) { const keep = seedNow(), t = b.tint; reseed(Math.floor(seed * 131) + 4001); b.tint = [...ONE]; dim(b, 0.55, () => f(dice(seed))); b.tint = t; reseed(keep) }
/** a thin upright or lying bar between two points along one axis */
const bar = (b: Batch, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = "") => b.box("wood", x0, x1, y0, y1, z0, z1, skip)

// ---------- things on and round the tables ----------
function table(b: Batch, x: number, y: number, z: number, r = 0.34, h = 0.7) { b.push(x, y, z); tinted(b, [1.15, 0.95, 0.8], () => b.box("planks", -r, r, h - 0.035, h, -r, r)); for (const q of [-1, 1]) for (const k of [-1, 1]) bar(b, q * r * 0.84 - 0.018, q * r * 0.84 + 0.018, 0, h - 0.035, k * r * 0.84 - 0.018, k * r * 0.84 + 0.018, "yY"); b.pop() }
/** its back is at -z */
function chair(b: Batch, x: number, y: number, z: number, ry: number, light = false) { b.push(x, y, z, ry); tinted(b, [0.95, 0.8, 0.7], () => { b.box("planks", -0.2, 0.2, 0.42, 0.455, -0.19, 0.19, light ? "" : ""); b.box("planks", -0.2, 0.2, 0.62, 0.86, -0.2, -0.175, light ? "xXyz" : "") }); if (light) { bar(b, -0.17, 0.17, 0, 0.42, -0.03, 0.03, "yYxX"); bar(b, -0.18, -0.15, 0.45, 0.62, -0.2, -0.17, "yYxXz"); bar(b, 0.15, 0.18, 0.45, 0.62, -0.2, -0.17, "yYxXz") } else for (const q of [-1, 1]) { bar(b, q * 0.18 - 0.015, q * 0.18 + 0.015, 0, 0.42, 0.155, 0.185, "yY"); bar(b, q * 0.18 - 0.015, q * 0.18 + 0.015, 0, 0.86, -0.2, -0.17, "yY") } b.pop() }
/** low round stool of woven cane */
function stool(b: Batch, x: number, y: number, z: number, h = 0.34) { tinted(b, [0.36, 0.23, 0.1], () => b.lathe("cloth", [[0.15, 0], [0.115, h * 0.5], [0.16, h - 0.02], [0.16, h], [0.001, h + 0.008]], 10, x, y, z)) }
/** plant in a red pot */
function plant(b: Batch, r: Dice, x: number, y: number, z: number, k = 1, n = 16, flower = false) {
  tinted(b, EARTH, () => b.lathe("cloth", [[0.09 * k, 0], [0.14 * k, 0.2 * k], [0.16 * k, 0.2 * k], [0.16 * k, 0.25 * k], [0.12 * k, 0.235 * k], [0.001, 0.22 * k]], n > 8 ? 12 : 6, x, y, z)); const base = y + 0.21 * k
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(0, 0.6), L = k * r(0.24, 0.5), o = r(0.3, 0.8), w = k * r(0.022, 0.045), c = Math.cos(a), s = Math.sin(a), g = r(0.7, 1.35), m: V3 = [x + c * L * o * 0.45, base + L * 0.6, z + s * L * o * 0.45], e: V3 = [x + c * L * o, base + L * (1 - o * 0.35), z + s * L * o]; tinted(b, flower && i % 4 === 0 ? [0.6, 0.18, 0.02] : [0.05 * g, 0.13 * g, 0.03 * g], () => b.quad("cloth", [x, base, z], [m[0] + s * w, m[1], m[2] - c * w], e, [m[0] - s * w, m[1], m[2] + c * w], UV, [0.6, 0.95, 1.2, 0.95])) }
}
/** parasol over a table */
export function parasol(b: Batch, x: number, y: number, z: number, R: number, c: V3, n = 8) {
  tinted(b, [0.3, 0.28, 0.26], () => b.box("cloth", x - 0.02, x + 0.02, y, y + 2.35, z - 0.02, z + 0.02, "yY")); const P = (i: number, k: number, h: number): V3 => { const a = (-i / n) * Math.PI * 2; return [x + Math.cos(a) * R * k, y + h, z + Math.sin(a) * R * k] }
  for (let i = 0; i < n; i++) { const g = i % 2 ? 0.86 : 1.08; tinted(b, [c[0] * g, c[1] * g, c[2] * g], () => { b.quad("cloth", P(i, 1, 1.98), P(i + 1, 1, 1.98), P(i + 1, 0.04, 2.42), P(i, 0.04, 2.42), UV, [0.9, 0.9, 1.15, 1.15]); b.quad("cloth", P(i, 1.01, 1.86), P(i + 1, 1.01, 1.86), P(i + 1, 1, 1.98), P(i, 1, 1.98), UV, 0.82) }) }
}
function kettle(b: Batch, x: number, y: number, z: number, k: number, mat: "brass" | "cloth", ry = 0) { b.push(x, y, z, ry, k); const f = () => { b.lathe(mat, [[0.1, 0], [0.125, 0.04], [0.12, 0.11], [0.07, 0.17], [0.03, 0.185], [0.02, 0.21], [0.001, 0.215]], 14); b.geo(mat, new THREE.CylinderGeometry(0.012, 0.026, 0.15, 7), 0.16, 0.11, 0, 0, 1, 0, -0.85); b.geo(mat, new THREE.TorusGeometry(0.085, 0.008, 5, 12, Math.PI), 0, 0.15, 0) }; if (mat === "cloth") tinted(b, IRON, f); else f(); b.pop() }
/** a glass of milk tea */
const glass = (b: Batch, x: number, y: number, z: number) => { tinted(b, [0.42, 0.21, 0.09], () => b.lathe("cloth", [[0.024, 0], [0.031, 0.068], [0.001, 0.068]], 8, x, y, z)); tinted(b, [0.55, 0.53, 0.5], () => b.lathe("cloth", [[0.0315, 0.067], [0.033, 0.088], [0.0305, 0.088]], 8, x, y, z)) }
const cup = (b: Batch, x: number, y: number, z: number, k = 1) => tinted(b, [0.44, 0.17, 0.08], () => b.lathe("cloth", [[0.028 * k, 0], [0.047 * k, 0.062 * k], [0.042 * k, 0.062 * k], [0.02 * k, 0.02 * k], [0.001, 0.018 * k]], 9, x, y, z))
/** juju dhau: curd in a wide bowl of clay */
const curd = (b: Batch, x: number, y: number, z: number, k = 1) => { tinted(b, [0.4, 0.15, 0.07], () => b.lathe("cloth", [[0.07 * k, 0], [0.12 * k, 0.05 * k], [0.13 * k, 0.09 * k], [0.115 * k, 0.09 * k], [0.112 * k, 0.075 * k]], 14, x, y, z)); tinted(b, [0.66, 0.6, 0.48], () => b.lathe("cloth", [[0.113 * k, 0.077 * k], [0.001, 0.08 * k]], 14, x, y, z)) }
const jar = (b: Batch, x: number, y: number, z: number, c: V3, k = 1) => { tinted(b, c, () => b.lathe("cloth", [[0.065 * k, 0], [0.07 * k, 0.03 * k], [0.07 * k, 0.17 * k], [0.05 * k, 0.2 * k]], 10, x, y, z)); tinted(b, [0.3, 0.05, 0.035], () => b.lathe("cloth", [[0.056 * k, 0.195 * k], [0.056 * k, 0.23 * k], [0.001, 0.235 * k]], 10, x, y, z)) }
/** a lamp on a wire: a shade with the light below it */
function lamp(b: Batch, x: number, top: number, z: number, drop: number) { const y = top - drop; tinted(b, IRON, () => b.box("cloth", x - 0.005, x + 0.005, y + 0.13, top, z - 0.005, z + 0.005, "yY")); tinted(b, [0.42, 0.27, 0.11], () => b.lathe("cloth", [[0.17, 0], [0.12, 0.08], [0.035, 0.14], [0.001, 0.145]], 12, x, y, z)); b.lathe("glow", [[0.001, -0.075], [0.05, -0.055], [0.066, -0.01], [0.05, 0.035], [0.02, 0.06]], 10, x, y, z) }
/** small brass bell on a cord */
const bell = (b: Batch, x: number, top: number, z: number, drop: number, k = 1) => { tinted(b, [0.2, 0.15, 0.1], () => b.box("cloth", x - 0.004, x + 0.004, top - drop, top, z - 0.004, z + 0.004, "yY")); b.lathe("brass", [[0.075 * k, -0.13 * k], [0.06 * k, -0.1 * k], [0.05 * k, -0.03 * k], [0.02 * k, 0], [0.001, 0.005]], 10, x, top - drop, z) }
/** basket lamp of bamboo, as they hang in rows under the eaves */
const cane = (b: Batch, x: number, top: number, z: number, drop: number) => { tinted(b, [0.2, 0.15, 0.1], () => b.box("cloth", x - 0.004, x + 0.004, top - drop, top, z - 0.004, z + 0.004, "yY")); for (let i = 0; i < 5; i++) { const R = [0.05, 0.1, 0.125, 0.125, 0.105, 0.085], k = i % 2 ? 0.7 : 1.1; tinted(b, [0.4 * k, 0.25 * k, 0.1 * k], () => b.lathe("cloth", [[R[i + 1], -(i + 1) * 0.05], [(R[i] + R[i + 1]) / 2 + 0.006, -(i + 0.5) * 0.05], [R[i], -i * 0.05]], 10, x, top - drop, z)) } }

// ---------- Namaste Restaurant ----------
/** a corner house: the front and the left side are both seen. Returns its height */
export function namaste(b: Batch, s: Stamps, o: Openings, w: number = NAMASTE.w, d: number = NAMASTE.d): number {
  const X = w / 2, P = 0.2, F1 = 2.95, F2 = 5.4, TOP = 7.7, RED: V3 = [1.42, 0.52, 0.42], WHITE: V3 = [0.78, 0.75, 0.68], BLACK: V3 = [0.34, 0.32, 0.32]; let high = 0
  apart(b, 29, (r) => {
    /** f draws one show side; h = half its length, near = where the corner of the house is: -1 on its left, 1 on its right */
    const show = (f: (h: number, near: number) => void) => { f(X, -1); b.push(-X, 0, -d / 2, -Math.PI / 2); f(d / 2, 1); b.pop() }
    const skirt = (y: number, out: number, drop: number) => {
      show((h, near) => { const L = near < 0 ? -h : -h - 0.08, R = near < 0 ? h + 0.08 : h, el = near < 0 ? L - out : L, er = near < 0 ? R : R + out, ye = y - drop
        slope(b, [el, ye, out], [er, ye, out], [R, y, 0], [L, y, 0], { course: 0.2 }); b.quad("planks", [er, ye - 0.05, out], [el, ye - 0.05, out], [L, y - 0.07, 0], [R, y - 0.07, 0], [0, 0, h, 0, h, 0.6, 0, 0.6], 0.45); b.box("wood", el, er, ye - 0.09, ye - 0.01, out - 0.05, out - 0.005, "")
        for (let k = 0, n = Math.round(h * 1.6); k <= n; k++) { const c = -h + 0.1 + ((2 * h - 0.2) * k) / n; b.push(c, y - 0.1, 0.02, 0, 1, Math.atan2(drop, out)); bar(b, -0.03, 0.03, -0.04, 0.03, 0, out * 1.02, "zY"); b.pop() }
        // white pleats, with a red band to hang from
        tinted(b, [0.86, 0.79, 0.72], () => valance(b, "cloth", el, er, ye - 0.06, out, 0.27)); tinted(b, [0.46, 0.035, 0.03], () => valance(b, "cloth", el, er, ye - 0.03, out + 0.012, 0.1)) })
      caps(b, s, [-X - out, y - drop + 0.03, out], [-X, y + 0.03, 0], 0.8)
    }
    // the body, painted brick; plastered piers at the corners
    tinted(b, ONE, () => b.box("stone", -X - 0.16, X + 0.05, -0.3, P, -d, 0.42, "yz", [0.7, 1])); b.box("stone", -X - 0.42, -X - 0.16, -0.3, P, -d, 0.42, "yzX", [0.7, 1])
    tinted(b, RED, () => { b.box("dachi", -X, X, P, F2, -d, 0, "yY", [0.78, 1]); b.box("dachi", -X, X, F2, TOP + 0.35, -d, -d + 0.24, "yY", [0.9, 0.7]); b.box("dachi", X - 0.24, X, F2, TOP + 0.35, -d + 0.24, 0, "yYz", [0.9, 0.7]) })
    show((h, near) => {
      const end = -near * h // the far end, away from the corner
      tinted(b, WHITE, () => { for (const e of [near * h, end]) { const a = Math.min(e, e - Math.sign(e) * 0.36), c = a + 0.36; b.box("white", a, c, P, F2 - 0.36, 0, 0.05, "zyY", [0.78, 1]) } b.box("white", -h + 0.36, h - 0.36, 2.52, F1 + 0.42, 0, 0.055, "z", [0.9, 1]) /* the band under the windows */; b.box("white", -h + 0.36, h - 0.36, P, 0.72, 0, 0.05, "zy", [0.7, 0.95]) })
      // ground floor: glass between dark posts, a door, a menu board
      const a0 = -h + 0.4, L = 2 * h - 0.8, n = 4, u = L / n, door = near < 0 ? 2 : 1
      for (let i = 0; i < n; i++) { const a = a0 + u * i, c = a + u, low = i === door ? P : 0.72; b.quad("glow", [a + 0.05, low, 0.012], [c - 0.05, low, 0.012], [c - 0.05, 2.46, 0.012], [a + 0.05, 2.46, 0.012], UV); tinted(b, BLACK, () => { for (const e of [a, c]) bar(b, e - 0.04, e + 0.04, low, 2.52, 0, 0.08, "zy"); bar(b, a, c, 2.44, 2.52, 0, 0.08, "zxX"); bar(b, a, c, 1.98, 2.02, 0, 0.05, "zxX"); if (i === door) { bar(b, (a + c) / 2 - 0.025, (a + c) / 2 + 0.025, low, 1.98, 0, 0.05, "zyY"); bar(b, a, c, low, 0.62, 0, 0.04, "zyxX") } else bar(b, a, c, 0.72, 0.78, 0, 0.12, "z") }) }
      // awning of grey-white cloth over the street
      { const ax = -h + 0.12, cx = h - 0.12, m = Math.round((cx - ax) / 0.28), out = 0.92, W = (j: number) => ax + ((cx - ax) * j) / m; for (let j = 0; j < m; j++) { const g = j % 2 ? 0.9 : 1; tinted(b, [0.52 * g, 0.51 * g, 0.47 * g], () => { const q = (i: number, t: number): V3 => [W(i), 2.86 - t * 0.38 + 0.1 * Math.sin(t * Math.PI), 0.06 + t * out]; for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) b.quad("cloth", q(j, t1), q(j + 1, t1), q(j + 1, t0), q(j, t0), UV, [1, 1, 0.92, 0.92]); const e = q(j, 1), f = q(j + 1, 1); b.quad("cloth", [e[0], e[1] - 0.13, e[2] + 0.01], [f[0], f[1] - 0.13, f[2] + 0.01], f, e, UV, 0.85) }) } tinted(b, BLACK, () => { for (const e of [ax + 0.05, cx - 0.05]) { b.push(e, 2.1, 0.03, 0, 1, -0.42); bar(b, -0.012, 0.012, -0.012, 0.012, 0, 0.98, "zZ"); b.pop() } }) }
      // first floor: a row of dark windows, black shutters folded back, white curtains
      const m = 3, v = (2 * h - 0.95) / m; for (let i = 0; i < m; i++) { const c = -h + 0.475 + v * (i + 0.5), k = 0.38, y0 = 3.42, y1 = 4.46; b.quad("glow", [c - k, y0, 0.012], [c + k, y0, 0.012], [c + k, y1, 0.012], [c - k, y1, 0.012], UV); tinted(b, [0.62, 0.6, 0.56], () => { for (const q of [-1, 1]) { const A = c + q * k, B = c + q * (k - 0.13); b.quad("cloth", q < 0 ? [A, y0, 0.03] : [B + 0.05, y0, 0.035], q < 0 ? [B - 0.05, y0, 0.035] : [A, y0, 0.03], q < 0 ? [B, y1, 0.03] : [A, y1, 0.03], q < 0 ? [A, y1, 0.03] : [B, y1, 0.03], UV, [0.8, 0.95, 0.85, 0.7]) } })
        tinted(b, BLACK, () => { bar(b, c - k - 0.07, c + k + 0.07, y1, y1 + 0.09, 0, 0.12, "z"); bar(b, c - k - 0.1, c + k + 0.1, y0 - 0.08, y0, 0, 0.15, "z"); for (const q of [-1, 1]) { bar(b, c + q * (k + 0.03) - 0.03, c + q * (k + 0.03) + 0.03, y0, y1, 0, 0.09, "zyY"); b.push(c + q * (k + 0.05), 0, 0.07, q < 0 ? -0.55 : 0.55); const e0 = q < 0 ? -0.36 : 0, e1 = e0 + 0.36; for (const y of [y0 + 0.02, (y0 + y1) / 2 - 0.03, y1 - 0.08]) bar(b, e0, e1, y, y + 0.06, 0, 0.03); for (const e of [e0, e1 - 0.05]) bar(b, e, e + 0.05, y0 + 0.02, y1 - 0.02, 0, 0.03, "yY"); b.quad("planks", [e0, y0 + 0.02, 0.012], [e1, y0 + 0.02, 0.012], [e1, y1 - 0.02, 0.012], [e0, y1 - 0.02, 0.012], [0, 0, 0.2, 0, 0.2, 0.6, 0, 0.6], 0.8); b.quad("planks", [e1, y0 + 0.02, 0.01], [e0, y0 + 0.02, 0.01], [e0, y1 - 0.02, 0.01], [e1, y1 - 0.02, 0.01], [0, 0, 0.2, 0, 0.2, 0.6, 0, 0.6], 0.8); b.pop() } }) }
      b.push(near * 0.25, 4.79, 0.09); sign(b, "namaste", Math.min(3.4, 2 * h - 1.4), 0.4); b.pop()
    })
    skirt(F2 + 0.08, 0.72, 0.36)
    // second floor: open on both show sides, with the long boards in front of the railing
    tinted(b, [0.8, 0.78, 0.75], () => b.box("planks", -X - 0.02, X, F2 - 0.05, F2 + 0.1, -d, 0.02, "yz")); const FL = F2 + 0.1
    show((h, near) => { const n = 4; for (let i = 0; i <= n; i++) { const c = -h + 0.07 + ((2 * h - 0.14) * i) / n; if (i === (near < 0 ? 0 : n) && near > 0) continue; tinted(b, [0.6, 0.52, 0.48], () => bar(b, c - 0.045, c + 0.045, FL, TOP, -0.1, -0.01, "yY")) }
      tinted(b, [0.6, 0.52, 0.48], () => { for (const y of [0.42, 0.88]) bar(b, -h, h, FL + y, FL + y + 0.05, -0.08, -0.03, "xX"); bar(b, -h, h, TOP - 0.12, TOP + 0.02, -0.12, 0.0, "xX") }); for (let c = -h + 0.2; c < h; c += 0.16) bar(b, c - 0.011, c + 0.011, FL, FL + 0.88, -0.065, -0.043, "yY")
      const W = Math.min(4.1, 2 * h - 0.7); b.push(near * (h - W / 2 - 0.12), FL + 0.43, 0.1, 0, 1, -0.07); sign(b, "namaste", W, 0.78); b.pop()
      // pots and bells along the edge
      for (let c = -h + 0.5, i = 0; c < h - 0.3; c += 0.62, i++) { if (Math.abs(c - near * (h - W / 2)) > W / 2 - 0.2 || i % 2) plant(b, r, c, FL + 0.93, -0.055, r(0.6, 0.85), 12, i % 3 === 0); const k = i % 3; if (k === 0) bell(b, c + 0.2, TOP - 0.1, 0.0, r(0.12, 0.3), 1.2); else if (k === 1) cane(b, c + 0.2, TOP - 0.1, 0.02, r(0.06, 0.2)); else lamp(b, c + 0.2, TOP - 0.1, -0.25, 0.42) } })
    for (const [x, z] of [[-X + 1.0, -0.95], [0.4, -0.95], [X - 1.25, -1.1], [-X + 1.0, -2.8], [-X + 1.0, -4.5], [0.7, -3.2]]) { table(b, x, FL, z, 0.36); chair(b, x - 0.55, FL, z, Math.PI / 2); chair(b, x + 0.55, FL, z, -Math.PI / 2); glass(b, x - 0.12, FL + 0.7, z + 0.08); cup(b, x + 0.14, FL + 0.7, z - 0.08) }
    b.quad("planks", [-X, TOP, -d], [X, TOP, -d], [X, TOP, 0], [-X, TOP, 0], [0, 0, w / 1.6, 0, w / 1.6, d / 1.6, 0, d / 1.6], 0.4) // the ceiling
    skirt(TOP + 0.36, 0.82, 0.42)
    // red sheets of tin on top, falling towards the street
    { const y0 = TOP + 0.4, y1 = TOP + 1.0, x0 = -X + 0.05, x1 = X + 0.12, z1 = -0.05, z0 = -d - 0.15, n = Math.round((x1 - x0) / 0.19), c = REDS[0], E = (j: number) => x0 + ((x1 - x0) * j) / n; for (let j = 0; j < n; j++) { const g = (Math.floor(j / 5) % 2 ? 0.86 : 1) * r(0.94, 1.05), m = (E(j) + E(j + 1)) / 2; tinted(b, [c[0] * g, c[1] * g, c[2] * g], () => { b.quad("cloth", [E(j), y0, z1], [m, y0 + 0.035, z1], [m, y1 + 0.035, z0], [E(j), y1, z0], UV, 0.8); b.quad("cloth", [m, y0 + 0.035, z1], [E(j + 1), y0, z1], [E(j + 1), y1, z0], [m, y1 + 0.035, z0], UV, 1.05) }) }
      tinted(b, RED, () => { b.box("dachi", -X, X, TOP + 0.3, y1 - 0.02, -d, -d + 0.2, "yY"); for (const x of [-X + 0.06, X]) { const T: V3[] = [[x, y0 - 0.06, z1], [x, y0 - 0.06, -d], [x, y1 - 0.02, -d]]; if (x < 0) b.quad("dachi", T[1], T[0], T[2], T[2], [0, 0, d, 0, 0, 0.6, 0, 0.6], 0.8); else b.quad("dachi", T[0], T[1], T[2], T[2], [0, 0, d, 0, d, 0.6, d, 0.6], 0.8) } }); high = y1 }
    // plants at the foot of the walls
    for (const [x, z] of [[-X + 0.2, 0.22], [X - 0.22, 0.22]]) plant(b, r, x, P, z, 1.35, 22); for (const z of [-d + 0.4, -d / 2 - 1.9]) plant(b, r, -X - 0.22, P, z, 1.2, 20, true)
  })
  void o; return high
}

// ---------- the tea house at the bend ----------
/** returns the height of its ridge */
export function teahouse(b: Batch, s: Stamps, o: Openings, w: number = TEAHOUSE.w, d: number = TEAHOUSE.d): number {
  const X = w / 2, P = 0.32, W = (w - 0.6) / 3; let high = 0
  { const keep = seedNow(), t = b.tint; reseed(7321); high = house(b, s, o, { w, d, floors: 3, shop: true, brick: "oldbrick", tint: [1.1, 0.94, 0.86], plan: ["t.t", "t3t"], valance: "red", plinth: P }); b.tint = t; reseed(keep) }
  apart(b, 61, (r) => {
    // the boards
    b.push(0, 2.74, 0.17, 0, 1, 0.06); sign(b, "tea", 2.5, 0.56); b.pop(); b.push(-X + 0.86, 2.74, 0.15, 0, 1, 0.06); sign(b, "coffee", 1.42, 0.38); b.pop(); b.push(X - 0.86, 2.74, 0.15, 0, 1, 0.06); sign(b, "juju", 1.42, 0.38); b.pop()
    // the awning, ochre and brown, sagging a little between its cords
    { const m = 24, E = (j: number) => -X + 0.08 + ((w - 0.16) * j) / m, sag = (j: number) => 0.03 * Math.sin((j / m) * Math.PI * 3) ** 2, q = (j: number, t: number): V3 => [E(j), 2.42 - t * 0.27 - sag(j) * Math.sin(t * 2.4), 0.1 + t * 0.6]
      for (let j = 0; j < m; j++) { const c: V3 = Math.floor(j / 2) % 2 ? [0.5, 0.3, 0.09] : [0.3, 0.06, 0.035]; tinted(b, c, () => { for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) { b.quad("cloth", q(j, t1), q(j + 1, t1), q(j + 1, t0), q(j, t0), UV, [1, 1, 0.85, 0.85]) } const e = q(j, 1), f = q(j + 1, 1), k = (e[0] + f[0]) / 2; b.quad("cloth", [e[0], e[1] - 0.09, 0.705], [k, e[1] - 0.13, 0.712], [f[0], f[1] - 0.09, 0.705], f, UV, 0.88); b.quad("cloth", [e[0], e[1] - 0.09, 0.705], [f[0], f[1], 0.7], [e[0], e[1], 0.7], [e[0], e[1], 0.7], UV, 0.9) }) }
      tinted(b, [0.36, 0.26, 0.15], () => { for (const e of [-X + 0.1, X - 0.1]) { b.push(e, 2.12, 0.7, 0, 1, -0.75); b.box("cloth", -0.006, 0.006, 0, 0.008, -0.82, 0, "zZ"); b.pop() } }) }
    // the counter in the left bay, planks in front, everything for tea on top
    const cx0 = -X + 0.42, cx1 = -X + 0.3 + W - 0.14, C = P + 0.92; tinted(b, [1.2, 0.95, 0.78], () => { const n = 7; for (let i = 0; i < n; i++) { const g = r(0.85, 1.1), a = cx0 + ((cx1 - cx0) * i) / n; tinted(b, [1.2 * g, 0.95 * g, 0.78 * g], () => b.box("planks", a + 0.004, a + (cx1 - cx0) / n - 0.004, P, C - 0.04, -0.34, -0.31, "z", [0.75, 1])) } for (const e of [cx0, cx1 - 0.03]) b.box("planks", e, e + 0.03, P, C - 0.04, -0.78, -0.31); b.box("planks", cx0 - 0.03, cx1 + 0.03, C - 0.04, C, -0.82, -0.26) })
    { // the samovar: a brass urn on a foot, with a tap and a chimney
      const x = cx0 + 0.3, z = -0.56; b.lathe("brass", [[0.13, 0], [0.13, 0.025], [0.07, 0.05], [0.07, 0.09], [0.15, 0.14], [0.185, 0.24], [0.185, 0.36], [0.15, 0.43], [0.16, 0.445], [0.09, 0.48], [0.055, 0.5], [0.055, 0.6], [0.075, 0.62], [0.001, 0.625]], 22, x, C, z); b.geo("brass", new THREE.CylinderGeometry(0.013, 0.013, 0.1, 8), x, C + 0.2, z + 0.21, 0, 1, Math.PI / 2); b.box("brass", x - 0.008, x + 0.008, C + 0.2, C + 0.26, z + 0.235, z + 0.25, ""); for (const q of [-1, 1]) b.geo("brass", new THREE.TorusGeometry(0.05, 0.009, 6, 12), x + q * 0.2, C + 0.32, z) }
    b.lathe("brass", [[0.001, 0.008], [0.19, 0.008], [0.21, 0.03], [0.2, 0.028], [0.18, 0.0]], 24, cx0 + 0.86, C, -0.45); for (let i = 0; i < 7; i++) { const a = (i / 6) * 6.283, k = i === 6 ? 0 : 0.115; glass(b, cx0 + 0.86 + Math.cos(a) * k, C + 0.012, -0.45 + Math.sin(a) * k) }
    kettle(b, cx0 + 0.66, C, -0.7, 0.95, "brass", 0.5); for (let i = 0; i < 3; i++) curd(b, cx1 - 0.17, C + i * 0.088, -0.4, 1); curd(b, cx1 - 0.16, C, -0.68, 1.05); for (let i = 0; i < 5; i++) cup(b, cx0 + 0.56 + i * 0.075, C, -0.31, 0.85)
    // a shelf on the back wall with jars, cups hung below it
    tinted(b, [1.1, 0.9, 0.75], () => { for (const y of [1.35, 1.75]) b.box("planks", cx0, cx1 + 0.2, P + y - 0.03, P + y, -1.49, -1.26, "z") }); const SPICE: V3[] = [[0.12, 0.05, 0.02], [0.45, 0.22, 0.05], [0.3, 0.05, 0.02], [0.5, 0.42, 0.28], [0.09, 0.11, 0.04]]; for (const y of [1.35, 1.75]) for (let u = cx0 + 0.12, i = 0; u < cx1 + 0.1; u += 0.19, i++) if (r() < 0.86) jar(b, u, P + y, -1.37, SPICE[(i * 3 + (y > 1.5 ? 1 : 0)) % 5], r(0.85, 1.1)); for (let u = cx0 + 0.15; u < cx1; u += 0.13) cup(b, u, P + 1.24, -1.34, 0.9)
    // the stove of clay and brick beside the counter, a black kettle on the fire
    { const x = cx1 + 0.42, z = -1.12; tinted(b, [1.15, 0.85, 0.7], () => b.box("dachi", x - 0.27, x + 0.27, P, P + 0.46, z - 0.24, z + 0.24, "y", [0.7, 1])); b.quad("glow", [x - 0.11, P + 0.06, z + 0.245], [x + 0.11, P + 0.06, z + 0.245], [x + 0.09, P + 0.27, z + 0.245], [x - 0.09, P + 0.27, z + 0.245], UV); tinted(b, IRON, () => b.lathe("cloth", [[0.13, 0], [0.145, 0.03], [0.12, 0.035], [0.12, 0]], 14, x, P + 0.46, z)); kettle(b, x, P + 0.49, z, 1.35, "cloth", 2.6); for (let i = 0; i < 6; i++) { b.push(x + 0.34 + (i % 3) * 0.06, P + 0.035 + Math.floor(i / 3) * 0.06, z, 0.08 * ((i % 3) - 1)); tinted(b, [0.8, 0.62, 0.5], () => b.box("planks", -0.025, 0.025, -0.03, 0.025, -0.2, 0.22, "")); b.pop() } }
    // low tables: one in the hall, one on the plinth to the right, one to the left of the way in
    const low = (x: number, y: number, z: number, k: number, seats: [number, number][]) => { table(b, x, y, z, k, 0.44); for (const [a, c] of seats) stool(b, x + a, y, z + c, 0.28); glass(b, x - k * 0.4, y + 0.44, z + 0.04); glass(b, x + k * 0.5, y + 0.44, z - 0.05); cup(b, x + 0.02, y + 0.44, z + k * 0.4, 1.05) }
    low(0.02, P, -0.62, 0.27, [[-0.47, 0.02], [0.47, -0.04], [0.05, 0.42]]); low(X - 0.95, P, 0.27, 0.21, [[-0.42, 0.02], [0.43, 0.0]]); low(-0.02, P, 0.29, 0.19, [[-0.42, 0.0], [0.4, 0.02]]); curd(b, X - 0.95, P + 0.44, 0.18, 0.7)
    // clay bowls of curd on a board at the right pier, plants in red pots
    tinted(b, [1.1, 0.9, 0.75], () => b.box("planks", X - 0.98, X - 0.36, P + 0.55, P + 0.585, -1.42, -1.02)); for (const e of [X - 0.94, X - 0.42]) bar(b, e, e + 0.035, P, P + 0.55, -1.38, -1.06, "yY"); for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - (i % 2); k++) curd(b, X - 0.86 + i * 0.2, P + 0.585 + k * 0.075, -1.22, 0.82)
    plant(b, r, -X + 0.2, P, 0.32, 1.35, 24); plant(b, r, -X + 0.58, P, 0.36, 0.95, 18, true); plant(b, r, X - 0.18, P, 0.38, 1.2, 22); plant(b, r, -X + 0.95, P, 0.33, 0.8, 16, true)
    for (const x of [-X + 0.3 + W / 2, 0, X - 0.3 - W / 2]) lamp(b, x, P + 2.3, -0.62, 0.42); lamp(b, -X + 0.3 + W, P + 2.02, 0.3, 0.26); lamp(b, X - 0.3 - W, P + 2.02, 0.3, 0.26)
  })
  return high
}

// ---------- on the flat roofs ----------
/** parasols, tables, chairs and flower pots on a flat roof whose parapet is 0.85 m high; y = top of the walls. About 1200 triangles */
export function terraceCafe(b: Batch, w: number, d: number, y: number, seed: number) {
  apart(b, seed + 0.61, (r) => {
    const x0 = -w / 2 + 0.3, x1 = w / 2 - 0.3, z1 = -0.3, z0 = -d + 0.3, F = y + 0.03, c = r() < 0.7 ? REDS[Math.floor(r(0, 1.99))] : GREEN, nx = Math.max(1, Math.min(4, Math.floor((x1 - x0) / 1.75))), nz = nx * 2 > 4 || z1 - z0 < 4 ? 1 : 2, sx = (x1 - x0) / nx, sz = Math.min(2.1, (z1 - z0) / nz); let left = 4
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx && left; i++, left--) { const x = x0 + sx * (i + 0.5) + r(-0.08, 0.08), z = z1 - sz * (j + 0.5) + r(-0.1, 0.1), a = r(-0.3, 0.3); b.push(x, F, z, a); tinted(b, [1.1, 0.95, 0.85], () => b.box("planks", -0.34, 0.34, 0.68, 0.715, -0.34, 0.34, "")); bar(b, -0.04, 0.04, 0, 0.68, -0.04, 0.04, "yY"); for (let k = 0; k < 3; k++) { const t = (k * Math.PI * 2) / 3 + 0.5; chair(b, Math.sin(t) * 0.6, 0, Math.cos(t) * 0.6, t + Math.PI, true) } b.pop(); parasol(b, x, F, z, Math.min(1.15, sx * 0.6), c) }
    // a rail on the parapet, pots along it, the board on its street side
    const top = y + 0.93; for (const h of [0.2, 0.38]) bar(b, -w / 2 + 0.1, w / 2 - 0.1, top + h, top + h + 0.03, -0.11, -0.08, "xX"); for (let i = 0; i <= 4; i++) { const x = -w / 2 + 0.1 + ((w - 0.2) * i) / 4; bar(b, x - 0.018, x + 0.018, top, top + 0.41, -0.115, -0.075, "yY") } const n = Math.min(9, Math.round(w / 0.7)); for (let i = 0; i < n; i++) if (r() < 0.85) plant(b, r, -w / 2 + 0.3 + ((w - 0.6) * i) / Math.max(1, n - 1), top, -0.1, r(0.65, 0.95), 7, i % 2 === 0)
    b.push(0, y + 0.45, 0.13); sign(b, "rooftop", Math.min(3.2, w * 0.62), Math.min(0.72, w * 0.14)); b.pop()
  })
}
