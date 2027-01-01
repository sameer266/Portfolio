// Newar building kit. Metres, y up. Every builder draws in local space with the facade at z = 0, facing +z.
import * as THREE from "three"

export type Mat = "facade" | "sign" | "brick" | "oldbrick" | "dachi" | "carve" | "lattice" | "wood" | "planks" | "tile" | "paving" | "stone" | "granite" | "rock" | "plaster" | "brass" | "gold" | "glaze" | "glow" | "cloth" | "red" | "white" | "lime" | "ochre"
export type V3 = [number, number, number]
type Buf = { p: number[]; n: number[]; u: number[]; c: number[] }

// metres covered by one copy of each texture
const TILE: Partial<Record<Mat, number>> = { brick: 1.0, oldbrick: 1.25, facade: 1.25, dachi: 1.05, glaze: 0.8, wood: 0.9, planks: 1.6, paving: 1.68, stone: 3, rock: 1.8, plaster: 2, lime: 2, carve: 1.1, lattice: 0.62 }
// rows of the carved texture, bottom to top
export const BAND = { niches: [0.012, 0.24], rope: [0.262, 0.488], vine: [0.512, 0.738], petals: [0.765, 0.985] } as const
export type Band = keyof typeof BAND

let seed = 20
export const reseed = (n: number) => { seed = n }
export const seedNow = () => seed
export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * ((seed & 0xffffff) / 0xffffff) }
export const pickOne = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length * 0.9999)]

const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3(), NM = new THREE.Matrix3()

/** Collects triangles per material, then turns them into a handful of merged meshes. */
export class Batch {
  buf = new Map<Mat, Buf>()
  m = new THREE.Matrix4()
  private stack: THREE.Matrix4[] = []
  tint: V3 = [1, 1, 1]
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(P.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), A.set(s, s, s))); return this }
  pop() { this.m = this.stack.pop()!; return this }
  get(mat: Mat) { let b = this.buf.get(mat); if (!b) this.buf.set(mat, (b = { p: [], n: [], u: [], c: [] })); return b }
  /** a, b, c, d run anticlockwise seen from the front; sh = shade at each corner */
  quad(mat: Mat, a: V3, b: V3, c: V3, d: V3, uv: number[], sh: number | number[] = 1) {
    const o = this.get(mat), q = [a, b, c, d].map((v) => new THREE.Vector3(...v).applyMatrix4(this.m)); N.crossVectors(A.subVectors(q[1], q[0]), B.subVectors(q[3], q[0])); if (N.lengthSq() < 1e-12) N.crossVectors(A.subVectors(q[2], q[1]), B.subVectors(q[3], q[1])); N.normalize()
    for (const i of [0, 1, 2, 0, 2, 3]) { const s = typeof sh === "number" ? sh : sh[i]; o.p.push(q[i].x, q[i].y, q[i].z); o.n.push(N.x, N.y, N.z); o.u.push(uv[i * 2], uv[i * 2 + 1]); o.c.push(s * this.tint[0], s * this.tint[1], s * this.tint[2]) }
  }
  /** box with real-scale texture; skip lists faces to leave out: x X y Y z Z (small = negative side) */
  box(mat: Mat, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = "", sh: [number, number] = [1, 1]) {
    const t = TILE[mat] ?? 1, [b, h] = sh, f = (s: string, a: V3, q: V3, c: V3, d: V3, w: number, l: number, ou: number, ov: number, k: number[]) => { if (skip.includes(s)) return; const u0 = ou / t, v0 = ov / t, along = (mat === "wood" || mat === "planks") && l > w; this.quad(mat, a, q, c, d, along ? [v0, u0, v0, u0 + w / t, v0 + l / t, u0 + w / t, v0 + l / t, u0] : [u0, v0, u0 + w / t, v0, u0 + w / t, v0 + l / t, u0, v0 + l / t], k) }
    const X = x1 - x0, Y = y1 - y0, Z = z1 - z0
    f("Z", [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], X, Y, x0, y0, [b, b, h, h]); f("z", [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], X, Y, -x1, y0, [b, b, h, h])
    f("X", [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], Z, Y, -z1, y0, [b, b, h, h]); f("x", [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], Z, Y, z0, y0, [b, b, h, h])
    f("Y", [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], X, Z, x0, -z1, [h, h, h, h]); f("y", [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], X, Z, x0, z0, [b * 0.7, b * 0.7, b * 0.7, b * 0.7])
  }
  /** a carved beam: ornament on front and ends, plain timber above and below */
  frieze(band: Band, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, back = false, sh = 1) {
    const [v0, v1] = BAND[band], t = Math.max(0.35, (y1 - y0) * 4.2), o = rnd(), f = (a: V3, b: V3, c: V3, d: V3, w: number) => { const k = Math.max(1, Math.round((w / t) * 8)) / 8; this.quad("carve", a, b, c, d, [o, v0, o + k, v0, o + k, v1, o, v1], sh) }
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], x1 - x0); f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], z1 - z0); f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], z1 - z0); if (back) f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], x1 - x0)
    this.box("wood", x0, x1, y0, y1, z0, z1, "xXzZ", [0.8 * sh, sh])
  }
  /** upright carved band, ornament running up the post */
  jamb(band: Band, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const [v0, v1] = BAND[band], t = Math.max(0.35, (x1 - x0) * 4.2), o = rnd(), k = Math.max(1, Math.round(((y1 - y0) / t) * 8)) / 8, f = (a: V3, b: V3, c: V3, d: V3) => this.quad("carve", a, b, c, d, [o, v1, o, v0, o + k, v0, o + k, v1])
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
  }
  lathe(mat: Mat, pts: [number, number][], seg = 12, x = 0, y = 0, z = 0, square = false) {
    const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r * (square ? Math.SQRT2 : 1), h)), square ? 4 : seg, square ? Math.PI / 4 : 0); this.geo(mat, square ? flat(g) : g, x, y, z)
  }
  geo(mat: Mat, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0, s: V3 | number = 1, rx = 0, rz = 0) {
    const e = g.index ? g.toNonIndexed() : g, M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)).premultiply(this.m); NM.getNormalMatrix(M)
    const p = e.attributes.position, n = e.attributes.normal, u = e.attributes.uv, k = e.attributes.color, o = this.get(mat); for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).applyMatrix4(M); B.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); o.p.push(A.x, A.y, A.z); o.n.push(B.x, B.y, B.z); o.u.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); if (k) o.c.push(k.getX(i) * this.tint[0], k.getY(i) * this.tint[1], k.getZ(i) * this.tint[2]); else o.c.push(...this.tint) }
  }
  build(mats: Record<Mat, THREE.Material>, parent: THREE.Object3D) {
    // one mesh per material and block, so blocks off screen are skipped: small where there is much to draw, large where there is little, as every mesh costs time of its own
    const out: THREE.Mesh[] = []; for (const [k, all] of this.buf) { for (const ids of cut(all, Array.from({ length: all.p.length / 9 }, (_, i) => i), 528)) { const g = new THREE.BufferGeometry().setAttribute("position", some(all.p, ids, 9)).setAttribute("normal", some(all.n, ids, 9)).setAttribute("uv", some(all.u, ids, 6)).setAttribute("color", some(all.c, ids, 9)), m = new THREE.Mesh(g, mats[k]); m.name = k; m.castShadow = k !== "glow"; m.receiveShadow = true; m.matrixAutoUpdate = false; parent.add(m); out.push(m) } this.buf.delete(k) /* gives the memory back before the next one */ } return out
  }
}
/** sorts the triangles `ids` of b into square blocks; only their numbers are moved about, the triangles stay where they are */
const blocks = (b: Buf, ids: number[], size: number) => { const m = new Map<string, number[]>(), p = b.p; for (const t of ids) { const i = t * 9, k = `${Math.round((p[i] + p[i + 3] + p[i + 6]) / 3 / size)},${Math.round((p[i + 2] + p[i + 5] + p[i + 8]) / 3 / size)}`, o = m.get(k); if (o) o.push(t); else m.set(k, [t]) } return m.values() }
/** halved again and again, down to about 16 m, until a piece holds no more than 5000 triangles */
const cut = (b: Buf, ids: number[], size: number): number[][] => (ids.length < 5000 || size < 32 ? [ids] : [...blocks(b, ids, size / 2)].flatMap((c) => cut(b, c, size / 2)))
/** the triangles `ids` of b, as numbers for the graphics card */
const some = (a: number[], ids: number[], per: number) => { const o = new Float32Array(ids.length * per); let n = 0; for (const t of ids) for (let i = t * per, e = i + per; i < e; i++) o[n++] = a[i]; return new THREE.BufferAttribute(o, per / 3) }
const flat = (g: THREE.BufferGeometry) => { const e = g.toNonIndexed(); e.computeVertexNormals(); return e }
const toGeometry = (b: Buf) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(b.c, 3)); return g }

