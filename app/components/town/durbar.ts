// The monuments round the two squares, each at its real place and facing its real way (places.ts). Shapes follow photographs;
// sizes come from the outlines on the map. The Golden Gate and the Palace of Fifty-five Windows have files of their own.
import * as THREE from "three"
import { caps, gable, pagoda, slope, strutAt, valance, type Batch, type Mat, type Openings, type Stamp, type Stamps, type V3 } from "./kit"
import { bhairavFront, lattice, museum, type Keepers } from "./fronts"
import { falcha, lionPair } from "./falcha"
import { fasidega } from "./fasidega"
import { BHAIRAV, CAFE, CORNERS, DABALI, DOME, DURBAR, LIONS, PALACE_TURN, PONDS, REST, SMALL, TAHA, WESTGATE } from "./places"

type P2 = [number, number]
/** corners seen from above, each side running left to right for somebody who stands in front of it */
const rect = (w: number, d: number): P2[] => [[-w, d], [w, d], [w, -d], [-w, -d]]
const ngon = (n: number, apothem: number): P2[] => Array.from({ length: n }, (_, i) => { const a = ((i - 0.5) / n) * Math.PI * 2, r = apothem / Math.cos(Math.PI / n); return [Math.sin(a) * r, Math.cos(a) * r] })
/** calls f for every side, with the side's middle as origin and z pointing outwards */
function sides(b: Batch, ring: P2[], f: (half: number, i: number) => void) { ring.forEach(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; b.push((x + u) / 2, 0, (z + v) / 2, Math.atan2(-(v - z), u - x)); f(Math.hypot(u - x, v - z) / 2, i); b.pop() }) }
/** upright walls on any outline */
function walls(b: Batch, mat: Mat, ring: P2[], y0: number, y1: number, sh: [number, number] = [0.8, 1]) { sides(b, ring, (h) => b.box(mat, -h, h, y0, y1, -0.3, 0, "xXyYz", sh)) }
/** a level slab on any outline, with a moulded edge */
function slab(b: Batch, ring: P2[], y0: number, y1: number, mat: Mat = "dachi", cap: Mat = "stone") {
  walls(b, mat, ring, y0, y1 - 0.12, [0.7, 0.98]); sides(b, ring, (h) => { b.box(cap, -h - 0.03, h + 0.03, y1 - 0.12, y1, -0.4, 0.07, "xXz"); b.box(cap, -h, h, y0 - 0.02, y0 + 0.1, -0.1, 0.05, "xXz", [0.7, 0.9]) })
  for (let i = 1; i < ring.length - 1; i++) { const p = [ring[0], ring[i], ring[i + 1]].map(([x, z]) => [x, y1 - 0.004, z] as V3); b.quad("paving", p[0], p[1], p[2], p[2], p.concat([p[2]]).flatMap(([x, , z]) => [x / 1.7, z / 1.7]), 0.95) }
}
/** hipped roof over any outline: outer = eaves, inner = where it meets the storey above, wall = the storey below */
function roof(b: Batch, s: Stamps, outer: P2[], inner: P2[], wall: P2[], y: number, rise: number, o: { struts: number; valance?: Mat; metal?: boolean }) {
  outer.forEach((a, i) => { const r = outer[(i + 1) % outer.length], c = inner[(i + 1) % outer.length], d = inner[i], t = y + rise; if (o.metal) { const t0 = b.tint; b.tint = i % 2 ? [0.2, 0.25, 0.31] : [0.52, 0.42, 0.3]; b.quad("gold", [a[0], y, a[1]], [r[0], y, r[1]], [c[0], t, c[1]], [d[0], t, d[1]], [0, 0, 1, 0, 1, 1, 0, 1]); b.tint = t0 } else slope(b, [a[0], y, a[1]], [r[0], y, r[1]], [c[0], t, c[1]], [d[0], t, d[1]], { sag: rise * 0.05 })
    b.quad("planks", [r[0], y - 0.08, r[1]], [a[0], y - 0.08, a[1]], [d[0], t - 0.1, d[1]], [c[0], t - 0.1, c[1]], [0, 0, 5, 0, 3, 3, 0.3, 3], [0.9, 0.9, 0.38, 0.38]); if (!o.metal) caps(b, s, [r[0], y + 0.05, r[1]], [c[0], t + 0.03, c[1]], 1.1) })
  sides(b, outer, (h) => { b.frieze("vine", -h, h, y - 0.2, y - 0.05, -0.1, -0.02); if (o.valance) valance(b, o.valance, -h, h, y - 0.19, -0.01, 0.26); for (let x = -h + 0.35; x < h; x += 0.7) s.bell.at(b, x, y - 0.22, -0.03) })
  const reach = (i: number) => { const n = outer.length, m = (q: P2[]) => { const a = q[i], c = q[(i + 1) % n]; return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2] }, [p, q] = [m(outer), m(wall)], [u] = [m(inner)]; return [Math.hypot(p[0] - q[0], p[1] - q[1]), Math.hypot(p[0] - u[0], p[1] - u[1])] }
  sides(b, wall, (h, i) => { const [out, run] = reach(i), tan = rise / run, pitch = Math.atan(tan); for (let k = 0, n = Math.max(3, Math.round(h / 0.24)); k <= n; k++) s.rafter.at(b, -h + (2 * h * k) / n, y - 0.13 + (out / 2) * tan, out / 2, 0, [1.1, 1.2, out / Math.cos(pitch)], pitch); for (let k = 0; k < o.struts; k++) strutAt(b, s, -h + (2 * h * (k + 0.5)) / o.struts, y - 0.06 + out * 0.2 * tan, out * 0.8, 0) })
  wall.forEach(([x, z], i) => { const e = outer[i], L = Math.hypot(e[0] - x, e[1] - z); b.push(x, 0, z, Math.atan2(e[0] - x, e[1] - z)); strutAt(b, s, 0, y - 0.04, L * 0.78, 0); b.pop() })
}
const CLAY: V3 = [1.22, 0.78, 0.64], SAND: V3 = [2.0, 1.66, 1.2]
const finial = (b: Batch, x: number, y: number, z: number, k = 1) => { b.push(x, y, z, 0, k); b.lathe("gold", [[0.3, -0.1], [0.34, 0], [0.2, 0.08], [0.25, 0.2], [0.34, 0.42], [0.28, 0.6], [0.13, 0.76], [0.19, 0.84], [0.09, 0.95], [0.12, 1.05], [0.05, 1.2], [0.07, 1.3], [0.012, 1.7]], 18); b.pop() }

