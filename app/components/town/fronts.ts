// Two fronts the owner knows well, built after their photographs: the National Art Museum in the west wing of the palace (a white
// half with arches in the plaster, a brick half with the gate, its lions and two stone gods), and the front of Bhairavnath.
import * as THREE from "three"
import { weather, type Assets } from "./materials"
import { gable, slope, type Batch, type Mat, type Openings, Stamp, type Stamps, type V3 } from "./kit"
import { picture, sign } from "./signs"

export type Keepers = { torana: Stamp; lion: Stamp; elephant: Stamp; /** lion, the lion goddess and the tiger goddess (pressed flat for reliefs), elephant: in old stone and in dark bronze */ old: Stamp[]; bronze: Stamp[]; /** the two goddesses a hand high, from the light models */ tiny: Stamp[]; crown: Stamp }
/** the figures again in darker stuff: stone black from butter and vermilion, and bronze */
export function keepers(m: Assets["models"]): Pick<Keepers, "old" | "bronze" | "tiny" | "crown"> {
  const recast = (name: string, color: number, metal: boolean, small = false) => new Stamp(m[name].map((p) => { const q = (p.mat as THREE.MeshStandardMaterial).clone(); q.color.set(color); q.metalness = metal ? 0.2 : 0; q.roughness = metal ? 0.55 : 0.92; return { geo: (small && p.geo.userData.far) || p.geo, mat: weather(q, { macro: 0.85, moss: metal ? 0 : 0.2, bump: 0.12, speck: metal ? 0.3 : 0.85 }) } }))
  const gilt = (m.gate[0].mat as THREE.MeshStandardMaterial).clone(); gilt.map = gilt.normalMap = null; gilt.vertexColors = false; gilt.color.set(0xb98a3c)
  return { old: [recast("stonelion", 0x9c8068, false), recast("baghini", 0x6b6058, false), recast("singhini", 0x7d5247, false)], tiny: [recast("baghini", 0x6b6058, false, true), recast("singhini", 0x7d5247, false, true)], bronze: [recast("stonelion", 0xb39a68, true), recast("baghini", 0xb08f62, true, true), recast("singhini", 0xb08f62, true, true), recast("elephant", 0xb08f62, true, true)], crown: new Stamp(m.torana.map((p) => ({ geo: p.geo, mat: weather(gilt, { macro: 0.5 }) }))) }
}
const LIME: V3 = [1, 0.97, 0.9], MAROON: V3 = [1.0, 0.34, 0.24], RUST: V3 = [2.0, 0.62, 0.46], ONE: V3 = [1, 1, 1]
const tinted = (b: Batch, t: V3, f: () => void) => { const t0 = b.tint; b.tint = t; f(); b.tint = t0 }

/** a raised band along a half ellipse; cusp > 0 gives the scalloped arch of Mughal fashion */
function arch(b: Batch, mat: Mat, x: number, y: number, rx: number, ry: number, t: number, z0: number, z1: number, cusp = 0, n = 18) {
  const P = (i: number, e: number) => { const a = Math.PI * (1 - i / n), c = 1 - cusp * Math.abs(Math.cos((i / n) * Math.PI * 4.5 + Math.PI / 4)); return [x + Math.cos(a) * (rx * c + e), y + Math.sin(a) * (ry * c + e)] }
  for (let i = 0; i < n; i++) { const p = P(i, 0), q = P(i + 1, 0), r = P(i + 1, t), u = P(i, t), v = [p[0] / 2, p[1] / 2, q[0] / 2, q[1] / 2, r[0] / 2, r[1] / 2, u[0] / 2, u[1] / 2]
    b.quad(mat, [p[0], p[1], z1], [q[0], q[1], z1], [r[0], r[1], z1], [u[0], u[1], z1], v); b.quad(mat, [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], v, 0.7); b.quad(mat, [u[0], u[1], z1], [r[0], r[1], z1], [r[0], r[1], z0], [u[0], u[1], z0], v, 0.95) }
}
/** fills the space between an arch and a straight lintel above it */
function spandrel(b: Batch, mat: Mat, x: number, y: number, rx: number, ry: number, top: number, z: number, n = 16) { for (let i = 0; i < n; i++) { const P = (k: number) => { const a = Math.PI * (1 - k / n); return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] }, p = P(i), q = P(i + 1); b.quad(mat, [p[0], p[1], z], [q[0], q[1], z], [q[0], top, z], [p[0], top, z], [p[0], p[1], q[0], q[1], q[0], top, p[0], top], 0.9) } }

