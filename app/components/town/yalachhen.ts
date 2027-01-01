// Yalachhen, the quarter round Fasidega, as Street View shows it (May 2024; photographs by visitors, 2017 to 2023): on the west the worn
// white wing of the palace and a long garden wall beside a road of grey slabs, on the north gardens with old trees, on the east low sheds,
// a small red cafe and a rest house. Outlines are the map's; heights are judged from the pictures.
import * as THREE from "three"
import { dim, gable, hip, house, post, reseed, rnd, seedNow, type Batch, type House, type Openings, type Stamps, type V3 } from "./kit"
import { dressRoof, tinRoof } from "./rooftops"
import { sign } from "./signs"
import { PALACE } from "./palace"
import { COURT, DURBAR } from "./places"

type Roofs = Parameters<typeof dressRoof>[1]
type P2 = readonly [number, number]
/** a front from its left end to its right end, as somebody sees it who stands before it, and how deep the building is */
const front = (a: P2, c: P2, d: number) => ({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, ry: Math.atan2(a[1] - c[1], c[0] - a[0]), w: Math.hypot(c[0] - a[0], c[1] - a[1]), d })
const WING = front([-101.5, -97.1], [-105.9, -116.7], 4.9), BACK = front([-117.6, -88.3], [-105.8, -91], 8.2), CORNER = front([-100.7, -87], [-101.6, -91.1], 4.6)
const SHEDS = [front([-62.9, -104.5], [-62.3, -96.8], 6.2), front([-56.1, -97.3], [-49.6, -97.8], 7), front([-49.5, -97.6], [-38.9, -96.8], 6)], STORE = front([-50.5, -93.9], [-42.7, -93.3], 3.6), COFFEE = front([-52.1, -93.9], [-52.6, -88.6], 9.2)
const REST = front([-60.9, -110.9], [-49.2, -110.6], 4.6), BLOCK = [front([-52, -121.6], [-51.2, -114.7], 9), front([-51.2, -114.7], [-50.2, -107.8], 9)]
const ROW = [front([-60.5, -135.9], [-61, -131.2], 6.4), front([-61, -131.2], [-61.5, -126.6], 6.2), front([-61.5, -126.6], [-62, -122], 5.8)], TALL = front([-67.3, -131.1], [-68.1, -137.3], 5.3), GARDEN = front([-99.5, -128.6], [-93.9, -129.7], 6.2), LONG = front([-96.8, -141.7], [-99.2, -151.2], 5)
/** the garden walls: height, thickness, corner after corner */
const WALLS: { h: number; t: number; /** nobody gets over it below this height, where a jump from the temple could reach */ top?: number; p: P2[] }[] = [
  { h: 3.1, t: 0.46, p: [[-105.7, -117], [-104.3, -117.4], [-109.4, -137.2], [-112.4, -143.4]] }, { h: 2.2, t: 0.6, p: [[-99.9, -113.6], [-99.6, -118.6]] },
  { h: 3.3, t: 0.44, p: [[-99.6, -118.6], [-100.2, -122], [-100.9, -123.1], [-102.3, -123.8], [-105.5, -137], [-107.4, -143]] }, { h: 2.5, t: 0.42, top: 6, p: [[-79.3, -120], [-74.8, -117.2], [-67.3, -115], [-66.9, -131]] },
]
const middle = (a: P2, c: P2, t: number) => ({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, w: Math.hypot(c[0] - a[0], c[1] - a[1]) / 2 + t / 2, d: t / 2, ry: Math.atan2(a[1] - c[1], c[0] - a[0]) })
/** what nobody walks through: houses as in the plan (middle of the front, width, depth, direction), then the garden walls */
export const QUARTER = { houses: [WING, BACK, CORNER, ...SHEDS, STORE, COFFEE, ...BLOCK, ...ROW, TALL, GARDEN, LONG].map((q) => [q.x, q.z, q.w, q.d, q.ry] as const), rest: REST, walls: [...WALLS.flatMap(({ h, t, p, top }) => p.slice(1).map((c, i) => ({ ...middle(p[i], c, t), h: top ?? h }))), { ...middle([-62.9, -104.5], [-61.1, -110.9], 0.2), h: 2.3 }, { ...middle([-52, -94], [-50, -97.6], 1.6), h: 0.9 }, { ...middle([-106, -91.4], [-102, -91.6], 0.3), h: 1 }, { ...middle([-106, -85.5], [-100.9, -85.6], 0.5), h: 1 }] }
/** trees in the gardens: x, z, kind (see trees.ts), size */
export const GROVE = [[-72.6, -121.5, 0.58, 0.92], [-79, -126, 0.79, 0.86], [-70.2, -126.6, 0.2, 0.7], [-88, -125.5, 0.9, 0.8], [-95.2, -122.6, 0.77, 0.55], [-84, -131.5, 0.35, 0.66], [-101, -138.6, 0.6, 0.4], [-76.5, -140, 0.7, 0.8], [-111.6, -122.5, 0.76, 0.6], [-112.4, -129.4, 0.5, 0.56], [-115, -137, 0.79, 0.7], [-118, -124, 0.88, 0.75], [-109.6, -119.8, 0.1, 0.4], [-57.4, -106.6, 0.25, 0.42]] as const