/** plain coloured things (cloth, tin, plaster) are mixed as they look in the hand; beside sooty brick under a low sun they need to be darker. Dims what f draws */
export function dim(b: Batch, k: number, f: () => void) { const M: Mat[] = ["cloth", "white"], from = M.map((m) => b.buf.get(m)?.c.length ?? 0); f(); M.forEach((m, i) => { const c = b.buf.get(m)?.c; if (c) for (let j = from[i]; j < c.length; j++) c[j] *= k }) }

/** A part modelled once and drawn many times. */
export class Stamp {
  list: THREE.Matrix4[] = []; shade: number[] = []
  constructor(public parts: { geo: THREE.BufferGeometry; mat: THREE.Material; cast?: boolean }[]) {}
  static from(b: Batch, mats: Record<Mat, THREE.Material>) { return new Stamp([...b.buf].map(([k, v]) => ({ geo: toGeometry(v), mat: mats[k], cast: k !== "glow" }))) }
  at(b: Batch, x: number, y: number, z: number, ry = 0, s: V3 | number = 1, rx = 0, rz = 0) { this.list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)).premultiply(b.m)); this.shade.push(rnd(0.72, 1.12)) }
  /** the same stamp split into square blocks, so distant copies can be skipped */
  split(size: number) { const m = new Map<string, Stamp>(); this.list.forEach((q, i) => { const k = `${Math.round(q.elements[12] / size)},${Math.round(q.elements[14] / size)}`; let s = m.get(k); if (!s) m.set(k, (s = new Stamp(this.parts))); s.list.push(q); s.shade.push(this.shade[i]) }); return [...m.values()] }
  /** split and built, each part in blocks big enough to be worth a mesh of their own */
  buildIn(parent: THREE.Object3D, size: number) { return this.parts.flatMap((p) => { const s = new Stamp([p]), tris = ((p.geo.index ?? p.geo.attributes.position).count / 3) * this.list.length; s.list = this.list; s.shade = this.shade; if (tris < 12000) return s.build(parent); let all = s.split(size); for (let q = size * 2; q < 400 && tris / all.length < 4000; q *= 2) all = s.split(q); return all.flatMap((k) => k.build(parent)) }) }
  build(parent: THREE.Object3D) { return this.parts.map(({ geo, mat, cast }) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, this.list.length)), c = new THREE.Color(); im.count = this.list.length; this.list.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.setScalar(this.shade[i])) }); im.castShadow = cast !== false; im.receiveShadow = true; im.computeBoundingSphere(); parent.add(im); return im }) }
}

// ---------- windows and doors ----------
/** carved surround shared by every opening */
function surround(b: Batch, w: number, h: number, big = 1) {
  const x = w / 2, a = 0.1 * big, c = 0.055 * big
  b.jamb("vine", -x - a - c, -x - c, 0, h, -0.05, 0.07); b.jamb("vine", x + c, x + c + a, 0, h, -0.05, 0.07); b.jamb("rope", -x - c, -x, 0, h, -0.05, 0.1); b.jamb("rope", x, x + c, 0, h, -0.05, 0.1)
  b.frieze("petals", -x - a - c - 0.1 * big, x + a + c + 0.1 * big, h, h + 0.09 * big, -0.05, 0.13); b.frieze("rope", -x - 0.42 * big, x + 0.42 * big, h + 0.09 * big, h + 0.17 * big, -0.05, 0.16); b.frieze("vine", -x - 0.5 * big, x + 0.5 * big, h + 0.17 * big, h + 0.27 * big, -0.05, 0.2); b.box("wood", -x - 0.56 * big, x + 0.56 * big, h + 0.27 * big, h + 0.31 * big, -0.05, 0.25)
  b.frieze("rope", -x - a - c - 0.08 * big, x + a + c + 0.08 * big, -0.08 * big, 0, -0.05, 0.13); b.frieze("vine", -x - 0.36 * big, x + 0.36 * big, -0.19 * big, -0.08 * big, -0.05, 0.1)
  for (const s of [-1, 1]) { // the sloping wings below the frame
    const p = (q: number, y: number, z: number): V3 => [s * (x + q * big), y * big, z], q = [p(0.155, 0.3, 0.05), p(0.155, 0, 0.05), p(0.55, -0.08, 0.05), p(0.55, -0.03, 0.05)], uv = [0, 0.73, 0, 0.52, 0.5, 0.52, 0.5, 0.6]; if (s > 0) b.quad("carve", q[0], q[1], q[2], q[3], uv); else b.quad("carve", q[3], q[2], q[1], q[0], [0.5, 0.6, 0.5, 0.52, 0, 0.52, 0, 0.73])
    b.quad("wood", s > 0 ? p(0.155, 0.3, -0.05) : p(0.55, -0.03, -0.05), s > 0 ? p(0.155, 0.3, 0.05) : p(0.55, -0.03, 0.05), s > 0 ? p(0.55, -0.03, 0.05) : p(0.155, 0.3, 0.05), s > 0 ? p(0.55, -0.03, -0.05) : p(0.155, 0.3, -0.05), [0, 0, 0, 0.1, 0.5, 0.1, 0.5, 0])
  }
}
const pane = (b: Batch, x0: number, x1: number, y0: number, y1: number, z: number) => { b.quad("glow", [x0, y0, z - 0.09], [x1, y0, z - 0.09], [x1, y1, z - 0.09], [x0, y1, z - 0.09], [0, 0, 1, 0, 1, 1, 0, 1]); const t = TILE.lattice!; b.quad("lattice", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0 / t, y0 / t, x1 / t, y0 / t, x1 / t, y1 / t, x0 / t, y1 / t]) }
const slab = (b: Batch, x0: number, x1: number, y0: number, y1: number, z: number) => b.quad("glow", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1, 0, 1, 1, 0, 1])