/** a tall window: dark red frame and shutters, yellow casements that stand open or shut, a carved parapet. Bits of `open`: left, right casement open; 4 and 8: left, right shutter half closed */
function french(b: Batch, p: number, open: number) {
  const y = 4.0, h = 2.25, a = 0.58; b.box("glow", p - a, p + a, y, y + h, 0, 0.012, "zxXyY")
  tinted(b, MAROON, () => { for (const q of [-1, 1]) { b.box("planks", p + q * (a + 0.05) - 0.06, p + q * (a + 0.05) + 0.06, y - 0.05, y + h + 0.05, 0, 0.13, "zyY"); b.push(p + q * (a + 0.1), 0, 0.1, -q * (open & (q < 0 ? 4 : 8) ? 1.15 : 0.3)); const x0 = q > 0 ? 0 : -0.6; b.box("planks", x0, x0 + 0.6, y, y + h, 0, 0.045); for (const k of [0.04, 0.5, 0.96]) b.box("planks", x0 + 0.05, x0 + 0.55, y + k * h - 0.05, y + k * h + 0.05, 0.045, 0.062, "z"); for (let k = 0; k < 20; k++) { const v = y + 0.17 + k * 0.1 + (k > 9 ? 0.06 : 0); b.push(0, v, 0.055, 0, 1, 0.5); b.box("planks", x0 + 0.08, x0 + 0.52, -0.035, 0.035, -0.008, 0.008, "zxX", [0.7, 1.25]); b.pop() } b.pop() } b.box("planks", p - a - 0.16, p + a + 0.16, y + h, y + h + 0.11, 0, 0.16, "z"); b.box("planks", p - a - 0.2, p + a + 0.2, y - 0.12, y, 0, 0.22, "z") })
  tinted(b, [0.98, 0.58, 0.08], () => { for (const q of [-1, 1]) { const wide = open & (q < 0 ? 1 : 2); b.push(p + q * a, 0, 0.03, wide ? q * 1.35 : 0); const s = -q, x = (u: number, v: number) => [Math.min(s * u, s * v), Math.max(s * u, s * v)] as const; for (const [u, v] of [[0, 0.07], [0.5, 0.57], [0.27, 0.3]]) { const [x0, x1] = x(u, v); b.box("white", x0, x1, y + 0.02, y + h, 0, 0.04, "z") } for (const k of [0.3, 0.55, 0.76, 0.97]) { const [x0, x1] = x(0, 0.57); b.box("white", x0, x1, y + k * h - 0.03, y + k * h + 0.03, 0, 0.036, "z") } b.pop() } })
  tinted(b, [2.3, 1.5, 0.45], () => { b.frieze("vine", p - a, p + a, y + 0.06, y + 0.36, 0.02, 0.09); b.frieze("niches", p - a, p + a, y + 0.36, y + 0.6, 0.02, 0.085) }); tinted(b, MAROON, () => { b.box("planks", p - a, p + a, y + 0.6, y + 0.67, 0.02, 0.13, "z"); b.box("planks", p - a, p + a, y, y + 0.06, 0.02, 0.13, "z") })
}
const pilaster = (b: Batch, p: number, y0: number, y1: number) => { b.box("lime", p - 0.1, p + 0.1, y0, y1, 0, 0.09, "zyY"); b.box("lime", p - 0.15, p + 0.15, y0, y0 + 0.2, 0, 0.12, "zy"); b.box("lime", p - 0.13, p + 0.13, y1 - 0.2, y1 - 0.13, 0, 0.11, "z"); b.box("lime", p - 0.17, p + 0.17, y1 - 0.09, y1 + 0.02, 0, 0.14, "z") }