/** a tower drawn as one outline that grows and shrinks: rows of [size, height] */
function loft(b: Batch, mat: Mat, ring: P2[], rows: [number, number][], tile = 2.4) {
  const n = ring.length, at = ([r, y]: [number, number], i: number): V3 => [ring[i % n][0] * r, y, ring[i % n][1] * r], deep = ring.map(([x, z]) => Math.max(Math.abs(x), Math.abs(z))), dark = deep.map((d) => 0.72 + 0.3 * d); let u = 0
  for (let i = 0; i < n; i++) { const c = ring[(i + 1) % n], len = Math.hypot(c[0] - ring[i][0], c[1] - ring[i][1]); for (let j = 0; j < rows.length - 1; j++) { const p = rows[j], q = rows[j + 1], w = len * p[0]; b.quad(mat, at(p, i), at(p, i + 1), at(q, i + 1), at(q, i), [u / tile, p[1] / tile, (u + w) / tile, p[1] / tile, (u + w) / tile, q[1] / tile, u / tile, q[1] / tile], q[0] > p[0] + 0.01 ? 0.5 : [dark[i], dark[(i + 1) % n], dark[(i + 1) % n], dark[i]]) } u += len * rows[0][0] }
}
/** square with stepped corners, so that ribs run up the tower; one metre from the middle to each face */
const RIBS: P2[] = [0, 1, 2, 3].flatMap((q) => ([[-0.5, 1], [0.5, 1], [0.5, 0.9], [0.76, 0.9], [0.76, 0.76], [0.9, 0.76], [0.9, 0.5]] as P2[]).map(([x, z]) => { const a = (q * Math.PI) / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [x * c + z * s, -x * s + z * c] as P2 }))
const mould = (h: number, y: number, t: number, o = 0.07): [number, number][] => [[h, y], [h + o, y + t * 0.18], [h + o, y + t * 0.42], [h + o * 0.35, y + t * 0.55], [h + o * 1.5, y + t * 0.72], [h + o * 1.5, y + t], [h, y + t]]
/** a stone temple of the shikhara kind: stepped plinth, open walk with pillars, small pavilions, curved tower */
function shikhara(b: Batch, o: { steps: [number, number][]; cella: number; pillars?: number; base: number; wall: number; tower: number; mat?: Mat; turrets?: number; stairs?: number; gold?: boolean }) {
  const mat = o.mat ?? "stone", c = o.cella; let y = 0
  for (const [h, t] of o.steps) { loft(b, mat, rect(1, 1), [[h, y - 0.1], ...mould(h, y, t * 0.4), [h - 0.04, y + t * 0.62], ...mould(h - 0.04, y + t * 0.62, t * 0.38, 0.05)]); b.box(mat, -h, h, y + t - 0.01, y + t, -h, h, "yxXzZ", [0.95, 0.95]); y += t }
  if (o.stairs) { const w = o.stairs, f = o.steps[0][0], top = f - 1.2, n = Math.round(y / 0.2); for (let i = 0; i < n; i++) { const z = f + 0.9 - ((f + 0.9 - top) * i) / n; b.box(mat, -w, w, -0.1, (y * (i + 1)) / n, top - 0.4, z, "yzxX", [0.7, 1]) } for (const q of [-1, 1]) b.box(mat, q * (w + 0.18) - 0.18, q * (w + 0.18) + 0.18, -0.1, y * 0.55, f - 0.3, f + 0.8, "yz", [0.72, 1]) }
  const w = o.wall; loft(b, mat, RIBS, [[c, y], ...mould(c, y, 0.4), [c, y + w * 0.45], [c, y + w]]); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.box("glow", -c * 0.24, c * 0.24, y + 0.35, y + w * 0.78, c, c + 0.02, "zxXyY"); for (const e of [-1, 1]) b.box(mat, e * c * 0.33 - c * 0.09, e * c * 0.33 + c * 0.09, y + 0.3, y + w * 0.8, c, c + 0.14, "z", [0.8, 1]); b.box(mat, -c * 0.5, c * 0.5, y + w * 0.8, y + w * 0.9, c, c + 0.22, "z"); b.pop() }
  // pillars round the walk, with a ledge on top
  if (o.pillars) { const a = o.base, n = o.pillars; for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); for (let i = 0; i < n; i++) { const x = -a + 0.22 + ((2 * a - 0.44) * i) / n; b.push(x, y, a - 0.22); b.lathe(mat, [[0.2, 0], [0.2, 0.22], [0.13, 0.3], [0.13, w * 0.42], [0.17, w * 0.45], [0.13, w * 0.5], [0.12, w * 0.8], [0.2, w * 0.86], [0.26, w * 0.96], [0.26, w]], 8); b.pop() } b.pop() } }
  const a = o.base; loft(b, mat, rect(1, 1), [[c * 0.7, y + w - 0.02], [a - 0.3, y + w - 0.02], [a, y + w], [a + 0.05, y + w + 0.16], [a + 0.24, y + w + 0.24], [a + 0.24, y + w + 0.34], [a, y + w + 0.5], [a - 0.5, y + w + 0.56], [c * 0.8, y + w + 0.58]]); y += w + 0.5
  // pavilions on the corners and over the four sides
  if (o.turrets) { const k = o.turrets, d = a - k * 0.75; for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { b.push(x * d, y, z * d, 0, k); loft(b, mat, rect(1, 1), [[0.52, -0.1], [0.52, 0.12], [0.42, 0.16], [0.42, 1.0], [0.56, 1.08], [0.56, 1.18], [0.4, 1.24]]); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.box("glow", -0.2, 0.2, 0.22, 0.86, 0.42, 0.43, "zxXyY"); b.pop() } b.lathe(mat, [[0.42, 1.2], [0.46, 1.34], [0.4, 1.56], [0.24, 1.76], [0.12, 1.84], [0.17, 1.9], [0.06, 2.0], [0.08, 2.08], [0.01, 2.3]], 12); b.pop() } }
  // the tower: five storeys of ribs, each closed by a ledge
  const T = o.tower, c0 = c * 1.02, r = (t: number) => c0 * (1 - 0.66 * Math.pow(t, 1.9)), rows: [number, number][] = [], n = 7; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, y0 = y + T * t0, h = T / n; rows.push([r(t0), y0], [r(t0 + (t1 - t0) * 0.5), y0 + h * 0.5], [r(t1), y0 + h * 0.86], [r(t1) + 0.09, y0 + h * 0.9], [r(t1) + 0.09, y0 + h * 0.98]) } loft(b, mat, RIBS, rows); y += T
  const e = r(1); b.lathe(mat, [[e * 1.02, -0.02], [e * 1.5, 0.12], [e * 1.62, 0.28], [e * 1.45, 0.44], [e * 0.7, 0.55], [e * 0.9, 0.66], [e * 0.4, 0.8]], 20, 0, y, 0); finial(b, 0, y + 0.72, 0, 0.62 * Math.max(0.7, e / 0.7)); return y
}