/** tiki jhya: the lattice window */
export function tiki(b: Batch, w = 0.72, h = 0.86) { pane(b, -w / 2, w / 2, 0, h, 0.045); surround(b, w, h) }
/** ga jhya: small blind window */
export function small(b: Batch, w = 0.34, h = 0.4) { pane(b, -w / 2, w / 2, 0, h, 0.04); surround(b, w, h, 0.62) }
/** sa jhya: the wide family window, three or five arched bays leaning out over the street */
export function san(b: Batch, bays = 3, bw = 0.62, h = 1.18) {
  const w = bays * bw, x = w / 2, d = 0.34, lean = 0.13, z = (y: number) => d + (lean * y) / h
  b.frieze("niches", -x - 0.12, x + 0.12, -0.36, -0.12, 0, d + 0.03); b.frieze("petals", -x - 0.06, x + 0.06, -0.5, -0.36, 0, d - 0.08); b.frieze("rope", -x - 0.2, x + 0.2, -0.12, 0, 0, d + 0.09)
  for (let i = 0; i <= bays; i++) { const p = -x + i * bw, r = 0.055; for (const [y0, y1, band] of [[0, h, "rope"]] as const) { const [v0, v1] = BAND[band], uv = [0, v1, 0, v0, 1, v0, 1, v1]; b.quad("carve", [p - r, y0, z(y0) + 0.05], [p + r, y0, z(y0) + 0.05], [p + r, y1, z(y1) + 0.05], [p - r, y1, z(y1) + 0.05], uv); b.quad("wood", [p + r, y0, z(y0) + 0.05], [p + r, y0, z(y0) - 0.06], [p + r, y1, z(y1) - 0.06], [p + r, y1, z(y1) + 0.05], [0, 0, 0.1, 0, 0.1, 1, 0, 1], 0.7); b.quad("wood", [p - r, y0, z(y0) - 0.06], [p - r, y0, z(y0) + 0.05], [p - r, y1, z(y1) + 0.05], [p - r, y1, z(y1) - 0.06], [0, 0, 0.1, 0, 0.1, 1, 0, 1], 0.7) } }
  for (let i = 0; i < bays; i++) { // each bay: solid carved apron, lattice, scalloped arch
    const a = -x + i * bw + 0.055, c = a + bw - 0.11, m = (a + c) / 2, r = (c - a) / 2, t = TILE.lattice!, y1 = h * 0.33, y2 = h - 0.05; const [v0, v1] = BAND.vine; b.quad("carve", [a, 0, z(0)], [c, 0, z(0)], [c, y1, z(y1)], [a, y1, z(y1)], [0, v0, 0.5, v0, 0.5, v1, 0, v1]); b.quad("lattice", [a, y1, z(y1) - 0.02], [c, y1, z(y1) - 0.02], [c, h, z(h) - 0.02], [a, h, z(h) - 0.02], [a / t, y1 / t, c / t, y1 / t, c / t, h / t, a / t, h / t]); b.quad("glow", [a, y1, z(y1) - 0.12], [c, y1, z(y1) - 0.12], [c, h, z(h) - 0.12], [a, h, z(h) - 0.12], [0, 0, 1, 0, 1, 1, 0, 1])
    const pt = (k: number): V3 => { const q = Math.PI * (1 - k / 10), s = 1 - 0.07 * Math.abs(Math.sin(k * Math.PI * 0.5)); const yy = y2 - r * 0.95 + Math.sin(q) * r * 0.95 * s; return [m + Math.cos(q) * r * s, yy, z(yy) + 0.025] }; for (let k = 0; k < 10; k++) { const p = pt(k), q = pt(k + 1); b.quad("carve", p, q, [q[0], h, z(h) + 0.025], [p[0], h, z(h) + 0.025], [k / 10, 0.53, (k + 1) / 10, 0.53, (k + 1) / 10, 0.7, k / 10, 0.7]); b.quad("wood", [p[0], p[1], p[2] - 0.05], [q[0], q[1], q[2] - 0.05], q, p, [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.5) }
  }
  for (const s of [-1, 1]) { const q: V3[] = [[s * x, 0, 0], [s * x, 0, z(0)], [s * x, h, z(h)], [s * x, h, 0]]; if (s > 0) q.reverse(); b.quad("lattice", q[0], q[1], q[2], q[3], s < 0 ? [0, 0, 0.6, 0, 0.8, 1.9, 0, 1.9] : [0, 1.9, 0.8, 1.9, 0.6, 0, 0, 0]) }
  b.frieze("petals", -x - 0.1, x + 0.1, h, h + 0.12, 0, z(h) + 0.09); b.frieze("vine", -x - 0.26, x + 0.26, h + 0.12, h + 0.24, 0, z(h) + 0.15); b.box("wood", -x - 0.36, x + 0.36, h + 0.24, h + 0.29, 0, z(h) + 0.22)
  for (let i = 0; i <= bays; i++) { const p = -x + i * bw; b.push(p, -0.5, 0, 0, 1, -0.75); b.jamb("vine", -0.05, 0.05, -0.34, 0.02, -0.02, 0.07); b.pop() }
}
/** the dark room behind the peacock window; the carving itself is placed separately */
export function peacockFrame(b: Batch) { b.quad("glow", [-0.31, 0.44, 0.02], [0.31, 0.44, 0.02], [0.31, 1.07, 0.02], [-0.31, 1.07, 0.02], [0, 0, 1, 0, 1, 1, 0, 1]) }
/** low arched doorway with a stepped, carved surround */
export function doorway(b: Batch, w = 0.95, h = 1.85, open = false) {
  slab(b, -w / 2, w / 2, 0, h, open ? -0.3 : -0.08); if (!open) { for (const s of [0, 1]) b.box("planks", -w / 2 + s * (w / 2) + 0.01, s * (w / 2) - 0.01, 0, h, -0.06, 0.012 /* a little before the wall, or the two flicker */); b.box("wood", -0.03, 0.03, 0, h, -0.06, 0.006, "zyY", [0.3, 0.3]) /* dark between the leaves */; for (const y of [0.35, 1.0, 1.55]) b.box("wood", -w / 2 + 0.03, w / 2 - 0.03, y, y + 0.06, 0.01, 0.026) }
  b.push(0, 0.1); surround(b, w, h - 0.1, 1.15); b.pop(); b.box("stone", -w / 2 - 0.35, w / 2 + 0.35, -0.02, 0.1, -0.05, 0.42)
}
/** turned and carved post with a bracket capital, for arcades */
export function post(b: Batch, h = 2.1, r = 0.095) {
  b.box("stone", -r * 1.7, r * 1.7, 0, 0.14, -r * 1.7, r * 1.7); const t0 = b.tint; b.tint = [1.25, 1.15, 1.05]; b.lathe("planks", [[r * 1.25, 0.14], [r * 1.25, 0.4], [r * 0.95, 0.44], [r * 1.1, 0.5], [r * 0.85, 0.56], [r * 0.82, h * 0.52]], 4, 0, 0, 0, true); b.tint = t0
  const c = (y0: number, y1: number, q: number, band: Band) => b.frieze(band, -q, q, y0, y1, -q, q, true); c(h * 0.52, h * 0.6, r * 1.12, "rope"); c(h * 0.6, h * 0.74, r * 0.98, "vine"); c(h * 0.74, h * 0.8, r * 1.2, "petals"); c(h * 0.8, h - 0.17, r * 0.95, "niches")
  b.frieze("vine", -0.52, 0.52, h - 0.17, h, -r, r, true); b.frieze("petals", -0.3, 0.3, h - 0.27, h - 0.17, -r * 0.9, r * 0.9, true)
}

// ---------- roofs ----------
/** one slope of overlapping clay tiles. a, b = eave corners (left, right seen from outside), c, d = top corners (right, left) */
export function slope(b: Batch, a: V3, r: V3, c: V3, d: V3, o: { sag?: number; course?: number; lod?: boolean } = {}) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...r), vc = new THREE.Vector3(...c), vd = new THREE.Vector3(...d), mid = va.clone().add(vb).multiplyScalar(0.5), top = vc.clone().add(vd).multiplyScalar(0.5), len = mid.distanceTo(top), course = o.course ?? 0.24, n = Math.max(2, Math.round(len / (o.lod ? course * 2 : course))), across = vb.clone().sub(va).normalize(), up = top.clone().sub(mid).normalize(), out = across.clone().cross(up).normalize(), lift = 0.045, ou = rnd(), k0 = Math.floor(rnd() * 8), T = (o.lod ? course * 2 : course) * 8
  const at = (e: THREE.Vector3, f: THREE.Vector3, t: number, l: number) => { const p = e.clone().lerp(f, t); p.addScaledVector(out, l); if (o.sag) p.y -= o.sag * Math.sin(Math.PI * t) * 0.6; return p }
  const arr = (v: THREE.Vector3): V3 => [v.x, v.y, v.z], col = o.lod ? 1 : Math.max(1, Math.round(va.distanceTo(vb) / 1.6))
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = Math.min(1, (i + 1.12) / n), v0 = ((i + k0) % 8) / 8, L0 = at(va, vd, t0, lift), R0 = at(vb, vc, t0, lift), L1 = at(va, vd, t1, 0), R1 = at(vb, vc, t1, 0)
    for (let q = 0; q < col; q++) {
      const j0 = q ? rnd(-0.012, 0.012) : 0, p0 = L0.clone().lerp(R0, q / col).addScaledVector(out, j0), p1 = L0.clone().lerp(R0, (q + 1) / col).addScaledVector(out, j0), p2 = L1.clone().lerp(R1, (q + 1) / col), p3 = L1.clone().lerp(R1, q / col), u = (p: THREE.Vector3) => p.clone().sub(va).dot(across) / T + ou, s = rnd(0.8, 1.1) * (0.85 + 0.15 * t0)
      b.quad("tile", arr(p0), arr(p1), arr(p2), arr(p3), [u(p0), v0, u(p1), v0, u(p2), v0 + 0.14, u(p3), v0 + 0.14], [s, s, s * 0.72, s * 0.72])
      b.quad("tile", arr(p0.clone().addScaledVector(out, -lift * 1.3)), arr(p1.clone().addScaledVector(out, -lift * 1.3)), arr(p1), arr(p0), [u(p0), v0, u(p1), v0, u(p1), v0 + 0.012, u(p0), v0 + 0.012], 0.45)
    }
  }
}
export type Stamps = { strut: Stamp; rafter: Stamp; ridge: Stamp; bell: Stamp }
/** curved clay caps along a ridge or hip */
export function caps(b: Batch, s: Stamps, a: V3, c: V3, size = 1) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...c), n = Math.ceil(p.distanceTo(q) / (0.27 * size)), d = q.clone().sub(p), ry = Math.atan2(d.x, d.z), rx = -Math.atan2(d.y, Math.hypot(d.x, d.z)); for (let i = 0; i < n; i++) { const e = p.clone().lerp(q, (i + 0.5) / n); s.ridge.at(b, e.x, e.y + 0.02 * size, e.z, ry, size, rx + 0.07) } }

