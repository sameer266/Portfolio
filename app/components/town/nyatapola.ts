// Nyatapola, the five-storey temple of Bhaktapur (1702). Proportions are taken from photographs and from the published
// survey: a colonnade 8.93 m wide and 25.4 m from the top terrace to the tip. Everything is drawn at 0.93 of full size to fit the square.
import { BAND, caps, rnd, slope, type Batch, type Openings, type Stamps, type V3 } from "./kit"

/** Half widths and heights in metres. The first terrace is low, the next two are tall; `sill` is the platform the columns stand on.
 *  A straight flight has to clear the edge of every terrace, so keep foot and core in step with `levels`. */
export const NYA = { stair: 2.3, foot: 12.4, core: 5.35, levels: [[9.6, 1.15], [8.8, 1.9], [7.95, 1.75], [6.85, 1.55], [5.8, 1.35]] as [number, number][], sill: [4.85, 0.6] as const }
const COL = 4.15, CELLA = 3.0

/** eave = half width at the eaves, wall = half width of the storey below it, seat = where its struts stand, y = height of the eaves; all above the ground */
type Roof = { eave: number; wall: number; seat: number; y: number; rise: number; struts: number }
const ROOFS: Roof[] = [
  { eave: 7.0, wall: COL, seat: 11.62, y: 14.25, rise: 2.2, struts: 6 }, { eave: 5.35, wall: 3.2, seat: 17.2, y: 18.75, rise: 1.8, struts: 6 }, { eave: 3.85, wall: 2.3, seat: 21.2, y: 22.4, rise: 1.25, struts: 4 },
  { eave: 2.8, wall: 1.68, seat: 24.2, y: 25.4, rise: 1.0, struts: 4 }, { eave: 1.85, wall: 1.05, seat: 26.85, y: 27.75, rise: 0.8, struts: 2 },
]
const BRICK: V3 = [1.12, 0.74, 0.66], RED: V3 = [1.3, 0.5, 0.42], CLAY: V3 = [0.55, 0.3, 0.22], PAINT: V3 = [0.42, 0.11, 0.075]

function roof(b: Batch, s: Stamps, r: Roof, inner: number) {
  const { eave: h, wall: w, y } = r, out = h - w, tan = r.rise / (h - inner), pitch = Math.atan(tan), k = Math.min(1, 0.55 + h * 0.065)
  for (let q = 0; q < 4; q++) {
    b.push(0, 0, 0, (q * Math.PI) / 2)
    slope(b, [-h, y, h], [h, y, h], [inner, y + r.rise, inner], [-inner, y + r.rise, inner], { sag: r.rise * 0.05 })
    b.quad("planks", [h, y - 0.08, h], [-h, y - 0.08, h], [-inner, y + r.rise - 0.1, inner], [inner, y + r.rise - 0.1, inner], [0, 0, h / 0.8, 0, h / 1.2, 3, 0.3, 3], [0.8, 0.8, 0.32, 0.32])
    b.frieze("vine", -h, h, y - 0.2, y - 0.05, h - 0.1, h - 0.02); b.box("wood", -h - 0.03, h + 0.03, y - 0.07, y - 0.01, h - 0.1, h + 0.04, "", [0.7, 1])
    caps(b, s, [h + 0.02, y + 0.05, h + 0.02], [inner, y + r.rise + 0.03, inner], 1.15)
    // rafters: side by side along the wall, then spreading like a fan to the corners
    const under = y - 0.13 + (out / 2) * tan, n = Math.max(4, Math.round(w / 0.17)); for (let i = 0; i <= n; i++) s.rafter.at(b, -w + (2 * w * i) / n, under, w + out / 2, 0, [1.1, 1.2, out / Math.cos(pitch)], pitch)
    const f = Math.max(3, Math.round(out / 0.32)); for (const e of [-1, 1]) for (let i = 1; i <= f; i++) { const a = ((i / f) * Math.PI) / 4; s.rafter.at(b, e * (w + (out / 2) * Math.tan(a)), under, w + out / 2, e * a, [1.1, 1.2, out / Math.cos(a) / Math.cos(pitch)], Math.atan(tan * Math.cos(a))) }
    // carved struts lean out from the cornice to the eaves, the longest ones at the corners
    const reach = out * 0.8, top = y - 0.12 + (out - reach) * tan, rise = top - r.seat, strut = (x: number, z: number, o: number, fat: number) => s.strut.at(b, x, r.seat + rise / 2, z + o / 2, 0, [fat, Math.hypot(o, rise) / 1.2, 1], Math.atan2(o, rise)), fat = 0.62 + w * 0.17
    const span = w - 0.16 - w * 0.03; for (let i = 0; i < r.struts; i++) strut(-span + (2 * span * i) / (r.struts - 1), w + 0.03, reach, fat)
    b.push(w, 0, w, Math.PI / 4); strut(0, 0.05, reach * 1.36, fat * 1.12); b.pop()
    for (let x = -h + 0.22; x < h; x += 0.42) s.bell.at(b, x, y - 0.22, h - 0.03, 0, 1.1)
    // the corner tiles curl up into a beak
    b.push(h - 0.02, y + 0.02, h - 0.02, Math.PI / 4, k); b.tint = CLAY; let py = 0, pz = -0.1; for (let i = 0; i < 6; i++) { const a = 0.12 + i * 0.27, L = 0.13; b.push(0, py, pz, 0, 1, -a); const t = 0.105 - i * 0.013; b.box("plaster", -t, t, -0.02, t * 0.9, 0, L + 0.02); b.pop(); py += Math.sin(a) * L; pz += Math.cos(a) * L } b.tint = [1, 1, 1]; b.pop()
    b.pop()
  }
}

