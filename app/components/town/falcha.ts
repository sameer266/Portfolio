// Taha Falcha, the great rest house round the south-east corner of Durbar Square: one building with two wings that meet in the corner.
// Its outline is the map's, everything else follows two photographs taken from the roofs on the other side of the square.
// The inner corner is the origin. The south wing runs along +x with its front at z = 0, the east wing along +z with its front at x = 0.
import { BAND, caps, slope, strutAt, valance, type Band, type Batch, type Mat, type Openings, type Stamp, type Stamps, type V3 } from "./kit"
import { TAHA } from "./places"

type P2 = [number, number]
/** one strip of a moulding, from (z0, y0) up to (z1, y1); z is measured outwards from the wall */
type Strip = { mat: Mat; z0: number; y0: number; z1: number; y1: number; band?: Band; tint?: V3; sh?: [number, number] }
const PALE: V3 = [3.1, 3.1, 2.8], BROWN: V3 = [2.6, 2.45, 2.1], DARK: V3 = [1.75, 1.95, 2.0]
const { A, B, d, D, low: LOW, floor: F, head: H, aisle: N } = TAHA, U = F + H, V = U + 1.3, T = V + 1.95, OVER = 1.1, RISE = 2.5, YE = T - 0.72, YR = YE + RISE
/** the fronts as somebody in the square sees them, from left to right: the free end, the east wing, the south wing, its far end */
const FRONT: P2[] = [[-D, B], [0, B], [0, 0], [A, 0], [A, -d]], BAYS = [3, 13, 27]
const WALL: P2[] = [[-D, B - N], [-N, B - N], [-N, -N], [A, -N]], BACK: P2[] = [[A, -d], [-D, -d], [-D, B]]

const tinted = (b: Batch, t: V3, f: () => void) => { const t0 = b.tint; b.tint = t; f(); b.tint = t0 }
const normal = (p: P2, q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] }
/** mouldings carried round all corners of a line of walls, cut to a mitre where two walls meet */
function run(b: Batch, path: P2[], strips: Strip[]) {
  const n = path.slice(1).map((q, i) => normal(path[i], q)), out = path.map((_, i): P2 => { const a = n[Math.max(0, i - 1)], c = n[Math.min(n.length - 1, i)], k = 1 + a[0] * c[0] + a[1] * c[1]; return [(a[0] + c[0]) / k, (a[1] + c[1]) / k] })
  const at = (i: number, z: number, y: number): V3 => [path[i][0] + out[i][0] * z, y, path[i][1] + out[i][1] * z]; let u = 0
  for (let i = 0; i < n.length; i++) { const L = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1])
    for (const s of strips) { const high = Math.hypot(s.z1 - s.z0, s.y1 - s.y0), t = s.band ? Math.max(0.35, high * 4.2) : s.mat === "stone" ? 3 : s.mat === "planks" ? 1.6 : 1.05, [v0, v1] = s.band ? BAND[s.band] : [(s.y0 + s.z0) / t, (s.y0 + s.z0 + high) / t], [lo, hi] = s.sh ?? [1, 1]
      // long walls are drawn in lengths of a few metres, so that only what is on screen has to be drawn
      const m = Math.max(1, Math.round(L / 8)), a = at(i, s.z0, s.y0), c = at(i + 1, s.z0, s.y0), e = at(i + 1, s.z1, s.y1), g = at(i, s.z1, s.y1), mix = (p: V3, q: V3, k: number): V3 => [p[0] + (q[0] - p[0]) * k, p[1], p[2] + (q[2] - p[2]) * k]
      tinted(b, s.tint ?? DARK, () => { for (let k = 0; k < m; k++) { const f = k / m, h = (k + 1) / m, x0 = (u + L * f) / t, x1 = (u + L * h) / t; b.quad(s.mat, mix(a, c, f), mix(a, c, h), mix(g, e, h), mix(g, e, f), [x0, v0, x1, v0, x1, v1, x0, v1], [lo, lo, hi, hi]) } }) } u += L }
}
/** a ledge: underside, face, top */
const ledge = (z: number, y0: number, y1: number, under: number, back: number, mat: Mat = "planks", tint: V3 = PALE): Strip[] => [{ mat, z0: under, y0, z1: z, y1: y0, tint, sh: [0.35, 0.45] }, { mat, z0: z, y0, z1: z, y1, tint }, { mat, z0: z, y0: y1, z1: back, y1, tint, sh: [1.05, 0.8] }]
/** puts x along each wall of a line, from its left end, and z outwards */
function along(b: Batch, path: P2[], f: (len: number, i: number) => void) { for (let i = 0; i < path.length - 1; i++) { const [x, z] = path[i], [p, q] = path[i + 1]; b.push(x, 0, z, Math.atan2(-(q - z), p - x)); f(Math.hypot(p - x, q - z), i); b.pop() } }