/** gabled roof with the ridge along x; walls run from z = 0 back to z = -d */
export function gable(b: Batch, s: Stamps, w: number, d: number, y: number, o: { over?: number; pitch?: number; side?: number; lod?: boolean; struts?: number; valance?: Mat | null } = {}) {
  const ov = o.over ?? 0.95, sd = o.side ?? 0.35, tan = Math.tan(o.pitch ?? 0.52), x0 = -w / 2 - sd, x1 = w / 2 + sd, zr = -d / 2, yr = y + (d / 2) * tan, ye = y - ov * tan, sag = o.lod ? 0 : rnd(0.02, 0.1)
  slope(b, [x0, ye, ov], [x1, ye, ov], [x1, yr, zr], [x0, yr, zr], { sag, lod: o.lod }); slope(b, [x1, ye, -d - ov], [x0, ye, -d - ov], [x0, yr, zr], [x1, yr, zr], { sag, lod: o.lod })
  const e = 0.07; b.quad("planks", [x1, ye - e, ov], [x0, ye - e, ov], [x0, yr - e, zr], [x1, yr - e, zr], [0, 0, w / 1.6, 0, w / 1.6, 3, 0, 3], [0.55, 0.55, 0.25, 0.25]); b.quad("planks", [x0, ye - e, -d - ov], [x1, ye - e, -d - ov], [x1, yr - e, zr], [x0, yr - e, zr], [0, 0, w / 1.6, 0, w / 1.6, 3, 0, 3], [0.55, 0.55, 0.25, 0.25])
  for (const [x, f] of [[-w / 2, -1], [w / 2, 1]] as const) { const q: V3[] = [[x, y - 0.02, 0], [x, y - 0.02, -d], [x, yr - 0.05, zr]]; if (f < 0) b.quad("oldbrick", q[1], q[0], q[2], q[2], [0, 0, d, 0, d / 2, yr - y, d / 2, yr - y], 0.8); else b.quad("oldbrick", q[0], q[1], q[2], q[2], [0, 0, d, 0, d / 2, yr - y, d / 2, yr - y], 0.8) }
  if (o.lod) { // ridge, boards along the eaves and up the gables, plain struts
    b.box("tile", x0 - 0.02, x1 + 0.02, yr - 0.04, yr + 0.12, zr - 0.11, zr + 0.11, "y"); const t0 = b.tint; b.tint = [1, 1, 1]; for (const f of [ov, -d - ov]) { const s0 = f > 0 ? f - 0.07 : f + 0.01, s1 = s0 + 0.06, q = f > 0 ? 0 : -d, dir = f > 0 ? 1 : -1; b.box("wood", x0, x1, ye - 0.15, ye - 0.02, s0, s1, "xXY"); const n = Math.max(2, Math.round(w / 2.1)); for (let i = 0; i <= n; i++) { const c = -w / 2 + 0.12 + ((w - 0.24) * i) / n, y0 = ye - 0.95, a = q + dir * 0.03, e = q + dir * ov * 0.8, k = 0.055, p: V3[] = [[c - k, y0, a + dir * 0.06], [c + k, y0, a + dir * 0.06], [c + k, ye + 0.06, e], [c - k, ye + 0.06, e]]; if (dir < 0) p.reverse(); b.quad("carve", p[0], p[1], p[2], p[3], [0, 0.52, 0.2, 0.52, 0.2, 0.73, 0, 0.73]); for (const g of [-1, 1]) { const u: V3[] = [[c + g * k, y0, a], [c + g * k, y0, a + dir * 0.06], [c + g * k, ye + 0.06, e], [c + g * k, ye + 0.06, e - dir * 0.12]]; if (g * dir > 0) u.reverse(); b.quad("wood", u[0], u[1], u[2], u[3], [0, 0, 0.1, 0, 0.1, 1, 0, 1], 0.7) } } }
    for (const g of [-1, 1]) for (const f of [ov, -d - ov]) { const X = g < 0 ? x0 - 0.015 : x1 + 0.015, p: V3[] = [[X, ye - 0.17, f], [X, ye + 0.05, f], [X, yr + 0.05, zr], [X, yr - 0.17, zr]]; if (g > 0 === f > 0) p.reverse(); b.quad("wood", p[0], p[1], p[2], p[3], [0, 0, 0.2, 0, 0.2, 3, 0, 3], 0.9) }
    b.tint = t0; return yr }
  caps(b, s, [x0, yr + 0.02, zr], [x1, yr + 0.02, zr]); b.frieze("rope", x0, x1, ye - 0.14, ye - 0.05, ov - 0.08, ov - 0.02)
  if (o.valance) valance(b, o.valance, x0, x1, ye - 0.14, ov - 0.01)
  for (let x = -w / 2 - sd + 0.1; x <= w / 2 + sd; x += 0.42) s.rafter.at(b, x, y - e - 0.05 + 0.02 - (ov / 2) * tan, ov / 2, 0, [1, 1, Math.hypot(ov, ov * tan) + 0.1], Math.atan(tan))
  const n = o.struts ?? Math.max(2, Math.round(w / 1.7)); for (let i = 0; i <= n; i++) strutAt(b, s, -w / 2 + 0.12 + ((w - 0.24) * i) / n, ye + 0.0, ov * 0.8, 0)
  return yr
}
/** a tundal: foot on the wall, head under the eave */
export function strutAt(b: Batch, s: Stamps, x: number, yEave: number, out: number, z: number, ry = 0) { const h = out * 1.35, L = Math.hypot(out, h); b.push(x, yEave - h + 0.06, z, ry); s.strut.at(b, 0, h / 2, out / 2 + 0.03, 0, [Math.min(1.35, 0.7 + L * 0.3), L / 1.2, 1], Math.atan2(out, h)); b.box("wood", -0.09, 0.09, -0.1, 0.0, 0, 0.14); b.pop() }
/** pleated cloth hung along the eaves */
export function valance(b: Batch, m: Mat, x0: number, x1: number, y: number, z: number, h = 0.2) { const n = Math.ceil((x1 - x0) / 0.17), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w, c = a + w, k = (a + c) / 2; b.quad(m, [a, y - h * 0.86, z], [k, y - h, z + 0.045], [k, y, z + 0.02], [a, y, z], [0, 0, 0.5, 0, 0.5, 1, 0, 1], [0.8, 1.1, 1.1, 0.8]); b.quad(m, [k, y - h, z + 0.045], [c, y - h * 0.86, z], [c, y, z], [k, y, z + 0.02], [0, 0, 0.5, 0, 0.5, 1, 0, 1], [0.95, 0.65, 0.65, 0.95]) } }