function whiteHalf(b: Batch, s: Stamps, o: Openings) {
  const w = 18.3, x = w / 2, d = 7.6, N = 11, u = w / N, at = (i: number) => -x + u * i; b.push(-11.45, 0, 0)
  b.box("stone", -x, x, -0.2, 0.5, -d, 0.74, "yYz", [0.7, 1]); b.box("stone", -x, x, 0.5, 0.58, -0.1, 0.8, "yz"); b.box("stone", -x, x, 0.12, 0.2, 0.7, 0.79, "z")
  tinted(b, LIME, () => {
    b.box("lime", -x, x, 0.5, 7.9, -d, 0, "yY", [0.94, 0.86]); b.box("lime", -x, x, 0.58, 0.78, 0, 0.06, "zy")
    for (let i = 0; i <= N; i++) { if (i < 4 || i > 7) pilaster(b, at(i), 0.6, 2.1); pilaster(b, at(i), 3.78, 6.22) }
    for (let i = 0; i < N; i++) { const p = at(i + 0.5), win = i % 2 === 1; if (i < 3 || i > 7) arch(b, "lime", p, 2.12, 0.63, 0.5, 0.07, 0, 0.06, 0.09); arch(b, "lime", p, 6.24, 0.62, 0.56, 0.08, 0, 0.07, win ? 0 : 0.05); arch(b, "lime", p, 6.24, 0.74, 0.68, 0.04, 0, 0.045)
      if (!win) { for (let k = 0; k <= 4; k++) b.box("lime", p - 0.6 + k * 0.3 - 0.025, p - 0.6 + k * 0.3 + 0.025, 4.3, 4.86, 0, 0.04, "zyY"); for (const v of [4.27, 4.86]) b.box("lime", p - 0.63, p + 0.63, v, v + 0.06, 0, 0.05, "z"); for (let k = 0; k < 4; k++) arch(b, "lime", p - 0.45 + k * 0.3, 4.62, 0.1, 0.14, 0.03, 0, 0.035, 0, 6) } }
    // cornices: between the storeys, and under the roof
    for (const [y0, y1, z] of [[3.3, 3.4, 0.1], [3.4, 3.48, 0.2], [3.48, 3.6, 0.27], [3.6, 3.66, 0.2], [7.02, 7.1, 0.08], [7.34, 7.46, 0.14], [7.46, 7.54, 0.2]]) b.box("lime", -x - 0.02, x + 0.02, y0, y1, 0, z, "z"); for (let k = 0; k < 92; k++) b.box("lime", at(0) + 0.1 + k * 0.198, at(0) + 0.2 + k * 0.198, 3.3, 3.39, 0.1, 0.17, "zY")
    // the last bay on the right has a small window high up; the one on the left half a sill
    b.box("lime", at(10) + 0.32, at(11) - 0.32, 1.3, 1.36, 0, 0.12, "z")
  })
  tinted(b, RUST, () => { b.frieze("vine", -x, x, 3.06, 3.26, 0, 0.05); b.frieze("petals", -x, x, 7.12, 7.32, 0, 0.05) })
  for (let i = 0; i < 5; i++) french(b, at(i * 2 + 1.5), [3, 2, 0, 0, 1][i] | [0, 0, 12, 4, 0][i])
  // the arcade: carved posts, scalloped wooden arches, lattice behind
  b.box("wood", at(3) + 0.02, at(8) - 0.02, 0.58, 2.6, -0.02, 0.012, "xXyYz", [0.32, 0.25]); for (let i = 3; i < 8; i++) { const p = at(i + 0.5), a = u / 2 - 0.08; b.box("lattice", p - a, p + a, 0.62, 2.45, 0, 0.03, "xXyYz", [0.6, 0.7]); spandrel(b, "wood", p, 1.82, a, 0.5, 2.55, 0.085); arch(b, "carve", p, 1.82, a - 0.06, 0.44, 0.07, 0.03, 0.11, 0.08); b.box("wood", p - a, p + a, 0.58, 0.72, 0, 0.09, "zy") } for (let i = 3; i <= 8; i++) o.post.at(b, at(i), 0.58, 0.12, 0, [0.95, 2.02 / 2.1, 1.1]); b.frieze("petals", at(3) - 0.15, at(8) + 0.15, 2.6, 2.7, 0, 0.24); b.frieze("vine", at(3) - 0.22, at(8) + 0.22, 2.7, 2.86, 0, 0.2); b.box("wood", at(3) - 0.28, at(8) + 0.28, 2.86, 2.92, 0, 0.28, "z")
  // shut windows and the door on the ground floor
  for (const [p, hw, y0, y1] of [[at(1.5), 0.46, 1.0, 2.45], [at(10.5), 0.34, 1.4, 1.86]]) { b.box("lattice", p - hw, p + hw, y0, y1, 0, 0.05, "zxXyY", [0.6, 0.75]); for (const q of [-1, 1]) b.box("wood", p + q * hw - 0.06, p + q * hw + 0.06, y0 - 0.06, y1 + 0.06, 0, 0.1, "z"); for (const v of [y0, (y0 + y1) / 2, y1]) b.box("wood", p - hw, p + hw, v - 0.05, v + 0.05, 0, 0.09, "z") }
  o.door.at(b, at(9.5), 0.5, 0.02, 0, [0.95, 1.02, 1])
  // the old bell of the guard, on a wooden stand before the steps
  b.push(at(8.45), 0, 1.35); for (const q of [-1, 1]) { b.box("planks", q * 0.62 - 0.07, q * 0.62 + 0.07, 0, 2.15, -0.07, 0.07, "y", [0.7, 1]); b.box("stone", q * 0.62 - 0.14, q * 0.62 + 0.14, 0, 0.16, -0.14, 0.14, "y") } b.frieze("vine", -0.86, 0.86, 2.12, 2.3, -0.09, 0.09, true); b.box("wood", -0.92, 0.92, 2.3, 2.35, -0.13, 0.13); tinted(b, [0.62, 0.56, 0.42], () => b.lathe("brass", [[0.02, 2.12], [0.03, 1.98], [0.1, 1.94], [0.15, 1.84], [0.17, 1.66], [0.22, 1.54], [0.23, 1.5], [0.17, 1.52]], 18)); b.pop()
  const top = gable(b, s, w, d, 7.9, { over: 1.05, pitch: 0.42, side: 0.15, struts: 12 }); dormer(b, 0, top, d); b.pop()
}
const dormer = (b: Batch, x: number, top: number, d: number) => { b.push(x, top - 1.25, -d / 2 + 1.75); b.box("wood", -1.1, 1.1, -0.3, 0.75, -1.4, 0, "yYz", [0.7, 1]); b.box("lattice", -0.9, 0.9, 0.08, 0.64, 0.01, 0.03, "zxXyY"); for (const q of [-1, 0, 1]) b.box("wood", q * 0.45 - 0.04, q * 0.45 + 0.04, 0.05, 0.66, 0, 0.06, "z"); slope(b, [-1.5, 0.72, 0.5], [1.5, 0.72, 0.5], [1.5, 1.35, -1.6], [-1.5, 1.35, -1.6]); b.pop() }