const ONE: V3 = [1, 1, 1], RED: V3 = [1.3, 0.5, 0.42]
const tinted = (b: Batch, c: V3, f: () => void) => { const t = b.tint; b.tint = c; f(); b.tint = t }
const on = (b: Batch, q: { x: number; z: number; ry: number }, f: () => void) => { b.push(q.x, 0, q.z, q.ry); f(); b.pop() }

/** plaster has fallen off a wall here and bricks show, with a ragged edge; top and low say how far up and down at each x */
function scar(b: Batch, x0: number, x1: number, low: (x: number) => number, top: (x: number) => number, z = 0.008) { const k = 1.25, n = Math.ceil((x1 - x0) / 0.07); tinted(b, [0.95, 0.74, 0.62], () => { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, c = x0 + ((x1 - x0) * (i + 1)) / n, p = [low(a), low(c), top(c), top(a)]; if (p[3] - p[0] + p[2] - p[1] < 0.02) continue; b.quad("oldbrick", [a, p[0], z], [c, p[1], z], [c, Math.max(p[1], p[2]), z], [a, Math.max(p[0], p[3]), z], [a / k, p[0] / k, c / k, p[1] / k, c / k, p[2] / k, a / k, p[3] / k], 0.92) } }) }
/** an uneven line, the same at every call: about -1 to 1 */
const rough = (x: number) => 0.45 * Math.sin(x * 1.7 + 1) + 0.27 * Math.sin(x * 4.3) + 0.16 * Math.sin(x * 11.1 + 2) + 0.12 * Math.sin(x * 27.7)
/** bare brick along the foot of a wall, and a patch of it higher up */
const foot = (b: Batch, x0: number, x1: number, y: number, h: number) => scar(b, x0, x1, () => y, (x) => y + h * Math.sqrt(Math.min(1, Math.min(x - x0, x1 - x) / 0.9)) * (0.62 + 0.38 * rough(x)))
const patch = (b: Batch, cx: number, cy: number, rx: number, ry: number) => { const e = (x: number) => ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2)); scar(b, cx - rx, cx + rx, (x) => cy - e(x) * (0.75 + 0.35 * rough(x * 1.3 + 4)), (x) => cy + e(x) * (0.75 + 0.35 * rough(x * 1.6))) }
/** a window with two shutters of slats, as the Rana time liked them */
function shutters(b: Batch, x: number, y: number, w: number, h: number) {
  const X = w / 2, e = 0.09; b.push(x, y); b.quad("glow", [-X, 0, 0.004], [X, 0, 0.004], [X, h, 0.004], [-X, h, 0.004], [0, 0, 1, 0, 1, 1, 0, 1]); tinted(b, [1.9, 0.72, 0.6], () => { b.box("planks", -X - e, -X, -e, h + e, 0, 0.09, "z"); b.box("planks", X, X + e, -e, h + e, 0, 0.09, "z"); b.box("planks", -X, X, h, h + e, 0, 0.09, "zxX"); b.box("planks", -X - 0.14, X + 0.14, -e - 0.03, 0, 0, 0.14, "z"); b.box("planks", -0.03, 0.03, 0, h, 0, 0.06, "zyY") })
  for (const q of [-1, 1]) { const a = q < 0 ? -X : 0.03, c = q < 0 ? -0.03 : X; tinted(b, [1.75, 0.66, 0.55], () => { b.box("planks", a, a + 0.07, 0, h, 0, 0.045, "zyY"); b.box("planks", c - 0.07, c, 0, h, 0, 0.045, "zyY"); const n = Math.round(h / 0.1); for (let i = 0; i < n; i++) { const y0 = (h * i) / n, y1 = y0 + h / n; b.quad("planks", [a + 0.07, y0, 0.04], [c - 0.07, y0, 0.04], [c - 0.07, y1, 0.006], [a + 0.07, y1, 0.006], [0, 0, 0.5, 0, 0.5, 0.1, 0, 0.1], [1.1, 1.1, 0.4, 0.4]) } }) } b.pop()
}
/** a plain door of planks in a heavy frame */
function planks(b: Batch, x: number, y: number, w: number, h: number, c: V3 = [1.05, 0.6, 0.5]) { const X = w / 2; b.push(x, y); tinted(b, c, () => { const n = Math.max(3, Math.round(w / 0.22)); for (let i = 0; i < n; i++) b.box("planks", -X + (w * i) / n + 0.006, -X + (w * (i + 1)) / n - 0.006, 0.02, h, -0.05, 0.02 + 0.008 * (i % 2), "zyY", [0.72, 1]); b.box("wood", -X, X, 0, h, -0.06, 0.006, "zxXyY", [0.3, 0.3]); for (const q of [0.35, h * 0.55, h - 0.35]) b.box("wood", -X + 0.05, X - 0.05, q, q + 0.09, 0.02, 0.05, "zyxX") }); tinted(b, [1.3, 0.62, 0.52], () => { for (const q of [-1, 1]) b.box("planks", q * (X + 0.08) - 0.08, q * (X + 0.08) + 0.08, 0, h, 0, 0.1, "zy"); b.box("planks", -X - 0.26, X + 0.26, h, h + 0.17, 0, 0.14, "z") }); b.pop() }