/** King Bhupatindra Malla, kneeling with folded hands on his pillar and looking at the gate he did not live to see */
function king(b: Batch) {
  b.tint = SAND; b.box("stone", -1.35, 1.35, -0.1, 0.35, -1.35, 1.35, "y", [0.7, 1]); b.box("stone", -1.05, 1.05, 0.35, 0.75, -1.05, 1.05, "y", [0.78, 1]); b.tint = [0.72, 0.58, 0.4]; loft(b, "granite", rect(1, 1), [[0.62, 0.7], ...mould(0.62, 0.75, 0.5), [0.44, 1.3], [0.41, 5.3], [0.5, 5.36], [0.5, 5.5], [0.4, 5.55]])
  // lotus capital: a ring of buds below, broad petals above
  b.lathe("granite", [[0.4, 5.5], [0.62, 5.62], [0.62, 5.72], [0.8, 5.86], [1.06, 6.05], [1.2, 6.3], [1.2, 6.5], [1.12, 6.64], [1.14, 6.66], [1.14, 6.82], [0.2, 6.84]], 32)
  const ball = new THREE.SphereGeometry(1, 14, 10); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.geo("granite", ball, Math.sin(a) * 0.68, 5.66, Math.cos(a) * 0.68, a, [0.14, 0.17, 0.12]) } for (const [n, r, y, k] of [[18, 1.04, 6.05, 0.2], [18, 1.17, 6.36, 0.2]] as const) for (let i = 0; i < n; i++) { const a = ((i + (y > 6.2 ? 0.5 : 0)) / n) * Math.PI * 2; b.geo("granite", ball, Math.sin(a) * r, y, Math.cos(a) * r, a, [k * 0.95, k * 1.05, 0.07]) }
  // the snake round the neck of the pillar
  b.tint = [1, 1, 1]; const coil = new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => { const a = i * 0.62; return new THREE.Vector3(Math.sin(a) * 0.6, 5.02 + i * 0.018 + (i > 22 ? (i - 22) * 0.12 : 0), Math.cos(a) * 0.6) })); b.tint = [0.7, 0.62, 0.5]; b.geo("gold", new THREE.TubeGeometry(coil, 90, 0.075, 7)); b.tint = [1, 1, 1]
  // throne with four small lions, then the king
  b.box("gold", -0.72, 0.72, 6.82, 6.9, -0.72, 0.72); b.box("wood", -0.6, 0.6, 6.9, 7.16, -0.6, 0.6); b.box("gold", -0.68, 0.68, 7.16, 7.24, -0.68, 0.68); for (const x of [-0.62, 0.62]) for (const z of [-0.62, 0.62]) { b.geo("gold", ball, x, 7.0, z, 0, [0.09, 0.13, 0.11]); b.geo("gold", ball, x, 7.15, z + Math.sign(z) * 0.05, 0, 0.075) }
  b.push(0, 7.24, 0, 0, 1.12); b.geo("gold", ball, 0, 0.12, 0.02, 0, [0.42, 0.14, 0.36]); for (const q of [-1, 1]) b.geo("gold", ball, q * 0.24, 0.13, 0.2, q * 0.5, [0.14, 0.12, 0.26]); b.lathe("gold", [[0.24, 0.1], [0.21, 0.25], [0.17, 0.4], [0.2, 0.58], [0.23, 0.7], [0.19, 0.78], [0.08, 0.82], [0.075, 0.9]], 18); b.geo("gold", ball, 0, 1.0, 0.02, 0, [0.115, 0.14, 0.125])
  b.tint = [0.82, 0.7, 0.55]; b.geo("gold", new THREE.TorusGeometry(0.105, 0.05, 8, 18), 0, 1.09, 0, 0, 1, Math.PI / 2 - 0.2); b.geo("gold", ball, 0, 1.15, -0.02, 0, [0.12, 0.08, 0.12]); b.geo("gold", ball, 0, 1.2, -0.12, 0, [0.05, 0.13, 0.08], -0.5); b.tint = [1, 1, 1]
  for (const q of [-1, 1]) { const arm = new THREE.CatmullRomCurve3([[q * 0.21, 0.7, 0], [q * 0.29, 0.52, 0.06], [q * 0.22, 0.44, 0.2], [q * 0.06, 0.55, 0.3], [q * 0.02, 0.7, 0.32]].map((p) => new THREE.Vector3(...(p as V3)))); b.geo("gold", new THREE.TubeGeometry(arm, 16, 0.055, 8)) } b.pop()
  // parasol
  b.box("gold", -0.02, 0.02, 7.2, 9.25, -0.42, -0.38); for (const [r, y] of [[0.46, 9.1], [0.33, 9.28], [0.22, 9.44]]) b.lathe("gold", [[r, y], [r, y + 0.05], [r * 0.55, y + 0.17], [0.03, y + 0.2]], 20, 0, 0, -0.3); b.lathe("gold", [[0.05, 9.6], [0.08, 9.7], [0.02, 9.85]], 10, 0, 0, -0.3)
}

/** Chyasilin Mandap, the pavilion with eight corners */
function mandap(b: Batch, s: Stamps, o: Openings) {
  slab(b, ngon(8, 4.25), -0.1, 0.62); slab(b, ngon(8, 3.55), 0.62, 1.12); const e = ngon(8, 2.95), F = 1.12, H = 2.5, U = F + H
  e.forEach(([x, z]) => o.post.at(b, x * 0.97, F, z * 0.97, Math.atan2(x, z), [1.2, H / 2.1, 1.2])); for (const [x, z] of ngon(4, 1.05)) o.post.at(b, x, F, z, 0, [1.5, H / 2.1, 1.5])
  sides(b, e, (h) => { b.frieze("vine", -h, h, U - 0.02, U + 0.2, -0.14, 0.1, true); b.frieze("petals", -h - 0.04, h + 0.04, U + 0.2, U + 0.32, -0.1, 0.2); b.frieze("niches", -h, h, U + 0.32, U + 0.62, -0.1, 0.12); b.frieze("rope", -h - 0.04, h + 0.04, U + 0.62, U + 0.7, -0.1, 0.18); for (const q of [-0.5, 0.5]) o.tiki.at(b, q * h, U + 0.74, 0.0, 0, [0.92, 1.05, 1]); b.box("wood", -h, h, U + 0.7, U + 2.52, -0.1, -0.02, "z", [0.6, 0.35]); b.box("planks", -h, h, U + 0.05, U + 0.1, -2.6, 0, "Y", [0.4, 0.4]) })
  const w = ngon(8, 2.95); roof(b, s, ngon(8, 4.75), ngon(8, 1.5), w, U + 1.75, 1.55, { struts: 1, valance: "red" }); const t = U + 3.2; walls(b, "wood", ngon(8, 1.46), t - 0.2, t + 2.0, [0.9, 0.4]); sides(b, ngon(8, 1.46), (h) => { b.frieze("niches", -h, h, t, t + 0.24, -0.1, 0.05); o.small.at(b, 0, t + 0.42, 0, 0, [1.1, 1.25, 1]) }); roof(b, s, ngon(8, 2.75), ngon(8, 0.16), ngon(8, 1.46), t + 1.45, 1.25, { struts: 1, valance: "red" }); finial(b, 0, t + 2.72, 0, 0.8)
}

