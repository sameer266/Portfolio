// The Golden Gate: brick bay, gilt doorway on both faces, curved copper roof and its crown of finials.
import * as THREE from "three"
import { Batch, Stamp, type Mat, type V3 } from "./kit"
import type { Assets } from "./materials"

/** facade at z = 0 facing +z, body reaching back to z = -DEEP */
const DEEP = 0.56
export function goldenGate(A: Assets, at: V3, ry: number, k = 1) {
  const M = A.mats as Record<Mat, THREE.Material>, group = new THREE.Group(), b = new Batch(), stamps: Stamp[] = [], add = (parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[]) => { const s = new Stamp(parts); stamps.push(s); return s }
  b.push(...at, ry, k)
  const panel = add(A.models.gate), lion = add(A.models.gilt_lion), elephant = add(A.models.gilt_elephant), ball = new THREE.SphereGeometry(1, 12, 8), egg = add([{ geo: ball.setAttribute("color", new THREE.BufferAttribute(new Float32Array(ball.attributes.position.count * 3).fill(1), 3)), mat: M.gold }])
  // red glazed brick with a passage through it
  b.box("glaze", -2.14, -0.6, -0.1, 4.02, -DEEP, 0, "yY", [0.8, 1]); b.box("glaze", 0.6, 2.14, -0.1, 4.02, -DEEP, 0, "yY", [0.8, 1]); b.box("glaze", -0.6, 0.6, 2.2, 4.02, -DEEP, 0, "xXY", [0.9, 1])
  for (const q of [-1, 1]) { b.box("gold", Math.min(q * 0.54, q * 0.6), Math.max(q * 0.54, q * 0.6), 0, 2.2, -DEEP - 0.04, 0.04, "yY", [0.55, 0.9]); b.box("stone", q * 1.62 - 0.5, q * 1.62 + 0.5, -0.05, 0.17, 0, 0.78, "yz"); b.box("stone", q * 1.62 - 0.42, q * 1.62 + 0.42, 0.17, 0.24, 0, 0.62, "yz") }
  b.box("gold", -0.6, 0.6, 2.15, 2.2, -DEEP - 0.04, 0.04, "xXY", [0.6, 0.6]); b.box("stone", -0.62, 0.62, -0.1, 0.055, -DEEP - 0.12, 0.2, "y")
  for (const s of [0, 1]) {
    b.push(0, 0, s ? -DEEP : 0, s ? Math.PI : 0); panel.at(b, 0, 0.03, 0.004)
    for (const q of [-1, 1]) { b.box("gold", q * 2.09 - 0.055, q * 2.09 + 0.055, 0.24, 3.74, -0.02, 0.035, "z"); b.box("gold", q * 2.09 - 0.075, q * 2.09 + 0.075, 0.06, 0.24, -0.02, 0.055, "z") }
    // cornice: mouldings stepping out, with the row of eggs between them
    for (const [y0, y1, z] of [[3.66, 3.7, 0.05], [3.7, 3.725, 0.08], [3.86, 3.9, 0.11], [3.9, 3.96, 0.15], [3.96, 4.0, 0.2], [4.0, 4.05, 0.27]] as const) b.box("gold", -2.14 - z * 0.25, 2.14 + z * 0.25, y0, y1, -0.05, z, "z", [0.75, 1])
    b.box("gold", -2.14, 2.14, 3.72, 3.87, -0.05, 0.035, "z", [0.35, 0.45]); for (let i = 0; i < 41; i++) egg.at(b, -2.09 + i * 0.1045, 3.792, 0.052, 0, [0.043, 0.063, 0.045])
    b.pop()
  }
  // roof: hollow slopes, turned-up corners, rolled ribs
  const mid = -DEEP / 2, y = (v: number) => 4.05 + 0.74 * Math.pow(v, 1.45), z = (v: number) => mid + (0.76 - 0.7 * v) * 1.0, X = (u: number, v: number) => u * (2.3 - 0.16 * v), lift = (u: number, v: number) => 0.24 * Math.pow(Math.abs(u), 9) * Math.pow(1 - v, 1.6), nu = 48, nv = 12
  for (const s of [1, -1]) {
    const g = new THREE.BufferGeometry(), p: number[] = [], ix: number[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = (i / nu) * 2 - 1, v = j / nv; p.push(X(u, v), y(v) + lift(u, v), mid + (z(v) - mid) * s) } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; if (s > 0) ix.push(a, a + 1, c + 1, a, c + 1, c); else ix.push(a, c + 1, a + 1, a, c, c + 1) }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); b.geo("gold", g)
    const under = g.clone(), q = under.index!.array as Uint16Array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t } under.translate(0, -0.045, 0); under.computeVertexNormals(); b.tint = [0.5, 0.45, 0.4]; b.geo("gold", under); b.tint = [1, 1, 1]
    for (let i = 0; i < nu; i++) { const u0 = (i / nu) * 2 - 1, u1 = ((i + 1) / nu) * 2 - 1, zz = mid + (z(0) - mid) * s, a: V3 = [X(u0, 0), y(0) + lift(u0, 0), zz], c: V3 = [X(u1, 0), y(0) + lift(u1, 0), zz], d = (w: V3): V3 => [w[0], w[1] - 0.045, w[2]]; if (s > 0) b.quad("gold", d(a), d(c), c, a, [0, 0, 1, 0, 1, 1, 0, 1]); else b.quad("gold", d(c), d(a), a, c, [0, 0, 1, 0, 1, 1, 0, 1]) }
    for (const u of [-0.995, -0.66, -0.34, 0.34, 0.66, 0.995]) { const pts: THREE.Vector3[] = []; for (let j = 0; j <= 9; j++) { const v = 1 - j / 9; pts.push(new THREE.Vector3(X(u, v), y(v) + lift(u, v) + 0.012, mid + (z(v) - mid) * s)) } const e = pts[9]; pts.push(new THREE.Vector3(e.x + Math.sign(u) * 0.02, e.y + 0.015, e.z + s * 0.06), new THREE.Vector3(e.x + Math.sign(u) * 0.03, e.y + 0.07, e.z + s * 0.1), new THREE.Vector3(e.x + Math.sign(u) * 0.02, e.y + 0.115, e.z + s * 0.075)); b.geo("gold", new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, Math.abs(u) > 0.9 ? 0.034 : 0.026, 7)); egg.at(b, pts[12].x, pts[12].y, pts[12].z, 0, 0.034) }
  }
  for (const q of [-1, 1]) for (let j = 0; j < nv; j++) { const v0 = j / nv, v1 = (j + 1) / nv, f = (v: number, s: number): V3 => [X(q, v) - q * 0.05, y(v) + lift(q, v) - 0.02, mid + (z(v) - mid) * s], a = f(v0, 1), c = f(v0, -1), d = f(v1, -1), e = f(v1, 1); if (q > 0) b.quad("gold", a, c, d, e, [0, 0, 1, 0, 1, 1, 0, 1], 0.7); else b.quad("gold", c, a, e, d, [0, 0, 1, 0, 1, 1, 0, 1], 0.7) }
  const R = 4.8; b.push(0, R, mid); b.box("gold", -2.14, 2.14, -0.06, 0.02, -0.08, 0.08)
  // three vases, each ringed with drops and capped by a spire
  const vase = (x: number, s: number) => { b.push(x, 0.01, 0, 0, s); b.lathe("gold", [[0.2, 0], [0.22, 0.03], [0.13, 0.07], [0.12, 0.1], [0.19, 0.15], [0.235, 0.23], [0.225, 0.3], [0.15, 0.36], [0.105, 0.4], [0.17, 0.435], [0.18, 0.46], [0.1, 0.49], [0.12, 0.54], [0.125, 0.6], [0.07, 0.66], [0.09, 0.69], [0.05, 0.72], [0.06, 0.77], [0.022, 0.84], [0.032, 0.88], [0.004, 0.98]], 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; egg.at(b, Math.sin(a) * 0.215, 0.19, Math.cos(a) * 0.215, a, [0.046, 0.066, 0.03]) } b.pop() }; vase(0, 1.0); vase(-0.48, 0.66); vase(0.48, 0.66)
  // the pierced arch and the tiered parasol it carries
  const arch = (t: number): [number, number] => { const c = [[0.8, 0], [0.76, 0.42], [0.62, 0.82], [0.36, 1.1], [0.0, 1.32]], i = Math.min(3, Math.floor(t * 4)), f = t * 4 - i, g = (k: number, j: number) => c[Math.max(0, Math.min(4, k))][j], cr = (j: number) => 0.5 * (2 * g(i, j) + (g(i + 1, j) - g(i - 1, j)) * f + (2 * g(i - 1, j) - 5 * g(i, j) + 4 * g(i + 1, j) - g(i + 2, j)) * f * f + (3 * g(i, j) - g(i - 1, j) - 3 * g(i + 1, j) + g(i + 2, j)) * f ** 3); return [cr(0), cr(1)] }
  for (const q of [-1, 1]) for (let i = 0; i < 26; i++) { const [x0, y0] = arch(i / 26), [x1, y1] = arch((i + 1) / 26), a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a), h = 0.05, sh = i % 2 ? 0.75 : 1.05, p = (x: number, yy: number, k: number, zz: number): V3 => [q * (x + nx * k), yy + ny * k, zz]; for (const s of [1, -1]) { const v: V3[] = [p(x0, y0, h, s * 0.018), p(x0, y0, -h, s * 0.018), p(x1, y1, -h, s * 0.018), p(x1, y1, h, s * 0.018)]; if (q * s > 0) v.reverse(); b.quad("gold", v[0], v[1], v[2], v[3], [0, 0, 1, 0, 1, 1, 0, 1], sh) } egg.at(b, q * (x0 - nx * h * -1.05), y0 + ny * h * 1.05, 0, 0, [0.021, 0.021, 0.028]); egg.at(b, q * (x0 + nx * -h * 1.05), y0 - ny * h * 1.05, 0, 0, [0.018, 0.018, 0.026]); if (i > 6 && i % 4 === 0) { b.box("gold", q * x0 - 0.003, q * x0 + 0.003, y0 - 0.24, y0 - 0.05, -0.003, 0.003); b.lathe("gold", [[0.028, y0 - 0.3], [0.024, y0 - 0.27], [0.012, y0 - 0.24], [0.002, y0 - 0.22]], 8, q * x0) } }
  b.push(0, 1.3, 0); for (let i = 0; i < 4; i++) { const s = 1 - i * 0.2; b.lathe("gold", [[0.19 * s, i * 0.135], [0.2 * s, i * 0.135 + 0.015], [0.09 * s, i * 0.135 + 0.1], [0.075 * s, i * 0.135 + 0.14]], 4, 0, 0, 0, true) } b.lathe("gold", [[0.05, 0.52], [0.06, 0.58], [0.025, 0.63], [0.035, 0.67], [0.003, 0.78]], 10); b.pop()
  for (const q of [-1, 1]) { // flag poles, rearing winged lions, elephants with raised trunks
    b.box("gold", q * 0.96 - 0.012, q * 0.96 + 0.012, 0, 1.3, -0.012, 0.012); egg.at(b, q * 0.96, 1.33, 0, 0, [0.045, 0.055, 0.045]); for (const s of [1, -1]) { const v: V3[] = [[q * 0.97, 1.0, s * 0.004], [q * 1.3, 1.1, s * 0.03], [q * 1.24, 1.2, s * 0.02], [q * 0.97, 1.24, s * 0.004]]; if (q * s < 0) v.reverse(); b.quad("gold", v[0], v[1], v[2], v[3], [0, 0, 1, 0, 1, 1, 0, 1], 1.05) }
    lion.at(b, q * 1.3, 0.0, 0, (q * Math.PI) / 2, 0.4); elephant.at(b, q * 1.8, 0.0, 0, (q * Math.PI) / 2, 0.19)
  }
  b.pop(); b.pop()
  const meshes = [...b.build(M, group), ...stamps.flatMap((s) => s.build(group))]; for (const m of meshes) m.receiveShadow = true
  return { group, meshes }
}
