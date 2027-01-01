// What stands on the roofs of Bhaktapur, as seen from the air: stair huts, water tanks, washing, solar heaters, plants, sheets of tin.
// Everything is drawn in the frame of the house: front wall at z = 0 looking to +z, back at z = -d, x from -w/2 to w/2.
import * as THREE from "three"
import { dim, reseed, seedNow, type Batch, type Stamp, type V3 } from "./kit"

/** parts drawn many times on roofs near the visitor; far roofs are drawn straight into the batch */
export type Roofs = { tankBlack: Stamp; tankGreen: Stamp; tankBlue: Stamp; dish: Stamp; solar: Stamp; fern: Stamp; bush: Stamp; tuft: Stamp }

type Dice = (a?: number, b?: number) => number
/** dice of its own: kit's would shift the whole town */
const dice = (seed: number): Dice => { let s = (Math.abs(Math.floor(seed * 7919)) % 2147483000) + 1; const f: Dice = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) }; f(); f(); f(); return f }
const one = <T,>(r: Dice, a: readonly T[]): T => a[Math.floor(r() * a.length * 0.9999)]

const BLACK: V3 = [0.035, 0.036, 0.04], GREEN: V3 = [0.03, 0.2, 0.09], BLUE: V3 = [0.04, 0.13, 0.36], STEEL: V3 = [0.42, 0.44, 0.45], CEMENT: V3 = [0.62, 0.6, 0.56], EARTH: V3 = [0.42, 0.17, 0.09], LEAF: V3 = [0.075, 0.15, 0.035]
const TIN = [[0.115, 0.12, 0.125], [0.155, 0.155, 0.15], [0.085, 0.085, 0.085], [0.15, 0.085, 0.05], [0.2, 0.12, 0.08], [0.075, 0.13, 0.2], [0.22, 0.065, 0.05], [0.12, 0.105, 0.09]] as readonly V3[]
const WASH = [[0.62, 0.06, 0.07], [0.72, 0.7, 0.66], [0.1, 0.19, 0.42], [0.72, 0.43, 0.06], [0.5, 0.11, 0.3], [0.13, 0.33, 0.32], [0.2, 0.2, 0.22]] as readonly V3[]
const tinted = (b: Batch, t: V3, f: () => void) => { b.tint = t; f(); b.tint = [1, 1, 1] }

/** a standing leaf or blade, seen from both sides */
const blade = (b: Batch, x: number, y: number, z: number, a: number, L: number, w: number, lean: number) => { const c = Math.cos(a), s = Math.sin(a), k = L * lean, m = L * 0.6; b.quad("cloth", [x, y, z], [x + s * w + c * k * 0.45, y + m, z - c * w + s * k * 0.45], [x + c * k, y + L * (1 - lean * 0.35), z + s * k], [x - s * w + c * k * 0.45, y + m, z + c * w + s * k * 0.45], [0, 0, 1, 0, 1, 1, 0, 1], [0.55, 0.95, 1.25, 0.95]) }
const pot = (b: Batch, x: number, z: number, k: number, seg = 8) => tinted(b, EARTH, () => b.lathe("white", [[0.1 * k, 0], [0.16 * k, 0.24 * k], [0.18 * k, 0.24 * k], [0.18 * k, 0.29 * k], [0.13 * k, 0.27 * k], [0, 0.26 * k]], seg, x, 0, z))