/** a slab of stone with a pointed top and a rim of flames, for a god to stand before */
function slab(b: Batch, w: number, h: number, t: number) {
  const n = 22, P = (i: number, k: number) => { const a = Math.PI * (1 - i / n), sx = Math.sin(a), y = h * 0.52; return [Math.cos(a) * (w / 2) * k, y + (h - y) * k * Math.pow(sx, 0.86) * (1 + 0.12 * Math.pow(sx, 14))] }, flat = [-w / 2, w / 2]; b.box("stone", flat[0], flat[1], 0, h * 0.52, 0, t, "zyY", [0.7, 0.85])
  for (let i = 0; i < n; i++) { const p = P(i, 1), q = P(i + 1, 1); b.quad("stone", [p[0], h * 0.52, t], [q[0], h * 0.52, t], [q[0], q[1], t], [p[0], p[1], t], [p[0] / 3, 0, q[0] / 3, 0, q[0] / 3, q[1] / 3, p[0] / 3, p[1] / 3], 0.8); b.quad("stone", [p[0], p[1], t], [q[0], q[1], t], [q[0], q[1], 0], [p[0], p[1], 0], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1])
    // flames: a small tongue at every step
    const m = P(i + 0.5, 0.93), e = Math.atan2(m[1] - h * 0.5, m[0]); b.push(m[0], m[1], t, 0, 1, 0, e - Math.PI / 2); b.geo("stone", new THREE.ConeGeometry(w * 0.055, w * 0.13, 5)); b.pop() } for (const q of [-1, 1]) for (let i = 0; i < 6; i++) b.geo("stone", new THREE.SphereGeometry(w * 0.045, 6, 4), q * w * 0.455, h * (0.05 + i * 0.085), t)
}
const plinth = (b: Batch, hw: number, y: number, z0: number, z1: number) => { const f = (k: number, a: number, c: number) => b.box("stone", -hw * k, hw * k, y * a, y * c, z0 - hw * (k - 1), z1 + hw * (k - 1), "y", [0.75, 1]); f(1.08, 0, 0.22); f(1, 0.22, 0.34); f(0.88, 0.34, 0.7); f(0.96, 0.7, 0.8); f(1.06, 0.8, 0.93); f(0.98, 0.93, 1) }