// ---------- houses ----------
export type Openings = { tiki: Stamp; small: Stamp; san3: Stamp; san5: Stamp; door: Stamp; post: Stamp; peacock?: Stamp }
/** light versions of windows, doors and struts for the outer town */
export type Far = { win: Stamp; bay: Stamp; door: Stamp; cloth: Stamp }
export type House = { w: number; d?: number; floors?: number; shop?: boolean; brick?: Mat; double?: boolean; valance?: Mat | null; tint?: V3; /** drawn with few triangles, from these parts */ lod?: Far; /** colour of the tiles */ roof?: V3; /** a flat roof used as a terrace */ terrace?: boolean; /** no roof: the caller puts one on */ bare?: boolean; plan?: string[]; over?: number; plinth?: number; back?: boolean; blank?: boolean; /** gable ends that look on to a street and get windows: 1 right, 2 left, 3 both */ sides?: number; /** those of them that have small windows on the ground floor too, as there is no shop */ low?: number }
/** A Newar town house. plan: one string per upper floor, letters spread evenly: t tiki, s small, 3/5 family window, . gap */
export function house(b: Batch, s: Stamps, o: Openings, h: House) {
  const { w } = h, d = h.d ?? 6, floors = h.floors ?? 4, bm = h.brick ?? "oldbrick", pl = h.plinth ?? 0.32; const t0 = b.tint; b.tint = h.tint ?? [rnd(0.86, 1.12), rnd(0.82, 1.02), rnd(0.8, 1.0)]; const x = w / 2, keep: V3 = b.tint
  const wood = (f: () => void) => { b.tint = [1, 1, 1]; f(); b.tint = keep }
  const grow = h.lod ? 1 : rnd(0.95, 1.07), attic = !h.lod && !h.plan && !h.double && !h.blank && floors > 3 && rnd() > 0.45; let y = pl; const H = [2.45, 2.35, 2.45, 2.05].map((q) => q * grow); wood(() => { b.box("stone", -x - 0.12, x + 0.12, -0.3, pl - 0.06, -d, 0.62, "yz", [0.7, 1]); b.box("paving", -x - 0.16, x + 0.16, pl - 0.06, pl, -d, 0.68, "yz") })
  for (let i = 0; i < floors; i++) {
    const fh = H[Math.min(i, 3)], top = i === floors - 1, sh: [number, number] = i ? [0.98, top ? 0.62 : 0.9] : [0.72, 0.95]
    if (!i && h.shop) { // open arcade on the ground floor
      b.box(bm, -x, x, y, y + fh, -d, -1.5, "yY", [0.55, 0.4]); b.box(bm, -x, -x + 0.3, y, y + fh, -1.5, 0, "yYz", sh); b.box(bm, x - 0.3, x, y, y + fh, -1.5, 0, "yYz", sh); wood(() => { const n = Math.max(2, Math.round((w - 0.6) / 1.75)); for (let k = 0; k <= n; k++) o.post.at(b, -x + 0.3 + ((w - 0.6) * k) / n, y, -0.12, 0, [1, (fh - 0.28) / 2.1, 1]); b.frieze("vine", -x, x, y + fh - 0.28, y + fh, -0.28, 0.06, true); b.box("planks", -x, x, y + fh - 0.05, y + fh, -1.5, -0.1, "Y", [0.4, 0.4]); if (w > 5) o.door.at(b, w * 0.22, y, -1.48) })
    } else { b.box(bm, -x, x, y, y + fh, -d, 0, "yY", sh); if (!i && !h.lod && !h.blank) wood(() => { const q = rnd() > 0.5 ? 1 : -1, c = w > 4.4 ? q * w * 0.2 : 0; o.door.at(b, c, y, 0); if (w > 4.4) { o.small.at(b, -c - 0.1, y + 1.05, 0); if (w > 7) o.small.at(b, -c * 1.9, y + 1.05, 0) } }) }
    if (h.back && i) wood(() => { b.push(0, 0, -d, Math.PI); for (const k of w > 4.6 ? [-1, 0, 1] : [0]) (i === 2 && !k ? o.san3 : o.tiki).at(b, k * w * 0.31, y + 0.7, 0); b.pop() })
    if (h.low && !i && !h.lod) wood(() => { for (const q of [1, -1]) if (h.low! & (q > 0 ? 1 : 2)) { b.push(q * x, 0, -d / 2 - 0.3, (q * Math.PI) / 2); if (d > 5) { o.door.at(b, -d * 0.16, y, 0); o.small.at(b, d * 0.2, y + 1.05, 0) } else if (d > 3) o.small.at(b, 0, y + 1.05, 0); b.pop() } })
    if (h.sides && i && !h.lod) wood(() => { for (const q of [1, -1]) if (h.sides! & (q > 0 ? 1 : 2)) { b.push(q * x, 0, -d / 2, (q * Math.PI) / 2); if (d > 5.6) { if (i === 2) o.san3.at(b, 0, y + 0.74, 0); else for (const k of [-1, 1]) o.tiki.at(b, k * d * 0.23, y + 0.72, 0) } else o.tiki.at(b, 0, y + 0.72, 0); b.pop() } })
    if (h.lod) { const far = h.lod; wood(() => farWalls(b, far, h, d, y, fh, i, top)) }
    else if (i && top && attic) wood(() => gallery(b, w, y, fh))
    else if (i) wood(() => { const p = h.plan?.[i - 1] ?? (i === floors - 1 && floors > 3 ? pickOne(["t.t", "s.t.s", "ttt"]) : i === 2 ? (w > 6.5 ? "t5t" : "t3t") : pickOne(["t.t", "t.t.t", "sts"])), n = p.length, narrow = w < 5.2, chars = narrow && n > 3 ? p.slice(0, 3) : p
      ;[...chars].forEach((ch, k) => { const c = -x + (w * (k + 0.5)) / chars.length; if (ch === "t") o.tiki.at(b, c, y + 0.72, 0); if (ch === "s") o.small.at(b, c, y + 0.95, 0); if (ch === "3") o.san3.at(b, c, y + 0.74, 0); if (ch === "5") o.san5.at(b, c, y + 0.74, 0); if (ch === "p") o.peacock?.at(b, c, y + 0.42, 0) }) })
    y += fh
    if (!top) wood(() => { if (h.lod) { b.box("wood", -x - 0.06, x + 0.06, y - 0.12, y, -d - 0.06, 0.07, "", [0.8, 0.9]); b.box("dachi", -x - 0.1, x + 0.1, y, y + 0.08, -d - 0.1, 0.12, "", [0.7, 1]) } else { b.frieze("rope", -x - 0.03, x + 0.03, y - 0.09, y, -d + 0.02, 0.07); b.box("dachi", -x - 0.07, x + 0.07, y, y + 0.055, -d, 0.12, "z", [0.8, 1]); b.frieze("petals", -x - 0.03, x + 0.03, y + 0.055, y + 0.16, -d + 0.02, 0.08) } })
  }
  if (h.bare) { b.tint = t0; return y }
  if (h.terrace) { terrace(b, w, d, y, bm); b.tint = t0; return y }
  let r = 0; wood(() => { if (h.roof) b.tint = h.roof
    if (h.double) { slopeSkirt(b, s, w, d, y - 0.2, h.valance ?? null); const y2 = y + 0.55; b.box("carve", -x + 0.5, x - 0.5, y - 0.1, y2 + 0.95, -d + 0.5, -0.5, "yYz"); for (let c = -x + 0.95; c < x - 0.6; c += 0.98) pane(b, c - 0.4, c + 0.4, y + 0.35, y2 + 0.85, -0.46); for (let c = -x + 0.46; c < x - 0.4; c += 0.98) b.jamb("vine", c - 0.06, c + 0.06, y + 0.2, y2 + 0.95, -0.5, -0.38); b.push(0, 0, -0.5); r = gable(b, s, w - 1, d - 1, y2 + 0.95, { over: 1.0, valance: h.valance }); b.pop() }
    else r = gable(b, s, w, d, y, { over: h.over ?? (attic ? 1.25 : rnd(0.95, 1.12)), pitch: h.lod ? undefined : rnd(0.48, 0.58), lod: !!h.lod, valance: h.valance, side: h.lod ? 0.2 : 0.3 })
  }); b.tint = t0; return r
}
// ---------- the outer town ----------
/** lattice window for a house seen from afar: frame, wide lintel, sill and wings, no carving in depth */
export function farWindow(b: Batch, w = 0.78, h = 0.95) {
  const x = w / 2; slab(b, -x, x, 0, h, 0.015); const t = TILE.lattice!; for (const [p, q] of [[-x, -x * 0.42], [x * 0.42, x]]) b.quad("lattice", [p, 0, 0.05], [q, 0, 0.05], [q, h, 0.05], [p, h, 0.05], [p / t, 0, q / t, 0, q / t, h / t, p / t, h / t]) // the middle stands open: dark by day, lamplit at night
  for (const s of [-1, 1]) { const a = s < 0 ? -x - 0.13 : x, e = a + 0.13; b.jamb("vine", a, e, 0, h, 0, 0.1); const q: V3[] = [[s * (x + 0.13), 0.32, 0.04], [s * (x + 0.13), 0, 0.04], [s * (x + 0.46), -0.08, 0.04], [s * (x + 0.46), -0.02, 0.04]]; if (s < 0) q.reverse(); b.quad("carve", q[0], q[1], q[2], q[3], s > 0 ? [0, 0.73, 0, 0.52, 0.5, 0.52, 0.5, 0.6] : [0.5, 0.6, 0.5, 0.52, 0, 0.52, 0, 0.73]) }
  b.box("carve", -x - 0.5, x + 0.5, h, h + 0.17, 0, 0.19, "z", [0.75, 1]); b.box("carve", -x - 0.32, x + 0.32, -0.15, 0, 0, 0.14, "z", [0.7, 1])
}
/** wide window leaning out over the street */
export function farBay(b: Batch, w = 2.1, h = 1.2) {
  const x = w / 2, t = TILE.lattice!, z0 = 0.34, z1 = 0.48, y1 = 0.4; b.box("carve", -x - 0.12, x + 0.12, -0.32, 0, 0, z0 + 0.06, "z", [0.6, 1]); b.quad("carve", [-x, 0, z0], [x, 0, z0], [x, y1, z0 + 0.05], [-x, y1, z0 + 0.05], [0, 0.52, 2, 0.52, 2, 0.73, 0, 0.73]); b.quad("glow", [-x, y1, z0 - 0.05], [x, y1, z0 - 0.05], [x, h, z1 - 0.1], [-x, h, z1 - 0.1], [0, 0, 1, 0, 1, 1, 0, 1]); b.quad("lattice", [-x, y1, z0 + 0.04], [x, y1, z0 + 0.04], [x, h, z1 - 0.01], [-x, h, z1 - 0.01], [0, 0, w / t, 0, w / t, (h - y1) / t, 0, (h - y1) / t])
  for (let i = 0; i <= 3; i++) { const c = -x + (w * i) / 3, k = 0.055; b.quad("carve", [c - k, 0, z0 + 0.05], [c + k, 0, z0 + 0.05], [c + k, h, z1 + 0.03], [c - k, h, z1 + 0.03], [0, 0.48, 0, 0.27, 1, 0.27, 1, 0.48]) }
  for (const s of [-1, 1]) { const q: V3[] = [[s * x, 0, 0], [s * x, 0, z0], [s * x, h, z1], [s * x, h, 0]]; if (s > 0) q.reverse(); b.quad("carve", q[0], q[1], q[2], q[3], [0, 0.52, 0.4, 0.52, 0.4, 0.73, 0, 0.73], 0.8) }
  b.box("carve", -x - 0.3, x + 0.3, h, h + 0.2, 0, z1 + 0.14, "z", [0.7, 1])
}
/** two plank leaves in a carved frame, with a step */
export function farDoor(b: Batch, w = 0.98, h = 1.85) { const x = w / 2; b.box("planks", -x, x, 0, h, 0, 0.03, "zyYxX", [0.6, 0.9]); b.box("wood", -0.02, 0.02, 0, h, 0.03, 0.05, "zyY"); for (const s of [-1, 1]) b.jamb("vine", s < 0 ? -x - 0.16 : x, s < 0 ? -x : x + 0.16, 0, h, 0, 0.1); b.box("carve", -x - 0.5, x + 0.5, h, h + 0.22, 0, 0.18, "z", [0.75, 1]); b.box("stone", -x - 0.3, x + 0.3, -0.34, 0, 0, 0.45, "yz") }
/** one sheet on a washing line, one metre square, hanging from y = 0 */
export function farCloth(b: Batch) { const n = 5; for (let i = 0; i < n; i++) { const f = (k: number): V3 => [k / n - 0.5, 0, Math.sin(k * 2.1) * 0.05], g = (k: number): V3 => [k / n - 0.5, -1 + 0.05 * Math.sin(k * 1.7), Math.sin(k * 2.1 + 0.5) * 0.12], s = 0.86 + 0.14 * Math.cos(i * 2.1); b.quad("cloth", g(i), g(i + 1), f(i + 1), f(i), [0, 0, 1, 0, 1, 1, 0, 1], s) } }
/** openings of one floor on all four sides. The gable ends of Newar houses are nearly blank */
function farWalls(b: Batch, f: Far, h: House, d: number, y: number, fh: number, floor: number, top: boolean) {
  const { w } = h, x = w / 2, n = Math.max(2, Math.round(w / 2.05)), step = w / n
  for (const back of [false, true]) { b.push(0, 0, back ? -d : 0, back ? Math.PI : 0)
    if (!floor) { const at = Math.floor(rnd(0, n - 0.01)), shop = !back && rnd() > 0.45; for (let k = 0; k < n; k++) { const c = -x + step * (k + 0.5); if (k === at) f.door.at(b, c, y, 0); else if (shop) { // open shop front between two posts, its shutters folded to one side
            slab(b, c - 0.78, c + 0.78, y + 0.42, y + 1.95, 0.02); b.box("planks", c + 0.3, c + 0.78, y + 0.42, y + 1.95, 0.03, 0.09, "zyY", [0.8, 1]); b.box("planks", c - 0.86, c + 0.86, y + 0.3, y + 0.42, 0, 0.5, "z"); for (const s of [-1, 1]) b.jamb("rope", c + s * 0.82 - 0.07, c + s * 0.82 + 0.07, y + 0.42, y + 1.95, 0, 0.12); b.box("carve", c - 1.0, c + 1.0, y + 1.95, y + 2.12, 0, 0.18, "z", [0.75, 1]) } else if (rnd() > 0.35) f.win.at(b, c, y + 1.0, 0, 0, [0.6, 0.6, 1]) } }
    else { const bay = !back && floor === (h.floors === 4 ? 2 : 1) && w > 6.2, small = top && (h.floors ?? 4) > 3; if (bay) { f.bay.at(b, 0, y + 0.72, 0); for (const s of [-1, 1]) f.win.at(b, s * (x - (x - 1.35) / 2), y + 0.8, 0, 0, [0.85, 0.95, 1]) } else for (let k = 0; k < n; k++) if (rnd() > 0.06) f.win.at(b, -x + step * (k + 0.5), y + (small ? 0.72 : 0.76), 0, 0, small ? [0.8, 0.78, 1] : 1) }
    // maize and chillies hung up to dry under the eaves
    if (top && !h.terrace && !back && rnd() > 0.55) { const c = rnd(-x + 0.8, x - 0.8), m: Mat = rnd() > 0.35 ? "ochre" : "red"; for (let k = 0; k < 5; k++) { const q = c + (k - 2) * 0.13; b.box(m, q - 0.05, q + 0.05, y + fh - 0.62 - 0.12 * ((k * 7) % 3), y + fh - 0.05, 0.1, 0.2, "zY", [0.8, 1.15]) } } b.pop() }
  if (floor) for (const s of [-1, 1]) if (h.sides! & (s > 0 ? 1 : 2)) for (const k of d > 4.6 ? [-1, 1] : [0]) f.win.at(b.push(s * x, 0, -d / 2, (s * Math.PI) / 2), k * d * 0.24, y + 0.8, 0, 0, [0.8, 0.85, 1]), b.pop(); else if (rnd() > 0.5) { b.push(s * x, 0, -d / 2, (s * Math.PI) / 2); f.win.at(b, rnd(-d / 4, d / 4), y + 0.85, 0, 0, [0.7, 0.7, 1]); b.pop() }
}
/** a flat roof with a parapet; what stands on it comes from rooftops.ts */
function terrace(b: Batch, w: number, d: number, y: number, bm: Mat) {
  const x = w / 2, h = 0.85, t = 0.22; b.box("paving", -x, x, y - 0.1, y + 0.03, -d, 0, "yxXzZ", [0.8, 0.8]); for (const [x0, x1, z0, z1] of [[-x - 0.05, x + 0.05, -t, 0.05], [-x - 0.05, x + 0.05, -d - 0.05, -d + t], [-x - 0.05, -x + t, -d + t, -t], [x - t, x + 0.05, -d + t, -t]]) { b.box(bm, x0, x1, y, y + h, z0, z1, "yY", [0.9, 1]); const k = b.tint; b.tint = [1, 1, 1]; b.box("stone", x0 - 0.05, x1 + 0.05, y + h, y + h + 0.08, z0 - 0.05, z1 + 0.05, ""); b.tint = k }
}
/** the timber gallery under the eaves: a long band of lattice leaning out on brackets */
function gallery(b: Batch, w: number, y: number, fh: number) {
  const x = w / 2 - 0.12, y0 = y + 0.42, y1 = y + fh - 0.34, d = 0.3, n = Math.max(3, Math.round((2 * x) / 0.86)), c = (2 * x) / n, t = TILE.lattice!; b.frieze("niches", -x, x, y0 - 0.24, y0, 0, d + 0.02); b.frieze("rope", -x - 0.05, x + 0.05, y0, y0 + 0.08, 0, d + 0.07); b.frieze("vine", -x, x, y1 - 0.16, y1, 0, d + 0.02); b.frieze("petals", -x - 0.06, x + 0.06, y1, y1 + 0.1, 0, d + 0.1); b.box("wood", -x, x, y0 + 0.08, y1, 0, 0.03, "z", [0.3, 0.3])
  for (let i = 0; i < n; i++) { const a = -x + i * c, e = a + c, ya = y0 + 0.36; b.quad("carve", [a, y0 + 0.08, d], [e, y0 + 0.08, d], [e, ya, d], [a, ya, d], [i * 0.37, 0.512, i * 0.37 + 0.6, 0.512, i * 0.37 + 0.6, 0.738, i * 0.37, 0.738]); b.quad("lattice", [a, ya, d - 0.03], [e, ya, d - 0.03], [e, y1 - 0.16, d - 0.03], [a, y1 - 0.16, d - 0.03], [a / t, ya / t, e / t, ya / t, e / t, y1 / t, a / t, y1 / t]); b.quad("glow", [a, ya, d - 0.14], [e, ya, d - 0.14], [e, y1 - 0.16, d - 0.14], [a, y1 - 0.16, d - 0.14], [0, 0, 1, 0, 1, 1, 0, 1]) }
  for (let i = 0; i <= n; i++) { const p = -x + i * c; b.jamb("rope", p - 0.05, p + 0.05, y0 + 0.08, y1 - 0.16, 0, d + 0.035); b.push(p, y0 - 0.24, 0.02, 0, 1, -0.78); b.jamb("vine", -0.045, 0.045, -0.36, 0.02, -0.02, 0.06); b.pop() }
}
/** lower roof of a two-roofed palace wing: just the front and back skirts */
function slopeSkirt(b: Batch, s: Stamps, w: number, d: number, y: number, v: Mat | null) { const o = 1.05, k = 0.55, x0 = -w / 2 - 0.3, x1 = w / 2 + 0.3, ye = y - o * k, yt = y + 0.62 * k; slope(b, [x0, ye, o], [x1, ye, o], [x1, yt, -0.62], [x0, yt, -0.62]); slope(b, [x1, ye, -d - o], [x0, ye, -d - o], [x0, yt, -d + 0.62], [x1, yt, -d + 0.62], { lod: true }); b.quad("planks", [x1, ye - 0.07, o], [x0, ye - 0.07, o], [x0, yt - 0.07, -0.62], [x1, yt - 0.07, -0.62], [0, 0, w / 1.6, 0, w / 1.6, 1, 0, 1], [0.5, 0.5, 0.25, 0.25]); b.frieze("rope", x0, x1, ye - 0.14, ye - 0.05, o - 0.08, o - 0.02); if (v) valance(b, v, x0, x1, ye - 0.14, o - 0.01); const n = Math.round(w / 1.6); for (let i = 0; i <= n; i++) strutAt(b, s, -w / 2 + 0.1 + ((w - 0.2) * i) / n, ye, o * 0.8, 0) }