export function roofParts(make: (f: (q: Batch) => void) => Stamp): Roofs {
  // ribbed plastic tank with a screw lid, 0.95 m wide and 1.2 m high
  const tank = (t: V3) => make((q) => tinted(q, t, () => { q.lathe("white", [[0.46, 0], [0.475, 0.05], [0.475, 0.28], [0.45, 0.31], [0.475, 0.34], [0.475, 0.58], [0.45, 0.61], [0.475, 0.64], [0.475, 0.86], [0.42, 0.98], [0.22, 1.07], [0.2, 1.08], [0.2, 1.15], [0, 1.17]], 16) }))
  return {
    tankBlack: tank(BLACK), tankGreen: tank(GREEN), tankBlue: tank(BLUE),
    dish: make((q) => { tinted(q, STEEL, () => { q.box("white", -0.02, 0.02, 0, 0.62, -0.02, 0.02, "yY"); q.box("white", -0.16, 0.16, 0, 0.03, -0.16, 0.16, "y") }); q.push(0, 0.72, 0.04, 0, 1, -0.75); tinted(q, [0.5, 0.5, 0.49], () => q.geo("cloth", new THREE.SphereGeometry(0.62, 14, 4, 0, Math.PI * 2, 0, 0.55), 0, 0.6, 0, 0, 1, Math.PI)); tinted(q, STEEL, () => { q.box("white", -0.012, 0.012, 0, 0.42, 0.0, 0.024); q.box("white", -0.04, 0.04, 0.4, 0.5, -0.04, 0.04) }); q.pop() }),
    // glass tubes on a slanting frame, the hot tank lying on top
    solar: make((q) => { q.push(0, 0.34, 0.62, 0, 1, 0.7); tinted(q, STEEL, () => { for (const x of [-0.72, 0.68]) q.box("white", x, x + 0.04, -0.03, 0.03, -1.45, 0, ""); q.box("white", -0.72, 0.72, -0.03, 0.02, -0.04, 0.03) }); tinted(q, [0.03, 0.04, 0.075], () => { for (let i = 0; i < 12; i++) { const x = -0.6 + i * 0.109; q.quad("white", [x - 0.036, 0.03, 0], [x, 0.075, 0], [x, 0.075, -1.45], [x - 0.036, 0.03, -1.45], [0, 0, 1, 0, 1, 1, 0, 1], 0.8); q.quad("white", [x, 0.075, 0], [x + 0.036, 0.03, 0], [x + 0.036, 0.03, -1.45], [x, 0.075, -1.45], [0, 0, 1, 0, 1, 1, 0, 1], 1.7) } }); q.pop(); tinted(q, STEEL, () => { for (const x of [-0.7, 0.66]) { q.box("white", x, x + 0.04, 0, 1.24, -0.52, -0.48, "yY"); q.box("white", x, x + 0.04, 0, 0.34, 0.58, 0.62, "yY") } }); tinted(q, [0.6, 0.62, 0.62], () => q.geo("white", new THREE.CylinderGeometry(0.21, 0.21, 1.6, 12), 0, 1.4, -0.52, 0, 1, 0, Math.PI / 2)) }),
    fern: make((q) => { pot(q, 0, 0, 1); tinted(q, LEAF, () => { for (let i = 0; i < 15; i++) blade(q, 0, 0.24, 0, i * 2.4, 0.42 + 0.2 * ((i * 7) % 5) / 5, 0.05, 0.25 + 0.6 * ((i * 3) % 7) / 7) }) }),
    bush: make((q) => { pot(q, 0, 0, 1.25); tinted(q, [0.4, 0.3, 0.2], () => q.box("cloth", -0.015, 0.015, 0.3, 0.62, -0.015, 0.015, "yY")); tinted(q, [0.06, 0.13, 0.04], () => { for (let i = 0; i < 26; i++) { const e = (i + 0.5) / 26, a = i * 2.4, r = 0.2 * Math.sin(e * Math.PI) + 0.05; blade(q, Math.cos(a) * r, 0.42 + e * 0.62, Math.sin(a) * r, a + 0.5, 0.24, 0.075, 0.75) } }) ; tinted(q, [0.62, 0.05, 0.1], () => { for (let i = 0; i < 6; i++) { const a = i * 2.1; blade(q, Math.cos(a) * 0.26, 0.6 + 0.09 * i, Math.sin(a) * 0.26, a, 0.11, 0.055, 0.5) } }) }),
    tuft: make((q) => tinted(q, [0.2, 0.2, 0.06], () => { for (let i = 0; i < 7; i++) blade(q, 0, -0.03, 0, i * 2.4, 0.2 + 0.16 * ((i * 3) % 5) / 5, 0.014, 0.2 + 0.1 * (i % 4)) })),
  }
}