function brickHalf(b: Batch, s: Stamps, o: Openings, k: Keepers) {
  const x0 = -46.4, x1 = -20.6, D = -23.4, d = 7.6, a = 0.58, H = 2.5, w = x1 - x0, wall: V3 = [1.72, 1.3, 1.02]
  for (const [p, q] of [[x0, D - 1.0], [D + 1.0, x1]]) { b.box("stone", p, q, -0.2, 0.5, -d, 0.74, "yYz", [0.7, 1]); b.box("stone", p, q, 0.5, 0.58, -0.1, 0.8, "yz") } b.box("stone", D - 1.0, D + 1.0, -0.2, 0.3, -d, 0.55, "yz"); b.box("stone", D - 0.9, D + 0.9, -0.2, 0.15, 0.55, 0.95, "yz")
  tinted(b, wall, () => { b.box("oldbrick", x0, D - a, 0.3, 7.9, -d, 0, "yY", [0.86, 0.76]); b.box("oldbrick", D + a, x1, 0.3, 7.9, -d, 0, "yY", [0.86, 0.76]); b.box("oldbrick", D - a, D + a, H, 7.9, -d, 0, "YxX", [0.86, 0.76]) })
  tinted(b, LIME, () => { for (const y of [3.12, 5.5]) { b.box("lime", x0, x1, y, y + 0.1, 0, 0.07, "z"); b.box("lime", x0, x1, y + 0.1, y + 0.2, 0, 0.12, "z") } b.box("lime", D - 1.55, D + 1.55, 2.98, 3.14, 0, 0.2, "z") })
  // ---- the gate: three carved frames, one inside the other, and a passage through to the court
  b.push(D, 0.3, 0); b.jamb("vine", -0.98, -0.8, 0, 2.3, 0, 0.2); b.jamb("vine", 0.8, 0.98, 0, 2.3, 0, 0.2); for (const q of [-1, 1]) { b.jamb("rope", q * 0.735 - 0.065, q * 0.735 + 0.065, 0, 2.25, 0, 0.26); b.jamb("petals", q * 0.625 - 0.05, q * 0.625 + 0.05, 0, 2.2, -0.1, 0.17); b.box("stone", q * 0.8 - 0.22, q * 0.8 + 0.22, 0, 0.16, 0, 0.34, "zy") }
  b.box("wood", -0.6, 0.6, 2.05, 2.2, -0.3, 0.12, "z"); b.frieze("rope", -0.82, 0.82, 2.2, 2.29, -0.05, 0.27); b.frieze("vine", -1.0, 1.0, 2.29, 2.45, -0.05, 0.3); b.frieze("petals", -1.08, 1.08, 2.45, 2.54, -0.05, 0.35); b.box("wood", -1.16, 1.16, 2.54, 2.6, -0.05, 0.4, "z"); b.box("wood", -0.6, 0.6, 0, 0.08, -0.1, 0.24, "zy"); b.push(0, 2.34, 0.28, 0, 0.42); slab(b, 0.8, 0.72, 0.1); b.pop()
  for (const q of [-1, 1]) for (const y of [0, 1.05]) b.box("planks", q > 0 ? 0.5 : -0.56, q > 0 ? 0.56 : -0.5, y + 0.05, y + 1.0, -0.95, -0.1, "", [0.5, 0.6]); for (let i = -5; i <= 5; i++) b.box("planks", i * 0.1 - 0.022, i * 0.1 + 0.022, 0.08, 1.16 + 0.05 * Math.cos(i * 0.31), -0.72, -0.68, ""); for (const y of [0.2, 0.96]) b.box("wood", -0.57, 0.57, y, y + 0.08, -0.74, -0.66); b.pop()
  // white pillars with a small god on top of each
  for (const q of [-1, 1]) { b.push(D + q * 1.28, 0.3, 0.3); tinted(b, LIME, () => b.lathe("lime", [[0.24, -0.3], [0.24, 0], [0.19, 0.06], [0.17, 0.12], [0.17, 1.06], [0.21, 1.1], [0.21, 1.17], [0.17, 1.21], [0.21, 1.26], [0.21, 1.33], [0.16, 1.38], [0.16, 2.28], [0.2, 2.33], [0.22, 2.42], [0.22, 2.52], [0, 2.52]], 8)); b.lathe("stone", [[0.2, 2.5], [0.23, 2.56], [0.14, 2.62], [0.18, 2.72], [0, 2.72]], 10); b.push(0, 2.7, -0.07); slab(b, 0.4, 0.58, 0.12); k.tiny[q > 0 ? 1 : 0].at(b, 0, 0.03, 0.13, 0, [0.22, 0.24, 0.12]); b.pop(); b.pop()
    // the two gods of 1698 or so: many arms, a pointed slab, a stepped foot
    b.push(D + q * 2.05, 0, 0.72); plinth(b, 0.56, 1.5, -0.62, 0.5); b.push(0, 1.5, -0.2); slab(b, 1.02, 1.6, 0.17); k.old[q > 0 ? 2 : 1].at(b, 0, 0.05, 0.2, 0, [0.72, 0.73, 0.42]); b.pop(); b.pop()
    b.push(D + q * 3.42, 0, 1.45); plinth(b, 0.68, 1.0, -0.95, 0.85); k.old[0].at(b, 0, 1.02, 0, q * -0.06, 1.36); b.pop() }
  // above it: the window with long ears, the board, a smaller window under the roof
  o.tiki.at(b, D, 3.62, 0, 0, [1.62, 1.14, 1.35]); tinted(b, [1.3, 0.7, 0.55], () => b.box("dachi", D - 1.75, D + 1.75, 4.98, 5.05, 0, 0.24, "z")); b.push(D, 5.62, 0.26, 0, 1, 0.09); sign(b, "museum", 3.3, 1.02); tinted(b, [0.7, 0.6, 0.42], () => { for (let i = -3; i <= 3; i++) { b.push(i * 0.075, 0.55, -0.01, 0, 1, 0, -i * 0.16); b.geo("brass", new THREE.SphereGeometry(1, 8, 6), 0, 0.12 - Math.abs(i) * 0.02, 0, 0, [0.036, 0.13 - Math.abs(i) * 0.016, 0.02]); b.pop() } }); b.pop(); for (const q of [-1, 1]) b.box("granite", D + q * 1.4 - 0.015, D + q * 1.4 + 0.015, 6.0, 6.5, 0, 0.2, ""); o.tiki.at(b, D, 6.35, 0, 0, [0.95, 0.9, 1])
  for (const [st, x, y, sc] of [["small", D - 4.3, 4.1, [1.5, 1.35, 1.1]], ["small", D - 4.75, 1.75, [1.45, 1.3, 1]], ["tiki", D - 7.4, 3.75, [1.4, 1.25, 1.1]], ["tiki", D - 7.5, 1.0, [1, 1.5, 1]], ["san3", D - 7.4, 6.35, [1.05, 0.92, 1]]] as [keyof Openings, number, number, V3][]) o[st]?.at(b, x, y, 0, 0, sc)
  for (let i = 0; i < 5; i++) { const p = x0 + 1.6 + i * 2.75; (i % 2 ? o.tiki : o.san3).at(b, p, i % 2 ? 3.95 : 3.9, 0, 0, 1.05); o.small.at(b, p, 1.7, 0, 0, 1.5); o.small.at(b, p, 6.4, 0, 0, 1.3) }
  // a rain pipe where the two houses meet, and a lamp on the white corner
  tinted(b, [0.3, 0.28, 0.27], () => { b.geo("granite", new THREE.CylinderGeometry(0.045, 0.045, 7, 8), x1 - 0.12, 4.0, 0.09); for (const y of [1.2, 3.0, 4.8, 6.6]) b.box("granite", x1 - 0.19, x1 - 0.05, y, y + 0.05, 0, 0.14, "z"); b.box("granite", x1 + 0.3, x1 + 0.33, 5.9, 6.45, 0.02, 0.05); b.box("granite", x1 + 0.3, x1 + 0.33, 6.42, 6.45, 0.02, 0.5); b.box("granite", x1 + 0.2, x1 + 0.43, 6.36, 6.46, 0.34, 0.6) })
  b.push((x0 + x1) / 2, 0, 0); const top = gable(b, s, w, d, 7.9, { over: 1.05, pitch: 0.42, side: 0.15, struts: 17 }); dormer(b, 3.2, top, d); b.pop()
}
/** the west wing; the Golden Gate is at the origin, on the right */
export function museum(b: Batch, s: Stamps, o: Openings, k: Keepers) { whiteHalf(b, s, o); brickHalf(b, s, o, k) }