/** Bhairavnath: three roofs over a rectangle, the top one of gilt copper with seven points, its front in fronts.ts */
function bhairavnath(b: Batch, s: Stamps, o: Openings, k: Keepers) { const RED: V3 = [1.95, 0.86, 0.6]
  const { w, d } = BHAIRAV; slab(b, rect(w + 0.7, d + 0.7), -0.1, 0.45); b.tint = RED; walls(b, "dachi", rect(w, d), 0.45, 8.15, [0.75, 0.6]); b.tint = [1, 1, 1]
  sides(b, rect(w, d), (h, i) => { b.frieze("petals", -h - 0.05, h + 0.05, 3.3, 3.46, -0.1, 0.12); b.frieze("niches", -h - 0.05, h + 0.05, 3.46, 3.74, -0.1, 0.2); b.frieze("rope", -h - 0.1, h + 0.1, 3.74, 3.84, -0.1, 0.3); b.box("dachi", -h - 0.12, h + 0.12, 3.84, 3.95, -0.1, 0.36, "z")
    b.frieze("petals", -h - 0.04, h + 0.04, 5.72, 5.84, -0.1, 0.1); b.frieze("rope", -h - 0.08, h + 0.08, 5.84, 5.92, -0.1, 0.18); b.box("dachi", -h - 0.1, h + 0.1, 5.92, 6.0, -0.1, 0.24, "z"); if (i) for (const q of [-0.66, 0, 0.66]) { o.tiki.at(b, q * h, 1.45, 0, 0, [1.05, 1, 1.1]); o.tiki.at(b, q * h, 4.45, 0, 0, 1.02) } else for (const q of [-0.84, -0.66, 0.66, 0.84]) o.small.at(b, q * h, 1.5, 0, 0, [1.15, 1.6, 1]) })
  b.push(0, 0, d); bhairavFront(b, o, k); b.pop()
  // long beams of the chariot, stacked along the north side
  for (let i = 0; i < 9; i++) { const y = 0.5 + Math.floor(i / 4) * 0.3, z = -d + 1 + (i % 4) * 0.36; b.push(-w - 1.05 - (i % 4) * 0.34, y, z * 0.3, Math.PI / 2 + 0.03 * ((i * 7) % 5) - 0.06); b.tint = [1.3, 1.1, 0.95]; b.box("planks", -2.9 + (i % 3) * 0.3, 2.7 - (i % 2) * 0.5, 0, 0.27, -0.15, 0.15); b.pop() } b.tint = [1.3, 0.92, 0.72]
  roof(b, s, rect(w + 2.25, d + 2.25), rect(w - 2.0, d - 2.0), rect(w, d), 7.0, 2.35, { struts: 7, valance: "red" }); b.tint = [1, 1, 1]
  const w2 = rect(w - 2.0, d - 2.0); b.tint = RED; walls(b, "dachi", w2, 9.1, 12.65, [0.9, 0.5]); b.tint = [1, 1, 1]; sides(b, w2, (h) => { b.frieze("niches", -h, h, 9.4, 9.74, -0.1, 0.1); b.frieze("rope", -h - 0.05, h + 0.05, 9.74, 9.84, -0.1, 0.18); for (const q of [-0.66, 0, 0.66]) o.small.at(b, q * h, 10.15, 0, 0, 1.25) }); b.tint = [1.3, 0.92, 0.72]; roof(b, s, rect(w - 0.1, d - 0.1), rect(w - 3.6, d - 3.4), w2, 11.7, 1.9, { struts: 5, valance: "red" }); b.tint = [1, 1, 1]; sides(b, w2, (h, i) => lattice(b, h, 11.7, 1.9, i % 2 ? 5 : 8))
  const w3 = rect(w - 3.6, d - 3.4); b.tint = RED; walls(b, "dachi", w3, 13.4, 16.2, [0.9, 0.5]); b.tint = [1, 1, 1]; sides(b, w3, (h, i) => { b.frieze("niches", -h, h, 13.65, 13.95, -0.1, 0.09); for (const q of [-0.5, 0.5]) o.small.at(b, q * h, 14.3, 0); lattice(b, h, 15.45, 1.7, i % 2 ? 4 : 6) }); roof(b, s, rect(w - 1.9, d - 1.7), rect(1.5, 0.12), w3, 15.45, 1.75, { struts: 4, metal: true })
  b.box("gold", -1.7, 1.7, 17.1, 17.28, -0.14, 0.14, ""); for (let i = -3; i <= 3; i++) finial(b, i * 0.5, 17.3, 0, i ? 0.5 : 0.85)
  // the long gilt ribbon down which the god comes to earth
  { const p: [number, number][] = [[17.0, 0.4], [15.35, d - 1.5], [13.4, d - 0.4], [11.62, d + 0.02], [9.2, d + 0.9]]; for (let i = 0; i < p.length - 1; i++) b.quad("gold", [-0.16, p[i + 1][0], p[i + 1][1] + 0.12], [0.16, p[i + 1][0], p[i + 1][1] + 0.12], [0.16, p[i][0], p[i][1] + 0.12], [-0.16, p[i][0], p[i][1] + 0.12], [0, 0, 1, 0, 1, 1, 0, 1], i % 2 ? 0.9 : 1.05) }
  // wheels of the festival chariot, leaning on the side towards Nyatapola
  for (const [x, l] of [[-1.6, 0.2], [0.9, 0.24], [3.1, 0.18]]) { b.push(w + 0.75, 1.12, x, Math.PI / 2, 1, -l); b.tint = [1.5, 1.05, 0.8]; b.geo("planks", new THREE.CylinderGeometry(1.1, 1.1, 0.2, 30).rotateX(Math.PI / 2)); b.geo("planks", new THREE.CylinderGeometry(0.3, 0.3, 0.34, 16).rotateX(Math.PI / 2)); b.tint = [0.5, 0.5, 0.52]; b.geo("granite", new THREE.TorusGeometry(1.1, 0.06, 6, 34)); b.tint = [1, 1, 1]; b.pop() }
}

/** a small brick shrine of the kind that guards the corners of Nyatapola: a box with one arched niche and a stepped spire. Faces +z */
export function cornerShrine(b: Batch, s: Stamps) {
  b.box("stone", -0.95, 0.95, -0.1, 0.32, -0.95, 0.95, "y", [0.75, 1]); b.tint = CLAY; b.box("dachi", -0.72, 0.72, 0.32, 0.85, -0.72, 0.72, "y", [0.75, 1]); b.tint = [1, 1, 1]; b.box("stone", -0.8, 0.8, 0.85, 0.97, -0.8, 0.8)
  const a = 0.44, y0 = 0.97, y1 = 2.3, arch = (x: number) => y0 + 0.74 + Math.sqrt(Math.max(0, 1 - (x / a) ** 2)) * 0.42; b.tint = CLAY
  for (const q of [-1, 1]) b.box("dachi", Math.min(q * a, q * 0.7), Math.max(q * a, q * 0.7), y0, y1, -0.7, 0.42, "yY", [0.82, 1]); b.box("dachi", -a, a, y0, y1, -0.7, -0.45, "yYxXz", [0.42, 0.3]); b.box("dachi", -0.7, 0.7, y0, y1, -0.7, -0.6, "yYZ")
  for (let i = 0; i < 10; i++) { const x0 = -a + (2 * a * i) / 10, x1 = x0 + (2 * a) / 10; b.quad("dachi", [x0, arch(x0), 0.42], [x1, arch(x1), 0.42], [x1, y1, 0.42], [x0, y1, 0.42], [x0, arch(x0), x1, arch(x1), x1, y1, x0, y1], 1); b.quad("dachi", [x0, arch(x0), -0.45], [x1, arch(x1), -0.45], [x1, arch(x1), 0.42], [x0, arch(x0), 0.42], [x0, 0, x1, 0, x1, 0.8, x0, 0.8], 0.5) }
  b.tint = [1, 1, 1]; for (const q of [-1, 1]) b.jamb("rope", q * 0.52 - 0.05, q * 0.52 + 0.05, y0, y1 - 0.35, 0.4, 0.48)
  // cornice, then a spire in steps, each with its corners turned up
  b.tint = CLAY; for (const [h, y, t] of [[0.8, 2.3, 0.08], [0.9, 2.38, 0.07], [0.99, 2.45, 0.08]]) b.box("dachi", -h, h, y, y + t, -h, Math.max(h * 0.82, 0.76), "", [0.9, 1])
  for (const [h, k, y, t] of [[0.92, 0.5, 2.53, 0.4], [0.62, 0.3, 3.1, 0.32]]) { for (let i = 0; i < 6; i++) { const e = h + ((k - h) * i) / 6; b.box("dachi", -e, e, y + (t * i) / 6, y + (t * (i + 1)) / 6, -e, e, i ? "y" : "", [0.8, 1.05]) } for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { b.push(x * h * 0.93, y, z * h * 0.93, Math.atan2(x, z)); b.box("dachi", -0.05, 0.05, 0, 0.2, -0.1, 0.12, "y", [0.8, 1.1]); b.pop() } }
  b.box("dachi", -0.48, 0.48, 2.92, 3.1, -0.48, 0.48, "y", [0.75, 1]); b.tint = [1, 1, 1]; finial(b, 0, 3.42, 0, 0.42); void s
}