/** ribbed metal sheet between four corners: a, r = lower edge left and right, c, e = upper edge right and left. ribs = 0 draws it flat, in strips of unlike sheets */
function sheet(b: Batch, r: Dice, a: V3, q: V3, c: V3, e: V3, tin: V3, ribs: number, patch = 0) {
  const L = Math.hypot(q[0] - a[0], q[2] - a[2]), n = Math.max(1, Math.min(9, Math.round(L / 1.0))), mix = (p: V3, u: V3, t: number, up = 0): V3 => [p[0] + (u[0] - p[0]) * t, p[1] + (u[1] - p[1]) * t + up, p[2] + (u[2] - p[2]) * t], uv = [0, 0, 1, 0, 1, 1, 0, 1]
  for (let i = 0; i < n; i++) { const g = r(0.78, 1.16), odd = r() < patch; b.tint = (odd ? one(r, TIN) : tin).map((t) => t * g) as V3; const m = Math.max(1, Math.round(ribs)); for (let k = 0; k < m; k++) { const t0 = (i + k / m) / n, t1 = (i + (k + 1) / m) / n; if (!ribs) { b.quad("cloth", mix(a, q, t0), mix(a, q, t1), mix(e, c, t1), mix(e, c, t0), uv, [0.8, 0.8, 1.05, 1.05]); continue } const h = (t0 + t1) / 2; b.quad("cloth", mix(a, q, t0), mix(a, q, h, 0.035), mix(e, c, h, 0.035), mix(e, c, t0), uv, 0.72); b.quad("cloth", mix(a, q, h, 0.035), mix(a, q, t1), mix(e, c, t1), mix(e, c, h, 0.035), uv, 1.12) } }
  b.tint = [1, 1, 1]
}

/** a low roof of corrugated metal over a whole house; y = top of the walls. About 50 triangles */
export function tinRoof(b: Batch, w: number, d: number, y: number, seed: number) { dim(b, 0.6, () => tin(b, w, d, y, seed)) }
function tin(b: Batch, w: number, d: number, y: number, seed: number) {
  const r = dice(seed + 0.37), tone = one(r, TIN), x = w / 2 + r(0.15, 0.35), f = r(0.3, 0.55), t0 = b.tint, wall = [0.75, 0.6]
  if (r() < 0.6) { // two slopes, ridge along x
    const h = (d / 2) * r(0.16, 0.26), z = -d / 2, dip = (f * h) / (d / 2); sheet(b, r, [-x, y - dip, f], [x, y - dip, f], [x, y + h, z], [-x, y + h, z], tone, 0, 0.16); sheet(b, r, [x, y - dip, -d - f], [-x, y - dip, -d - f], [-x, y + h, z], [x, y + h, z], tone, 0, 0.16)
    b.tint = t0; for (const q of [-1, 1]) { const p: V3[] = [[(q * w) / 2, y - 0.03, 0], [(q * w) / 2, y - 0.03, -d], [(q * w) / 2, y + h - 0.03, z]]; if (q < 0) b.quad("oldbrick", p[1], p[0], p[2], p[2], [0, 0, d / 1.25, 0, d / 2.5, h / 1.25, d / 2.5, h / 1.25], 0.75); else b.quad("oldbrick", p[0], p[1], p[2], p[2], [0, 0, d / 1.25, 0, d / 2.5, h / 1.25, d / 2.5, h / 1.25], 0.75) }
    b.tint = [tone[0] * 0.8, tone[1] * 0.8, tone[2] * 0.8]; b.box("cloth", -x, x, y + h - 0.02, y + h + 0.05, z - 0.14, z + 0.14, "yxX")
  } else { // one slope, higher in front or at the back
    const h = d * r(0.1, 0.17), up = r() < 0.5, hf = up ? h : 0, hb = up ? 0 : h, k = h / d, s = up ? 1 : -1; sheet(b, r, [-x, y + hf + s * k * f, f], [x, y + hf + s * k * f, f], [x, y + hb - s * k * f, -d - f], [-x, y + hb - s * k * f, -d - f], tone, 0, 0.16)
    b.tint = t0; b.box("oldbrick", -w / 2, w / 2, y, y + h - 0.03, up ? -0.22 : -d, up ? 0 : -d + 0.22, "yY", wall as [number, number]); for (const q of [-1, 1]) { const e = (q * w) / 2, F: V3 = [e, y - 0.03, 0], B: V3 = [e, y - 0.03, -d], T: V3 = [e, y + h - 0.03, up ? 0 : -d], p = q > 0 ? [F, B, T, T] : [B, F, T, T], u = d / 1.25, c = (q > 0) === up ? 0 : u; b.quad("oldbrick", p[0], p[1], p[2], p[3], [0, 0, u, 0, c, h / 1.25, c, h / 1.25], 0.75) }
  }
  b.tint = [1, 1, 1]
}