/** cornice between two storeys: brick band, dentils, carved beams stepping outwards, red beam ends at the corners */
function cornice(b: Batch, w: number, top: number, d: number) {
  b.frieze("petals", -w - 0.08 * d, w + 0.08 * d, top - 0.46 * d, top - 0.32 * d, w - 0.1, w + 0.08 * d); b.frieze("rope", -w - 0.13 * d, w + 0.13 * d, top - 0.32 * d, top - 0.25 * d, w - 0.1, w + 0.13 * d)
  const n = Math.round(w / 0.13); for (let i = 0; i < n; i++) { const x = -w + (2 * w * (i + 0.5)) / n; b.box("wood", x - 0.032, x + 0.032, top - 0.25 * d, top - 0.15 * d, w, w + 0.2 * d, "zY", [0.9, 1.15]) }
  b.frieze("niches", -w - 0.24 * d, w + 0.24 * d, top - 0.15 * d, top - 0.04 * d, w - 0.1, w + 0.24 * d); b.tint = PAINT; b.box("plaster", -w - 0.3 * d, w + 0.3 * d, top - 0.04 * d, top + 0.015, w - 0.1, w + 0.3 * d); b.tint = [1, 1, 1]
  b.push(w, top - 0.1 * d, w, Math.PI / 4); b.tint = PAINT; b.box("plaster", -0.09 * d, 0.09 * d, -0.08 * d, 0.09 * d, 0, 0.62 * d); b.box("plaster", -0.075 * d, 0.075 * d, 0.04 * d, 0.2 * d, 0.5 * d, 0.72 * d); b.tint = [1, 1, 1]; b.pop()
}

/** grass takes root between the tiles of the lower roofs after every monsoon */
function grass(b: Batch, r: Roof, inner: number, n: number) {
  for (let i = 0; i < n; i++) {
    const q = i % 4, t = 0.12 + 0.82 * Math.pow(rnd(), 0.7), half = r.eave + (inner - r.eave) * t, u = rnd(-0.94, 0.94), keep = Math.sin(u * 5.1 + q * 2.3) + Math.sin(u * 11.7 + q) * 0.6 + t; if (keep < 0.25) continue
    b.push(0, 0, 0, (q * Math.PI) / 2); b.push(u * half, r.y + r.rise * t - 0.02, half, rnd(0, 3)); const dry = rnd() ** 2, g = rnd(0.7, 1.2); b.tint = [(0.12 + dry * 0.3) * g, (0.21 + dry * 0.14) * g, (0.045 + dry * 0.07) * g]
    for (let j = 0; j < 6; j++) { const a = rnd(0, 6.28), L = rnd(0.14, 0.42), x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.05, lx = Math.cos(a) * L * 0.5, lz = Math.sin(a) * L * 0.5, c = Math.sin(a) * 0.022, d = -Math.cos(a) * 0.022, A: V3 = [x - c, 0, z - d], B: V3 = [x + c, 0, z + d], C: V3 = [x + lx, L, z + lz]; b.quad("cloth", A, B, C, C, [0, 0, 1, 0, 1, 1, 0, 1], [0.6, 0.6, 1.1, 1.1]) }
    b.pop(); b.pop()
  } b.tint = [1, 1, 1]
}