/** a domed shrine as they stand beside the Golden Gate (brick) and by Siddhi Laxmi (stone dome) */
function domed(b: Batch, o: Openings, h: number, dome: Mat, tint: V3) {
  b.box("stone", -1.35, 1.35, -0.1, 0.3, -1.35, 1.35, "y", [0.7, 1]); b.tint = tint; loft(b, "dachi", RIBS, [[1.2, 0.3], [1.2, 0.5], [1.1, 0.55], [1.1, h], [1.24, h + 0.1], [1.24, h + 0.2], [1.36, h + 0.28], [1.36, h + 0.38], [1.1, h + 0.46], [0.2, h + 0.5]]); if (dome !== "dachi") b.tint = dome === "white" ? [0.8, 0.77, 0.7] : [1.1, 1.02, 0.9]
  b.lathe(dome, [[1.16, h + 0.44], [1.2, h + 0.62], [1.12, h + 0.95], [0.9, h + 1.25], [0.95, h + 1.3], [0.7, h + 1.52], [0.74, h + 1.57], [0.46, h + 1.74], [0.5, h + 1.8], [0.24, h + 1.95], [0.1, h + 2.0]], 28); b.tint = [1, 1, 1]
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); (q ? o.tiki : o.door).at(b, 0, q ? 0.95 : 0.34, 1.1, 0, q ? [0.95, 1.1, 1] : [0.78, (h - 0.5) / 1.95, 1]); b.pop() } finial(b, 0, h + 1.95, 0, 0.5)
}

/** the great bell of Taleju (1737), rung for the goddess: high on a block of stone, between two square pillars under one roof */
function talejuBell(b: Batch, s: Stamps) {
  const H = 2.55; b.tint = SAND; for (let i = 0; i < 6; i++) b.box("stone", -2.5 + i * 0.025, 2.5 - i * 0.025, -0.1 + (i * (H + 0.1)) / 6, -0.1 + ((i + 1) * (H + 0.1)) / 6 - 0.012, -1.75 + i * 0.025, 1.75 - i * 0.025, "y", [0.82, 1]); b.box("stone", -2.6, 2.6, H - 0.02, H + 0.12, -1.85, 1.85, "", [0.9, 1.05])
  for (const q of [-1, 1]) { b.push(q * 1.25, H + 0.12, 0); b.box("stone", -0.46, 0.46, 0, 0.3, -0.46, 0.46, "y"); b.box("stone", -0.36, 0.36, 0.3, 3.7, -0.36, 0.36, "yY", [0.9, 1]); b.box("stone", -0.46, 0.46, 3.7, 3.86, -0.46, 0.46); b.pop() } b.tint = [1, 1, 1]
  const t = H + 3.98; b.box("wood", -1.85, 1.85, t, t + 0.2, -0.45, 0.45); b.box("wood", -0.09, 0.09, t - 0.12, t + 0.02, -0.09, 0.09); b.frieze("vine", -1.85, 1.85, t + 0.2, t + 0.42, -0.5, 0.5, true); roof(b, s, rect(2.45, 1.25), rect(0.9, 0.08), rect(1.8, 0.45), t + 0.5, 0.75, { struts: 2, valance: "red" }); finial(b, 0, t + 1.22, 0, 0.5)
  const y = t - 3.0; b.tint = [0.62, 0.6, 0.5]; b.push(0, y, 0, 0, 1); b.lathe("brass", [[0.02, 2.9], [0.07, 2.86], [0.07, 2.7], [0.2, 2.66], [0.33, 2.58], [0.4, 2.42], [0.43, 2.2], [0.45, 1.98], [0.47, 1.96], [0.47, 1.92], [0.46, 1.9], [0.5, 1.72], [0.57, 1.58], [0.63, 1.5], [0.63, 1.46], [0.57, 1.45], [0.5, 1.6]], 36); b.lathe("brass", [[0.03, 1.8], [0.03, 1.5], [0.09, 1.42], [0.07, 1.33], [0.01, 1.3]], 10); b.pop(); b.tint = [1, 1, 1]
}