/** the arch between two posts: low and pointed, with two lobes cut into each side, and a raised line along its edge */
function arch(b: Batch, c: number, r: number) {
  const n = 20, p = (k: number): P2 => { const e = Math.abs((k / n) * 2 - 1); return [c - r + (2 * r * k) / n, U - 0.13 - 0.46 * e ** 1.45 - 0.045 * Math.abs(Math.sin(e * Math.PI * 2.5))] }, [v0, v1] = [0.53, 0.72], [w0, w1] = BAND.rope
  for (let k = 0; k < n; k++) { const [x0, y0] = p(k), [x1, y1] = p(k + 1), t = 0.055
    b.quad("carve", [x0, y0, 0.07], [x1, y1, 0.07], [x1, U, 0.07], [x0, U, 0.07], [k / n, v0, (k + 1) / n, v0, (k + 1) / n, v1, k / n, v1]); b.quad("carve", [x1, y1, -0.05], [x0, y0, -0.05], [x0, U, -0.05], [x1, U, -0.05], [k / n, v0, (k + 1) / n, v0, (k + 1) / n, v1, k / n, v1], 0.6)
    b.quad("wood", [x0, y0, -0.05], [x1, y1, -0.05], [x1, y1, 0.1], [x0, y0, 0.1], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.5); tinted(b, [1.3, 1.2, 1.1], () => b.quad("carve", [x0, y0, 0.1], [x1, y1, 0.1], [x1, y1 + t, 0.1], [x0, y0 + t, 0.1], [k / 3, w0, (k + 1) / 3, w0, (k + 1) / 3, w1, k / 3, w1])); b.quad("wood", [x0, y0 + t, 0.1], [x1, y1 + t, 0.1], [x1, y1 + t, 0.07], [x0, y0 + t, 0.07], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1]) }
}

/** one bay under the eaves: a shutter of thin laths in a frame; open = the shutter is pushed up and the room shows */
function shutter(b: Batch, x0: number, x1: number, open: boolean) {
  const y0 = V + 0.2, y1 = T - 0.14, m = (x0 + x1) / 2; b.quad(open ? "glow" : "wood", [x0, y0, -0.1], [x1, y0, -0.1], [x1, y1, -0.1], [x0, y1, -0.1], [0, 0, 1, 0, 1, 1, 0, 1], 0.35)
  tinted(b, BROWN, () => {
    const lath = (a: number, c: number, e: number, g: number) => { for (let y = e + 0.03; y < g - 0.05; y += 0.088) { b.quad("planks", [a, y, 0], [c, y, 0], [c, y + 0.056, -0.012], [a, y + 0.056, -0.012], [a, y, c, y, c, y + 0.05, a, y + 0.05], [0.85, 0.85, 1.05, 1.05]); b.quad("planks", [a, y, -0.05], [c, y, -0.05], [c, y, 0], [a, y, 0], [a, 0, c, 0, c, 0.05, a, 0.05], 0.4) } for (let i = 1; i < 6; i++) { const x = a + ((c - a) * i) / 6; b.box("planks", x - 0.011, x + 0.011, e, g, -0.012, 0.014, "zyY") } }
    if (open) { lath(x0, x0 + (x1 - x0) * 0.3, y0, y1); lath(x1 - (x1 - x0) * 0.3, x1, y0, y1); b.push(0, y1 - 0.02, 0.02, 0, 1, -0.95); lath(x0 + (x1 - x0) * 0.3, x1 - (x1 - x0) * 0.3, -0.82, 0); b.pop() } else lath(x0, x1, y0, y1)
    b.box("planks", x0, x1, y0 + 0.5, y0 + 0.56, -0.04, 0.03, "zxX"); if (!open) b.box("planks", m - 0.03, m + 0.03, y0, y1, -0.04, 0.03, "zyY") })
}

