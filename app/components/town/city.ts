// The town beyond the houses that are built with windows and doors: some three thousand houses, out to the foot of the hills.
// They are only seen over the roofs and from the air, so their windows are drawn by the wall itself ("facade" in materials.ts).
// What the photographs from the air show: hardly two roofs alike. Old ones of tile, many flat ones with a room and tanks on top, some of tin.
import { reseed, seedNow, type Batch, type V3 } from "./kit"
import { CITY } from "./plan"
import { dressRoof, tinRoof, type Roofs } from "./rooftops"
import { land } from "./sky"

/** one window in this many metres of wall, one storey in this many; "facade" in materials.ts counts with the same numbers */
const BAY = 2.1, STOREY = 2.5, TEX = 1.25
/** tiles: fresh clay, weathered, soot and moss */
export const TILES = [[1.05, 0.95, 0.85], [0.82, 0.9, 0.92], [0.55, 0.64, 0.7], [0.9, 0.76, 0.66], [0.64, 0.76, 0.68], [0.7, 0.68, 0.66]] as const
/** lime wash, ochre, rose, pale green, bare cement */
const PAINT = [[0.27, 0.25, 0.22], [0.28, 0.19, 0.09], [0.24, 0.085, 0.055], [0.17, 0.2, 0.16], [0.16, 0.15, 0.13], [0.14, 0.13, 0.12]] as const

export function houses() { const s = atob(CITY), n = s.length / 12, v = new DataView(Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer), q = (i: number, k: number) => v.getInt16(i * 12 + k * 2, true); return Array.from({ length: n }, (_, i) => ({ x: q(i, 0) / 10, z: q(i, 1) / 10, w: q(i, 2) / 10, d: q(i, 3) / 10, ry: q(i, 4) / 1000, floors: q(i, 5) })) }