/** a long rest house (sattal): an open hall behind carved pillars and pointed arches, a deep black cornice, and one row of lattice under the eaves. The front is z = 0 and looks to +z */
function sattal(b: Batch, s: Stamps, o: Openings, L: number, d: number) {
  const x = L / 2, F = 0.95, H = 2.45, U = F + H, n = Math.round(L / 1.45), W = L / n
  b.tint = [1.1, 0.86, 0.76]; b.box("dachi", -x - 0.3, x + 0.3, -0.2, 0.36, -d, 1.5, "yz", [0.7, 1]); b.tint = [1.15, 0.46, 0.4]; b.box("plaster", -x, x, 0.44, F - 0.1, -d, 0.3, "yz", [0.72, 1]); b.tint = [0.72, 0.68, 0.62]; for (let i = 0; i <= n; i++) b.box("white", Math.max(-x, -x + W * i - 0.15), Math.min(x, -x + W * i + 0.15), 0.44, F - 0.1, 0.2, 0.325, "zyY", [0.72, 1]); b.box("white", -x - 0.02, x + 0.02, 0.45, 0.52, 0.2, 0.34, "zY"); b.tint = [1, 1, 1]; b.box("stone", -x - 0.36, x + 0.36, 0.34, 0.45, -d, 1.56, "yz"); b.box("stone", -x - 0.06, x + 0.06, F - 0.12, F, -d, 0.36, "yz")
  b.tint = [1.2, 0.6, 0.5]; b.box("dachi", -x, x, F, U + 0.9, -d, -Math.min(1.9, d - 0.6), "yY", [0.62, 0.5]); for (const q of [-1, 1]) b.box("dachi", q * x - 0.15, q * x + 0.15, F, U, -d, -1.2, "yY", [0.7, 0.8]); b.tint = [1, 1, 1]
  b.box("planks", -x, x, U - 0.02, U + 0.04, -Math.min(1.9, d - 0.6), 0, "Y", [0.4, 0.4]); for (let i = 0; i <= n; i++) o.post.at(b, -x + W * i, F, 0, 0, [1.25, H / 2.1, 1.25])
  const [v0, v1] = [0.53, 0.7]; for (let i = 0; i < n; i++) { const c = -x + W * (i + 0.5), r = W / 2 - 0.1, p = (k: number): [number, number] => { const e = k / 8, a = Math.abs(e * 2 - 1); return [c - r + 2 * r * e, U - 0.12 - 0.5 * a ** 2.2 - 0.05 * Math.abs(Math.sin(e * Math.PI * 4))] }; for (let k = 0; k < 8; k++) { const [a0, a1] = p(k), [c0, c1] = p(k + 1); b.quad("carve", [a0, a1, 0.07], [c0, c1, 0.07], [c0, U, 0.07], [a0, U, 0.07], [k / 8, v0, (k + 1) / 8, v0, (k + 1) / 8, v1, k / 8, v1]); b.quad("wood", [a0, a1, -0.05], [c0, c1, -0.05], [c0, c1, 0.07], [a0, a1, 0.07], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.5) } }
  // the cornice steps out, course by course
  b.frieze("vine", -x, x, U, U + 0.2, -0.1, 0.14); b.frieze("rope", -x - 0.03, x + 0.03, U + 0.2, U + 0.28, -0.1, 0.22); b.frieze("petals", -x - 0.03, x + 0.03, U + 0.28, U + 0.44, -0.1, 0.27); b.frieze("niches", -x - 0.05, x + 0.05, U + 0.44, U + 0.72, -0.1, 0.33); b.frieze("rope", -x - 0.07, x + 0.07, U + 0.72, U + 0.8, -0.1, 0.42); b.box("wood", -x - 0.1, x + 0.1, U + 0.8, U + 0.86, -0.1, 0.48, "z")
  const V = U + 0.86, t = 0.62, T = V + 1.74, Z = 1.12; b.frieze("niches", -x, x, V, V + 0.34, -0.1, 0.06); b.quad("glow", [-x, V + 0.34, -0.1], [x, V + 0.34, -0.1], [x, T - 0.16, -0.1], [-x, T - 0.16, -0.1], [0, 0, 1, 0, 1, 1, 0, 1]); b.tint = [1.7, 1.5, 1.4]; b.quad("lattice", [-x, V + 0.34, 0], [x, V + 0.34, 0], [x, T - 0.16, 0], [-x, T - 0.16, 0], [-x / t, 0, x / t, 0, x / t, 2, -x / t, 2]); b.tint = [1, 1, 1]
  // each bay is a frame of its own: two posts, a rail at half height, a thin bar down the middle
  for (let i = 0; i <= n; i++) b.box("wood", -x + W * i - 0.075, -x + W * i + 0.075, V + 0.3, T - 0.12, -0.06, 0.1, "zyY"); for (let i = 0; i < n; i++) b.box("wood", -x + W * (i + 0.5) - 0.03, -x + W * (i + 0.5) + 0.03, V + 0.3, T - 0.12, -0.04, 0.05, "zyY"); b.box("wood", -x, x, V + 0.84, V + 0.93, -0.04, 0.07, "zxX"); b.frieze("vine", -x, x, T - 0.16, T, -0.1, 0.1)
  b.box("dachi", -x, x, U, T, -d, -0.2, "yYZ", [0.8, 0.6]); b.tint = [0.95, 0.8, 0.66]; gable(b, s, L, d, T, { over: Z, pitch: 0.46, side: 0.7, struts: n }); b.tint = [1, 1, 1]
  // the long red cloth in pleats under the eaves, with a golden hem above and below
  const y = T - Z * Math.tan(0.46) - 0.1; b.push(0, y, Z - 0.02); b.tint = [2.3, 1.25, 1.1]; valance(b, "red", -x - 0.66, x + 0.66, 0, 0, 0.43); b.tint = [1, 1, 1]; valance(b, "ochre", -x - 0.66, x + 0.66, 0.015, 0.012, 0.05); valance(b, "ochre", -x - 0.66, x + 0.66, -0.375, 0.024, 0.06); b.pop()
}

/** the two-storey pavilion on the south-west side of Taumadhi, with its railing all round the upper floor */
function pavilion(b: Batch, s: Stamps, o: Openings, w: number, d: number) {
  slab(b, rect(w + 0.75, d + 0.75), -0.1, 0.55); const y = 3.5, U = y + 0.75; b.tint = [1.12, 0.7, 0.58]; walls(b, "dachi", rect(w - 0.7, d - 0.7), 0.55, U, [0.75, 0.6]); b.tint = [1, 1, 1]
  sides(b, rect(w, d), (h) => { const n = Math.max(2, Math.round(h)); for (let i = 0; i <= n; i++) o.post.at(b, -h + (2 * h * i) / n, 0.55, 0, 0, [1.1, 2.55 / 2.1, 1.1]); b.frieze("vine", -h, h, 3.08, 3.28, -0.12, 0.08, true); b.frieze("niches", -h, h, 0.62, 1.1, -0.05, 0.03, true) }); sides(b, rect(w - 0.7, d - 0.7), (h) => { o.door.at(b, 0, 0.55, 0.02); for (const q of [-0.66, 0.66]) o.tiki.at(b, q * h, 1.35, 0) })
  b.tint = [1.15, 0.86, 0.68]; roof(b, s, rect(w + 1.15, d + 1.15), rect(w - 0.1, d - 0.1), rect(w - 0.05, d - 0.05), y, 0.8, { struts: 4 }); b.tint = [1, 1, 1]
  // upper floor: a gallery on beams, a railing, and wide windows behind
  b.box("wood", -w - 0.35, w + 0.35, U, U + 0.14, -d - 0.35, d + 0.35, "", [0.7, 1]); sides(b, rect(w + 0.3, d + 0.3), (h) => { b.frieze("petals", -h - 0.05, h + 0.05, U, U + 0.16, -0.08, 0.08); b.frieze("rope", -h, h, U + 1.0, U + 1.1, -0.06, 0.05, true); for (let x = -h; x <= h + 0.01; x += (2 * h) / Math.round(h * 5)) b.box("wood", x - 0.025, x + 0.025, U + 0.14, U + 1.0, -0.03, 0.03, "yY"); for (const q of [-1, -0.33, 0.33, 1]) b.box("wood", q * (h - 0.06) - 0.06, q * (h - 0.06) + 0.06, U + 0.14, U + 2.5, -0.12, 0, "yY") })
  const u = rect(w - 0.75, d - 0.75); b.tint = [1.05, 0.66, 0.54]; walls(b, "dachi", u, U + 0.14, U + 3.2, [0.8, 0.5]); b.tint = [1, 1, 1]; sides(b, u, (h) => { for (let i = 0, n = Math.max(2, Math.round(h * 0.95)); i < n; i++) o.san3.at(b, -h + (2 * h * (i + 0.5)) / n, U + 0.95, 0, 0, [0.88, 1, 0.8]) })
  b.tint = [1.2, 0.88, 0.68]; roof(b, s, rect(w + 1.35, d + 1.35), rect(0.12, d - w + 0.12), u, U + 2.45, 2.5, { struts: 5 }); b.tint = [1, 1, 1]; caps(b, s, [0, U + 4.97, -(d - w)], [0, U + 4.97, d - w], 1.2)
}