/** the hall: posts, arches, ceiling and the wall behind */
function arcade(b: Batch, o: Openings) {
  along(b, FRONT.slice(0, 4), (L, s) => { const n = BAYS[s], W = L / n
    for (let i = s ? 1 : 0; i <= n; i++) { o.post.at(b, W * i, F, 0, 0, [1.3, H / 2.1, 1.3])
      if (i < n || s === 2) { tinted(b, [2.2, 2.0, 1.7], () => b.box("planks", W * i - 0.07, W * i + 0.07, U - 0.18, U + 0.02, -N, 0.05, "zY", [0.5, 0.7])) } }
    for (let i = 0; i < n; i++) { arch(b, W * (i + 0.5), W / 2 - 0.09); for (let k = 0; k < 3; k++) b.box("planks", W * i, W * (i + 1), U - 0.07, U + 0.02, -0.4 - k * 0.55, -0.32 - k * 0.55, "xXY", [0.5, 0.6]) }
    // a second pair of brackets where two rows of posts meet
    if (s < 2) { b.push(L, F, 0, Math.PI / 2); b.frieze("vine", -0.62, 0.62, H - 0.2, H - 0.005, -0.1, 0.1, true); b.frieze("petals", -0.38, 0.38, H - 0.32, H - 0.2, -0.09, 0.09, true); b.pop() } })
  // floor and ceiling
  for (const [x0, x1, z0, z1] of [[-D, 0, 0, B], [-D, A, -d, 0]]) { tinted(b, [0.9, 0.84, 0.8], () => b.box("paving", x0, x1, F - 0.1, F - 0.003, z0, z1, "xXyzZ")); tinted(b, [2.2, 2.0, 1.7], () => b.box("planks", x0, x1, U, U + 0.1, z0, z1, "xXYzZ", [0.9, 0.9])) }
  along(b, WALL, (L, s) => { const S = A / BAYS[2], E = B / BAYS[1], cuts = [[0, L / 2, L], [0, ...Array.from({ length: 12 }, (_, i) => E * (i + 2) - N), L], [0, ...Array.from({ length: 28 }, (_, i) => N + S * i)]][s] /* each bay of the wall stands behind one between the posts */, n = cuts.length - 1, door = [[1], [5], [3, 12, 21]][s], dark = [[], [6], [14]][s]
    for (let i = 0; i < n; i++) { const a = cuts[i], c = cuts[i + 1], brick = s === 2 && i > 8
      if (dark.includes(i)) { // a way in, without a door: a dark room behind two posts
        b.box("oldbrick", a, c, F + 2.1, U, -0.3, 0, "xXzY", [0.6, 0.55]); b.quad("wood", [a, F, -0.5], [c, F, -0.5], [c, U, -0.5], [a, U, -0.5], [0, 0, 1, 0, 1, 1, 0, 1], 0.06); for (const q of [a, c]) b.box("oldbrick", q - 0.02, q + 0.02, F, U, -0.5, 0, "zZyY", [0.4, 0.4]); b.frieze("vine", a, c, F + 1.95, F + 2.12, -0.1, 0.08); for (const q of [a + 0.1, c - 0.1]) b.jamb("rope", q - 0.07, q + 0.07, F, F + 1.95, -0.1, 0.08); continue }
      const k = 1 + 0.05 * Math.sin(i * 2.3 + s); tinted(b, brick ? [1.12 * k, 0.72 * k, 0.6 * k] : s === 2 ? [1.02 * k, 0.45 * k, 0.37 * k] : [1.3 * k, 0.55 * k, 0.42 * k], () => b.box(brick ? "oldbrick" : "plaster", a, c, F, U, -0.3, 0, "xXzyY", [0.78, 0.62])); if (!brick) { tinted(b, [0.8, 0.34, 0.28], () => b.box("plaster", a, c, F, F + 0.16, 0, 0.012, "xXzy", [0.55, 0.8])) }
      if (door.includes(i)) o.door.at(b, (a + c) / 2, F, 0.02, 0, [0.95, 0.98, 1]) } })
}