/** the white wing of the palace beside the road: two storeys, lime wash and plaster coming off the old bricks, dark red shutters */
function whiteWing(b: Batch, s: Stamps, w: number, d: number) {
  const x = w / 2, H = 6.75; b.box("stone", -x - 0.05, x + 0.05, -0.3, 0.34, -0.2, 0.6, "yz", [0.7, 1]); tinted(b, [0.74, 0.68, 0.59], () => { b.box("lime", -x, x, 0, H, -d, 0, "yY", [0.84, 0.92]); b.box("lime", -x - 0.02, x + 0.02, 3.42, 3.54, 0, 0.07, "z"); b.box("lime", -x - 0.02, x + 0.02, 3.54, 3.62, 0, 0.12, "z"); b.box("lime", -x - 0.02, x + 0.02, H - 0.32, H - 0.22, 0, 0.08, "z") })
  foot(b, -x, -7.7, 0.34, 1.5); foot(b, -4.6, -2.4, 0.34, 1.1); foot(b, -0.5, 3.8, 0.34, 2.1); foot(b, 5.6, x, 0.34, 1.6); patch(b, -3.7, 2.7, 0.95, 0.42); patch(b, 7.1, 4.5, 0.6, 0.85); patch(b, 0.35, 5.5, 0.55, 0.75); patch(b, 3.3, 3.0, 0.7, 0.3); patch(b, -7.4, 5.2, 0.35, 0.6); b.push(-x, 0, -d / 2, -Math.PI / 2); foot(b, -d / 2, d / 2, 0, 1.7); patch(b, 0.9, 4.6, 0.8, 0.5); b.pop()
  planks(b, -6.1, 0.3, 2.4, 2.45, [1.15, 0.5, 0.42]); planks(b, -1.5, 0.34, 1.5, 2.3); planks(b, 4.7, 0.34, 1.05, 2.1); for (const p of [-8.8, 1.9, 7.6]) { b.quad("glow", [p - 0.34, 1.75, 0.01], [p + 0.34, 1.75, 0.01], [p + 0.34, 2.5, 0.01], [p - 0.34, 2.5, 0.01], [0, 0, 1, 0, 1, 1, 0, 1]); tinted(b, RED, () => { for (const q of [-0.38, 0.38]) b.box("planks", p + q - 0.05, p + q + 0.05, 1.68, 2.58, 0, 0.07, "z"); for (const q of [1.68, 2.5]) b.box("planks", p - 0.43, p + 0.43, q, q + 0.08, 0, 0.07, "z") }); for (let k = -2; k <= 2; k++) b.box("wood", p + k * 0.13 - 0.012, p + k * 0.13 + 0.012, 1.75, 2.5, 0.02, 0.045, "zyY") }
  for (const p of [-5.6, -2.0, 1.9, 5.3, 8.6]) shutters(b, p, 4.05, 1.25, 1.85); shutters(b, -8.6, 4.05, 1.1, 1.55); tinted(b, [0.74, 0.68, 0.59], () => { for (let k = 0; k < 10; k++) { const a = Math.PI * (1 - k / 10), c = Math.PI * (1 - (k + 1) / 10), P = (t: number, r: number): V3 => [-8.6 + Math.cos(t) * r, 5.66 + Math.sin(t) * r * 0.72, 0.07]; b.quad("lime", P(a, 0.68), P(c, 0.68), P(c, 0.84), P(a, 0.84), [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.95); b.quad("lime", [...P(a, 0.68).slice(0, 2), 0.012] as V3, [...P(c, 0.68).slice(0, 2), 0.012] as V3, P(c, 0.68), P(a, 0.68), [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.55) } })
  tinted(b, [0.92, 0.78, 0.68], () => gable(b, s, w, d, H, { over: 0.95, pitch: 0.46, side: 0.5, struts: 9 }))
}

/** the temple of the Yantra beside the stone one: red walls with blind niches between pilasters, a hipped roof green with moss, a red and white cloth under the eaves */
function yantra(b: Batch, s: Stamps, o: Openings) {
  const h = 2.15, H = 4.2; b.box("dachi", -h - 0.5, h + 0.5, -0.2, 0.62, -h - 0.5, h + 0.5, "y", [0.7, 1]); b.box("stone", -h - 0.58, h + 0.58, 0.62, 0.74, -h - 0.58, h + 0.58, "y"); tinted(b, [1.2, 0.56, 0.46], () => b.box("dachi", -h, h, 0.74, H + 0.3, -h, h, "yY", [0.8, 0.9]))
  for (let i = 0; i < 4; i++) { b.push(0, 0, 0, (i * Math.PI) / 2); tinted(b, [1.25, 0.6, 0.48], () => { for (const y of [0.74, 0.94]) b.box("dachi", -h - 0.1, h + 0.1, y, y + 0.13, h, h + 0.1 - (y - 0.74) * 0.25, "z"); for (const q of [-1, -0.3, 0.3, 1]) { b.box("dachi", q * (h - 0.16) - 0.13, q * (h - 0.16) + 0.13, 1.06, 3.5, h, h + 0.09, "z"); b.box("dachi", q * (h - 0.16) - 0.18, q * (h - 0.16) + 0.18, 3.5, 3.64, h, h + 0.13, "z") } b.box("dachi", -h - 0.06, h + 0.06, 3.64, 3.78, h, h + 0.12, "z") }); if (!i) o.door.at(b, 0, 0.74, h + 0.02, 0, 0.94); else tinted(b, [0.8, 0.36, 0.3], () => b.box("dachi", -0.42, 0.42, 1.5, 3.1, h, h + 0.02, "z")); b.pop() }
  tinted(b, [0.5, 0.78, 0.32], () => hip(b, s, h + 1.0, 0.12, H, 1.7, { wall: h, struts: 3, valance: "red" })); tinted(b, [0.8, 0.75, 0.66], () => b.lathe("stone", [[0.2, H + 1.6], [0.24, H + 1.75], [0.12, H + 1.9], [0.15, H + 2.0], [0.01, H + 2.4]], 12))
}

/** a shed of rough bricks with a tin roof weighed down by stones */
function shed(b: Batch, w: number, d: number, h: number, seed: number, doors: number[]) { tinted(b, [1.3, 0.98, 0.72], () => { b.box("oldbrick", -w / 2, w / 2, -0.2, h, -d, 0, "yY", [0.72, 1]); tinRoof(b, w, d, h, seed) }); b.tint = [...ONE]; for (const p of doors) planks(b, p, 0.02, 0.95, 1.85, [0.75, 0.68, 0.6]); for (let p = -w / 2 + 1.1; p < w / 2 - 0.6; p += 2.3) if (!doors.some((q) => Math.abs(q - p) < 1.1)) { b.box("wood", p - 0.36, p + 0.36, 1.3, 1.95, 0, 0.03, "z", [0.3, 0.3]); b.box("planks", p - 0.44, p + 0.44, 1.95, 2.04, 0, 0.08, "z") } }
/** the low cafe at the corner, painted red, its glass front open to the square; the road passes on its right */
function coffee(b: Batch, w: number, d: number) {
  const H = 3.2, x = w / 2, c: V3 = [0.98, 0.25, 0.19]; tinted(b, c, () => { b.box("plaster", -x, x, -0.2, H, -d, 0, "yY", [0.72, 1]); b.box("plaster", -x - 0.08, x + 0.08, H, H + 0.16, -d - 0.08, 0.1, "y"); b.box("plaster", -x, x, H + 0.16, H + 0.62, -d, -d + 0.14, "y"); b.box("plaster", -x, x, H + 0.16, H + 0.62, -0.14, 0, "y"); for (const q of [-1, 1]) b.box("plaster", q * (x - 0.07) - 0.07, q * (x - 0.07) + 0.07, H + 0.16, H + 0.62, -d + 0.14, -0.14, "yzZ") }); b.box("paving", -x, x, H + 0.14, H + 0.18, -d, 0, "yxXzZ")
  const glass = (X0: number, X1: number, y0: number, y1: number, n: number) => { b.quad("glow", [X0, y0, 0.01], [X1, y0, 0.01], [X1, y1, 0.01], [X0, y1, 0.01], [0, 0, 1, 0, 1, 1, 0, 1]); tinted(b, [0.3, 0.3, 0.32], () => { for (let i = 0; i <= n; i++) b.box("wood", X0 + ((X1 - X0) * i) / n - 0.035, X0 + ((X1 - X0) * i) / n + 0.035, y0, y1, 0, 0.06, "z"); for (const y of [y0, y1 - 0.5, y1]) b.box("wood", X0, X1, y - 0.03, y + 0.03, 0, 0.05, "z") }) }
  glass(-x + 0.5, x - 0.5, 0.12, 2.35, 4); b.push(0, 2.82, 0.07); sign(b, "coffee", 2.6, 0.5); b.pop(); b.push(x, 0, -d / 2, Math.PI / 2); glass(-3.6, -0.6, 0.85, 2.35, 3); glass(0.6, 3.6, 0.12, 2.35, 3); b.pop(); b.box("stone", -x, x, -0.2, 0.1, 0, 0.7, "yz")
}
/** the rest house: brick behind, and posts round the two sides that look on to the yard */
function restHouse(b: Batch, s: Stamps, w: number, d: number) {
  const x = w / 2, F = 0.55, H = 2.35, T = F + H; b.box("dachi", -x - 0.2, x, -0.2, F - 0.1, -d - 0.25, 0.1, "y", [0.7, 1]); b.box("stone", -x - 0.26, x, F - 0.1, F, -d - 0.31, 0.16, "y"); tinted(b, [0.95, 0.72, 0.6], () => { b.box("oldbrick", -x, x, F, T + 0.2, -0.35, 0, "yY", [0.75, 1]); b.box("oldbrick", -x + 4, x, F, T + 0.2, -d + 1.5, -0.35, "yY", [0.7, 0.8]) }); b.box("planks", -x, x, T - 0.04, T, -d, 0, "Y", [0.4, 0.4])
  for (let i = 0, n = 7; i < n; i++) { b.push(-x + 0.12 + (i * (w - 0.3)) / n, F, -d + 0.1, Math.PI); post(b, H - 0.25); b.pop() } b.push(-x + 0.12, F, -d / 2 - 0.1, -Math.PI / 2); post(b, H - 0.25); b.pop(); b.frieze("vine", -x, x, T - 0.26, T, -d - 0.02, -d + 0.2, true); b.push(-x, 0, -d / 2, -Math.PI / 2); b.frieze("vine", -d / 2, d / 2, T - 0.26, T, -0.2, 0.02, true); b.pop()
  tinted(b, [0.9, 0.76, 0.66], () => gable(b, s, w, d, T + 0.15, { over: 0.85, pitch: 0.5, side: 0.7, struts: 6 }))
}

/** an old wall of bricks round a garden: courses that step out at the top, slabs on them, and no two lengths alike */
function gardenWall(b: Batch, weeds: Roofs["tuft"], { h, t, p }: (typeof WALLS)[number]) {
  for (let i = 1; i < p.length; i++) { const a = p[i - 1], c = p[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 2.8)); b.push(a[0], 0, a[1], Math.atan2(a[1] - c[1], c[0] - a[0]))
    for (let k = 0; k < n; k++) { const x0 = (L * k) / n - (k ? 0 : t * 0.3), x1 = (L * (k + 1)) / n + (k < n - 1 ? 0 : t * 0.3), H = h + rnd(-0.07, 0.05), z = t / 2 + rnd(-0.012, 0.012), q = rnd(0.8, 1.06); tinted(b, [q * 1.0, q * rnd(0.74, 0.88), q * rnd(0.62, 0.78)], () => { b.box("oldbrick", x0, x1, -0.3, H, -z, z, "y", [0.66, 1]); b.box("oldbrick", x0, x1, H - 0.2, H - 0.1, -z - 0.05, z + 0.05, "", [0.8, 1]); b.box("oldbrick", x0, x1, H - 0.1, H, -z - 0.1, z + 0.1, "", [0.8, 1]) }); for (let u = x0; u < x1 - 0.1; ) { const e = Math.min(x1, u + rnd(0.5, 0.95)), g = rnd(0.45, 0.72); tinted(b, [g, g * 0.9, g * 0.82], () => b.box("rock", u, e - 0.012, H - 0.01, H + rnd(0.05, 0.08), -z - 0.13, z + 0.13)); if (rnd() < 0.4) weeds.at(b, u + 0.2, H + 0.05, rnd(-0.2, 0.2), rnd(0, 6), rnd(0.8, 1.7)); u = e } for (const e of [-1, 1]) if (rnd() < 0.7) weeds.at(b, rnd(x0, x1), 0.02, e * (z + 0.06), rnd(0, 6), rnd(0.7, 1.4)) } b.pop() }
}
/** sheets of corrugated iron on a frame */
function tinFence(b: Batch, a: P2, c: P2, h: number) { const q = middle(a, c, 0); b.push(q.x, 0, q.z, q.ry); dim(b, 0.55, () => { const n = Math.round(q.w / 0.038); for (let i = 0; i < n; i++) { const x0 = -q.w + (2 * q.w * i) / n, x1 = x0 + (2 * q.w) / n, z = i % 2 ? 0.02 : -0.02, k = 0.8 + 0.2 * Math.sin(Math.floor(i / 9) * 2.3), r = (0.55 + 0.3 * Math.sin(i * 0.11)) * k; b.tint = [0.17 * k + 0.2 * r, 0.14 * k + 0.07 * r, 0.12 * k]; const y = h + 0.08 * Math.sin(Math.floor(i / 9) * 1.7); for (const f of [0, 1]) b.quad("cloth", ...((f ? [[x1, 0, -z], [x0, 0, z], [x0, y, z], [x1, y, -z]] : [[x0, 0, z], [x1, 0, -z], [x1, y, -z], [x0, y, z]]) as [V3, V3, V3, V3]), [0, 0, 1, 0, 1, 1, 0, 1], i % 2 ? 0.5 : 1.1) } b.tint = [...ONE] }); b.pop() }
/** slabs of grey stone in rows across the road; each p: middle of the road and half its width */
function slabs(b: Batch, p: readonly (readonly [number, number, number])[]) {
  for (let i = 1; i < p.length; i++) { const [x0, z0, w0] = p[i - 1], [x1, z1, w1] = p[i], L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.44); b.push(x0, 0, z0, Math.atan2(z0 - z1, x1 - x0)); for (let k = 0; k < n; k++) { const t = k / n, w = w0 + (w1 - w0) * t; for (let v = -w - rnd(0, 0.5); v < w; ) { const e = v + rnd(0.6, 1.1), g = rnd(0.5, 0.78); tinted(b, [g * 0.58, g * 0.68, g * 0.79], () => b.box("rock", L * t + 0.008, L * (t + 1 / n) - 0.008, -0.1, 0.045 + rnd(0, 0.014), Math.max(-w, v), Math.min(w, e - 0.014), "y")); v = e } } b.pop() }
}
/** earth and grass inside the garden walls, seen from the terraces of the temple */
function garden(b: Batch, p: P2[]) { const q = p.map(([x, z]) => new THREE.Vector2(x, z)); tinted(b, [0.17, 0.24, 0.085], () => { for (const f of THREE.ShapeUtils.triangulateShape(q, [])) { const [a, c, e] = f.map((i) => [q[i].x, 0.07, q[i].y] as V3), up = (c[2] - a[2]) * (e[0] - a[0]) - (c[0] - a[0]) * (e[2] - a[2]) > 0, t = up ? [a, c, e] : [a, e, c]; b.quad("rock", t[0], t[1], t[2], t[2], t.concat([t[2]]).flatMap((v) => [v[0] / 2.4, v[2] / 2.4]), 1) } }) }