/** a gilt window of n arched openings, h high */
function giltWindow(b: Batch, n: number, bw: number, h: number, torana: Stamp, crown: number) {
  const x = (n * bw) / 2; b.box("gold", -x - 0.05, x + 0.05, 0, h, 0, 0.1, "z", [0.75, 1]); b.frieze("petals", -x - 0.55, x + 0.55, -0.24, -0.1, 0, 0.2); b.box("gold", -x - 0.12, x + 0.12, -0.1, 0.02, 0, 0.26, "z", [0.8, 1]); b.box("gold", -x - 0.12, x + 0.12, h, h + 0.1, 0, 0.24, "z", [0.8, 1]); b.frieze("rope", -x - 0.75, x + 0.75, h + 0.1, h + 0.2, 0, 0.24); b.frieze("vine", -x - 0.9, x + 0.9, h + 0.2, h + 0.36, 0, 0.28)
  for (const q of [-1, 1]) { b.jamb("vine", q * (x + 0.2) - 0.13, q * (x + 0.2) + 0.13, 0, h + 0.1, 0, 0.12); b.jamb("rope", q * (x + 0.42) - 0.07, q * (x + 0.42) + 0.07, 0.05, h * 0.7, 0, 0.09) }
  for (let i = 0; i < n; i++) { const p = -x + bw * (i + 0.5), a = bw * 0.27, y0 = h * 0.24, y1 = h * 0.58, m = 10; b.box("glow", p - a, p + a, y0, y1, 0.1, 0.106, "zxXyY"); for (let j = 0; j < m; j++) { const P = (t: number) => { const e = Math.PI * (1 - t / m); return [p + Math.cos(e) * a, y1 + Math.sin(e) * a * 1.15] }, u = P(j), v = P(j + 1); b.quad("glow", [p, y1, 0.106], [v[0], v[1], 0.106], [u[0], u[1], 0.106], [u[0], u[1], 0.106], [0.5, 0, 1, 1, 0, 1, 0, 1]) } arch(b, "gold", p, y1, a, a * 1.15, 0.035, 0.1, 0.17, 0, 10); for (const q of [-1, 1]) b.box("gold", p + q * (a + 0.018) - 0.018, p + q * (a + 0.018) + 0.018, y0, y1, 0.1, 0.17, "z"); b.box("gold", p - a - 0.05, p + a + 0.05, y0 - 0.06, y0, 0.1, 0.2, "z") }
  for (let i = 0; i <= n; i++) b.lathe("gold", [[0.05, 0.02], [0.055, h * 0.12], [0.03, h * 0.16], [0.042, h * 0.4], [0.03, h * 0.62], [0.055, h * 0.7], [0.035, h * 0.76], [0.06, h * 0.9], [0.06, h]], 10, -x + i * bw, 0, 0.16)
  if (crown) torana.at(b, 0, h + 0.36 + crown * 0.5, 0.2, 0, [crown, crown, crown])
}