export function buildCity(b: Batch, roofs: Roofs) {
  const mark = seedNow(); let s = 77001; const r = (a = 0, c = 1) => { s = (s * 16807) % 2147483647; return a + (c - a) * ((s & 0xffffff) / 0xffffff) }, one = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length * 0.9999)]
  /** upright wall between two points on the ground, n windows wide. row: which house, so that no two have the same windows; blank walls have none */
  const wall = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, look: number, n: number, sh: number) => { const u0 = (look * BAY * 20) / TEX, u1 = u0 + (n ? n * BAY : Math.hypot(x1 - x0, z1 - z0)) / TEX, v = n ? 0 : -80; b.quad("facade", [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [u0, v + y0 / TEX, u1, v + y0 / TEX, u1, v + y1 / TEX, u0, v + y1 / TEX], [sh * 0.72, sh * 0.72, sh, sh]) }
  const body = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, look: number, ends: number) => { const n = Math.max(1, Math.round((x1 - x0) / BAY)), m = Math.max(1, Math.round((z1 - z0) / BAY)); wall(x0, z1, x1, z1, y0, y1, look, n, 1); wall(x1, z0, x0, z0, y0, y1, look + 0.5, n, 0.94); wall(x1, z1, x1, z0, y0, y1, look + 0.25, ends & 1 ? m : 0, 0.97); wall(x0, z0, x0, z1, y0, y1, look + 0.75, ends & 2 ? m : 0, 0.97) }
  const pitched = (w: number, d: number, y: number, look: number) => { // two slopes of tile, dark boards below, brick gables
    const paint = b.tint, o = r(0.45, 0.8), e = r(0.12, 0.3), tan = r(0.46, 0.6), x = w / 2 + e, ye = y - o * tan, h = (d / 2) * tan, zr = -d / 2, L = Math.hypot(d / 2 + o, h + o * tan) / 1.92, u = (2 * x) / 1.92, k = r(); const t = one(TILES), g = r(0.82, 1.12)
    for (const q of [-1, 1]) { const p: V3[] = [[(q * w) / 2, y, q > 0 ? 0 : -d], [(q * w) / 2, y, q > 0 ? -d : 0], [(q * w) / 2, y + h - 0.04, zr]]; b.quad("facade", p[0], p[1], p[2], p[2], [(look * 42) / TEX, -80, (look * 42 + d) / TEX, -80, (look * 42 + d / 2) / TEX, -80 + h / TEX, (look * 42 + d / 2) / TEX, -80 + h / TEX], 0.85) }
    b.tint = [t[0] * g, t[1] * g, t[2] * g]; b.quad("tile", [-x, ye, o], [x, ye, o], [x, y + h, zr], [-x, y + h, zr], [k, 0, k + u, 0, k + u, L, k, L], [0.9, 0.9, 1.05, 1.05]); b.quad("tile", [x, ye, -d - o], [-x, ye, -d - o], [-x, y + h, zr], [x, y + h, zr], [k, 0, k + u, 0, k + u, L, k, L], [0.9, 0.9, 1.05, 1.05]); b.box("tile", -x, x, y + h - 0.05, y + h + 0.11, zr - 0.12, zr + 0.12, "y")
    b.tint = [1, 1, 1]; b.box("wood", -x, x, ye - 0.16, ye - 0.01, o - 0.06, o, "xXYz"); b.quad("planks", [x, ye - 0.05, o], [-x, ye - 0.05, o], [-x, y - 0.03, 0], [x, y - 0.03, 0], [0, 0, 1, 0, 1, 1, 0, 1], 0.4); b.quad("planks", [-x, ye - 0.05, -d - o], [x, ye - 0.05, -d - o], [x, y - 0.03, -d], [-x, y - 0.03, -d], [0, 0, 1, 0, 1, 1, 0, 1], 0.4); b.tint = paint
  }
  houses().forEach(({ x, z, w, d, ry, floors }, i) => {
    const slim = Math.min(w, d) < 3.4, big = Math.min(w, d) > 8.5, plain = r() < 0.13 /* painted, or bare cement */, look = Math.floor(r(0, 9)) + (plain ? 10 : 0), n = slim ? Math.min(3, floors) : floors, y = n * STOREY, g = r(0.8, 1.14), kind = r(); b.push(x, land(x, z) - 0.15, z, ry)
    b.tint = plain ? (one(PAINT).map((c) => c * g) as V3) : [g * r(0.92, 1.08), g * r(0.84, 1), g * r(0.8, 1)]; const paint = b.tint, seed = i * 7 + 3, flat = !slim && kind < (big ? 0.62 : 0.5), ends = Math.floor(r(0, 3.99))
    if (flat) { const h = r(0.7, 0.95), t = 0.16, X = w / 2; body(-X, X, -d, 0, -1.4, y + h, look, ends); const c = r(0.85, 1.2); b.tint = [0.15 * c, 0.125 * c, 0.105 * c]; b.quad("white", [-X, y + 0.03, 0], [X, y + 0.03, 0], [X, y + 0.03, -d], [-X, y + 0.03, -d], [0, 0, 1, 0, 1, 1, 0, 1]) // the floor, the walls round it and their coping
      b.tint = paint; const u = (look * 42) / TEX, inner = (a: V3, c: V3) => b.quad("facade", [a[0], y, a[2]], [c[0], y, c[2]], [c[0], y + h, c[2]], [a[0], y + h, a[2]], [u, -80, u + 4, -80, u + 4, -80 + h / TEX, u, -80 + h / TEX], [0.6, 0.6, 0.9, 0.9]); inner([X, 0, -t], [-X, 0, -t]); inner([-X, 0, -d + t], [X, 0, -d + t]); inner([-X + t, 0, 0], [-X + t, 0, -d]); inner([X - t, 0, -d], [X - t, 0, 0])
      b.tint = [0.21, 0.175, 0.15]; const top = (x0: number, x1: number, z0: number, z1: number) => b.quad("white", [x0, y + h, z1], [x1, y + h, z1], [x1, y + h, z0], [x0, y + h, z0], [0, 0, 1, 0, 1, 1, 0, 1]); top(-X, X, -t, 0); top(-X, X, -d, -d + t); top(-X, -X + t, -d + t, -t); top(X - t, X, -d + t, -t); b.tint = paint
      if (r() < 0.55 && d > 5) { // half a storey on top, set back from the street, with the terrace in front of it
        const D = d * r(0.42, 0.6), W = r() < 0.6 ? w : w * r(0.55, 0.75), side = r() < 0.5 ? -1 : 1, H = r(2.2, 2.5); b.push((side * (w - W)) / 2, 0, -d + D); wallsUp(W, D, y, y + H, look, ends); if (r() < 0.55) pitched(W, D, y + H, look); else tinRoof(b, W, D, y + H, seed); b.pop(); b.tint = [1, 1, 1]; if (d - D > 2.6) dressRoof(b, roofs, w, d - D, y, { kind: "terrace", seed, near: false })
      } else { b.tint = [1, 1, 1]; dressRoof(b, roofs, w, d, y, { kind: "terrace", seed, near: false }) } }
    else { body(-w / 2, w / 2, -d, 0, -1.4, y, look, ends); if (kind > 0.84 || (slim && kind > 0.45)) tinRoof(b, w, d, y, seed); else pitched(w, d, y, look) }
    b.pop() })
  /** walls that begin on a roof: their windows are counted from its floor */
  function wallsUp(w: number, d: number, y0: number, y1: number, look: number, ends: number) { const n = Math.max(1, Math.round(w / BAY)), X = w / 2, V = STOREY / TEX, W = (x0: number, z0: number, x1: number, z1: number, m: number) => { const u0 = (look * 42 + 21) / TEX, u1 = u0 + (m ? m * BAY : Math.hypot(x1 - x0, z1 - z0)) / TEX, v = m ? V : -80; b.quad("facade", [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [u0, v, u1, v, u1, v + (y1 - y0) / TEX, u0, v + (y1 - y0) / TEX], [0.8, 0.8, 1, 1]) }; W(-X, 0, X, 0, n); W(X, -d, -X, -d, n); W(X, 0, X, -d, ends & 1 ? 1 : 0); W(-X, -d, -X, 0, 0) }
  b.tint = [1, 1, 1]; reseed(mark)
}
