// The Palace of Fifty-five Windows, which stands beside the Golden Gate in Bhaktapur.
import { BAND, Batch, Stamp, gable, strutAt, type Openings, type Stamps, type V3 } from "./kit"

export const PALACE = { x: -17, z: -7.15, w: 28.5, d: 6 }
const LAT = 0.62, tilt = (y: number) => 0.44 + 0.13 * y
/** one bay of the long gallery. Every other window is arched; the whole wall of timber leans out over the street */
function bay(b: Batch, a: number, c: number, y: number, i: number) {
  const z = (v: number) => tilt(v), q = (mat: "carve" | "lattice" | "glow" | "wood", x0: number, x1: number, v0: number, v1: number, off: number, uv: number[], sh: number | number[] = 1) => b.quad(mat, [x0, y + v0, z(v0) + off], [x1, y + v0, z(v0) + off], [x1, y + v1, z(v1) + off], [x0, y + v1, z(v1) + off], uv, sh)
  const arch = i % 2 === 0, m = (a + c) / 2, p = 0.052, x0 = a + p, x1 = c - p, sill = 0.62, head = 1.58, r = (x1 - x0) / 2
  // sloping apron: lattice with a carved arch over it, then a carved sill
  q("glow", x0, x1, 0.1, 0.46, -0.09, [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1]); q("lattice", x0, x1, 0.06, 0.46, -0.015, [x0 / LAT, 0, x1 / LAT, 0, x1 / LAT, 0.6, x0 / LAT, 0.6], 0.9); const [v0, v1] = BAND.vine; q("carve", x0, x1, 0.46, sill, 0.02, [i * 0.37, v0, i * 0.37 + 0.5, v0, i * 0.37 + 0.5, v1, i * 0.37, v1]); q("carve", x0, x1, sill, sill + 0.05, 0.045, [0, 0.3, 0.6, 0.3, 0.6, 0.4, 0, 0.4])
  q("glow", x0, x1, sill, head, -0.13, [0, 0, 1, 0, 1, 1, 0, 1]); q("lattice", x0, x1, sill, head, -0.035, [x0 / LAT, 0, x1 / LAT, 0, x1 / LAT, 1.55, x0 / LAT, 1.55])
  if (arch) { const n = 8, t = (k: number): [number, number] => { const e = Math.PI * (1 - k / n), s = 1 - 0.08 * Math.abs(Math.sin(k * Math.PI * 0.5)); return [m + Math.cos(e) * r * s, head - r * 1.15 + Math.sin(e) * r * 1.1 * s] }; for (let k = 0; k < n; k++) { const [px, py] = t(k), [qx, qy] = t(k + 1); b.quad("carve", [px, y + py, z(py) + 0.01], [qx, y + qy, z(qy) + 0.01], [qx, y + head, z(head) + 0.01], [px, y + head, z(head) + 0.01], [k / n, 0.53, (k + 1) / n, 0.53, (k + 1) / n, 0.7, k / n, 0.7]) } } else { q("carve", x0, x0 + 0.045, sill, head, 0.005, [0, 0.488, 0, 0.262, 1, 0.262, 1, 0.488]); q("carve", x1 - 0.045, x1, sill, head, 0.005, [0, 0.488, 0, 0.262, 1, 0.262, 1, 0.488]) }
  const [n0, n1] = BAND.niches; q("carve", x0, x1, head, 1.86, 0.03, [i * 0.29, n0, i * 0.29 + 0.62, n0, i * 0.29 + 0.62, n1, i * 0.29, n1])
}
function mullion(b: Batch, x: number, y: number) { const r = 0.05, z0 = tilt(0), z1 = tilt(1.86), [v0, v1] = BAND.rope; b.quad("carve", [x - r, y, z0 + 0.075], [x + r, y, z0 + 0.075], [x + r, y + 1.86, z1 + 0.075], [x - r, y + 1.86, z1 + 0.075], [0, v1, 0, v0, 2.2, v0, 2.2, v1]); for (const s of [-1, 1]) { const e: V3[] = [[x + s * r, y, z0 - 0.04], [x + s * r, y, z0 + 0.075], [x + s * r, y + 1.86, z1 + 0.075], [x + s * r, y + 1.86, z1 - 0.04]]; if (s > 0) e.reverse(); b.quad("wood", e[0], e[1], e[2], e[3], [0, 0, 0.1, 0, 0.1, 1, 0, 1], 0.65) } b.box("carve", x - 0.075, x + 0.075, y - 0.02, y + 0.14, z0 + 0.02, z0 + 0.13, "zy") }

/** a lattice window crowned with a carved half-moon panel that leans out from the wall */
function crowned(b: Batch, o: Openings, torana: Stamp, x: number, y: number, k: number) {
  o.tiki.at(b, x, y, 0, 0, [1.5 * k, 1.42 * k, 1.35]); torana.at(b, x, y + 1.62 * k, 0.2, 0, 0.8 * k, 0.12)
  for (const s of [-1, 1]) { const w = 0.62 * k, c = x + s * (0.98 * k); b.tint = [1.45, 0.95, 0.7]; b.box("dachi", c - w / 2, c + w / 2, y + 1.66 * k, y + 1.71 * k, 0, 0.17, "z"); b.box("dachi", c - w / 2 + 0.04, c + w / 2 - 0.04, y + 1.71 * k, y + 1.77 * k, 0, 0.12, "z"); b.tint = [1, 1, 1] }
}