// ---------- temples ----------
/** hipped roof over a square core, seen from every side */
export function hip(b: Batch, s: Stamps, half: number, inner: number, y: number, rise: number, o: { wall: number; struts: number; valance?: Mat | null }) {
  for (let q = 0; q < 4; q++) {
    b.push(0, 0, 0, (q * Math.PI) / 2); const up = 0.05 * half * 0.6
    slope(b, [-half, y, half], [half, y, half], [inner, y + rise, inner], [-inner, y + rise, inner], { sag: rise * 0.05 })
    b.quad("planks", [half, y - 0.08, half], [-half, y - 0.08, half], [-inner, y + rise - 0.1, inner], [inner, y + rise - 0.1, inner], [0, 0, half / 0.8, 0, half / 1.2, 3, 0.3, 3], [0.95, 0.95, 0.4, 0.4])
    b.frieze("vine", -half, half, y - 0.2, y - 0.05, half - 0.1, half - 0.02); if (o.valance) valance(b, o.valance, -half, half, y - 0.19, half - 0.01, 0.24)
    caps(b, s, [half + 0.02, y + 0.05, half + 0.02], [inner, y + rise + 0.03, inner], 1.15)
    const out = half - o.wall, pitch = Math.atan2(rise, half - inner); for (let x = -o.wall; x <= o.wall + 0.01; x += (2 * o.wall) / Math.max(4, Math.round(o.wall / 0.24))) s.rafter.at(b, x, y - 0.13 + (out / 2) * Math.tan(pitch), o.wall + out / 2, 0, [1.1, 1.2, out / Math.cos(pitch)], pitch)
    for (let i = 0; i < o.struts; i++) strutAt(b, s, -o.wall + (2 * o.wall * (i + 0.5)) / o.struts, y - 0.06 + out * 0.2 * Math.tan(pitch), out * 0.8, o.wall)
    b.push(o.wall, 0, o.wall, Math.PI / 4); strutAt(b, s, 0, y - 0.06, out * 1.2, 0); b.pop(); for (let x = -half + 0.3; x < half; x += 0.62) s.bell.at(b, x, y - 0.22, half - 0.03, 0, 1); void up; b.pop()
  }
}
export type Tier = { roof: number; wall: number; y: number; rise: number; struts: number }
/** Tiered temple. levels: brick terraces from the ground up as [half width, height] */
export function pagoda(b: Batch, s: Stamps, o: Openings, levels: [number, number][], core: number, tiers: Tier[], opts: { valance?: Mat; stairs?: number; arcade?: boolean } = {}) {
  let y = 0; const st = opts.stairs ?? 2.4, foot = levels[0][0], total = levels.reduce((a, l) => a + l[1], 0)
  levels.forEach(([h, t]) => { b.box("dachi", -h, h, y - (y ? 0 : 0.3), y + t - 0.14, -h, h, "y", [0.72, 1]); b.box("stone", -h - 0.07, h + 0.07, y + t - 0.14, y + t, -h - 0.07, h + 0.07, "y"); b.box("stone", -h - 0.05, h + 0.05, y - 0.02, y + 0.13, -h - 0.05, h + 0.05, "yY", [0.7, 0.9]); b.box("paving", -h, h, y + t - 0.01, y + t + 0.004, -h, h, "yxXzZ"); y += t })
  const run = foot + 0.9 - core - 1.2, n = Math.round(total / 0.19); for (let i = 0; i < n; i++) { const yy = (total * (i + 1)) / n, zz = foot + 0.9 - (run * (i + 1)) / n; b.box("stone", -st / 2, st / 2, yy - total / n, yy, zz - run / n - 0.4, zz + run / n, "yzxX", [0.65, rnd(0.9, 1.05)]) }
  for (const q of [-1, 1]) { let yy = 0; levels.forEach(([h, t], i) => { const z1 = h + (i ? 0.62 : 0.95), x = q * (st / 2 + 0.42); b.box("stone", x - 0.42, x + 0.42, yy, yy + t, h - 0.4, z1, "yz", [0.7, 1]); b.box("stone", x - 0.47, x + 0.47, yy + t, yy + t + 0.09, h - 0.4, z1 + 0.05, "yz"); yy += t }) }
  const c = core, T0 = tiers[0], hh = T0.y - y; const under = (i: number) => { const q = tiers[i], n = tiers[i + 1]?.wall ?? 0.12; return q.y + ((q.roof - q.wall) / (q.roof - n)) * q.rise - 0.1 } /* walls end just below the tiles */; b.box("dachi", -c, c, y, under(0), -c, c, "yY", [0.7, 0.4])
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.push(0, y, c); o.door.at(b, 0, 0, 0, 0, 1.12); for (const k of [-1, 1]) o.small.at(b, k * c * 0.62, 1.0, 0, 0, 1.2); b.pop(); if (opts.arcade !== false) { const a = c + 1.0, m = 5; for (let i = 0; i <= m; i++) if (i < m) o.post.at(b, -a + (2 * a * i) / m, y, a, 0, [1.15, (hh - 0.75) / 2.1, 1.15]); b.frieze("vine", -a - 0.2, a + 0.2, T0.y - 0.75, T0.y - 0.42, a - 0.16, a + 0.16, true); b.frieze("petals", -a - 0.3, a + 0.3, T0.y - 0.42, T0.y - 0.28, a - 0.2, a + 0.24, true) } b.pop() }
  tiers.forEach((t, i) => {
    const nx = tiers[i + 1], inner = nx ? nx.wall : 0.12; hip(b, s, t.roof, inner, t.y, t.rise, { wall: t.wall, struts: t.struts, valance: opts.valance })
    if (nx) { const y0 = t.y + t.rise - 0.15, w = nx.wall; b.box("dachi", -w, w, y0, under(i + 1), -w, w, "yY", [0.85, 0.4]); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.frieze("petals", -w - 0.06, w + 0.06, y0, y0 + 0.17, w - 0.1, w + 0.07); b.frieze("niches", -w - 0.02, w + 0.02, y0 + 0.17, y0 + 0.17 + Math.min(0.42, (nx.y - y0) * 0.35), w - 0.1, w + 0.04); if (w > 1.3) for (const k of [-1, 0, 1]) o.small.at(b, k * w * 0.55, y0 + 0.75, w, 0, 0.9); b.pop() } }
  })
  const L = tiers[tiers.length - 1], ty = L.y + L.rise; b.lathe("brass", [[0.34, -0.12], [0.36, 0], [0.22, 0.08], [0.26, 0.2], [0.36, 0.42], [0.3, 0.62], [0.14, 0.78], [0.2, 0.86], [0.1, 0.96], [0.13, 1.06], [0.05, 1.2], [0.07, 1.3], [0.015, 1.65]], 20, 0, ty, 0); return { top: ty + 1.65, floor: total }
}