/** a hut over the stairs, with a door towards the terrace and a lid of tin. Footprint 1.7 by 1.9, back corner at (x, z) */
function hut(b: Batch, r: Dice, x0: number, z0: number, near: boolean) {
  const w = 1.7, d = 1.9, h = 2.1, x1 = x0 + w, z1 = z0 + d, u = 0.16; b.tint = [r(0.85, 1.1), r(0.78, 0.95), r(0.72, 0.9)]; b.box("oldbrick", x0, x1, 0, h, z0, z1, "yY", [0.75, 1])
  b.tint = [1, 1, 1]; const c = x0 + w * 0.5; if (near) { tinted(b, one(r, [[0.12, 0.26, 0.3], [0.3, 0.12, 0.09], [0.3, 0.3, 0.3]] as const) as V3, () => { b.box("white", c - 0.4, c + 0.4, 0.05, 1.85, z1, z1 + 0.03, "zyY"); b.box("white", c - 0.34, c + 0.34, 0.95, 1.0, z1 + 0.03, z1 + 0.045, "zyY") }); b.box("wood", c - 0.48, c - 0.4, 0, 1.93, z1, z1 + 0.06, "zy"); b.box("wood", c + 0.4, c + 0.48, 0, 1.93, z1, z1 + 0.06, "zy"); b.box("wood", c - 0.48, c + 0.48, 1.85, 1.93, z1, z1 + 0.06, "zxX") } else b.quad("wood", [c - 0.4, 0, z1 + 0.02], [c + 0.4, 0, z1 + 0.02], [c + 0.4, 1.85, z1 + 0.02], [c - 0.4, 1.85, z1 + 0.02], [0, 0, 1, 0, 1, 2, 0, 2], 0.8)
  sheet(b, r, [x0 - u, h - 0.02, z1 + 0.3], [x1 + u, h - 0.02, z1 + 0.3], [x1 + u, h + 0.28, z0 - 0.12], [x0 - u, h + 0.28, z0 - 0.12], one(r, TIN), near ? 7 : 0); return h
}

/** y = floor of the flat roof inside its parapet; for tiled roofs the height of the ridge, which runs along x at z = -d / 2 */
export function dressRoof(b: Batch, r: Roofs, w: number, d: number, y: number, o: { kind: "terrace" | "tiled"; seed: number; near: boolean }) {
  const keep = seedNow(), t0 = b.tint, q = dice(o.seed); b.tint = [1, 1, 1]; b.push(0, y, 0); dim(b, 0.65, () => { if (o.kind === "terrace") terrace(b, r, q, w, d, o.near); else tiled(b, r, q, w, d, o.near) }); b.pop(); b.tint = t0; reseed(keep)
}