export function palace(b: Batch, s: Stamps, o: Openings, torana: Stamp) {
  const { w, d } = PALACE, x = w / 2, red: V3 = [1.12, 0.84, 0.76], brick = (y0: number, y1: number, sh: [number, number]) => { b.tint = red; b.box("dachi", -x, x, y0, y1, -d, 0, "yY", sh); b.tint = [1, 1, 1] }
  b.box("stone", -x - 0.2, x + 0.2, -0.3, 0.2, -d, 1.0, "yz", [0.7, 1]); b.box("stone", -x - 0.1, x + 0.1, 0.2, 0.44, -d, 0.55, "yz", [0.75, 1])
  // street level: low doors between carved posts, small windows
  brick(0.44, 3.1, [0.72, 0.95]); const n = 9, W = w / n
  for (let i = 0; i < n; i++) { const c = -x + W * (i + 0.5); if (i % 2 === 0) { o.door.at(b, c, 0.44, 0, 0, [i === 4 ? 1.35 : 1.05, i === 4 ? 1.12 : 1, 1.2]) } else { o.tiki.at(b, c, 1.35, 0, 0, [1.25, 0.95, 1.1]) } }
  brick(3.1, 3.88, [0.95, 0.9]) // behind the cornice, which hangs on the front only: without it the back shows the sky
  // black timber cornice, stepping out course by course
  b.frieze("petals", -x, x, 3.1, 3.26, -0.05, 0.12); b.frieze("rope", -x - 0.02, x + 0.02, 3.26, 3.36, -0.05, 0.2); b.frieze("niches", -x - 0.02, x + 0.02, 3.36, 3.62, -0.05, 0.25); b.frieze("rope", -x - 0.05, x + 0.05, 3.62, 3.71, -0.05, 0.34); b.box("wood", -x - 0.08, x + 0.08, 3.71, 3.76, -0.05, 0.42, "z"); b.tint = [1.5, 1.12, 0.86]; b.box("dachi", -x - 0.08, x + 0.08, 3.76, 3.88, -0.05, 0.46, "z", [0.9, 1]); b.tint = [1, 1, 1]
  // first floor: crowned windows, large and small in turn
  brick(3.88, 7.0, [0.9, 0.72]); for (let i = 0; i < n; i++) crowned(b, o, torana, -x + W * (i + 0.5), 4.42, i % 2 ? 0.98 : 0.8)
  // joists under the gallery, a row of little heads, and the fifty-five windows
  const y = 7.0; for (let i = 0; i <= 30; i++) { const c = -x + 0.12 + ((w - 0.24) * i) / 30; b.box("wood", c - 0.055, c + 0.055, y - 0.2, y - 0.02, 0, 0.5, "z"); b.push(c, y - 0.2, 0.02, 0, 1, -0.7); b.jamb("vine", -0.05, 0.05, -0.62, 0, -0.03, 0.05); b.pop() }
  b.frieze("petals", -x - 0.04, x + 0.04, y - 0.04, y + 0.07, 0, 0.5); b.frieze("niches", -x - 0.04, x + 0.04, y + 0.07, y + 0.28, 0, 0.47); b.frieze("rope", -x - 0.08, x + 0.08, y + 0.28, y + 0.38, 0, 0.56)
  const g = y + 0.38, N = 55, c = (w - 0.2) / N; for (let i = 0; i < N; i++) bay(b, -x + 0.1 + i * c, -x + 0.1 + (i + 1) * c, g, i); for (let i = 0; i <= N; i++) mullion(b, -x + 0.1 + i * c, g)
  for (const q of [-1, 1]) { const e: V3[] = [[q * (x - 0.06), g, 0], [q * (x - 0.06), g, tilt(0)], [q * (x - 0.06), g + 1.9, tilt(1.9)], [q * (x - 0.06), g + 1.9, 0]]; if (q > 0) e.reverse(); b.quad("carve", e[0], e[1], e[2], e[3], q < 0 ? [0, 0.52, 0.5, 0.52, 0.6, 0.73, 0, 0.73] : [0, 0.73, 0.6, 0.73, 0.5, 0.52, 0, 0.52]) }
  const t = g + 1.86, z = tilt(1.86); b.frieze("vine", -x - 0.06, x + 0.06, t, t + 0.16, 0, z + 0.08); b.frieze("rope", -x - 0.08, x + 0.08, t + 0.16, t + 0.24, 0, z + 0.14); b.frieze("petals", -x - 0.12, x + 0.12, t + 0.24, t + 0.38, 0, z + 0.2); b.box("wood", -x - 0.14, x + 0.14, t + 0.38, t + 0.42, 0, z + 0.26, "z"); brick(7.0, 10.45, [0.6, 0.35])
  // a deep, low roof carried on carved struts
  const top = 10.45, over = 1.95, pitch = 0.43; gable(b, s, w, d, top, { over, pitch, side: 0.75, struts: -1, valance: "red" }); const eave = top - over * Math.tan(pitch); for (let i = 0; i <= 26; i++) strutAt(b, s, -x + 0.14 + ((w - 0.28) * i) / 26, eave + 0.02, 0.82, 0.8)
  // the side towards the courtyard
  b.push(0, 0, -d, Math.PI); for (let i = 0; i < 8; i++) { const c2 = -x + (w * (i + 0.5)) / 8; o.tiki.at(b, c2, 4.7, 0, 0, 1.1); o.tiki.at(b, c2, 7.9, 0); if (i % 2) o.small.at(b, c2, 1.5, 0) } b.pop()
}
