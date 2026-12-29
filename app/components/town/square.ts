// Where everything built of brick, timber and stone stands. North is -z.
import * as THREE from "three"
import { Batch, Stamp, caps, doorway, gable, house, pagoda, peacockFrame, pickOne, post, farBay, farCloth, farDoor, farWindow, reseed, seedNow, rnd, san, slope, small, strutAt, tiki, type Far, type House, type Mat, type Openings, type Stamps } from "./kit"
import { nyatapola } from "./nyatapola"
import { buildCraft } from "./craft"
import { buildWorkshop } from "./workshop"
import { buildChaitya } from "./chaitya"
import { goldenGate } from "./gate"
import { PALACE, palace } from "./palace"
import type { Assets } from "./materials"
import { GARDENS, type Lot } from "./trees"

export const TEMPLE = { x: -7, z: -15.9 }
/** centre of the Golden Gate's front, facing the square */
export const GATE = { x: -16.82, z: 9.46 }
export const WORKSHOP = { x: 17, z: 8, w: 12.4 }
export const YARD = { x0: -37, x1: -23, z0: 3.4, z1: 17 }

/** the same shape seen in a mirror, with its faces still turned outwards */
function flipped(g: THREE.BufferGeometry) { const m = g.clone(); for (const k of ["position", "normal"]) { const a = m.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)) } const ix = m.index!.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t } return m }

