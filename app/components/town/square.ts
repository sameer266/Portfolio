// Where everything built of brick, timber and stone stands. North is -z.
import * as THREE from "three"
import { Batch, Stamp, caps, doorway, house, peacockFrame, pickOne, post, farBay, farCloth, farDoor, farWindow, reseed, seedNow, rnd, san, slope, small, tiki, type Far, type House, type Mat, type Openings, type Stamps, type V3 } from "./kit"
import { nyatapola } from "./nyatapola"
import { buildCraft } from "./craft"
import { buildWorkshop } from "./workshop"
import { buildChaitya } from "./chaitya"
import { buildDurbar } from "./durbar"
import { GROVE, yalachhen } from "./yalachhen"
import { STALLS, tadhi } from "./tadhi"
import { ENTRY_STALLS, ENTRY_TREES, khauma } from "./khauma"
import { keepers } from "./fronts"
import { goldenGate } from "./gate"
import { buildCity, TILES } from "./city"
import { dressRoof, roofParts, tinRoof } from "./rooftops"
import { buildStreet, type Front } from "./street"
import { namaste, teahouse, terraceCafe } from "./cafes"
import { paintSigns } from "./signs"
import { PALACE, palace } from "./palace"
import type { Assets } from "./materials"
import { clear, COURT, GOODS, NAMASTE, out, PALACE_TURN, TEA, YARDS, SHOP, SLABS, TEMPLE } from "./places"
import { OPEN, PLOTS } from "./plan"
import type { Lot } from "./trees"

/** on the north-east side of Taumadhi stand houses with painted fronts: deep red, white, and one of bright orange behind the temple */
const painted = (x: number, z: number): Partial<House> => (x > 2 && x < 34 && z > -17 && z < 4 ? (!(x > 16 && x < 21 && z < -9) ? { brick: "plaster", tint: [0.95, 0.27, 0.2] } : { brick: "white", tint: [0.84, 0.8, 0.72] }) : x > -3 && x < 9 && z > -42 && z < -27 ? { brick: "plaster", tint: [1.5, 0.52, 0.3] } : {})

/** which walls (1 right, 2 left, 4 the back) have so much open ground before them that a shop fits there; along a small lane there is no room */
function roomySides(x: number, z: number, w: number, d: number, ry: number) {
  const c = Math.cos(ry), n = Math.sin(ry), at = (u: number, v: number): [number, number] => [x + u * c + v * n, z - u * n + v * c]
  /** o steps out from the middle of that wall, a along it */ const bare = (p: (a: number, o: number) => [number, number]) => { return [-0.35, 0, 0.35].flatMap((a) => [1, 2.2, 3.2].map((o) => clear(...p(a, o), 0.25))).filter(Boolean).length > 6 /* a potter or a well may stand in front, another house may not */ }
  return (bare((a, o) => at(w / 2 + o, (a - 0.5) * d)) ? 1 : 0) | (bare((a, o) => at(-w / 2 - o, (a - 0.5) * d)) ? 2 : 0) | (bare((a, o) => at(a * w, -d - o)) ? 4 : 0)
}

/** houses in the front row, this close to the visitor's walk, are built in full, the others with light parts */
const near = (away: number) => away <= 22

/** the halls of the old palace round their courts */
const hall = (x: number, z: number) => x > -178 && x < -122 && z < -76 && z > -122

/** the middle of Taumadhi: worn slabs of grey and tan stone in rough courses, no two alike, dark earth in the joints */
function flagstones(b: Batch) {
  const { x0, x1, z0, z1 } = SLABS, y = (x: number, z: number) => 0.035 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6); let z = z0 + 0.02
  const bend = (x: number, r: number) => 0.09 * Math.sin(x * 0.33 + r * 0.21) + 0.05 * Math.sin(x * 0.9 + r) // the courses wander
  for (let r = 0; z < z1 - 0.1; r++) { const h = Math.min(rnd(0.3, 0.58), z1 - z); let x = x0 + rnd(0, 0.3)
    while (x < x1 - 0.12) { const w = Math.min(rnd(0.34, 0.98), x1 - x), g = 0.018, j = () => rnd(-0.022, 0.022), up = rnd(0.012, 0.032), P = [[x + g, z + h - g], [x + w - g, z + h - g], [x + w - g, z + g], [x + g, z + g]].map(([a, c]) => [a + j(), c + j() + (z > z0 + 0.4 && z + h < z1 - 0.4 ? bend(a, z) : 0)]), mx = x + w / 2, mz = z + h / 2
      const top = P.map(([a, c]) => [a + (mx - a) * 0.055, y(a, c) + up + rnd(-0.004, 0.004), c + (mz - c) * 0.08] as [number, number, number]), low = P.map(([a, c]) => [a, y(a, c) + 0.002, c] as [number, number, number]), k = rnd(0.72, 1.12), warm = rnd(), o = rnd(0, 5), uv = P.flatMap(([a, c]) => [(a + o) / 1.4, (c - o) / 1.4])
      b.tint = warm < 0.2 ? [0.45 * k, 0.49 * k, 0.53 * k] : warm < 0.32 ? [0.66 * k, 0.53 * k, 0.46 * k] : [0.55 * k, 0.55 * k, 0.53 * k]; b.quad("rock", top[0], top[1], top[2], top[3], uv, [1, 1, 0.96, 0.96]); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; b.quad("rock", low[i], low[n], top[n], top[i], [uv[i * 2], uv[i * 2 + 1], uv[n * 2], uv[n * 2 + 1], uv[n * 2], uv[n * 2 + 1] + 0.03, uv[i * 2], uv[i * 2 + 1] + 0.03], [0.5, 0.5, 0.9, 0.9]) } x += w }
    z += h } b.tint = [1, 1, 1]
}