/** the ground of the terrace is shared out in squares of about 80 cm, so that nothing stands in anything else */
function terrace(b: Batch, r: Roofs, q: Dice, w: number, d: number, near: boolean) {
  const x0 = -w / 2 + 0.38, x1 = w / 2 - 0.38, z0 = -d + 0.38, z1 = -0.38, W = x1 - x0, D = z1 - z0; if (W < 1.2 || D < 1.2) return
  const nx = Math.floor(W / 0.8), nz = Math.floor(D / 0.8), cw = W / nx, cd = D / nz, full = new Uint8Array(nx * nz), room = W * D
  const take = (i: number, k: number, a: number, c: number) => { for (let u = i; u < i + a; u++) for (let v = k; v < k + c; v++) full[v * nx + u] = 1 }
  /** the middle of a free patch at least sx by sz metres big */
  const find = (sx: number, sz: number, back = false): [number, number] | null => { const a = Math.ceil(sx / cw - 0.05), c = Math.ceil(sz / cd - 0.05); if (a > nx || c > nz) return null; const at: [number, number][] = []; for (let k = 0; k + c <= nz; k++) for (let i = 0; i + a <= nx; i++) { let ok = true; for (let u = i; u < i + a && ok; u++) for (let v = k; v < k + c; v++) if (full[v * nx + u]) { ok = false; break } if (ok) at.push([i, k]) } if (!at.length) return null; const [i, k] = back ? at[Math.floor(q() * Math.min(at.length, nx - a + 1) * 0.999)] : one(q, at); take(i, k, a, c); return [x0 + (i + a / 2) * cw, z0 + (k + c / 2) * cd] }
  let left = Math.min(near ? 5 : 3, 2 + Math.floor(room / 14 + q() * 1.4)), tris = near ? 1350 : 88; const spend = (n: number) => (tris >= n ? ((tris -= n), left--, true) : false)
  // the way up comes first, in one of the back corners
  if (W > 2.6 && D > 3.2 && q() < 0.8 && spend(near ? 70 : 16)) { const right = q() < 0.5, a = Math.ceil(1.9 / cw), c = Math.ceil(2.5 / cd); take(right ? nx - a : 0, 0, a, Math.min(c, nz)); hut(b, q, right ? x1 - 1.62 : x0 - 0.08, z0 - 0.08, near) }
  const tank = () => { const twin = near && room > 26 && q() < 0.35, p = find(twin ? 2.2 : 1.1, 1.1, true); if (!p) return; const kind = q(), h = q() < 0.6 ? q(0.45, 0.8) : q(1.2, 1.6), brick = h < 0.9; if (!spend(near ? (twin ? 960 : 500) : 38)) return
    b.push(p[0], 0, p[1]); const half = twin ? 1.02 : 0.5; if (brick) { b.tint = [0.95, 0.85, 0.8]; b.box("oldbrick", -half, half, 0, h, -0.48, 0.48, "y", [0.75, 1]); b.tint = [1, 1, 1] } else tinted(b, near ? STEEL : CEMENT, () => { if (near) { for (const x of twin ? [-1, 0, 0.96] : [-0.48, 0.44]) for (const z of [-0.46, 0.42]) b.box("white", x, x + 0.04, 0, h - 0.05, z, z + 0.04, "yY"); b.box("white", -half, half, h - 0.05, h, -0.48, 0.48) } else b.box("white", -half, half, h - 0.08, h, -0.48, 0.48, "y") })
    for (const x of twin ? [-0.52, 0.52] : [0]) if (near) (kind < 0.62 ? r.tankBlack : kind < 0.85 ? r.tankGreen : r.tankBlue).at(b, x, h, 0, q(0, 6)); else tinted(b, kind < 0.62 ? BLACK : kind < 0.85 ? GREEN : BLUE, () => b.lathe("white", [[0.48, h], [0.48, h + 0.9], [0.01, h + 1.12]], 7)); b.pop() }
  const canopy = () => { const s = near ? q(2.2, 3.0) : 2.4, p = find(s, 2.2); if (!p || !spend(near ? 190 : 18)) return; const x = p[0], z = p[1], h = 2.05, a = s / 2, tin = one(q, TIN); if (near) { for (const i of [-1, 1]) for (const k of [-1, 1]) b.box("wood", x + i * (a - 0.1) - 0.035, x + i * (a - 0.1) + 0.035, 0, h + (k < 0 ? 0.22 : 0), z + k * 1.0 - 0.035, z + k * 1.0 + 0.035, "yY"); for (const k of [-1, 1]) b.box("wood", x - a, x + a, h + (k < 0 ? 0.2 : -0.02), h + (k < 0 ? 0.28 : 0.06), z + k * 1.0 - 0.03, z + k * 1.0 + 0.03, "") ; b.tint = EARTH; b.box("white", x - a * 0.6, x + a * 0.5, 0, 0.42, z - 0.8, z - 0.45, "y", [0.7, 1]); b.tint = [1, 1, 1] } else for (const i of [-1, 1]) b.quad("wood", [x + i * a - 0.05, 0, z + 1], [x + i * a + 0.05, 0, z + 1], [x + i * a + 0.05, h, z + 1], [x + i * a - 0.05, h, z + 1], [0, 0, 0.1, 0, 0.1, 2, 0, 2])
    sheet(b, q, [x - a - 0.12, h + 0.02, z + 1.12], [x + a + 0.12, h + 0.02, z + 1.12], [x + a + 0.12, h + 0.33, z - 1.12], [x - a - 0.12, h + 0.33, z - 1.12], tin, near ? 7 : 0, 0.3) }
  const washing = () => { const s = Math.min(W, q(2.2, 3.6)), p = find(s, 0.6); if (!p || !spend(near ? 150 : 16)) return; const a = s / 2 - 0.15, H = 1.85, wire = near ? 0.008 : 0.015; tinted(b, STEEL, () => { for (const i of [-1, 1]) b.box("white", p[0] + i * a - 0.02, p[0] + i * a + 0.02, 0, H, p[1] - 0.02, p[1] + 0.02, near ? "yY" : "yYzxX"); b.box("white", p[0] - a, p[0] + a, H - 0.05 - wire, H - 0.05, p[1] - 0.005, p[1] + 0.005, near ? "xX" : "xXyYz") })
    let x = p[0] - a + 0.1; for (let i = 0; i < (near ? 9 : 4); i++) { const c = q(0.28, near ? 0.62 : 0.8), h = q(0.4, 1.15), z = p[1]; if (x + c > p[0] + a) break; b.tint = one(q, WASH); const T = H - 0.045, cols = near ? 3 : 1, f = (k: number) => (near ? Math.sin(k * 2.2 + i) * 0.05 : 0); for (let k = 0; k < cols; k++) { const u = x + (c * k) / cols, v = x + (c * (k + 1)) / cols; b.quad("cloth", [u, T - h, z + f(k)], [v, T - h, z + f(k + 1)], [v, T, z], [u, T, z], [0, 0, 1, 0, 1, 1, 0, 1], [0.8, 0.95, 1.1, 1]) } x += c + q(0.03, 0.2) } b.tint = [1, 1, 1] }
  const solar = () => { const p = find(1.6, 1.6); if (!p || !spend(near ? 140 : 10)) return; const turn = q(-0.3, 0.3); if (near) r.solar.at(b, p[0], 0, p[1], turn); else { b.push(p[0], 0, p[1], turn); tinted(b, [0.04, 0.05, 0.09], () => b.quad("cloth", [-0.7, 0.3, 0.62], [0.7, 0.3, 0.62], [0.7, 1.25, -0.5], [-0.7, 1.25, -0.5], [0, 0, 1, 0, 1, 1, 0, 1], 1.2)); tinted(b, [0.6, 0.62, 0.62], () => b.box("white", -0.8, 0.8, 1.2, 1.58, -0.72, -0.36, "yxX")); b.pop() } }
  const dish = () => { const p = find(0.8, 0.8); if (!p || !near || !spend(150)) return; r.dish.at(b, p[0], 0, p[1], q(2.2, 4.0)) }
  const pile = () => { const p = find(1.3, 0.8); if (!p || !spend(near ? 90 : 10)) return; const tile = q() < 0.4, n = near ? 7 : 1; b.push(p[0], 0, p[1], q(-0.12, 0.12)); b.tint = tile ? [1.1, 0.72, 0.55] : [1.12, 0.72, 0.58]; if (near) for (let i = 0; i < n; i++) { const row = i < 4 ? 0 : 1, k = i < 4 ? i : i - 4, x = -0.46 + k * 0.28 + row * 0.1; b.box("oldbrick", x, x + 0.25, row * 0.3, row * 0.3 + q(0.24, 0.3), -0.26 + q(-0.03, 0.03), 0.24 + q(-0.03, 0.03), row ? "" : "y", [0.7, 1.05]) } else b.box("oldbrick", -0.5, 0.5, 0, 0.42, -0.28, 0.28, "y", [0.7, 1]); b.pop(); b.tint = [1, 1, 1] }
  // pillars left ready for a storey that never came
  const stubs = () => { if (!spend(near ? 160 : 24)) return; const at: [number, number][] = [[x0 + 0.02, z1 - 0.02], [x1 - 0.02, z1 - 0.02], [x0 + 0.02, z0 + 0.02], [x1 - 0.02, z0 + 0.02]]; at.forEach(([x, z], i) => { const c = Math.min(nx - 1, Math.max(0, Math.floor((x - x0) / cw))), k = Math.min(nz - 1, Math.max(0, Math.floor((z - z0) / cd))); if (full[k * nx + c] || (!near && i > 2)) return; full[k * nx + c] = 1; const h = q(0.5, 1.3); tinted(b, CEMENT, () => b.box("white", x - 0.13, x + 0.13, 0, h, z - 0.13, z + 0.13, near ? "y" : "yz", [0.8, 1])); if (near) tinted(b, [0.2, 0.1, 0.06], () => { for (const u of [-1, 1]) for (const v of [-1, 1]) { b.push(x + u * 0.08, h, z + v * 0.08, 0, 1, q(-0.12, 0.12), q(-0.12, 0.12)); b.quad("cloth", [-0.01, 0, 0], [0.01, 0, 0], [0.01, q(0.5, 0.8), 0], [-0.01, q(0.5, 0.8), 0], [0, 0, 1, 0, 1, 1, 0, 1]); b.quad("cloth", [0, 0, 0.01], [0, 0, -0.01], [0, 0.6, -0.01], [0, 0.6, 0.01], [0, 0, 1, 0, 1, 1, 0, 1]); b.pop() } }) }) }
  if (q() < 0.8) tank(); const list: [() => void, number][] = [[canopy, 0.45], [washing, 0.6], [solar, 0.34], [stubs, 0.26], [pile, 0.3], [dish, 0.3], [tank, 0.15]]
  while (list.length && left > 0) { const [f, chance] = list.splice(Math.floor(q() * list.length * 0.999), 1)[0]; if (q() < chance + (left > 2 ? 0.25 : 0)) f() }
  // green along the parapet: what is left of the budget grows here
  if (q() < 0.72) { const n = near ? Math.min(12, 2 + Math.floor(q() * W * 1.6)) : 2, side = q() < 0.5 ? x0 + 0.02 : x1 - 0.02, lead = q(0, Math.max(0.01, W - n * 0.42)); for (let i = 0; i < n; i++) { const front = i < n * 0.7, x = front ? x0 + 0.1 + lead + i * 0.42 : side, z = front ? z1 + 0.04 : z1 - (i - n * 0.7 + 1) * 0.5; if (x > x1 || z < z0 + 0.2) continue; const c = Math.min(nx - 1, Math.max(0, Math.floor((x - x0) / cw))), k = Math.min(nz - 1, Math.max(0, Math.floor((z - z0) / cd))); if (full[k * nx + c]) continue
    if (near) { const big = q() < 0.4, cost = big ? 145 : 100; if (tris < cost) break; tris -= cost; (big ? r.bush : r.fern).at(b, x, 0, z, q(0, 6), q(0.75, 1.15)) } else if (tris >= 6) { tris -= 6; tinted(b, LEAF, () => { for (let j = 0; j < 3; j++) blade(b, x + (j - 1) * 0.2, 0, z, j * 2.1 + i, q(0.7, 1.1), 0.24, 0.35) }) } } }
}