export function yalachhen(b: Batch, s: Stamps, o: Openings, roofs: Roofs) {
  const keep = seedNow(); reseed(6113)
  on(b, WING, () => whiteWing(b, s, WING.w, WING.d)); b.push(DURBAR.yantra.x, 0, DURBAR.yantra.z, DURBAR.yantra.ry + Math.PI / 2, 1.2); yantra(b, s, o); b.pop()
  // the end wall of the palace towards the temple
  COURT.on([b], () => { b.push(PALACE.x, 0, PALACE.z, Math.PI / 2); b.push(PALACE.w / 2, 0, -PALACE.d / 2, Math.PI / 2); o.door.at(b, -1.5, 0.3, 0); o.small.at(b, 1.3, 1.5, 0); for (const u of [-1.6, 0, 1.6]) { o.tiki.at(b, u, 4.6, 0, 0, [1.1, 1.2, 1]); if (u) o.tiki.at(b, u, 7.9, 0) } o.san3.at(b, 0, 7.75, 0, 0, 0.8); b.pop(); b.pop(); b.push(-30, 0, -1.6, Math.PI); for (const u of [-5, -2.5, 0, 2.5, 5]) { o.tiki.at(b, u, 3.5, 0); o.tiki.at(b, u, 5.9, 0); o.small.at(b, u, 1.4, 0) } b.pop() })
  const put = (q: typeof WING, h: Omit<House, "w" | "d">, seed: number) => on(b, q, () => { const y = house(b, s, o, { w: q.w, d: q.d, ...h }); dressRoof(b, roofs, q.w, q.d, y, { kind: h.terrace ? "terrace" : "tiled", seed, near: true }) })
  put(BACK, { floors: 3, brick: "oldbrick", plan: ["t.t.t.t", "t.5.5.t"], sides: 1, over: 1.15, tint: [0.82, 0.66, 0.58] }, 41); put(CORNER, { floors: 3, plan: ["3", "3"], over: 1.25, tint: [0.66, 0.5, 0.44] }, 40); put(GARDEN, { floors: 2, plan: ["t.t"], sides: 3, back: true, tint: [1.12, 0.84, 0.62] }, 42); put(LONG, { floors: 2, plan: ["t.t.t"], sides: 3, back: true, tint: [1.02, 0.76, 0.62] }, 43)
  put(TALL, { floors: 4, shop: true, terrace: true, sides: 3, back: true, tint: [0.98, 0.7, 0.58] }, 44); ROW.forEach((q, i) => put(q, { floors: [3, 4, 3][i], shop: i === 1, terrace: i === 1, sides: i === 2 ? 1 : 0, low: i === 2 ? 1 : 0 }, 45 + i)); BLOCK.forEach((q, i) => put(q, { floors: 4, terrace: true, sides: i ? 1 : 2, plan: ["t.t.t.t", "t.t.t.t", "t.t.t.t"], tint: [1.12, 0.66, 0.52] }, 50 + i))
  SHEDS.forEach((q, i) => on(b, q, () => shed(b, q.w, q.d, [2.9, 2.75, 3.1][i], 3 + i * 5, [[1.9], [-1.2], [-3, 2.6]][i]))); on(b, STORE, () => shed(b, STORE.w, STORE.d, 2.5, 21, [])); on(b, COFFEE, () => coffee(b, COFFEE.w, COFFEE.d)); on(b, REST, () => restHouse(b, s, REST.w, REST.d))
  WALLS.forEach((w) => gardenWall(b, roofs.tuft, w)); tinFence(b, [-62.9, -104.5], [-61.1, -110.9], 2.2)
  slabs(b, [[-102.9, -116.6, 2.2], [-103.4, -118.9, 2.9], [-104.4, -123.9, 1.95], [-107.4, -137, 1.75], [-109.9, -143.2, 2.2], [-118, -165, 1.9]])
  garden(b, [[-99.8, -113.2], [-79.3, -119.8], [-74.8, -117.2], [-67.3, -115], [-66.9, -131], [-68.6, -138], [-66, -152], [-76, -170], [-114, -166], [-107.4, -143], [-105.5, -137], [-102.2, -123.9], [-100.8, -123.2], [-100.1, -122.1], [-99.5, -118.6]]); garden(b, [[-105.8, -117.2], [-104.4, -117.5], [-109.4, -137.2], [-111.8, -141], [-140, -133], [-124, -117]])
  // in the yard: a well beside the rest house; between the cafe and the sheds stacked bricks and rubble
  b.push(-57.4, 0, -119); b.lathe("dachi", [[1.0, -0.1], [1.0, 0.7], [1.08, 0.72], [1.08, 0.84], [0.74, 0.84], [0.72, 0]], 20); b.pop(); tinted(b, [1.25, 0.8, 0.62], () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 7 - (i > 3 ? 3 : 0); j++) b.box("oldbrick", -53.9 + j * 0.24 + rnd(-0.02, 0.02), -53.9 + j * 0.24 + 0.22, i * 0.2, i * 0.2 + 0.19, -95.9 + rnd(-0.03, 0.03), -95 + rnd(-0.03, 0.03), "y") }); tinted(b, [0.62, 0.54, 0.46], () => { for (let i = 0; i < 46; i++) { const t = rnd(), x = -51.9 + t * 1.9 + rnd(-0.9, 0.9), z = -94.4 - t * 3 + rnd(-0.6, 0.6), k = rnd(0.12, 0.34); b.push(x, rnd(0, 0.34), z, rnd(0, 6), 1, rnd(-0.5, 0.5), rnd(-0.5, 0.5)); b.box(i % 3 ? "oldbrick" : "rock", -k, k, -k * 0.5, k * 0.5, -k * 0.6, k * 0.6); b.pop() } })
  // a small shrine with a gilded roof where the streets meet
  b.push(-60.6, 0, -139.4, 0.3); b.box("stone", -1.1, 1.1, -0.1, 0.5, -1.1, 1.1, "y", [0.7, 1]); for (const u of [-0.8, 0.8]) for (const v of [-0.8, 0.8]) { b.push(u, 0.5, v); post(b, 1.9, 0.08); b.pop() } b.box("dachi", -0.5, 0.5, 0.5, 1.9, -0.5, 0.5, "yY"); tinted(b, [0.7, 0.66, 0.6], () => b.lathe("gold", [[1.55, 2.3], [1.5, 2.42], [0.7, 3.0], [0.62, 3.3], [1.0, 3.25], [0.3, 3.9], [0.05, 4.1]], 4, 0, 0, 0, true)); b.pop()
  b.tint = [...ONE]; reseed(keep)
}
