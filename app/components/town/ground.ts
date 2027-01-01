// Where the visitor's own feet can go: how high the ground is at every point (the terraces and stairs of Nyatapola, kerbs, the
// stage), and what stops a body: walls, monuments, people's goods. The townspeople keep to the flat and use SOLIDS alone.
import { houses } from "./city"
import { NYA } from "./nyatapola"
import { COURT, DABALI, DURBAR, FALCHA, FASI, GOODS, OPEN_SOLIDS, out, PONDS, SHOP, SMALL, TAHA, TEMPLE, WESTGATE, Site, type Solid } from "./places"
import { PLOTS } from "./plan"
import { BESIDE } from "./tadhi"
import { ENTRANCE, entrance, GATE } from "./khauma"
import { QUARTER } from "./yalachhen"

const { stair, foot, core, levels, sill } = NYA, STEPS = 36, RUN = (foot - core) / STEPS, CHEEK = 0.2, FLOOR = levels.reduce((a, l) => a + l[1], 0) + sill[1], UP = FLOOR / STEPS
const tops = levels.map((_, i) => levels.slice(0, i + 1).reduce((a, l) => a + l[1], 0)), blocks = tops.map((top, i) => ({ x0: stair / 2 + CHEEK, x1: stair / 2 + CHEEK + [1.95, 1.5, 1.42, 1.42, 1.3][i], z0: levels[i][0] - 0.35, z1: foot - top / (FLOOR / (foot - core)) + 0.28, y: top + 0.03 }))
/** the floor of the temple, five terraces up */
export const TOP = FLOOR
/** metres of stair, along the ground, that one round of two steps covers */
export const PACE = RUN * 2
const onStairs = (dx: number, dz: number) => dx <= stair / 2 && dz > core && dz < foot
/** how steeply the stairs rise where somebody stands: 0 on the flat */
export const steep = (x: number, z: number) => (onStairs(Math.abs(x - TEMPLE.x), z - TEMPLE.z) ? UP / RUN : 0)
/** the same point as Taha Falcha counts it, see falcha.ts */
const TC = Math.cos(TAHA.ry), TS = Math.sin(TAHA.ry), inFalcha = (x: number, z: number): [number, number] => [(x - TAHA.x) * TC - (z - TAHA.z) * TS, (x - TAHA.x) * TS + (z - TAHA.z) * TC]
/** within m metres before its fronts, or inside */
const within = (u: number, v: number, m: number) => v > -TAHA.d && u > -TAHA.D && ((u < m && v < TAHA.B + m) || (v < m && u < TAHA.A + m))
/** the steps, floor and stairs of Taha Falcha: 0 beside them */
function hall(x: number, z: number, smooth: boolean) {
  if (x > -44 || x < -106 || z > -52 || z < -88) return 0; const [u, v] = inFalcha(x, z), { stair: s, corner: c, low, floor } = TAHA; let y = within(u, v, 0.24) ? floor : within(u, v, 1.2) ? low : 0
  if (Math.abs(u - s.x) < s.w / 2 && v > s.z) { const n = (v - s.z) / s.tread; if (n < s.steps) y = Math.max(y, (floor / s.steps) * (smooth ? s.steps - n + 0.0 : s.steps - Math.floor(n))) }
  if (Math.abs(u - c.x) < c.w / 2 && v > 0.24) { if (v < c.z) y = Math.max(y, c.y); else if (v > 1.2) { const n = Math.floor((v - 1.2) / c.tread); if (n < c.steps) y = Math.max(y, (low * (c.steps - n)) / (c.steps + 1)) } }
  return y
}
/** the terraces and the stair of Fasidega: 0 beside them */
const FC = Math.cos(DURBAR.fasidega.ry), FS = Math.sin(DURBAR.fasidega.ry)
function mount(x: number, z: number, smooth: boolean) {
  const a = x - DURBAR.fasidega.x, c = z - DURBAR.fasidega.z; if (a * a + c * c > 260) return 0; const u = Math.abs(a * FC - c * FS), v = a * FS + c * FC, m = Math.max(u, Math.abs(v)), { tops: t, floor, stair: s, blocks: k, out: o } = FASI; let y = 0
  for (const [h, top] of t) if (m < h) y = top; if (m < 5.5 && Math.min(u, Math.abs(v)) < 1.85) y = floor
  if (u < s.half && v < s.z0 && v > s.z1) { const n = ((s.z0 - v) / (s.z0 - s.z1)) * s.steps; return (floor / s.steps) * (smooth ? n + 0.5 : Math.floor(n) + 1) }
  if (u < o && u > s.half) for (const [z0, z1, top] of k) if (v < z0 && v > z1) y = Math.max(y, top)
  return y
}
/** how high the ground is; smooth = the slope a body moves along, not every single step */
export function height(x: number, z: number, smooth = false) {
  const dx = Math.abs(x - TEMPLE.x), dz = z - TEMPLE.z, m = Math.max(dx, Math.abs(dz)); let y = 0.035 * Math.sin(x * 0.7 + 1) * Math.cos(z * 0.6) + 0.012
  if (x > DABALI.x0 && x < DABALI.x1 && z > DABALI.z0 && z < DABALI.z1) return DABALI.h
  const f = hall(x, z, smooth) || mount(x, z, smooth); if (f) return f
  if (m > foot) return y; if (onStairs(dx, dz)) { const n = (foot - dz) / RUN; return Math.min(FLOOR, UP * (smooth ? n + 0.5 : Math.floor(n) + 1)) }
  if (dx <= stair / 2 && dz > 0 && dz <= core) return FLOOR // the last stone reaches to the temple floor
  for (let i = 0; i < 5; i++) if (m <= levels[i][0] + 0.1) y = tops[i]; if (m <= sill[0] + 0.06) y = FLOOR
  for (const b of blocks) if (dx >= b.x0 && dx <= b.x1 && dz >= b.z0 && dz <= b.z1) y = Math.max(y, b.y)
  if (dx > stair / 2 && dx < stair / 2 + CHEEK && dz > core && dz < foot - 0.3) y = Math.max(y, ((foot - dz) / RUN) * UP + 0.22)
  return y
}