/** lower step, upper step with its panels of brick between stones, stairs */
function plinth(b: Batch) {
  const brick: V3 = [1.2, 0.84, 0.72], grey: V3 = [1.7, 1.48, 1.26]
  run(b, FRONT, [{ mat: "oldbrick", z0: 1.14, y0: -0.2, z1: 1.14, y1: LOW - 0.12, tint: brick, sh: [0.68, 1] }, ...ledge(1.2, LOW - 0.12, LOW, 1.14, 0.1, "stone", grey), { mat: "stone", z0: 0.2, y0: LOW, z1: 0.2, y1: LOW + 0.07, tint: grey, sh: [0.7, 0.9] }, { mat: "stone", z0: 0.2, y0: LOW + 0.07, z1: 0.14, y1: LOW + 0.07, tint: grey }, { mat: "dachi", z0: 0.14, y0: LOW + 0.07, z1: 0.14, y1: F - 0.11, tint: [1.35, 0.72, 0.58], sh: [0.75, 1] }, ...ledge(0.24, F - 0.11, F, 0.14, -0.3, "stone", grey)])
  along(b, FRONT, (L, s) => { const n = BAYS[s] ?? 3, W = L / n; tinted(b, grey, () => { for (let i = 0; i <= n; i++) b.box("stone", W * i - 0.1, W * i + 0.1, LOW + 0.06, F - 0.1, 0.1, 0.19, "zyY", [0.72, 1]); /* joints between the slabs of the lower step */ for (let x = 0.9; x < L - 0.6; x += 1.27) b.box("stone", x - 0.008, x + 0.008, LOW - 0.1, LOW + 0.003, 0.25, 1.206, "zy", [0.35, 0.35]) }) })
  tinted(b, grey, () => { const { x, w, steps, tread, z } = TAHA.stair; for (let i = 0; i < steps; i++) { const y = (F * (steps - i)) / steps, z1 = z + tread * (i + 1); tinted(b, brick, () => b.box("dachi", x - w / 2, x + w / 2, -0.2, y - 0.07, z, z1, "zyY", [0.7, 1])); b.box("stone", x - w / 2 - 0.03, x + w / 2 + 0.03, y - 0.07, y, z, z1 + 0.03, "z") }
    const c = TAHA.corner; for (let i = 0; i < c.steps; i++) b.box("stone", c.x - c.w / 2, c.x + c.w / 2, -0.2, (LOW * (c.steps - i)) / (c.steps + 1), 1.1, 1.2 + c.tread * (i + 1), "zy", [0.75, 1]); b.box("stone", c.x - c.w / 2, c.x + c.w / 2, LOW, c.y, 0.1, c.z, "zy", [0.75, 1]) })
}