export type Extra = Keepers
/** near = the parts beside the visitor's walk, far = those seen over the roofs */
/** a sunken bathing pond: brick walls with a ledge, steps on one side, still green water */
function pond(b: Batch, w: number, d: number) {
  const x = w / 2, z = d / 2, t = 0.55; for (const [x0, x1, z0, z1] of [[-x - t, x + t, z, z + t], [-x - t, x + t, -z - t, -z], [-x - t, -x, -z, z], [x, x + t, -z, z]]) { b.box("dachi", x0, x1, -0.2, 0.62, z0, z1, "yY", [0.7, 1]); b.box("stone", x0 - 0.06, x1 + 0.06, 0.62, 0.74, z0 - 0.06, z1 + 0.06, "y") }
  // algae drift on the water, thicker along the edges
  const n = 18, green = (u: number, v: number) => { const e = Math.min(u, v, 1 - u, 1 - v), k = Math.sin(u * 9 + 1.3 * Math.sin(v * 7)) * Math.sin(v * 11 + 1.7 * Math.sin(u * 5 + 1)); return 0.55 + 0.28 * k + 0.5 * Math.exp(-e * 16) }; b.tint = [0.036, 0.046, 0.009]
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [u0, u1, v0, v1] = [i / n, (i + 1) / n, j / n, (j + 1) / n], X = (u: number) => -x + 2 * x * u, Z = (v: number) => z - 2 * z * v; b.quad("cloth", [X(u0), 0.2, Z(v0)], [X(u1), 0.2, Z(v0)], [X(u1), 0.2, Z(v1)], [X(u0), 0.2, Z(v1)], [0, 0, 1, 0, 1, 1, 0, 1], [green(u0, v0), green(u1, v0), green(u1, v1), green(u0, v1)]) }
  b.tint = [1, 1, 1]; for (let i = 0; i < 3; i++) b.box("stone", -1.4, 1.4, 0.1, 0.62 - i * 0.16, z - 0.4 * (i + 1), z - 0.4 * i, "yz")
}
/** the plastered gate at the west end of Durbar Square: a round arch between two piers, a scrolled gable on top */
function westGate(b: Batch) {
  const W = 3.4, R = 1.7, H = 3.1, Y = 5.6, z = 0.55, n = 14, uv = (p: V3) => [p[0] / 2, p[1] / 2]; b.tint = [1.05, 1.03, 0.98]
  for (const q of [-1, 1]) { b.box("white", q > 0 ? R : -W, q > 0 ? W : -R, 0, H, -z, z, "yY", [0.75, 1]); b.push(q * (W - 0.35), 0); b.box("white", -0.5, 0.5, 0, 0.7, -z - 0.18, z + 0.18, "y", [0.7, 1]); b.box("white", -0.36, 0.36, 0.7, Y - 0.35, -z - 0.1, z + 0.1, "yY"); b.box("white", -0.5, 0.5, Y - 0.35, Y - 0.1, -z - 0.22, z + 0.22); b.lathe("white", [[0.34, Y - 0.1], [0.42, Y + 0.1], [0.36, Y + 0.45], [0.14, Y + 0.7], [0.18, Y + 0.8], [0.01, Y + 1.05]], 12); b.pop() }
  for (let i = 0; i < n; i++) { const a = Math.PI - (Math.PI * i) / n, c = Math.PI - (Math.PI * (i + 1)) / n, P = (t: number, f: number): V3 => [Math.cos(t) * R, H + Math.sin(t) * R, f], T = (t: number, f: number): V3 => { const e = Math.abs(Math.cos(t)) * R; return [Math.cos(t) * R, Y + 0.95 * Math.max(0, 1 - e / 1.5) ** 0.6, f] }, p = P(a, z), q = P(c, z), u = T(c, z), v = T(a, z), P1 = P(a, -z), Q1 = P(c, -z), U1 = T(c, -z), V1 = T(a, -z)
    b.quad("white", p, q, u, v, [p, q, u, v].flatMap(uv)); b.quad("white", Q1, P1, V1, U1, [Q1, P1, V1, U1].flatMap(uv)); b.quad("white", P1, Q1, q, p, [0, 0, 0.3, 0, 0.3, 0.5, 0, 0.5], 0.7); b.quad("white", v, u, U1, V1, [0, 0, 0.3, 0, 0.3, 0.5, 0, 0.5]) }
  for (const q of [-1, 1]) b.box("white", q > 0 ? R : -W + 0.35, q > 0 ? W - 0.35 : -R, H, Y, -z, z, "yxX"); b.box("white", -W + 0.7, W - 0.7, Y - 0.62, Y - 0.42, -z - 0.09, z + 0.09); b.tint = [1, 1, 1]; b.lathe("gold", [[0.16, Y + 0.9], [0.2, Y + 1.0], [0.1, Y + 1.15], [0.13, Y + 1.25], [0.01, Y + 1.6]], 12)
}