export function buildSquare(scene: THREE.Object3D, A: Assets, tier: number, font: string) {
  reseed(77); const M = A.mats as Record<Mat, THREE.Material>, b = new Batch(), make = (f: (q: Batch) => void) => { const q = new Batch(); f(q); return Stamp.from(q, M) }
  const o: Openings = { tiki: make((q) => tiki(q)), small: make((q) => small(q)), san3: make((q) => san(q, 3)), san5: make((q) => san(q, 5, 0.6)), door: make((q) => doorway(q)), post: make((q) => post(q)), peacock: make((q) => peacockFrame(q)) }
  const s: Stamps = {
    strut: new Stamp(A.models.strut), rafter: make((q) => q.box("wood", -0.04, 0.04, -0.05, 0.05, -0.5, 0.5, "Y")), bell: make((q) => { q.lathe("brass", [[0.005, 0.1], [0.012, 0.07], [0.022, 0.05], [0.03, 0]], 6); q.box("brass", -0.02, 0.02, -0.075, -0.02, -0.001, 0.001, "xXyY") }),
    ridge: make((q) => { const n = 5, r = 0.105, L = 0.32; q.tint = [0.55, 0.3, 0.22]; for (let i = 0; i < n; i++) { const a = (Math.PI * i) / n, c = (Math.PI * (i + 1)) / n, p = (t: number, z: number, k = 1): [number, number, number] => [Math.cos(t) * r * k, Math.sin(t) * r * k, z]; q.quad("plaster", p(a, L / 2, 1.1), p(c, L / 2, 1.1), p(c, -L / 2, 0.9), p(a, -L / 2, 0.9), [0, 0, 0.2, 0, 0.2, 0.3, 0, 0.3]) } }),
  }
  const peacock = new Stamp(A.models.peacock), torana = new Stamp(A.models.torana.map((p) => ({ geo: p.geo, mat: M.planks }))), ground = new Batch()
  const place = (x: number, z: number, ry: number, h: House, y = 0) => { b.push(x, y, z, ry + rnd(-0.012, 0.012), 1, 0, rnd(-0.006, 0.006)); const r = house(b, s, o, h); b.pop(); return r }
  /** houses side by side along a line, centred on each slot */
  const row = (axis: "x" | "z", at: number, from: number, ry: number, list: (House & { gap?: number })[]) => { let p = from; for (const h of list) { const c = p + h.w / 2; if (axis === "x") place(c, at + rnd(-0.25, 0.25), ry, h); else place(at + rnd(-0.25, 0.25), c, ry, h); p += h.w + (h.gap ?? 0.04) } }
  const E = Math.PI / 2, W = -Math.PI / 2, S = Math.PI

  // paving: herringbone brick, the points of the V running up the street, with bands of stone
  { const t = 1.68 * Math.SQRT2, seg = 3, uv = (x: number, z: number) => [(x - z) / t, (-x - z) / t]; for (let x = -48; x < 48; x += seg) for (let z = -45; z < 60; z += seg) { const h = (a: number, c: number) => 0.035 * Math.sin(a * 0.7 + 1) * Math.cos(c * 0.6), v = (a: number, c: number): [number, number, number] => [a, h(a, c), c]; ground.quad("paving", v(x, z + seg), v(x + seg, z + seg), v(x + seg, z), v(x, z), [...uv(x, z + seg), ...uv(x + seg, z + seg), ...uv(x + seg, z), ...uv(x, z)]) }
    const band = (x0: number, x1: number, z0: number, z1: number) => { const lx = x1 - x0, lz = z1 - z0, along = lx > lz, n = Math.round((along ? lx : lz) / 0.85); for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n - 0.012 / (along ? lx : lz) , y = 0.045 + rnd(-0.012, 0.012); ground.tint = [1, 1, 1].map(() => rnd(0.82, 1.05)) as [number, number, number]; if (along) ground.box("stone", x0 + lx * a, x0 + lx * c, -0.1, y, z0, z1, "y"); else ground.box("stone", x0, x1, -0.1, y, z0 + lz * a, z0 + lz * c, "y") } ground.tint = [1, 1, 1] }
    band(-0.45, 0.45, 20, 44); band(-15.6, 15.6, 18.2, 18.8); band(-15.6, 15.6, 6.6, 7.1); band(-15.8, -15.2, -5, 18.2); band(15.2, 15.8, -9, 18.2); band(-0.3, 0.3, -5.5, 18.2); band(-23, -17.6, 9.16, 9.76) }

  // the great temple
  b.push(TEMPLE.x, 0, TEMPLE.z)
  const T = nyatapola(b, s, o); torana.at(b, 0, T.floor + 2.45, 3.1, 0, 0.8); b.pop(); reseed(2144633521) // the houses that follow keep their places, however much chance the temple uses
  // its guardians: one pair to a level, the left one mirrored; each is its own mesh so that it can be turned
  const pairs = [["wrestler", 1.04], ["elephant", 1.0], ["stonelion", 1.12], ["griffin", 1.04], ["goddess", 0.94]] as const, statues = pairs.map(([n, k], i) => [1, -1].map((q) => {
    const g = new THREE.Group(), p = T.stands[i]; for (const { geo, mat } of A.models[n === "goddess" ? (q > 0 ? "singhini" : "baghini") : n]) { const m = new THREE.Mesh(q > 0 ? geo : flipped(geo), mat); m.castShadow = m.receiveShadow = true; g.add(m) }
    g.position.set(TEMPLE.x + q * p.x, p.y, TEMPLE.z + p.z); g.scale.setScalar(k); scene.add(g); return g }))

  // palace wing with two roofs, gilt doorway and the peacock window
  place(10.6, -11.5, 0, { w: 12.8, d: 7, floors: 3, brick: "dachi", tint: [1.02, 0.94, 0.9], double: true, valance: "red", plan: ["t.p.p.t", "t.5.5.t"], plinth: 0.6 })
  // west side: the Palace of Fifty-five Windows, then the Golden Gate and its passage to the courtyard
  b.push(PALACE.x, 0, PALACE.z, E); palace(b, s, o, torana); b.pop(); row("z", -17, 11.6, E, [{ w: 8.6, floors: 4, brick: "oldbrick", back: true }])
  // east side: neighbours and the workshop
  row("z", 17, -9.4, W, [{ w: 5.4, floors: 3 }, { w: 5.7, floors: 4, brick: "oldbrick", plan: ["s.s", "t3t", "t.t"] }]); place(17, 8, W, { w: 12.4, floors: 3, shop: true, plan: ["t.5.t", "t.t.t.t"], valance: "red" }); row("z", 17, 14.4, W, [{ w: 5.8, floors: 4 }])
  // south side and the arrival lane
  row("x", 20.3, -17.2, S, [{ w: 7.6, floors: 4, back: true }, { w: 7.0, floors: 3, brick: "oldbrick", back: true }]); row("x", 20.3, 2.6, S, [{ w: 6.3, floors: 3, plan: ["t.t", "t3t"], back: true }, { w: 8.2, floors: 4, back: true }])
  row("z", -2.7, 26.6, E, [{ w: 6, floors: 3 }, { w: 5.2, floors: 3, brick: "plaster", tint: [1.25, 0.86, 0.42] }, { w: 6.6, floors: 4 }, { w: 6, floors: 3, brick: "oldbrick" }]); row("z", 2.9, 26.6, W, [{ w: 5.4, floors: 3, brick: "oldbrick" }, { w: 6.6, floors: 3 }, { w: 5.6, floors: 3, brick: "plaster", tint: [1.05, 0.5, 0.36] }, { w: 6.2, floors: 4 }])
  // behind the temple
  row("x", -26.6, -25, 0, [{ w: 6.6, floors: 4 }, { w: 7, floors: 3 }, { w: 6.4, floors: 4, brick: "oldbrick" }, { w: 6, floors: 3 }]); row("x", -24.5, 4, 0, [{ w: 6.6, floors: 3 }, { w: 7.4, floors: 3 }])
  // the courtyard
  place(-37, 10.2, E, { w: 13.4, floors: 3, shop: true, plan: ["t.p.t", "t.5.t"], brick: "dachi" }); place(-30, 3.4, 0, { w: 13.6, d: 5, floors: 3, blank: true, plan: ["t.t.t", "t.3.t"] }); place(-30, 17, S, { w: 13.6, d: 5, floors: 2, brick: "oldbrick", plan: ["t.3.t"] })
  // the Golden Gate closes the passage to the courtyard
  const gate = goldenGate(A, [GATE.x, 0, GATE.z], E, 0.985); scene.add(gate.group)
  // peacock panels sit inside their frames
  for (const m of o.peacock!.list) { const k = new Batch(); k.m.copy(m); peacock.at(k, 0, 0.775, 0) }

  // small stone shrine on the square
  b.push(4.6, 0, 4.4, 0.05); b.box("stone", -0.95, 0.95, -0.1, 0.32, -0.95, 0.95, "y"); b.box("dachi", -0.72, 0.72, 0.32, 0.85, -0.72, 0.72, "y"); b.box("stone", -0.8, 0.8, 0.85, 0.97, -0.8, 0.8); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) o.post.at(b, x, 0.97, z, 0, [0.7, 0.62, 0.7]); { b.push(0, 2.3, 0); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); slope(b, [-1.0, 0, 1.0], [1.0, 0, 1.0], [0.1, 0.75, 0.1], [-0.1, 0.75, 0.1], { course: 0.16 }); b.frieze("rope", -0.95, 0.95, -0.12, 0, 0.85, 0.93); caps(b, s, [1, 0.04, 1], [0.08, 0.78, 0.08], 0.7); b.pop() } b.lathe("brass", [[0.14, 0.7], [0.15, 0.78], [0.09, 0.85], [0.13, 1.0], [0.05, 1.12], [0.06, 1.18], [0.01, 1.4]], 14); b.pop() } b.pop()

  // the rest of the town, packed in behind
  const far = new Batch(), keep = b, lots: Lot[] = []; let farParts: THREE.Mesh[] = []; { const busy = (x: number, z: number) => (x > -44 && x < 25 && z > -36 && z < 27) || (Math.abs(x) < 10 && z > 0 && z < 53)
    const f: Far = { win: make((q) => farWindow(q)), bay: make((q) => farBay(q)), door: make((q) => farDoor(q)), cloth: make((q) => farCloth(q)) }; for (const k of [f.win, f.cloth]) k.parts.forEach((p) => (p.cast = false)) // too flat to throw a shadow worth drawing
    // roofs differ in age: fresh clay, weathered, soot and moss
    const TILES = [[1.3, 1.0, 0.82], [0.95, 0.9, 0.86], [0.62, 0.66, 0.7], [1.1, 0.78, 0.62], [0.72, 0.78, 0.66], [0.8, 0.68, 0.62]] as const, clear = (x: number, z: number) => !GARDENS.some(([a, c, k]) => Math.hypot(x - a, z - c) < 4.6 * k + 1.2)
    for (let x = -72; x <= 72; x += 9.4) for (let z = -72; z <= 66; z += 8.6) {
      const px = x + rnd(-1.4, 1.4), pz = z + rnd(-1.4, 1.4), edge = Math.hypot(px * 0.8, pz + 5); if (busy(px, pz) || edge > 78 || !clear(px, pz)) continue; if (!(pz > 40 && Math.abs(px) < 34) /* the opening flight comes in low here */ && rnd() < 0.17 + 0.17 * Math.max(0, (edge - 40) / 38)) { lots.push({ x: px, z: pz, dice: rnd() }); continue }
      const k = pickOne(TILES), q = rnd(0.88, 1.12), brick: Mat = rnd() > 0.66 ? "plaster" : rnd() > 0.4 ? "brick" : "oldbrick", wash = pickOne([[1.2, 0.9, 0.55], [1.1, 0.62, 0.46], [1.15, 1.1, 1.0], [0.9, 1.0, 1.02]] as const)
      far.push(px, -0.2, pz, pickTurn()); house(far, s, o, { w: rnd(6.4, 9), d: rnd(5.5, 6.8), floors: rnd() > 0.45 ? 4 : 3, lod: f, terrace: rnd() < 0.17, brick, tint: brick === "plaster" ? [wash[0] * q, wash[1] * q, wash[2] * q] : [rnd(0.8, 1.15), rnd(0.75, 1.02), rnd(0.72, 1)], roof: [k[0] * q, k[1] * q, k[2] * q] }); far.pop() }
    farParts = Object.values(f).flatMap((k) => k.split(40)).flatMap((k) => k.build(scene))
    far.tint = [1, 1, 1]; for (const [x, z, k] of [[25, -46, 0.62], [-36, -44, 0.55], [44, -10, 0.5]] as const) { far.push(x, 0, z, 0, k); pagoda(far, s, o, [[6, 1.2], [5, 1.1]], 2.4, [{ roof: 6.2, wall: 3.5, y: 8.4, rise: 2.4, struts: 4 }, { roof: 4.6, wall: 2.5, y: 12, rise: 2, struts: 3 }, { roof: 3, wall: 1.5, y: 14.9, rise: 2, struts: 2 }], { arcade: false }); far.pop() } }
  function pickTurn() { return Math.floor(rnd(0, 4)) * (Math.PI / 2) + rnd(-0.05, 0.05) }
  void gable; void strutAt; void keep; void tier

  const mark = seedNow(); b.push(WORKSHOP.x, 0, WORKSHOP.z, W); const boards = buildWorkshop(scene, b, A.mats.planks as THREE.MeshStandardMaterial, font); buildCraft(scene, b); b.pop(); reseed(mark)
  const stupa = buildChaitya(A, scene), open = [...stupa.meshes, ...ground.build(M, scene), ...far.build(M, scene), ...farParts, ...gate.meshes] /* what stays when the gate is looked at alone */, meshes = [...b.build(M, scene), ...open, ...[...Object.values(o), ...Object.values(s), peacock, torana].flatMap((k) => (k as Stamp).build(scene))]
  // where a guardian is brought down to be looked at from every side; hidden until then, one metre square and stretched to fit
  const stage = new THREE.Group(), sb = new Batch(); sb.box("stone", -0.5, 0.5, -0.1, 0.36, -0.5, 0.5, "y", [0.72, 1]); sb.box("stone", -0.53, 0.53, 0.36, 0.5, -0.53, 0.53, "y"); sb.box("stone", -0.53, 0.53, -0.1, 0.1, -0.53, 0.53, "y", [0.7, 0.85]); stage.add(...sb.build(M, scene)); stage.position.set(TEMPLE.x, 0, -0.6); stage.visible = false; scene.add(stage)
  return { meshes, boards, open, lots, statues, stage, templeTop: T.top, templeFloor: T.floor }
}