export function falcha(b: Batch, s: Stamps, o: Openings) {
  plinth(b); arcade(b, o)
  // the cornice: course upon course, each further out, the edges bleached by the weather
  const y = (k: number) => U + k * 1.15
  run(b, FRONT, [{ mat: "carve", band: "vine", z0: 0.1, y0: U, z1: 0.1, y1: y(0.2) }, { mat: "wood", z0: -0.1, y0: U, z1: 0.1, y1: U, sh: [0.4, 0.4] }, ...ledge(0.2, y(0.2), y(0.24), 0.1, 0.14), { mat: "carve", band: "rope", z0: 0.14, y0: y(0.24), z1: 0.14, y1: y(0.31) }, { mat: "wood", z0: 0.14, y0: y(0.31), z1: 0.14, y1: y(0.43), sh: [0.5, 0.5] }, ...ledge(0.33, y(0.43), y(0.475), 0.14, 0.2), { mat: "carve", band: "petals", z0: 0.21, y0: y(0.475), z1: 0.32, y1: y(0.66) }, ...ledge(0.42, y(0.66), y(0.7), 0.32, 0.33), { mat: "carve", band: "rope", z0: 0.34, y0: y(0.7), z1: 0.34, y1: y(0.76) }, { mat: "carve", band: "niches", z0: 0.34, y0: y(0.76), z1: 0.45, y1: y(0.99) }, ...ledge(0.55, y(0.99), y(1.04), 0.45, 0.5), { mat: "planks", z0: 0.52, y0: y(1.04), z1: -0.02, y1: y(1.13), tint: [1.2, 1.0, 0.85] }])
  along(b, FRONT, (L) => { const n = Math.round(L / 0.26); tinted(b, BROWN, () => { for (let i = 0; i <= n; i++) b.box("planks", (L * i) / n - 0.055, (L * i) / n + 0.055, y(0.32), y(0.42), 0.12, 0.27, "zY", [0.7, 1]) }) })
  // the low storey under the eaves
  run(b, FRONT, [{ mat: "carve", band: "vine", z0: 0.05, y0: V, z1: 0.05, y1: V + 0.17 }, { mat: "wood", z0: 0.05, y0: V + 0.17, z1: -0.1, y1: V + 0.2 }, { mat: "wood", z0: -0.1, y0: T - 0.14, z1: 0.07, y1: T - 0.14, sh: [0.3, 0.3] }, { mat: "carve", band: "rope", z0: 0.07, y0: T - 0.14, z1: 0.07, y1: T }])
  const shown = [[], [], [9, 15, 18]]
  along(b, FRONT, (L, k) => { const n = BAYS[k] ?? 3, W = L / n
    for (let i = 0; i < n; i++) shutter(b, W * i + 0.07, W * (i + 1) - 0.07, !!shown[k]?.includes(i)); for (let i = 0; i <= n; i++) { b.box("wood", W * i - 0.08, W * i + 0.08, V + 0.15, T - 0.1, -0.1, 0.07, "zyY", [1.1, 1.1]); const edge = (i === 0 || i === n); if (!edge) strutAt(b, s, W * i, YE + 0.06, OVER * 0.74, 0.03) } })
  for (const [x, z, ry] of [[0, B, Math.PI / 4], [A, 0, Math.PI / 4], [-D, B, -Math.PI / 4]]) { b.push(x, 0, z, ry); strutAt(b, s, 0, YE - 0.02, OVER * 1.12, 0.05); b.pop() }

  // the walls nobody looks at: brick, with a few small windows
  const plain: Strip = { mat: "oldbrick", z0: 0, y0: -0.2, z1: 0, y1: T + 0.3, tint: [1.02, 0.86, 0.78], sh: [0.72, 0.9] }
  run(b, BACK, [plain]); tinted(b, [1.3, 0.55, 0.42], () => b.box("plaster", -D, -D + 0.16, F, U, B - N, B - 0.1, "xyYz", [0.78, 0.62])); run(b, [[A, -N], [A, -d]], [{ ...plain, y0: F - 0.1, y1: U + 0.1 }]); tinted(b, plain.tint!, () => b.box("oldbrick", A - 0.3, A, F, U, -N, -0.14, "yYZ", [0.75, 0.7]))
  along(b, BACK, (L) => { for (let x = 3; x < L - 2; x += 4.4) o.small.at(b, x, F + 1.1, 0) })

  // one roof over both wings: hipped at the two free ends, a valley in the corner. Every face rises from the eaves to the same ridge
  const e = OVER, r1 = e + D / 2, r2 = e + d / 2, R1: V3 = [-D / 2, YR, B + e - r1], R2: V3 = [-D / 2, YR, -d / 2], R3: V3 = [A + e - r2, YR, -d / 2], c = (x: number, z: number): V3 => [x, YE, z], sag = 0.07, tile: V3 = [1.02, 1.0, 0.94], mossy: V3 = [0.84, 0.94, 0.76]
  const P = [c(-D - e, B + e), c(e, B + e), c(e, e), c(A + e, e), c(A + e, -d - e), c(-D - e, -d - e)], tops: [V3, V3][] = [[R1, R1], [R2, R1], [R3, R2], [R3, R3], [R2, R3], [R1, R2]]
  P.forEach((a, i) => { const q = P[(i + 1) % 6], [right, left] = tops[i]; tinted(b, i === 2 ? mossy : tile, () => slope(b, a, q, right, left, { sag, course: 0.2 })) })
  // boards below the tiles, rafters, the edge of the eaves with its narrow red cloth
  for (const path of [FRONT, BACK]) run(b, path, [{ mat: "planks", z0: 0, y0: T - 0.03, z1: e - 0.03, y1: YE - 0.06, sh: [0.35, 0.8] }, { mat: "planks", z0: e - 0.03, y0: YE - 0.13, z1: e - 0.03, y1: YE + 0.05, tint: PALE }])
  const tan = 0.72 / e, lean = Math.atan(tan); for (const path of [FRONT, BACK]) along(b, path, (L, i) => { const inner = path === FRONT; for (let x = -e + 0.2; x < L + e; x += 0.4) {
    // in the corners a rafter begins at the hip, or ends at the valley
    let z0 = Math.max(0, -x, x - L), z1 = e - 0.05; if (inner && i === 1 && x > L - e) { z0 = 0; z1 = Math.min(z1, L - x) } if (inner && i === 2 && x < e) { z0 = 0; z1 = Math.min(z1, x) } if (z1 - z0 < 0.15) continue; const m = (z0 + z1) / 2; s.rafter.at(b, x, T - 0.1 - m * tan, m, 0, [1, 1, (z1 - z0) / Math.cos(lean)], lean) } })
  tinted(b, [0.9, 0.5, 0.45], () => along(b, FRONT, (L, i) => valance(b, "red", i === 2 ? e : -e, i === 1 ? L - e : L + (i === 3 ? 0 : e), YE - 0.1, e - 0.015, 0.17)))
  tinted(b, [0.9, 0.86, 0.8], () => { for (const [a, q] of [[R1, R2], [R2, R3], [P[0], R1], [P[1], R1], [P[3], R3], [P[4], R3], [P[5], R2]]) caps(b, s, [a[0], a[1] + 0.03, a[2]], [q[0], q[1] + 0.03, q[2]], 1.1) })
}