/** tiled roofs carry little: grass, a patch of new tiles, now and then a chimney or a dish by the ridge. All of it stays within 60 cm of the ridge, where every pitch fits */
function tiled(b: Batch, r: Roofs, q: Dice, w: number, d: number, near: boolean) {
  const z = -d / 2, x = w / 2 - 0.4; if (x < 0.4) return
  if (near) for (let i = 0, n = Math.floor(q(0, 5)); i < n; i++) r.tuft.at(b, q(-x, x), 0.12, z + q(-0.07, 0.07), q(0, 6), q(0.7, 1.25)); else if (q() < 0.4) { const c = q(-x, x); tinted(b, [0.2, 0.2, 0.06], () => { for (let j = 0; j < 2; j++) blade(b, c + j * 0.2, 0.1, z, j * 2 + c, 0.45, 0.07, 0.4) }) }
  const k = q(); if (k < 0.12 && w > 4) { const c = q(-x + 0.3, x - 0.3); b.tint = [0.95, 0.82, 0.75]; b.box("oldbrick", c - 0.22, c + 0.22, -0.45, 0.62, z - 0.2, z + 0.2, "yY", [0.7, 1]); b.tint = [1, 1, 1]; b.box("stone", c - 0.28, c + 0.28, 0.62, 0.69, z - 0.26, z + 0.26, near ? "" : "yz"); if (near) for (const i of [-1, 1]) b.box("oldbrick", c + i * 0.17 - 0.05, c + i * 0.17 + 0.05, 0.69, 0.85, z - 0.2, z + 0.2, "y"); if (near) b.box("stone", c - 0.3, c + 0.3, 0.85, 0.9, z - 0.27, z + 0.27) } else if (k < 0.2 && near) r.dish.at(b, q(-x, x), 0.08, z, q(2.2, 4.0), 0.85)
}