/** everything that stands before and on the front of Bhairavnath: z = 0 is the wall, y = 0 the paving */
export function bhairavFront(b: Batch, o: Openings, k: Keepers) {
  const F = 0.45, dark: V3 = [1.9, 1.75, 1.8]
  // ---- a wall of black carving round the small gilt door of the god, under a shelf of its own
  tinted(b, dark, () => { b.box("wood", -3.4, 3.4, F, 2.42, 0, 0.08, "zy", [0.6, 0.8])
    for (const q of [-1, 1]) for (const [c, hw] of [[1.12, 0.36], [2.02, 0.4], [2.92, 0.36]]) { b.push(q * c, F, 0.08); { const t = b.tint; b.tint = [0.62, 0.55, 0.5]; b.box("stone", -hw, hw, 0.22, 1.62, 0, 0.012, "zxXyY"); b.tint = t } for (const e of [-1, 1]) { b.jamb("rope", e * hw - 0.045, e * hw + 0.045, 0.05, 1.86, 0, 0.12) } b.frieze("niches", -hw, hw, 0.04, 0.22, 0, 0.12); b.frieze("vine", -hw, hw, 1.62, 1.86, 0, 0.1); arch(b, "carve", 0, 1.18, hw - 0.1, 0.36, 0.06, 0, 0.07, 0.06, 14); b.geo("wood", new THREE.TorusGeometry(hw * 0.62, 0.03, 6, 26), 0, 0.98, 0.03); b.geo("wood", new THREE.TorusGeometry(hw * 0.4, 0.022, 6, 22), 0, 0.98, 0.03); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; b.geo("wood", new THREE.SphereGeometry(1, 6, 4), Math.cos(a) * hw * 0.51, 0.98 + Math.sin(a) * hw * 0.51, 0.03, 0, [0.036, 0.036, 0.03]) } b.pop() }
    b.frieze("petals", -3.5, 3.5, 2.42, 2.53, 0, 0.26); b.frieze("rope", -3.6, 3.6, 2.53, 2.6, 0, 0.34); b.box("wood", -3.72, 3.72, 2.6, 2.66, 0, 0.5, "z") })
  for (const q of [-1, 1]) { k.bronze[3].at(b, q * 1.12, F + 0.24, 0.2, q * -1.45, [0.1, 0.24, 0.26]); k.bronze[q > 0 ? 2 : 1].at(b, q * 2.02, F + 0.6, 0.16, 0, [0.3, 0.38, 0.14]) }
  b.box("red", -0.36, 0.36, F, 1.62, 0.09, 0.1, "zxXyY", [0.5, 1]); b.box("glow", -0.2, 0.2, F + 0.06, 1.2, 0.1, 0.11, "zxXyY"); for (const q of [-1, 1]) { b.box("gold", q * 0.43 - 0.06, q * 0.43 + 0.06, F, 2.3, 0.08, 0.2, "z", [0.7, 1]); b.lathe("gold", [[0.07, 0], [0.075, 0.18], [0.045, 0.24], [0.055, 0.6], [0.04, 1.0], [0.07, 1.1], [0.045, 1.2], [0.075, 1.45], [0.075, 1.8]], 12, q * 0.6, F, 0.22) }
  for (const [y0, y1, z] of [[1.6, 1.7, 0.24], [2.2, 2.34, 0.28], [F, F + 0.07, 0.3]]) b.box("gold", -0.56, 0.56, y0, y1, 0.08, z, "z", [0.8, 1]); b.box("gold", -0.38, 0.38, 1.7, 2.2, 0.08, 0.14, "z", [0.6, 0.9]); for (let i = -4; i <= 4; i++) b.box("gold", i * 0.085 - 0.01, i * 0.085 + 0.01, 1.7, 2.2, 0.14, 0.17, "z"); k.bronze[1].at(b, 0, 1.72, 0.2, 0, [0.16, 0.24, 0.1])
  k.crown.at(b, 0, 2.86, 0.42, 0, [0.92, 0.92, 1.4]); b.box("stone", -0.5, 0.5, F, F + 0.14, 0.3, 0.75, "y"); b.box("stone", -1.4, 1.4, -0.1, 0.28, 0.7, 1.15, "y"); b.box("stone", -1.4, 1.4, -0.1, 0.12, 1.15, 1.6, "y"); for (const q of [-1, 1]) b.geo("stone", new THREE.SphereGeometry(0.13, 10, 8), q * 0.62, F + 0.1, 0.42)
  // ---- two lions of bronze on stone, bells between stone posts, pillars with metal flags, a low fence
  for (const q of [-1, 1]) {
    b.push(q * 1.95, 0, 1.75); plinth(b, 0.56, 0.95, -0.8, 0.7); k.bronze[0].at(b, 0, 0.96, 0, q * -0.08, 0.92); b.pop()
    b.push(q * 3.95, 0, 2.15); for (const e of [-1, 1]) { b.box("stone", e * 0.82 - 0.15, e * 0.82 + 0.15, -0.1, 2.05, -0.15, 0.15, "y", [0.7, 1]); b.box("stone", e * 0.82 - 0.2, e * 0.82 + 0.2, -0.1, 0.22, -0.2, 0.2, "y"); b.box("stone", e * 0.82 - 0.22, e * 0.82 + 0.22, 1.86, 2.05, -0.19, 0.19) } b.box("stone", -1.12, 1.12, 2.05, 2.3, -0.2, 0.2); b.box("stone", -1.22, 1.22, 2.3, 2.42, -0.26, 0.26); tinted(b, [0.6, 0.54, 0.4], () => b.lathe("brass", [[0.03, 2.08], [0.04, 1.92], [0.14, 1.88], [0.22, 1.76], [0.25, 1.5], [0.32, 1.32], [0.34, 1.26], [0.26, 1.28]], 22)); b.box("stone", -0.5, 0.5, -0.1, 0.2, -0.3, 0.3, "y"); b.pop()
    b.push(q * 5.55, 0, 2.1); b.box("stone", -0.26, 0.26, -0.1, 0.35, -0.26, 0.26, "y"); b.lathe("stone", [[0.2, 0.35], [0.18, 0.5], [0.17, 2.3], [0.22, 2.36], [0.16, 2.44], [0.3, 2.6], [0.32, 2.68], [0.1, 2.72]], 8); tinted(b, [0.72, 0.62, 0.44], () => { b.lathe("brass", [[0.12, 2.7], [0.1, 2.86], [0.16, 3.0], [0.1, 3.14], [0.03, 3.2], [0.028, 5.5], [0.07, 5.56], [0.03, 5.7], [0.01, 5.9]], 10); for (const y of [4.25, 4.95]) for (let i = 0; i < 6; i++) { const e = (t: number, v: number): V3 => [q * (0.03 + t * 1.05), y + v * (1 - t) * 0.62 - t * 0.12, 0.06 * Math.sin(t * 5 + y)], p = [e(i / 6, 0), e((i + 1) / 6, 0), e((i + 1) / 6, 1), e(i / 6, 1)], uv = [0, 0, 1, 0, 1, 1, 0, 1]; b.quad("brass", p[0], p[1], p[2], p[3], uv); b.quad("brass", p[3], p[2], p[1], p[0], uv) } }); b.pop()
    const x0 = q > 0 ? 5.85 : -7.2, x1 = q > 0 ? 7.2 : -5.85; b.box("stone", x0, x1, -0.1, 0.62, 1.98, 2.22, "y", [0.7, 1]); b.box("planks", x0, x1, 0.78, 0.86, 2.06, 2.14); for (const e of [x0 + 0.15, (x0 + x1) / 2, x1 - 0.15]) b.box("planks", e - 0.05, e + 0.05, 0.62, 0.9, 2.05, 2.15)
  }
  // ---- first floor: the five gilt windows, a single one on the left, a painting hung out on the right
  b.push(0, 4.36, 0); giltWindow(b, 5, 0.56, 0.92, k.crown, 0.62); b.pop(); b.push(-4.55, 4.42, 0); giltWindow(b, 1, 0.62, 0.8, k.crown, 0.44); b.pop(); for (const q of [-1, 1]) o.small.at(b, q * 3.05, 4.42, 0, 0, 1.25); o.small.at(b, 4.35, 4.42, 0, 0, 1.25); b.box("wood", 5.0, 5.92, 5.52, 5.57, 0, 0.1); picture(b, 3, 5.46, 4.9, 0.06, 0.82, 1.2); b.box("wood", 5.0, 5.92, 4.24, 4.29, 0.02, 0.1)
  // ---- under the roof: carved windows and a dark opening in the middle
  b.box("glow", -0.34, 0.34, 6.1, 7.05, 0, 0.02, "zxXyY"); for (const q of [-1, 1]) b.jamb("vine", q * 0.42 - 0.08, q * 0.42 + 0.08, 6.05, 7.1, 0, 0.12); b.frieze("rope", -0.7, 0.7, 7.1, 7.22, 0, 0.18); b.frieze("petals", -0.6, 0.6, 5.98, 6.08, 0, 0.16); for (const x of [-4.6, -2.0, 2.0, 4.6]) o.small.at(b, x, 6.2, 0, 0, [1.45, 1.35, 1.1])
}
/** the lattice that closes the space between the wall and the eaves of the upper roofs; h: half the wall, y: height of the eaves */
export function lattice(b: Batch, h: number, y: number, out: number, bays: number) {
  const y0 = y - out * 0.98, y1 = y - 0.12, z0 = 0.12, z1 = out * 0.74, e = z1 * 0.92; const L = Math.hypot(y1 - y0, z1 - z0), at = (u: number, v: number, o: number): V3 => [u, y0 + (y1 - y0) * v - o * 0.4, z0 + (z1 - z0) * v + o]
  // slats crossing each other before a dark hollow; the lattice picture would light up at night like a window
  tinted(b, [0.55, 0.45, 0.4], () => b.quad("wood", at(-h, 0, 0), at(h, 0, 0), at(h + e, 1, 0), at(-h - e, 1, 0), [0, 0, 2 * h, 0, 2 * h + e, L, -e, L], 0.4))
  tinted(b, [2.6, 1.75, 1.2], () => { for (const d of [-1, 1]) for (let c = -h - e - L; c <= h + e + L; c += 0.17) { let v0 = 0, v1 = 1; for (const q of [-1, 1]) { const k = q * d * L - e, r = h - q * c; /* k v <= r keeps the slat inside */ if (Math.abs(k) < 1e-4) { if (r < 0) v1 = -1 } else if (k > 0) v1 = Math.min(v1, r / k); else v0 = Math.max(v0, r / k) } if (v1 - v0 < 0.03) continue; const w = 0.021, o = d > 0 ? 0.02 : 0.028, u = (v: number) => c + d * L * v; b.quad("planks", at(u(v0) - w, v0, o), at(u(v0) + w, v0, o), at(u(v1) + w, v1, o), at(u(v1) - w, v1, o), [0, 0, 0, 0.05, 1.4, 0.05, 1.4, 0], [0.95, 0.95, 0.6, 0.6]) } })
  tinted(b, [3.4, 1.45, 0.95], () => { for (const [v, r] of [[0, 0.05], [0.24, 0.035], [1, 0.05]]) { const yy = y0 + (y1 - y0) * v, zz = z0 + (z1 - z0) * v, x = h + e * v; b.box("planks", -x, x, yy - r, yy + r, zz - 0.02, zz + 0.05, "z") } for (let i = 0; i <= bays; i++) { const u = (i / bays) * 2 - 1, a: V3 = [u * h, y0, z0 + 0.03], c: V3 = [u * (h + e), y1, z1 + 0.03], r = 0.045; b.quad("planks", [a[0] - r, a[1], a[2]], [a[0] + r, a[1], a[2]], [c[0] + r, c[1], c[2]], [c[0] - r, c[1], c[2]], [0, 0, 0, 0.1, 1, 0.1, 1, 0]) } })
}