/** the two stone lions in the open square, side by side on one high block: what is left of a temple that is gone. They look to +z */
export function lionPair(b: Batch, lion: Stamp) {
  const grey: V3 = [1.15, 1.05, 0.92], X = 1.6
  tinted(b, [1.15, 0.86, 0.74], () => { b.box("oldbrick", -X, X, -0.2, 0.74, -1.2, 0.3, "yY", [0.68, 1]); b.box("oldbrick", -X + 0.06, X - 0.06, 0.82, 1.04, -1.14, 0.1, "yY", [0.85, 1]) })
  tinted(b, grey, () => { b.box("stone", -X - 0.1, X + 0.1, -0.2, 0.1, -1.3, 1.36, "y", [0.7, 0.95]); b.box("stone", -X - 0.02, X + 0.02, 0.1, 0.74, 0.3, 1.2, "yzY", [0.78, 1]); b.box("stone", -X - 0.08, X + 0.08, 0.34, 0.42, 0.26, 1.27, "z", [0.8, 1]); b.box("stone", -X - 0.1, X + 0.1, 0.74, 0.82, -1.28, 1.3, "", [0.8, 1]); b.box("stone", -X + 0.02, X - 0.02, 0.82, 1.04, 0.1, 1.18, "yz", [0.85, 1]); b.box("stone", -X - 0.04, X + 0.04, 1.04, 1.14, -1.22, 1.25, "y", [0.9, 1.02]); for (const q of [-1, 1]) b.box("stone", q * 0.8 - 0.62, q * 0.8 + 0.62, 1.14, 1.22, -1.1, 1.12, "y", [0.9, 1]) })
  for (const q of [-1, 1]) lion.at(b, q * 0.8, 1.22, 0, 0, [1.28, 1.32, 1.5])
}