/** y0, y1: the feet have to be between these for it to be in the way; low: the view passes over it */
export type Wall = Solid & { y0?: number; y1?: number; low?: boolean }
const box = (x: number, z: number, w: number, d: number, ry = 0): Wall => ({ x, z, w, d, ry }), span = (x0: number, x1: number, z0: number, z1: number, s?: Site, o: Partial<Wall> = {}): Wall => { const [x, z] = s ? s.at((x0 + x1) / 2, (z0 + z1) / 2) : [(x0 + x1) / 2, (z0 + z1) / 2]; return { ...box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, s?.ry ?? 0), ...o } as Wall }, round = (x: number, z: number, r: number, s?: Site, o: Partial<Wall> = {}): Wall => { const [a, c] = s ? s.at(x, z) : [x, z]; return { x: a, z: c, r, ...o } as Wall }
const behind = ([x, z, w, d, ry]: readonly number[], front = 0): Wall => box(x - (Math.sin(ry) * (d - front)) / 2, z - (Math.cos(ry) * (d - front)) / 2, w / 2 + 0.05, (d + front) / 2, ry), D = DURBAR, S = SHOP, C = COURT

function walls(trees: readonly { x: number; z: number }[]): Wall[] {
  const T = TEMPLE, list: Wall[] = [...OPEN_SOLIDS, ...GOODS.map((g) => ({ ...g, low: true })), ...PLOTS.filter((q) => q[5] >= 40).map((q) => behind(q, 0.2)), ...houses().map((h) => behind([h.x, h.z, h.w, h.d, h.ry], 0.1)), ...trees.map((t) => round(t.x, t.z, 0.3, undefined, { low: true }))]
  // Nyatapola: the shut room, the posts round it, and the guardians on their blocks
  list.push(span(T.x - 3, T.x + 3, T.z - 3, T.z + 3, undefined, { y0: FLOOR - 1 })); for (let i = 0; i < 5; i++) for (const [a, c] of [[-4.15 + 1.66 * i, 4.15], [4.15 - 1.66 * i, -4.15], [4.15, 4.15 - 1.66 * i], [-4.15, -4.15 + 1.66 * i]]) list.push(round(T.x + a, T.z + c, 0.13, undefined, { y0: FLOOR - 1, low: true }))
  blocks.forEach((b, i) => { for (const q of [-1, 1]) list.push(round(T.x + (q * (b.x0 + b.x1)) / 2, T.z + b.z1 - [1.0, 1.3, 0.76, 0.74, 0.66][i], [0.72, 0.6, 0.5, 0.5, 0.5][i], undefined, { y0: b.y - 0.6, y1: b.y + 1.2, low: true })) })
  // Taha Falcha: the walls behind the hall, and its posts
  { const { A, B, d, D: E, aisle: n, floor: y } = TAHA, o = { y0: y - 1 }, p = { y0: y - 0.5, low: true }; list.push(span(-E, A, -d, -n, FALCHA, o), span(-E, -n, -d, B - n, FALCHA, o), span(-E - 0.2, -E + 0.16, B - n, B + 0.1, FALCHA, o)); for (let i = 1; i <= 27; i++) list.push(round((A * i) / 27, 0, 0.13, FALCHA, p)); for (let i = 0; i <= 13; i++) list.push(round(0, (B * i) / 13, 0.13, FALCHA, p)); for (let i = 1; i <= 3; i++) list.push(round((-E * i) / 3, B, 0.13, FALCHA, p)) }
  // Fasidega: the room under the tower, the pillars of the porches, the guardians on their blocks
  { const S = new Site([0, 0], [D.fasidega.x, D.fasidega.z], D.fasidega.ry), o = { y0: 5 }; list.push(span(-2.9, 2.9, -2.2, 2.2, S, o), span(-2.2, 2.2, -2.9, 2.9, S, o), round(-4.25, 0, 0.6, S, { ...o, low: true })); for (const q of [-1, 1]) { for (const a of [5.1, 3.25]) for (const e of [-1, 1]) list.push(round(q * 1.22, e * a, 0.2, S, { ...o, low: true }), round(e * a, q * 1.22, 0.2, S, { ...o, low: true })); FASI.blocks.forEach(([z0, z1, y], i) => list.push(round(q * 1.6, (z0 + z1) / 2, [0.75, 0.55, 0.35][i], S, { y0: y - 0.6, y1: y + 1, low: true }))) } }
  // the quarter round Fasidega; nobody steps from the temple's terraces into the gardens behind it
  for (const q of [...QUARTER.houses, ...BESIDE.houses, ...ENTRANCE.houses]) list.push(behind(q)); for (const { h, ...q } of [...QUARTER.walls, ...BESIDE.walls, ...ENTRANCE.walls]) list.push({ ...q, y0: -1, y1: h, low: h < 2 }); list.push(round(-57.4, -119, 1.05, undefined, { low: true })); { const S = new Site([0, 0], [D.fasidega.x, D.fasidega.z], D.fasidega.ry), q = QUARTER.rest, R = new Site([0, 0], [q.x, q.z], q.ry); list.push(span(-11.1, 11.3, -11.7, -10.62, S, { y0: -1, low: true }), span(-q.w / 2 - 0.3, q.w / 2, -q.d - 0.4, 0.2, R)) }
  // the workshop: its front, and the carver's yard before it. The potters' wheel and pots
  list.push(span(15.9, 24, 0.6, 14.4, S), span(10.7, 12.7, 4.4, 7.4, S, { low: true }), span(11.4, 13.7, 9.8, 12.2, S, { low: true }))
  // the palace, open at the Golden Gate, and the court behind it
  list.push(span(-23.2, -16.2, -22, 7.5, C), span(-23.2, -16.2, 11.45, 24, C), span(-17.5, -16.7, 7.2, 8.92, C), span(-17.5, -16.7, 10.0, 11.6, C), span(-60, -36.6, -22, 24, C), span(-60, -23, -22, 3.75, C), span(-60, -22.6, 16.6, 24, C))
  list.push(span(-33, -29, 10.6, 14.6, C), span(-35, -31.8, 3.4, 5.35, C, { low: true }), span(-28.5, -26.1, 3.4, 4.4, C, { low: true }), span(-27.7, -26.5, 7.3, 8.5, C, { low: true }), span(-36.4, -33.6, 13.2, 16.0, C, { low: true }), round(-28.2, 9.4, 0.55, C, { low: true }), round(-24.3, 5.3, 0.65, C, { low: true }), round(-34.9, 8.0, 0.5, C, { low: true }))
  // what stands further out in Durbar Square
  for (const [x, z] of PONDS) list.push({ ...box(x, z, 6.4, 7.8), low: true }); list.push(box(D.yantra.x, D.yantra.z, 3.4, 3.4, D.yantra.ry), box(D.krishna.x, D.krishna.z, 6.6, 6.6, D.krishna.ry), box(D.badrinath.x, D.badrinath.z, 2.4, 2.4, D.badrinath.ry), box(SMALL.x, SMALL.z, 2.4, 2.4, SMALL.ry))
  for (const q of [-1, 1]) { const c = Math.cos(WESTGATE.ry), n = Math.sin(WESTGATE.ry), u = (q * (GATE.r + GATE.side)) / 2; list.push(box(WESTGATE.x + u * c, WESTGATE.z - u * n, (GATE.side - GATE.r) / 2, GATE.d, WESTGATE.ry)) }
  return list
}

