// Where everything built of brick, timber and stone stands. North is -z.
import * as THREE from "three"
import { Batch, Stamp, caps, doorway, gable, house, pagoda, peacockFrame, post, reseed, rnd, san, slope, small, strutAt, tiki, type House, type Mat, type Openings, type Stamps } from "./kit"
import type { Assets } from "./materials"

export const TEMPLE = { x: -7, z: -15, half: 8.4 }
export const WORKSHOP = { x: 17, z: 8, w: 12.4 }
export const YARD = { x0: -37, x1: -23, z0: 3.4, z1: 17 }

export function buildSquare(scene: THREE.Object3D, A: Assets, tier: number) {
  reseed(77); const M = A.mats as Record<Mat, THREE.Material>, b = new Batch(), make = (f: (q: Batch) => void) => { const q = new Batch(); f(q); return Stamp.from(q, M) }
  const o: Openings = { tiki: make((q) => tiki(q)), small: make((q) => small(q)), san3: make((q) => san(q, 3)), san5: make((q) => san(q, 5, 0.6)), door: make((q) => doorway(q)), post: make((q) => post(q)), peacock: make((q) => peacockFrame(q)) }
  const s: Stamps = {
    strut: new Stamp(A.models.strut), rafter: make((q) => q.box("wood", -0.04, 0.04, -0.05, 0.05, -0.5, 0.5, "Y")), bell: make((q) => { q.lathe("brass", [[0.005, 0.1], [0.012, 0.07], [0.022, 0.05], [0.03, 0]], 6); q.box("brass", -0.02, 0.02, -0.075, -0.02, -0.001, 0.001, "xXyY") }),
    ridge: make((q) => { const n = 5, r = 0.105, L = 0.32; q.tint = [0.55, 0.3, 0.22]; for (let i = 0; i < n; i++) { const a = (Math.PI * i) / n, c = (Math.PI * (i + 1)) / n, p = (t: number, z: number, k = 1): [number, number, number] => [Math.cos(t) * r * k, Math.sin(t) * r * k, z]; q.quad("plaster", p(a, L / 2, 1.1), p(c, L / 2, 1.1), p(c, -L / 2, 0.9), p(a, -L / 2, 0.9), [0, 0, 0.2, 0, 0.2, 0.3, 0, 0.3]) } }),
  }
  const peacock = new Stamp(A.models.peacock), lion = new Stamp(A.models.lion), torana = new Stamp(A.models.torana)
  const place = (x: number, z: number, ry: number, h: House, y = 0) => { b.push(x, y, z, ry + rnd(-0.012, 0.012), 1, 0, rnd(-0.006, 0.006)); const r = house(b, s, o, h); b.pop(); return r }
  /** houses side by side along a line, centred on each slot */
  const row = (axis: "x" | "z", at: number, from: number, ry: number, list: (House & { gap?: number })[]) => { let p = from; for (const h of list) { const c = p + h.w / 2; if (axis === "x") place(c, at + rnd(-0.25, 0.25), ry, h); else place(at + rnd(-0.25, 0.25), c, ry, h); p += h.w + (h.gap ?? 0.04) } }
  const E = Math.PI / 2, W = -Math.PI / 2, S = Math.PI

  // paving: herringbone brick, the points of the V running up the street, with bands of stone
  { const t = 1.68 * Math.SQRT2, seg = 3, uv = (x: number, z: number) => [(x - z) / t, (-x - z) / t]; for (let x = -48; x < 48; x += seg) for (let z = -45; z < 60; z += seg) { const h = (a: number, c: number) => 0.035 * Math.sin(a * 0.7 + 1) * Math.cos(c * 0.6), v = (a: number, c: number): [number, number, number] => [a, h(a, c), c]; b.quad("paving", v(x, z + seg), v(x + seg, z + seg), v(x + seg, z), v(x, z), [...uv(x, z + seg), ...uv(x + seg, z + seg), ...uv(x + seg, z), ...uv(x, z)]) }
    const band = (x0: number, x1: number, z0: number, z1: number) => { const lx = x1 - x0, lz = z1 - z0, along = lx > lz, n = Math.round((along ? lx : lz) / 0.85); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n - 0.012 / (along ? lx : lz) , y = 0.045 + rnd(-0.012, 0.012); b.tint = [1, 1, 1].map(() => rnd(0.82, 1.05)) as [number, number, number]; if (along) b.box("stone", x0 + lx * a, x0 + lx * c, -0.1, y, z0, z1, "y"); else b.box("stone", x0, x1, -0.1, y, z0 + lz * a, z0 + lz * c, "y") } b.tint = [1, 1, 1] }
    band(-0.45, 0.45, 20, 44); band(-15.6, 15.6, 18.2, 18.8); band(-15.6, 15.6, 6.6, 7.1); band(-15.8, -15.2, -5, 18.2); band(15.2, 15.8, -9, 18.2); band(-0.3, 0.3, -5.5, 18.2); band(-17, -23, 9.7, 10.3) }

  // the great temple
  b.push(TEMPLE.x, 0, TEMPLE.z)
  const T = pagoda(b, s, o, [[8.4, 1.15], [7.3, 1.12], [6.3, 1.1], [5.35, 1.08], [4.5, 1.05]], 2.45, [{ roof: 5.9, wall: 3.4, y: 8.75, rise: 2.05, struts: 5 }, { roof: 4.65, wall: 2.75, y: 11.55, rise: 1.7, struts: 4 }, { roof: 3.6, wall: 2.1, y: 13.95, rise: 1.4, struts: 3 }, { roof: 2.7, wall: 1.5, y: 15.95, rise: 1.15, struts: 2 }, { roof: 1.85, wall: 0.92, y: 17.6, rise: 1.25, struts: 2 }], { valance: "red", stairs: 2.5 })
  ;[[8.4, 1.15], [7.3, 2.27], [6.3, 3.37], [5.35, 4.45]].forEach(([h, y], i) => { for (const q of [-1, 1]) lion.at(b, q * 1.67, y + 0.09 + 0.08 * (1.15 - i * 0.08), h + (i ? 0.1 : 0.3), q * -0.05, 1.12 - i * 0.09) }); torana.at(b, 0, T.floor + 2.75, 2.56, 0, 0.95); b.pop()

  // palace wing with two roofs, gilt doorway and the peacock window
  place(10.6, -11.5, 0, { w: 12.8, d: 7, floors: 3, brick: "dachi", tint: [1.02, 0.94, 0.9], double: true, valance: "red", plan: ["t.p.p.t", "t.5.5.t"], plinth: 0.6 })
  // west side, with a passage to the courtyard
  row("z", -17, -21.5, E, [{ w: 7, floors: 4 }, { w: 6.2, floors: 3 }, { w: 7.2, floors: 4, valance: "red", back: true }, { w: 8.3, floors: 4, back: true, plan: ["t.t.t", "t5t", "t.t.t"] }]); row("z", -17, 11.6, E, [{ w: 8.6, floors: 4, brick: "oldbrick", back: true }])
  // east side: neighbours and the workshop
  row("z", 17, -9.4, W, [{ w: 5.4, floors: 3 }, { w: 5.7, floors: 4, brick: "oldbrick", plan: ["s.s", "t3t", "t.t"] }]); place(17, 8, W, { w: 12.4, floors: 3, shop: true, plan: ["t.5.t", "t.t.t.t"], valance: "red" }); row("z", 17, 14.4, W, [{ w: 5.8, floors: 4 }])
  // south side and the arrival lane
  row("x", 20.3, -17.2, S, [{ w: 7.6, floors: 4, back: true }, { w: 7.0, floors: 3, brick: "oldbrick", back: true }]); row("x", 20.3, 2.6, S, [{ w: 6.3, floors: 3, plan: ["t.t", "t3t"], back: true }, { w: 8.2, floors: 4, back: true }])
  row("z", -2.7, 26.6, E, [{ w: 6, floors: 3 }, { w: 5.2, floors: 3, brick: "plaster", tint: [1.25, 0.86, 0.42] }, { w: 6.6, floors: 4 }, { w: 6, floors: 3, brick: "oldbrick" }]); row("z", 2.9, 26.6, W, [{ w: 5.4, floors: 3, brick: "oldbrick" }, { w: 6.6, floors: 3 }, { w: 5.6, floors: 3, brick: "plaster", tint: [1.05, 0.5, 0.36] }, { w: 6.2, floors: 4 }])
  // behind the temple
  row("x", -26.6, -25, 0, [{ w: 6.6, floors: 4 }, { w: 7, floors: 3 }, { w: 6.4, floors: 4, brick: "oldbrick" }, { w: 6, floors: 3 }]); row("x", -24.5, 4, 0, [{ w: 6.6, floors: 3 }, { w: 7.4, floors: 3 }])
  // the courtyard
  place(-37, 10.2, E, { w: 13.4, floors: 3, shop: true, plan: ["t.p.t", "t.5.t"], brick: "dachi" }); place(-30, 3.4, 0, { w: 13.6, d: 5, floors: 3, blank: true, plan: ["t.t.t", "t.3.t"] }); place(-30, 17, S, { w: 13.6, d: 5, floors: 2, brick: "oldbrick", plan: ["t.3.t"] })
  // carved gate over the passage
  b.push(-17, 0, 10.1, E); for (const q of [-1, 1]) { o.post.at(b, q * 1.32, 0, 0.1, 0, [1.2, 1.3, 1.2]) } b.frieze("vine", -1.7, 1.7, 2.73, 3.0, -0.1, 0.3, true); b.frieze("petals", -1.8, 1.8, 3.0, 3.13, -0.15, 0.36, true); torana.at(b, 0, 3.72, 0.12, 0, 1.05); b.pop()
  // peacock panels sit inside their frames
  for (const m of o.peacock!.list) { const k = new Batch(); k.m.copy(m); peacock.at(k, 0, 0.775, 0) }

  // small stone shrine on the square
  b.push(4.6, 0, 4.4, 0.05); b.box("stone", -0.95, 0.95, -0.1, 0.32, -0.95, 0.95, "y"); b.box("dachi", -0.72, 0.72, 0.32, 0.85, -0.72, 0.72, "y"); b.box("stone", -0.8, 0.8, 0.85, 0.97, -0.8, 0.8); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) o.post.at(b, x, 0.97, z, 0, [0.7, 0.62, 0.7]); { b.push(0, 2.3, 0); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); slope(b, [-1.0, 0, 1.0], [1.0, 0, 1.0], [0.1, 0.75, 0.1], [-0.1, 0.75, 0.1], { course: 0.16 }); b.frieze("rope", -0.95, 0.95, -0.12, 0, 0.85, 0.93); caps(b, s, [1, 0.04, 1], [0.08, 0.78, 0.08], 0.7); b.pop() } b.lathe("brass", [[0.14, 0.7], [0.15, 0.78], [0.09, 0.85], [0.13, 1.0], [0.05, 1.12], [0.06, 1.18], [0.01, 1.4]], 14); b.pop() } b.pop()

  // the rest of the town, packed in behind
  const far = new Batch(), keep = b; { const busy = (x: number, z: number) => (x > -44 && x < 25 && z > -36 && z < 27) || (Math.abs(x) < 10 && z > 0 && z < 53)
    for (let x = -72; x <= 72; x += 9.4) for (let z = -72; z <= 66; z += 8.6) { const px = x + rnd(-1.4, 1.4), pz = z + rnd(-1.4, 1.4); if (busy(px, pz) || Math.hypot(px * 0.8, pz + 5) > 78 || rnd() < 0.07) continue; far.push(px, -0.2, pz, pickTurn()); far.tint = [rnd(0.8, 1.15), rnd(0.75, 1.02), rnd(0.72, 1)]; house(far, s, o, { w: rnd(6.4, 9), d: rnd(5.5, 6.8), floors: rnd() > 0.45 ? 4 : 3, lod: true, brick: rnd() > 0.75 ? "plaster" : rnd() > 0.4 ? "brick" : "oldbrick", tint: far.tint }); far.pop() }
    far.tint = [1, 1, 1]; for (const [x, z, k] of [[25, -46, 0.62], [-36, -44, 0.55], [44, -10, 0.5]] as const) { far.push(x, 0, z, 0, k); pagoda(far, s, o, [[6, 1.2], [5, 1.1]], 2.4, [{ roof: 6.2, wall: 3.5, y: 8.4, rise: 2.4, struts: 4 }, { roof: 4.6, wall: 2.5, y: 12, rise: 2, struts: 3 }, { roof: 3, wall: 1.5, y: 14.9, rise: 2, struts: 2 }], { arcade: false }); far.pop() } }
  function pickTurn() { return Math.floor(rnd(0, 4)) * (Math.PI / 2) + rnd(-0.05, 0.05) }
  void gable; void strutAt; void keep; void tier

  const meshes = [...b.build(M, scene), ...far.build(M, scene), ...[...Object.values(o), ...Object.values(s), peacock, lion, torana].flatMap((k) => (k as Stamp).build(scene))]
  return { meshes, templeTop: T.top, templeFloor: T.floor, b, o, s, stamps: { lion, torana } }
}