/** the same shape seen in a mirror, with its faces still turned outwards */
function flipped(g: THREE.BufferGeometry): THREE.BufferGeometry { const m = g.clone(); for (const k of ["position", "normal"]) { const a = m.attributes[k]; for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)) } const ix = m.index!.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t } m.userData = g.userData.far ? { far: flipped(g.userData.far) } : {}; return m }

export function buildSquare(scene: THREE.Object3D, A: Assets, tier: number, font: string) {
  paintSigns(A.mats.sign, font, tier > 1); reseed(77); const M = A.mats as Record<Mat, THREE.Material>, b = new Batch(), make = (f: (q: Batch) => void) => { const q = new Batch(); f(q); return Stamp.from(q, M) }
  const o: Openings = { tiki: make((q) => tiki(q)), small: make((q) => small(q)), san3: make((q) => san(q, 3)), san5: make((q) => san(q, 5, 0.6)), door: make((q) => doorway(q)), post: make((q) => post(q)), peacock: make((q) => peacockFrame(q)) }
  const s: Stamps = {
    strut: new Stamp(A.models.strut), rafter: make((q) => q.box("wood", -0.04, 0.04, -0.05, 0.05, -0.5, 0.5, "Y")), bell: make((q) => { q.lathe("brass", [[0.005, 0.1], [0.012, 0.07], [0.022, 0.05], [0.03, 0]], 6); q.box("brass", -0.02, 0.02, -0.075, -0.02, -0.001, 0.001, "xXyY") }),
    ridge: make((q) => { const n = 5, r = 0.105, L = 0.32; q.tint = [0.55, 0.3, 0.22]; for (let i = 0; i < n; i++) { const a = (Math.PI * i) / n, c = (Math.PI * (i + 1)) / n, p = (t: number, z: number, k = 1): [number, number, number] => [Math.cos(t) * r * k, Math.sin(t) * r * k, z]; q.quad("plaster", p(a, L / 2, 1.1), p(c, L / 2, 1.1), p(c, -L / 2, 0.9), p(a, -L / 2, 0.9), [0, 0, 0.2, 0, 0.2, 0.3, 0, 0.3]) } }),
  }
  const peacock = new Stamp(A.models.peacock), torana = new Stamp(A.models.torana.map((p) => ({ geo: p.geo, mat: M.planks }))), ground = new Batch()
  const place = (x: number, z: number, ry: number, h: House, y = 0) => { b.push(x, y, z, ry + rnd(-0.012, 0.012), 1, 0, rnd(-0.006, 0.006)); const r = house(b, s, o, h); b.pop(); return r }, roofs = roofParts(make), fronts: (Front & { away: number })[] = []
  const E = Math.PI / 2, S = Math.PI

  // paving: herringbone brick, the points of the V running up the street, with bands of stone
  { const t = 1.68 * Math.SQRT2, seg = 3, uv = (x: number, z: number) => [(x - z) / t, (-x - z) / t]; for (let x = -231; x < 72; x += seg) for (let z = -141; z < 81; z += seg) { if (out(x, z) > 82) continue; const slabs = x >= SLABS.x0 && x < SLABS.x1 && z >= SLABS.z0 && z < SLABS.z1; const h = (a: number, c: number) => 0.035 * Math.sin(a * 0.7 + 1) * Math.cos(c * 0.6), v = (a: number, c: number): [number, number, number] => [a, h(a, c), c]; if (slabs) ground.tint = [0.34, 0.29, 0.25]; ground.quad(slabs ? "rock" : "paving", v(x, z + seg), v(x + seg, z + seg), v(x + seg, z), v(x, z), [...uv(x, z + seg), ...uv(x + seg, z + seg), ...uv(x + seg, z), ...uv(x, z)]); ground.tint = [1, 1, 1] }
    for (let x = -372; x < 216; x += 12) for (let z = -334; z < 254; z += 12) { if (Math.hypot(x + 84, z + 46) > 246 || (out(x + 6, z + 6) < 76 && x > -231 && x < 60 && z > -141 && z < 69)) continue; const y = -0.05; ground.quad("paving", [x, y, z + 12], [x + 12, y, z + 12], [x + 12, y, z], [x, y, z], [...uv(x, z + 12), ...uv(x + 12, z + 12), ...uv(x + 12, z), ...uv(x, z)]) } // and out to the end of the houses
    flagstones(ground)
    // stone slabs in rows: along the lane, round the temple and across both squares
    const strip = (x0: number, z0: number, x1: number, z1: number, w = 0.45) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.85); ground.push(x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0)); for (let i = 0; i < n; i++) { const y = 0.045 + rnd(-0.012, 0.012); ground.tint = [1, 1, 1].map(() => rnd(0.82, 1.05)) as [number, number, number]; ground.box("stone", (L * i) / n, (L * (i + 1)) / n - 0.012, -0.1, y, -w, w, "y") } ground.tint = [1, 1, 1]; ground.pop() }
    const [gx, gz] = [COURT.to[0], COURT.to[1]], c = Math.cos(PALACE_TURN), q = Math.sin(PALACE_TURN), D = (u: number, v: number): [number, number] => [gx + u * c + v * q, gz - u * q + v * c] // u along the palace front, v out into the square
    const line = (u0: number, v0: number, u1: number, v1: number, w?: number) => strip(...D(u0, v0), ...D(u1, v1), w)
    line(0, 0.9, 0, 10.2, 0.4); line(-46, 2.2, -2, 2.2, 0.3); line(2, 2.2, 32, 2.2, 0.3); line(-46, 12.5, -2, 12.5, 0.3); line(-24, 2.4, -24, 12.3, 0.4); line(-46, 2.4, -46, 12.3, 0.3)
    { const road: [number, number][] = [[-127.2, -57], [-119.8, -18.4], [-106.6, -18.2], [-105.8, -7.2], [-80, -5.6], [-53, -4.9], [-28.6, -2]]; for (let i = 0; i < road.length - 1; i++) strip(...road[i], ...road[i + 1], 0.32) }
    strip(-28, -26, -28, 34, 0.3); strip(-27.6, -1.6, -18, -1.6, 0.3); strip(-27.6, 12.4, -18, 12.4, 0.25); strip(-18, -5.8, -18, 21.2, 0.24); strip(-18, 21.2, 9, 21.2, 0.24); COURT.on([ground], () => strip(-23, 9.46, -17.6, 9.46, 0.3)) }

  // the great temple
  b.push(TEMPLE.x, 0, TEMPLE.z)
  const T = nyatapola(b, s, o); torana.at(b, 0, T.floor + 2.45, 3.1, 0, 0.8); b.pop(); reseed(2144633521) // the houses that follow keep their places, however much chance the temple uses
  // its guardians: one pair to a level, the left one mirrored; each is its own mesh so that it can be turned
  const pairs = [["wrestler", 1.04], ["elephant", 1.0], ["stonelion", 1.12], ["griffin", 1.04], ["goddess", 0.94]] as const, statues = pairs.map(([n, k], i) => [1, -1].map((q) => {
    const g = new THREE.Group(), p = T.stands[i]; for (const { geo, mat } of A.models[n === "goddess" ? (q > 0 ? "singhini" : "baghini") : n]) { const m = new THREE.Mesh(q > 0 ? geo : flipped(geo), mat); m.castShadow = m.receiveShadow = true; g.add(m) }
    g.position.set(TEMPLE.x + q * p.x, p.y, TEMPLE.z + p.z); g.scale.setScalar(k); scene.add(g); return g }))

  // the palace of Durbar Square with the Golden Gate, and the courtyard behind it
  COURT.on([b], () => { b.push(PALACE.x, 0, PALACE.z, E); palace(b, s, o, torana); b.pop(); place(-37, 10.2, E, { w: 13.4, floors: 3, shop: true, plan: ["t.p.t", "t.5.t"], brick: "dachi" }); place(-30, 3.4, 0, { w: 13.6, d: 5, floors: 3, blank: true, plan: ["t.t.t", "t.3.t"] }); place(-30, 17, S, { w: 13.6, d: 5, floors: 2, brick: "oldbrick", plan: ["t.3.t"] }) })
  const gate = goldenGate(A, [COURT.to[0], 0, COURT.to[1]], PALACE_TURN, 0.985); scene.add(gate.group)
  // the workshop on the west side of Taumadhi
  place(SHOP.to[0], SHOP.to[1], E, { w: 12.4, floors: 3, shop: true, plan: ["t.5.t", "t.t.t.t"], valance: "red" })
  // the houses beside the walk, each on its own plot
  reseed(5150); PLOTS.forEach(([x, z, w, d, ry, away, sides], i) => { if (!near(away)) return
    const roomy = roomySides(x, z, w, d, ry) & sides, wide = clear(x + Math.sin(ry) * 3, z + Math.cos(ry) * 3, 0.2), thin = d < 4.2, small = w < 4.6, brick: Mat = rnd() < 0.72 ? "oldbrick" : rnd() < 0.5 ? "plaster" : "brick", wash = pickOne([[1.25, 0.86, 0.42], [1.05, 0.5, 0.36], [1.12, 1.06, 0.95]] as const), floors = thin ? 2 : small ? (rnd() < 0.6 ? 3 : 2) : rnd() < 0.55 ? 4 : 3, lane = x > -107 && x < -34 && away <= 8, taumadhi = x > -46 && x < 30 && z > -34 && z < 46, luck = rnd(), shop = wide && w > 3.1 && (thin || luck < (lane ? (x > -60 ? 1 : 0.92) : taumadhi && w > 4.4 ? 0.85 : w > 5.4 ? 0.4 : 0)), flat = (d > 5 && w > 4.4 && rnd() < 0.24) || (x > 18 && x < 23 && z < -10 && z > -15)
    const y = place(x, z, ry, { w, d, floors, shop, brick, tint: brick === "plaster" ? [...wash] : undefined, valance: rnd() < 0.12 && !flat ? "red" : null, terrace: flat, sides, low: sides & ~roomy, back: sides > 3, ...painted(x, z) }); b.push(x, 0, z, ry); if (flat && taumadhi) terraceCafe(b, w, d, y, i + 1); else dressRoof(b, roofs, w, d, y, { kind: flat ? "terrace" : "tiled", seed: i + 1, near: true }); b.pop(); fronts.push({ x, z, ry, w, d, shop, plinth: 0.32, away })
    for (const q of [1, -1]) if (roomy & (q > 0 ? 1 : 2)) { const c = Math.cos(ry), n = Math.sin(ry), u = q * (w / 2), v = -d / 2; fronts.push({ x: x + u * c + v * n, z: z - u * n + v * c, ry: ry + (q * E), w: Math.min(d - 0.7, 5.6), d: 0, shop: false, wall: true, plinth: 0, away: away + 1 }) }
    if (roomy > 3) fronts.push({ x: x - d * Math.sin(ry), z: z - d * Math.cos(ry), ry: ry + S, w: Math.min(w - 0.7, 5.6), d: 0, shop: false, wall: true, plinth: 0, away: away + 1 }) })
  fronts.push({ x: -37.4, z: 0.15, ry: S, w: 5.6, d: 0, shop: false, wall: true, plinth: 0, away: 4, trade: "mask" }) // the end of the workshop's house, where the lane comes out
  for (const [q, f] of [[TEA, teahouse], [NAMASTE, namaste]] as const) { b.push(q.x, 0, q.z, q.ry); f(b, s, o, q.w, q.d); b.pop() }
  // peacock panels sit inside their frames
  for (const m of o.peacock!.list) { const k = new Batch(); k.m.copy(m); peacock.at(k, 0, 0.775, 0) }

  // the rest of the town, seen over the roofs: the real plots, drawn with light parts
  const far = new Batch(), extra = { torana, lion: new Stamp(A.models.stonelion), elephant: new Stamp(A.models.elephant), ...keepers(A.models) }; let farParts: THREE.Mesh[] = []; {
    const f: Far = { win: make((q) => farWindow(q)), bay: make((q) => farBay(q)), door: make((q) => farDoor(q)), cloth: make((q) => farCloth(q)) }; for (const k of [f.win, f.cloth]) k.parts.forEach((p) => (p.cast = false)) // too flat to throw a shadow worth drawing
    // roofs differ in age and kind: many of tile, a good part flat, some of tin
    reseed(909); PLOTS.forEach(([x, z, w, d, ry, away, sides], i) => { if (near(away)) return
      const k = pickOne(TILES), q = rnd(0.88, 1.12), court = hall(x, z), brick: Mat = court ? "oldbrick" : rnd() > 0.66 ? "plaster" : rnd() > 0.88 ? "brick" : "oldbrick", wash = pickOne([[1.2, 0.9, 0.55], [1.1, 0.62, 0.46], [1.15, 1.1, 1.0], [0.9, 1.0, 1.02]] as const), sort = court ? 1 : rnd(), flat = d > 5 && w > 5 && sort < 0.42, tin = !flat && sort < 0.52, close = away < 50
      const tint: V3 = brick === "plaster" ? [wash[0] * q, wash[1] * q, wash[2] * q] : [rnd(0.8, 1.15), rnd(0.75, 1.02), rnd(0.72, 1)], floors = court || d < 4.2 || w < 3.6 ? 2 : rnd() > 0.45 && w > 4.6 ? 4 : 3
      far.push(x, -0.2, z, ry + (court ? 0 : rnd(-0.02, 0.02))); const y = house(far, s, o, { w, d, floors, lod: f, sides, terrace: flat, bare: tin, brick, tint, roof: court ? [1.08 * q, 0.84 * q, 0.7 * q] : [k[0] * q, k[1] * q, k[2] * q] }); if (tin) { far.tint = tint; tinRoof(far, w, d, y, i + 1); far.tint = [1, 1, 1] } else if (!court) dressRoof(far, roofs, w, d, y, { kind: flat ? "terrace" : "tiled", seed: i + 1, near: close }); far.pop() })
    far.tint = [1, 1, 1]; farParts = Object.values(f).flatMap((k) => k.buildIn(scene, 90)); buildCity(far, roofs) }
  reseed(31); buildDurbar(b, far, s, o, extra); yalachhen(b, s, o, roofs); tadhi(b, s, o, roofs, torana, extra.tiny); khauma(b, s, o, roofs, extra.lion, extra.old); fronts.push(...STALLS.map((f) => ({ ...f, away: 3 })), ...ENTRY_STALLS.map((f) => ({ ...f, away: 4 }))); const lots: Lot[] = [...OPEN, ...YARDS].filter(([x, z]) => out(x, z) < 84 && !(x > -112 && x < -44 && z < -58 && z > -128) && (x < -62 || x > 40 || z < -62 || z > 58) /* no trees round Taumadhi, nor on the open ground of Durbar Square: none stand there */).map(([x, z]) => ({ x, z, dice: rnd() })); lots.push(...[...GROVE, ...ENTRY_TREES].map(([x, z, dice, size]) => ({ x, z, dice, size })))
  GOODS.length = 0; for (const f of fronts) if (f.wall) GOODS.push({ x: f.x + Math.sin(f.ry) * 0.4, z: f.z + Math.cos(f.ry) * 0.4, w: f.w / 2, d: 0.4, ry: f.ry })
  buildStreet(scene, M, b, fronts.sort((p, q) => p.away - q.away), tier)

  const mark = seedNow(); b.push(SHOP.to[0], 0, SHOP.to[1], E); const boards = buildWorkshop(scene, b, A.mats.planks as THREE.MeshStandardMaterial, font); buildCraft(scene, b); b.pop(); reseed(mark)
  const stupa = buildChaitya(A, scene), open = [...stupa.meshes, ...ground.build(M, scene), ...far.build(M, scene), ...farParts, ...gate.meshes] /* what stays when the gate is looked at alone */, meshes = [...b.build(M, scene), ...open, ...[...Object.values(o), ...Object.values(s), ...Object.values(roofs), peacock, torana, extra.lion, extra.elephant, ...extra.old, ...extra.bronze, ...extra.tiny, extra.crown].flatMap((k) => (k as Stamp).buildIn(scene, (k as Stamp).parts[0].geo.userData.far ? 25 : 50))]
  // where a guardian is brought down to be looked at from every side; hidden until then, one metre square and stretched to fit
  const stage = new THREE.Group(), sb = new Batch(); sb.box("stone", -0.5, 0.5, -0.1, 0.36, -0.5, 0.5, "y", [0.72, 1]); sb.box("stone", -0.53, 0.53, 0.36, 0.5, -0.53, 0.53, "y"); sb.box("stone", -0.53, 0.53, -0.1, 0.1, -0.53, 0.53, "y", [0.7, 0.85]); stage.add(...sb.build(M, scene)); stage.position.set(TEMPLE.x, 0, -0.6); stage.visible = false; scene.add(stage)
  return { meshes, boards, open, lots, statues, stage, templeTop: T.top, templeFloor: T.floor }
}