/** Returns the height of the tip and of the floor, and where the guardians stand. */
export function nyatapola(b: Batch, s: Stamps, o: Openings) {
  const { stair: st, foot, core, levels, sill } = NYA, F = levels.reduce((a, l) => a + l[1], 0) + sill[1], k = F / (foot - core), stands: { x: number; y: number; z: number }[] = [], cheek = 0.2; let y = 0
  levels.forEach(([h, t], i) => {
    // brick terrace: a course at the foot, a coping of two stepped courses, worn paving on top
    const top = y + t; b.tint = [1.06, 0.88, 0.8]; b.box("dachi", -h, h, y - (y ? 0 : 0.3), top - 0.2, -h, h, "y", [0.74, 1]); b.box("dachi", -h - 0.07, h + 0.07, y - 0.02, y + 0.13, -h - 0.07, h + 0.07, "y", [0.6, 0.85]); b.box("dachi", -h - 0.045, h + 0.045, top - 0.2, top - 0.12, -h - 0.045, h + 0.045, "Y", [0.62, 0.8]); b.box("dachi", -h - 0.1, h + 0.1, top - 0.12, top - 0.05, -h - 0.1, h + 0.1, "Y", [0.85, 1]); b.tint = [0.86, 0.8, 0.74]; b.box("stone", -h - 0.12, h + 0.12, top - 0.05, top, -h - 0.12, h + 0.12, ""); b.tint = [0.62, 0.72, 0.72]; b.box("paving", -h + 0.24, h - 0.24, top - 0.01, top + 0.004, -h + 0.24, h - 0.24, "yxXzZ"); b.tint = [1, 1, 1]
    // the stone blocks beside the stairs: moulded foot, masonry, a carved band, a stepped cap
    const w = [1.95, 1.5, 1.42, 1.42, 1.3][i], zf = foot - top / k + 0.28, z0 = h - 0.35, lo = i ? y - 0.4 : -0.1
    for (const q of [-1, 1]) {
      const c = q * (st / 2 + cheek + 0.02 + w / 2), a = c - w / 2, e = c + w / 2, step = (y0: number, y1: number, d: number, sh: [number, number]) => b.box("stone", a - d, e + d, y0, y1, z0, zf + d, "z", sh)
      step(lo, top - 0.1, 0, [0.7, 0.98]); step(y - 0.02, y + 0.16, 0.09, [0.68, 0.9]); step(y + 0.16, y + 0.24, 0.05, [0.8, 0.95]); step(top - 0.3, top - 0.22, 0.03, [0.72, 0.85]); step(top - 0.22, top - 0.13, 0.065, [0.8, 0.95]); step(top - 0.13, top + 0.03, 0.11, [0.9, 1.05])
      if (t > 1.3) { const m = y + t * 0.52; step(m - 0.07, m + 0.07, 0.045, [0.78, 1]); step(m - 0.025, m + 0.025, 0.07, [0.9, 1.05]); for (let c0 = y + 0.42, r = 0; c0 < top - 0.34; c0 += 0.27, r++) if (Math.abs(c0 - m) > 0.12) for (let x = a + (r % 2 ? 0.2 : 0.42); x < e - 0.1; x += 0.46) b.box("stone", x - 0.008, x + 0.008, c0 - 0.12, c0 + 0.12, zf, zf + 0.004, "z", [0.4, 0.4]) }
      if (q > 0) stands.push({ x: c, y: top + 0.03, z: zf - [1.0, 1.3, 0.76, 0.74, 0.66][i] })
    } y = top })
  { const [h] = sill; b.tint = [1.06, 0.88, 0.8]; b.box("dachi", -h, h, y, F - 0.14, -h, h, "yY", [0.7, 1]); b.tint = [1, 1, 1]; b.box("stone", -h - 0.07, h + 0.07, F - 0.14, F, -h - 0.07, h + 0.07, "y", [0.8, 0.95]); b.box("stone", -h - 0.05, h + 0.05, y, y + 0.12, -h - 0.05, h + 0.05, "yY", [0.6, 0.8]); b.box("paving", -h, h, F - 0.01, F + 0.004, -h, h, "yxXzZ") }
  // one straight flight: every step is two or three worn slabs over a darker riser
  const n = 36, run = (foot - core) / n, up = F / n; for (let i = 0; i < n; i++) {
    const yy = up * (i + 1), z = foot - run * i; b.box("stone", -st / 2, st / 2, Math.max(-0.1, yy - 2.3), yy - 0.08, z - run - 0.3, z - 0.035, "yz", [0.3, rnd(0.42, 0.52)])
    const cuts = [-st / 2, rnd(-0.75, -0.25), ...(i % 3 ? [rnd(0.25, 0.8)] : []), st / 2]; for (let j = 1; j < cuts.length; j++) { const g = rnd(0.78, 1.08), d = rnd(0, 0.012); b.tint = [g, g * 0.97, g * 0.93]; b.box("stone", cuts[j - 1] + 0.004, cuts[j] - 0.004, yy - 0.085, yy - d, z - run - 0.02, z + 0.03 - d, "yz", [1, 1.18]) } b.tint = [1, 1, 1]
  }
  b.box("stone", -st / 2, st / 2, y - 0.4, F, sill[0] - 0.1, core + 0.02, "yz", [0.7, 0.95])
  // smooth stone slabs run up both sides of the steps, for sitting and sliding
  { const a = Math.atan(k), len = Math.hypot(foot - core, F) - 0.75; for (const q of [-1, 1]) { b.push(q * (st / 2 + cheek / 2), F / 2 + 0.2, (foot + core) / 2 - 0.1, 0, 1, a); for (let i = 0; i < 6; i++) b.box("stone", -cheek / 2, cheek / 2, -0.42, 0.07, -len / 2 + (len * i) / 6 + 0.006, -len / 2 + (len * (i + 1)) / 6 - 0.006, "y", [0.7, rnd(0.95, 1.12)]); b.pop(); b.box("stone", q * (st / 2 + cheek / 2) - cheek / 2, q * (st / 2 + cheek / 2) + cheek / 2, y - 0.4, F + 0.1, sill[0] - 0.05, core + 0.1, "y", [0.8, 1]) } }

  // ground floor: a brick cella inside an open colonnade, cusped arches from post to post
  const a = COL, c = CELLA, ph = 2.42, beam = F + ph; b.tint = RED; b.box("dachi", -c, c, F, beam + 0.3, -c, c, "yY", [0.75, 0.45]); b.tint = [1, 1, 1]; b.box("planks", -a, a, beam + 0.12, beam + 0.16, -a, a, "YxXzZ", [0.4, 0.4])
  for (let q = 0; q < 4; q++) {
    b.push(0, 0, 0, (q * Math.PI) / 2); b.push(0, F, c); o.door.at(b, 0, 0, 0, 0, 1.12); for (const j of [-1, 1]) o.tiki.at(b, j * c * 0.64, 0.75, 0, 0, 0.92); b.pop(); for (let i = 0; i < 5; i++) o.post.at(b, -a + (2 * a * i) / 5, F, a, 0, [1.35, ph / 2.1, 1.35])
    const bay = (2 * a) / 5, [v0, v1] = BAND.vine; for (let i = 0; i < 5; i++) { const x0 = -a + bay * i, m = 12, p = (j: number): [number, number] => { const u = j / m, e = Math.abs(u * 2 - 1); return [x0 + bay * u, beam - 0.07 - 0.4 * Math.pow(e, 2.2) - 0.035 * Math.abs(Math.sin(u * Math.PI * 5))] }; for (let j = 0; j < m; j++) { const [ax, ay] = p(j), [bx, by] = p(j + 1), u0 = j / m, u1 = (j + 1) / m; b.quad("carve", [ax, ay, a + 0.07], [bx, by, a + 0.07], [bx, beam, a + 0.07], [ax, beam, a + 0.07], [u0, v0, u1, v0, u1, v1, u0, v1]); b.quad("wood", [ax, ay, a - 0.07], [bx, by, a - 0.07], [bx, by, a + 0.07], [ax, ay, a + 0.07], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.6); b.quad("carve", [bx, by, a - 0.07], [ax, ay, a - 0.07], [ax, beam, a - 0.07], [bx, beam, a - 0.07], [u1, v0, u0, v0, u0, v1, u1, v1], 0.7) } }
    b.frieze("vine", -a - 0.16, a + 0.16, beam, beam + 0.2, a - 0.16, a + 0.16, true); b.tint = PAINT; b.box("plaster", -a - 0.12, a + 0.12, beam + 0.2, beam + 0.42, a - 0.14, a + 0.12); b.tint = [1, 1, 1]; cornice(b, a + 0.06, ROOFS[0].seat, 1); b.pop() }

  ROOFS.forEach((r, i) => {
    const nx = ROOFS[i + 1], base = i ? ROOFS[i - 1].y + ROOFS[i - 1].rise - 0.3 : beam + 0.4, w = i ? r.wall : r.wall - 0.1, inner = nx ? nx.wall : 0.42; roof(b, s, r, inner)
    b.tint = BRICK; b.box("dachi", -w, w, r.seat - 0.05, r.y + ((r.eave - w) / (r.eave - inner)) * r.rise - 0.12, -w, w, "yY", [0.9, 0.34]); if (i) { b.tint = RED; b.box("dachi", -w, w, base, r.seat - 0.05, -w, w, "yY", [0.8, 1]) } b.tint = [1, 1, 1]
    const gaps = r.struts - 1, room = (2 * (r.wall - 0.16)) / gaps, size = Math.min(1.25, room / 1.02, (r.y - r.seat) / 0.95); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); if (i) cornice(b, w, r.seat, 0.62 + w * 0.1); for (let j = 0; j < gaps; j++) o.small.at(b, (j - (gaps - 1) / 2) * room, r.seat + 0.26 * size, w, 0, size * (gaps > 3 && j === (gaps - 1) / 2 ? 1.12 : 0.92)); b.pop() }
  })
  grass(b, ROOFS[0], ROOFS[1].wall, 900); grass(b, ROOFS[1], ROOFS[2].wall, 420)

  // the top: a small stepped cap, the gilded bell and its spire, a festival pennant on a bamboo pole
  const L = ROOFS[4], ty = L.y + L.rise; for (const [r, y0, y1] of [[0.5, -0.12, 0.06], [0.6, 0.06, 0.13], [0.42, 0.13, 0.26], [0.5, 0.26, 0.32]] as const) b.box("wood", -r, r, ty + y0, ty + y1, -r, r, "", [0.8, 1.1])
  b.push(0, ty + 0.32, 0); b.lathe("gold", [[0.4, 0], [0.42, 0.05], [0.33, 0.1], [0.32, 0.22], [0.25, 0.42], [0.12, 0.54], [0.2, 0.6], [0.21, 0.66], [0.1, 0.74], [0.16, 0.82], [0.16, 0.88], [0.07, 0.97], [0.1, 1.05], [0.035, 1.18], [0.05, 1.26], [0.012, 1.62]], 24); b.pop()
  b.push(0.36, ty + 0.2, 0.3, 0.5, 1, 0.12, -0.2); b.box("planks", -0.014, 0.014, 0, 2.5, -0.014, 0.014); b.quad("red", [0.01, 1.62, 0], [0.72, 1.78, 0.05], [0.72, 1.78, 0.05], [0.01, 2.0, 0], [0, 0, 1, 0, 1, 1, 0, 1], 3); b.quad("cloth", [0.01, 2.02, 0], [0.62, 2.16, 0.04], [0.62, 2.16, 0.04], [0.01, 2.36, 0], [0, 0, 1, 0, 1, 1, 0, 1]); b.pop()
  return { top: ty + 2, floor: F, stands }
}