const CELL = 6, key = (i: number, j: number) => i * 4096 + j
export class Ground {
  private at = new Map<number, Wall[]>()
  constructor(trees: readonly { x: number; z: number }[]) { for (const w of walls(trees)) { const r = "r" in w ? w.r : Math.hypot(w.w, w.d); for (let i = Math.floor((w.x - r - 0.6) / CELL); i <= Math.floor((w.x + r + 0.6) / CELL); i++) for (let j = Math.floor((w.z - r - 0.6) / CELL); j <= Math.floor((w.z + r + 0.6) / CELL); j++) { const k = key(i, j), o = this.at.get(k); if (o) o.push(w); else this.at.set(k, [w]) } } }
  private near(x: number, z: number) { return this.at.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [] }
  /** moves a round body of radius r out of every wall it touches */
  push(p: { x: number; z: number }, y: number, r: number) {
    let hit = false; for (let pass = 0; pass < 3; pass++) { let any = false
      for (const w of this.near(p.x, p.z)) { if ((w.y0 !== undefined && y < w.y0) || (w.y1 !== undefined && y > w.y1) || (w.y0 === undefined && y > 1)) continue; const a = p.x - w.x, c = p.z - w.z
        if ("r" in w) { const d = Math.hypot(a, c) || 0.001, o = w.r + r - d; if (o > 0) { p.x += (a / d) * o; p.z += (c / d) * o; any = true } continue }
        const n = Math.sin(w.ry), k = Math.cos(w.ry), u = a * k - c * n, v = a * n + c * k, U = Math.max(-w.w, Math.min(w.w, u)), V = Math.max(-w.d, Math.min(w.d, v)); let du = u - U, dv = v - V; const d = Math.hypot(du, dv); if (d >= r) continue
        if (d > 1e-5) { du *= (r - d) / d; dv *= (r - d) / d } else { const eu = w.w - Math.abs(u), ev = w.d - Math.abs(v); du = eu < ev ? (eu + r) * Math.sign(u || 1) : 0; dv = eu < ev ? 0 : (ev + r) * Math.sign(v || 1) } p.x += du * k + dv * n; p.z += -du * n + dv * k; any = true }
      if (!any) break; hit = true } return hit
  }
  /** is this point inside a wall that hides what is behind it? */
  solid(x: number, y: number, z: number, r = 0.2) {
    if (height(x, z) + 0.12 > y) return true; const m = Math.max(Math.abs(x - TEMPLE.x), Math.abs(z - TEMPLE.z)); if (y > FLOOR && (m < 4.6 ? y > FLOOR + (m > 3.6 ? 2 : 2.3) : m < 7.2 && y > FLOOR + 5.2)) return true
    if (y > TAHA.floor + TAHA.head - 0.15 && y < 7.6 && x < -44 && x > -104 && z < -52 && z > -84 && within(...inFalcha(x, z), 0.7)) return true // above the ceiling of the falcha
    return this.near(x, z).some((w) => { if (w.low || (w.y0 !== undefined ? y < w.y0 || (w.y1 !== undefined && y > w.y1) : y > 9.5)) return false; const a = x - w.x, c = z - w.z; if ("r" in w) return a * a + c * c < (w.r + r) ** 2; const k = Math.cos(w.ry), n = Math.sin(w.ry); return Math.abs(a * k - c * n) < w.w + r && Math.abs(a * n + c * k) < w.d + r })
  }
  /** the town ends where the light houses begin to look like what they are */
  inside(x: number, z: number) { return out(x, z) < 76 || entrance(x, z) }
}