export function buildDurbar(b: Batch, far: Batch, s: Stamps, o: Openings, x: Extra) {
  const at = (q: { x: number; z: number; ry: number }, f: () => void, k: Batch = b) => { k.push(q.x, 0, q.z, q.ry); f(); k.pop() }, D = DURBAR
  b.push(-129, 0, -67, PALACE_TURN); museum(b, s, o, x); b.pop()
  at(D.column, () => king(b)); at(D.mandap, () => mandap(b, s, o))
  at(D.vatsala, () => { b.tint = SAND; shikhara(b, { steps: [[4.7, 0.7], [4.1, 0.65], [3.55, 0.6]], cella: 1.75, pillars: 4, base: 3.0, wall: 3.0, tower: 6.2, turrets: 0.95, stairs: 1.0 }); b.tint = [1, 1, 1]; for (const q of [-1, 1]) x.lion.at(b, q * 1.55, 0.45, 4.6, 0, 0.62)
    // the little bell that makes the dogs howl
    b.push(3.3, 0, 5.4); b.tint = SAND; b.box("stone", -1.0, 1.0, -0.1, 0.3, -0.5, 0.5, "y", [0.7, 1]); for (const q of [-1, 1]) { b.lathe("stone", [[0.24, 0.3], [0.24, 0.5], [0.16, 0.56], [0.16, 2.3], [0.26, 2.42], [0.26, 2.56]], 8, q * 0.7); b.lathe("stone", [[0.3, 2.78], [0.34, 2.86], [0.24, 3.05], [0.08, 3.2], [0.12, 3.28], [0.01, 3.5]], 12, q * 0.7) } b.box("stone", -1.05, 1.05, 2.56, 2.8, -0.24, 0.24); b.tint = [0.62, 0.6, 0.5]; b.lathe("brass", [[0.02, 2.56], [0.03, 2.4], [0.16, 2.34], [0.22, 2.2], [0.24, 1.95], [0.3, 1.8], [0.31, 1.76], [0.24, 1.78]], 20); b.tint = [1, 1, 1]; b.pop() })
  at(D.siddhi, () => { b.tint = SAND; shikhara(b, { steps: [[3.1, 0.6], [2.75, 0.55], [2.4, 0.5], [2.1, 0.45]], cella: 1.45, pillars: 0, base: 1.75, wall: 2.9, tower: 5.2, stairs: 0.8 }); b.tint = [1, 1, 1]; for (const q of [-1, 1]) { x.lion.at(b, q * 1.35, 1.25, 2.55, 0, 0.5); x.elephant.at(b, q * 1.45, 0.35, 3.75, 0, 0.42) } })
  at(D.pashupati, () => pagoda(b, s, o, [[7.3, 0.6], [6.2, 0.6]], 3.1, [{ roof: 6.1, wall: 3.1, y: 5.9, rise: 2.2, struts: 6 }, { roof: 3.9, wall: 1.9, y: 9.9, rise: 1.9, struts: 4 }], { stairs: 2.2 }))
  // Taha Falcha with its shrine, the falcha of the lower square, and the stone arcade by the old water tap
  at(TAHA, () => falcha(b, s, o)); at(DOME, () => { b.tint = [1.2, 0.84, 0.72]; b.box("oldbrick", -1.4, 1.4, -0.2, 0.48, -1.4, 1.5, "yY", [0.7, 1]); b.tint = [1.6, 1.4, 1.2]; b.box("stone", -1.46, 1.46, 0.48, 0.58, -1.46, 1.56, ""); b.box("stone", -0.6, 0.6, -0.1, 0.29, 1.5, 1.85, "yz"); b.push(0, 0.56, 0, 0, 0.86); domed(b, o, 2.7, "white", [1.3, 0.62, 0.48]); b.pop() })
  for (const [x0, z0, ry, L, d] of REST) { b.push(x0, 0, z0, ry); sattal(b, s, o, L, d); b.pop() }
  at(D.redShrine, () => domed(b, o, 2.5, "dachi", [1.3, 0.62, 0.48])); at(D.stoneShrine, () => domed(b, o, 2.2, "stone", [1.3, 0.72, 0.55])); at(D.bell, () => talejuBell(b, s))
  b.push(-112.6, 0, -47.2, 0.234 - 0.42); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { b.push(q * 1.6, 0, -2.4 + i * 1.6); b.lathe("stone", [[0.2, 0], [0.2, 0.3], [0.14, 0.36], [0.14, 1.6], [0.24, 1.8], [0.24, 1.95]], 8); b.pop() } b.box("stone", -2.0, 2.0, 1.95, 2.3, -2.9, 2.9, "", [0.8, 1]); b.box("stone", -2.15, 2.15, 2.3, 2.42, -3.05, 3.05, ""); b.pop()
  // what the photographs from the air show behind the palace and at the two ends
  for (const [x0, z0, w, d] of PONDS) { b.push(x0, 0, z0, PALACE_TURN); pond(b, w, d); b.pop() } at(WESTGATE, () => { westGate(b); for (const q of [-1, 1]) { b.box("white", q * 3.1 - 0.5, q * 3.1 + 0.5, 0, 0.8, 1.0, 2.6, "y", [0.7, 1]); x.lion.at(b, q * 3.1, 0.8, 1.8, 0, 0.75) } })
  at(SMALL, () => { b.tint = [1.45, 0.8, 0.62]; shikhara(b, { steps: [[2.2, 0.5], [1.8, 0.4]], cella: 1.15, pillars: 0, base: 1.4, wall: 2.3, tower: 4.0, mat: "dachi", stairs: 0.7 }); b.tint = [1, 1, 1] })
  at(LIONS, () => lionPair(b, x.lion))
  at(D.fasidega, () => fasidega(b, o, x))
  // the temples at the west end
  at(D.krishna, () => pagoda(far, s, o, [[6.4, 0.9], [5.4, 0.8]], 2.6, [{ roof: 5.0, wall: 2.6, y: 5.9, rise: 1.9, struts: 4 }, { roof: 3.2, wall: 1.6, y: 9.3, rise: 1.6, struts: 3 }], {}), far)
  at(D.kedarnath, () => { b.tint = [1.35, 0.8, 0.62]; shikhara(b, { steps: [[3.6, 0.6], [3.1, 0.5]], cella: 1.5, pillars: 0, base: 2.0, wall: 2.8, tower: 6.0, mat: "dachi", turrets: 0.7, stairs: 0.8 }); b.tint = [1, 1, 1] })
  at(D.rameshwar, () => { b.tint = [1.12, 1.08, 1]; shikhara(b, { steps: [[2.8, 0.5]], cella: 1.2, pillars: 2, base: 2.1, wall: 2.6, tower: 4.2, mat: "white" }); b.tint = [1, 1, 1] }); at(D.badrinath, () => { b.push(0, 0, 0, 0, 0.42); pagoda(b, s, o, [[5.2, 0.6]], 2.8, [{ roof: 5.0, wall: 2.8, y: 5, rise: 2, struts: 3 }, { roof: 3.2, wall: 1.6, y: 8.2, rise: 1.6, struts: 2 }], { arcade: false }); b.pop() })

  // ---- Taumadhi Square
  at(BHAIRAV, () => bhairavnath(b, s, o, x)); { const { x0, x1, z0, z1, h } = DABALI; b.box("dachi", x0, x1, -0.1, h - 0.1, z0, z1, "yY", [0.7, 1]); b.box("stone", x0 - 0.05, x1 + 0.05, h - 0.1, h, z0 - 0.05, z0 + 0.4, "y"); b.box("stone", x0 - 0.05, x1 + 0.05, h - 0.1, h, z1 - 0.4, z1 + 0.05, "y"); b.box("stone", x0 - 0.05, x0 + 0.4, h - 0.1, h, z0 + 0.4, z1 - 0.4, "yzZ"); b.box("stone", x1 - 0.4, x1 + 0.05, h - 0.1, h, z0 + 0.4, z1 - 0.4, "yzZ"); b.box("paving", x0 + 0.4, x1 - 0.4, h - 0.12, h - 0.02, z0 + 0.4, z1 - 0.4, "yxXzZ") }
  at(CAFE, () => pavilion(b, s, o, CAFE.w, CAFE.d)); for (const [x0, z0, ry] of CORNERS) { b.push(x0, 0, z0, ry); cornerShrine(b, s); b.pop() }
  // Til Mahadev Narayan, behind the houses of the south side
  b.push(6, 0, 56, 0.17, 0.66); pagoda(b, s, o, [[6, 0.6], [5, 0.5]], 2.5, [{ roof: 5.2, wall: 2.5, y: 5.6, rise: 2.1, struts: 4 }, { roof: 3.3, wall: 1.6, y: 9.2, rise: 1.8, struts: 3 }], { arcade: false }); b.pop()
}
