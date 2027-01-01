// Gives the townspeople a skeleton: finds the pieces of each figure, ties them to bones, and bends them with captured motion.
import * as THREE from "three"
import type { V3 } from "./kit"
import type { Part } from "./materials"
import { Gait } from "./gait"

export type Kind = "man_walk" | "woman" | "woman_pot" | "seated_man" | "seated_woman"

// ---------- captured motion ----------
/** one moment of the whole body: 18 directions (x, y, z each), then where the hips are */
export type Pose = Float32Array
const DIRS = 18, SIZE = DIRS * 3 + 3
export const pose = (): Pose => new Float32Array(SIZE)
const D = { pelvisL: 0, pelvisU: 1, chestL: 2, chestU: 3, headF: 4, headU: 5, uarmL: 6, farmL: 7, handL: 8, uarmR: 9, farmR: 10, handR: 11, thighL: 12, shinL: 13, footL: 14, thighR: 15, shinR: 16, footR: 17 }
/** out = a + (b - a) * k; the directions are made one long again when they are used */
export function blend(out: Pose, a: Pose, b: Pose, k: number, from = 0, to = SIZE) { for (let i = from; i < to; i++) out[i] = a[i] + (b[i] - a[i]) * k; return out }
export type Clip = { n: number; secs: number; /** metres covered by one round, on legs of 0.82 m */ stride: number; read: (t: number, out: Pose) => Pose }
/** unpacks public/town/motion.bin (made by scripts/town/motion.mjs) */
export function readMotion(buf: ArrayBuffer): Record<string, Clip> {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { clips: { name: string; at: number; n: number; secs: number; stride: number }[] }, d = new Int16Array(buf, 4 + n)
  return Object.fromEntries(h.clips.map((c) => [c.name, { n: c.n, secs: c.secs, stride: c.stride, read(t: number, out: Pose) { const q = (((t / c.secs) % 1) + 1) % 1 * c.n, i = Math.floor(q) % c.n, k = q - Math.floor(q), a = c.at + i * SIZE, b = c.at + ((i + 1) % c.n) * SIZE; for (let j = 0; j < SIZE; j++) out[j] = (d[a + j] + (d[b + j] - d[a + j]) * k) / (j < DIRS * 3 ? 32000 : 8000); return out } }]))
}

// ---------- skeletons ----------
const B = { pelvis: 0, belly: 1, chest: 2, head: 3, uarmL: 4, farmL: 5, handL: 6, uarmR: 7, farmR: 8, handR: 9, thighL: 10, shinL: 11, footL: 12, thighR: 13, shinR: 14, footR: 15, cloth: 16, /** the front and back of a long shirt, left and right */ hemFL: 17, hemFR: 18, hemBL: 19, hemBR: 20 }, COUNT = 21
type Arm = { sh: V3; el: V3; wr: V3; tip: V3 }
type Leg = { hip: V3; kn: V3; an: V3; toe: V3 }
/** where the joints are in the model as it was made, before it moves */
type Frame = { pelvis: V3; belly: V3; chest: V3; neck: V3; L: Arm; R: Arm; legL?: Leg; legR?: Leg; /** how the arms are used: free, joined at the waist, or left one round the pot */ arms: "free" | "joined" | "pot" | "lap" }
const FRAMES: Record<Kind, Frame> = {
  // sculpted in the middle of a step: the left shoe has its toes 18 degrees up, the right one its heel 44 degrees up
  man_walk: { pelvis: [0, 0.93, 0], belly: [0, 1.04, 0.01], chest: [0, 1.2, 0], neck: [0, 1.47, 0.02], arms: "free",
    L: { sh: [0.155, 1.4, 0], el: [0.215, 1.145, -0.05], wr: [0.23, 0.915, -0.05], tip: [0.235, 0.81, -0.045] }, R: { sh: [-0.155, 1.4, 0], el: [-0.215, 1.145, 0.045], wr: [-0.215, 0.935, 0.15], tip: [-0.205, 0.84, 0.2] },
    legL: { hip: [0.09, 0.93, 0], kn: [0.112, 0.545, 0.066], an: [0.12, 0.165, 0.172], toe: [0.12, 0.221, 0.343] }, legR: { hip: [-0.09, 0.912, 0], kn: [-0.114, 0.545, -0.055], an: [-0.114, 0.199, -0.236], toe: [-0.114, 0.074, -0.106] } },
  woman: { pelvis: [0, 0.84, 0.02], belly: [0, 0.92, 0.03], chest: [0, 1.05, 0.03], neck: [0, 1.27, 0.02], arms: "joined",
    L: { sh: [0.14, 1.23, 0.01], el: [0.2, 1.01, 0], wr: [0.08, 0.97, 0.15], tip: [0.0, 1.0, 0.19] }, R: { sh: [-0.14, 1.23, 0.01], el: [-0.2, 1.02, 0.04], wr: [-0.1, 0.93, 0.14], tip: [0.0, 0.98, 0.19] },
    legL: { hip: [0.08, 0.8, 0.01], kn: [0.1, 0.44, 0.02], an: [0.115, 0.075, 0.02], toe: [0.12, 0.025, 0.17] }, legR: { hip: [-0.08, 0.8, 0.01], kn: [-0.1, 0.44, 0.005], an: [-0.115, 0.075, 0], toe: [-0.12, 0.025, 0.15] } },
  woman_pot: { pelvis: [0, 0.84, 0.02], belly: [0, 0.92, 0.03], chest: [0, 1.05, 0.03], neck: [0, 1.27, 0.02], arms: "pot",
    L: { sh: [0.14, 1.23, 0.01], el: [0.27, 1.02, 0], wr: [0.3, 0.9, 0.15], tip: [0.3, 0.86, 0.24] }, R: { sh: [-0.14, 1.23, 0.01], el: [-0.195, 1.01, 0.02], wr: [-0.22, 0.84, 0.055], tip: [-0.205, 0.69, 0.09] },
    legL: { hip: [0.08, 0.8, 0.01], kn: [0.1, 0.44, 0.02], an: [0.115, 0.075, 0.02], toe: [0.12, 0.025, 0.17] }, legR: { hip: [-0.08, 0.8, 0.01], kn: [-0.1, 0.44, 0.005], an: [-0.115, 0.075, 0], toe: [-0.12, 0.025, 0.15] } },
  seated_man: { pelvis: [0, 0.5, 0], belly: [0, 0.64, 0.02], chest: [0, 0.8, 0.03], neck: [0, 1.06, 0.07], arms: "lap",
    L: { sh: [0.155, 1.01, 0.03], el: [0.225, 0.79, 0.11], wr: [0.21, 0.71, 0.28], tip: [0.17, 0.62, 0.4] }, R: { sh: [-0.155, 1.01, 0.03], el: [-0.225, 0.79, 0.11], wr: [-0.21, 0.71, 0.28], tip: [-0.17, 0.62, 0.4] } },
  seated_woman: { pelvis: [0, 0.46, 0], belly: [0, 0.58, 0.03], chest: [0, 0.72, 0.04], neck: [0, 0.95, 0.05], arms: "lap",
    L: { sh: [0.135, 0.91, 0.04], el: [0.185, 0.73, 0.11], wr: [0.09, 0.67, 0.25], tip: [0.02, 0.62, 0.34] }, R: { sh: [-0.135, 0.91, 0.04], el: [-0.185, 0.73, 0.11], wr: [-0.09, 0.68, 0.25], tip: [-0.02, 0.63, 0.34] } },
}

type Role = "head" | "torso" | "chest" | "seat" | "joined" | "skirt" | "armL" | "armR" | "legL" | "legR" | "shoeL" | "shoeR"
type Piece = { lo: V3; hi: V3; n: number }
/** which part of the body a separate piece of the model belongs to */
function role(kind: Kind, { lo, hi, n }: Piece): Role {
  const x = (lo[0] + hi[0]) / 2, z = (lo[2] + hi[2]) / 2, side = x > 0 ? "L" : "R"
  if (kind === "man_walk") return lo[1] > 1.4 ? "head" : hi[1] < 0.3 ? `shoe${side}` : lo[1] < 0.2 ? `leg${side}` : Math.abs(x) > 0.12 ? `arm${side}` : "torso"
  if (kind === "seated_man") return lo[1] < 0.1 ? "seat" : lo[1] > 0.98 ? (hi[1] > 1.2 ? "head" : "chest") : Math.abs(x) > 0.12 ? `arm${side}` : "torso"
  if (kind === "seated_woman") return hi[1] > 1.04 ? "head" : lo[1] < 0.45 && hi[1] < 0.72 ? "seat" : (n > 400 && (lo[0] > 0.05 || hi[0] < -0.05)) || (z > 0.21 && hi[1] < 0.8 && lo[1] > 0.55) ? `arm${side}` : "torso"
  if (hi[1] > 1.36) return "head"; if (hi[1] < 0.32) return `leg${side}`; if (lo[1] < 0.1) return "skirt"
  if (kind === "woman") return lo[2] > 0.07 && hi[1] < 1.1 ? "joined" : hi[0] < -0.04 && lo[1] < 1 ? "armR" : lo[0] > -0.02 && hi[0] > 0.22 ? "armL" : "torso"
  return lo[0] > 0.05 && hi[0] > 0.3 ? "chest" : hi[0] < -0.04 && lo[1] < 1 ? "armR" : "torso"
}

const dist3 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const V = (a: V3) => new THREE.Vector3(...a), sm = THREE.MathUtils.smoothstep
/** a figure tied to its skeleton, shared by everybody who looks like this */
export class Rig {
  readonly f: Frame; readonly geo: THREE.BufferGeometry; readonly mat: THREE.Material
  /** the same points with fewer triangles: for people far off, and for the shadows */
  readonly far: THREE.BufferGeometry; readonly shade: THREE.BufferGeometry
  /** points under each foot that can touch the ground */
  readonly soles: { bone: number; p: THREE.Vector3 }[] = []
  readonly leg: number; readonly gait: Gait | null = null
  private roles: Role[] = []; private piece: Int32Array
  constructor(readonly kind: Kind, part: Part) {
    const f = (this.f = FRAMES[kind]), g = (this.geo = part.geo), p = g.attributes.position, n = p.count, ix = g.index!.array; this.mat = part.mat
    // pieces: points that share a place or a triangle belong together. A tenth of a millimetre, no more: in the detailed figures shoe and trouser, or sleeve and shirt, come within a millimetre of each other
    const id = new Map<string, number>(), w = new Int32Array(n); for (let i = 0; i < n; i++) { const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`; let q = id.get(k); if (q === undefined) id.set(k, (q = id.size)); w[i] = q }
    const up = Int32Array.from({ length: id.size }, (_, i) => i), find = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }; for (let i = 0; i < ix.length; i += 3) { const a = find(w[ix[i]]); up[find(w[ix[i + 1]])] = a; up[find(w[ix[i + 2]])] = a }
    const pieces = new Map<number, Piece>(); this.piece = new Int32Array(n); for (let i = 0; i < n; i++) { const r = (this.piece[i] = find(w[i])), q = [p.getX(i), p.getY(i), p.getZ(i)]; let o = pieces.get(r); if (!o) pieces.set(r, (o = { lo: [9, 9, 9], hi: [-9, -9, -9], n: 0 })); o.n++; for (let k = 0; k < 3; k++) { o.lo[k] = Math.min(o.lo[k], q[k]); o.hi[k] = Math.max(o.hi[k], q[k]) } }
    const roles = new Map([...pieces].map(([k, o]) => [k, role(kind, o)])), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), P = new THREE.Vector3(), W = new Float32Array(COUNT)
    const bend = (at: V3, a: V3, b: V3) => V(at).sub(V(a)).normalize().add(V(b).sub(V(at)).normalize()).normalize(), along = (at: V3, dir: THREE.Vector3) => (P.x - at[0]) * dir.x + (P.y - at[1]) * dir.y + (P.z - at[2]) * dir.z
    const limb = { L: { el: bend(f.L.el, f.L.sh, f.L.wr), wr: bend(f.L.wr, f.L.el, f.L.tip) }, R: { el: bend(f.R.el, f.R.sh, f.R.wr), wr: bend(f.R.wr, f.R.el, f.R.tip) } }, legs = { L: f.legL && { kn: bend(f.legL.kn, f.legL.hip, f.legL.an) }, R: f.legR && { kn: bend(f.legR.kn, f.legR.hip, f.legR.an) } }
    const torso = (k: number) => { const y = P.y, a = THREE.MathUtils.clamp((y - f.pelvis[1]) / (f.belly[1] - f.pelvis[1]), 0, 1), b = THREE.MathUtils.clamp((y - f.belly[1]) / (f.chest[1] - f.belly[1]), 0, 1); W[B.pelvis] += k * (1 - a); W[B.belly] += k * a * (1 - b); W[B.chest] += k * a * b }
    /** cloth below the hips goes with the legs, and swings a little by itself */
    const hang = (k: number, follow: number, free: number, hem: number) => { const L = f.legL!, h = L.hip[1], d = sm(h - P.y, -0.02, h - hem), t = k * follow * sm(d, 0, 0.45), l = k * free * d * d, s = sm(P.x, -0.1, 0.1), kn = sm(L.kn[1] + 0.09 - P.y, 0, 0.18); W[B.thighL] += t * s * (1 - kn); W[B.shinL] += t * s * kn; W[B.thighR] += t * (1 - s) * (1 - kn); W[B.shinR] += t * (1 - s) * kn; W[B.cloth] += l; torso(Math.max(0, k - t - l)) }
    /** a long shirt: the front goes with the leg that is in front, the back with the one behind */
    const shirt = () => { const h = f.legL!.hip[1], t = sm(h + 0.02 - P.y, 0, 0.2), s = sm(P.x, -0.09, 0.09), z = sm(P.z, -0.06, 0.08); W[B.hemFL] += t * s * z; W[B.hemFR] += t * (1 - s) * z; W[B.hemBL] += t * s * (1 - z); W[B.hemBR] += t * (1 - s) * (1 - z); torso(1 - t) }
    const dist = (a: V3, b: V3) => { const d = V(b).sub(V(a)), t = THREE.MathUtils.clamp(P.clone().sub(V(a)).dot(d) / d.lengthSq(), 0, 1); return P.distanceTo(V(a).addScaledVector(d, t)) }
    const arm = (s: "L" | "R", k: number) => { const a = f[s], o = s === "L" ? 0 : 3, free = Math.max(sm(Math.abs(P.x), Math.abs(a.sh[0]) - 0.065, Math.abs(a.sh[0]) + 0.02), sm(a.sh[1] - 0.05 - P.y, 0, 0.1)), fore = sm(along(a.el, limb[s].el), -0.055, 0.055), hand = sm(along(a.wr, limb[s].wr), -0.02, 0.02); W[B.chest] += k * (1 - free); W[B.uarmL + o] += k * free * (1 - fore); W[B.farmL + o] += k * free * fore * (1 - hand); W[B.handL + o] += k * free * fore * hand }
    const leg = (s: "L" | "R") => { const a = s === "L" ? f.legL! : f.legR!, o = s === "L" ? 0 : 3, top = sm(P.y, a.hip[1] - 0.06, a.hip[1] + 0.05), shin = sm(along(a.kn, legs[s]!.kn), -0.08, 0.08), foot = kind === "man_walk" ? 0.6 * sm(a.an[1] + 0.015 - P.y, 0, 0.08) : sm(a.an[1] + 0.03 - P.y, 0, 0.05); W[B.pelvis] += top; W[B.thighL + o] += (1 - top) * (1 - shin); W[B.shinL + o] += (1 - top) * shin * (1 - foot); W[B.footL + o] += (1 - top) * shin * foot }
    for (let i = 0; i < n; i++) {
      P.fromBufferAttribute(p, i); W.fill(0); const r = roles.get(this.piece[i])!; this.roles.push(r)
      if (r === "head") { const k = sm(P.y, f.neck[1] - 0.02, f.neck[1] + 0.055); W[B.head] = k; W[B.chest] = 1 - k }
      else if (r === "chest") W[B.chest] = 1; else if (r === "seat") W[B.pelvis] = 1; else if (r === "joined") W[B.handL] = 1
      else if (r === "torso") { if (f.legL && P.y < f.legL.hip[1]) { if (kind === "man_walk") shirt(); else hang(1, 0.8, 0.1, 0.64) } else torso(1) }
      else if (r === "skirt") hang(1, 0.94, 0.3, 0)
      else if (r === "armL" || r === "armR") { const s = r === "armL" ? "L" : "R", near = kind === "woman" ? 1 - sm(Math.min(dist(f[s].sh, f[s].el), dist(f[s].el, f[s].wr)), 0.06, 0.11) : 1; arm(s, near); if (near < 1) torso(1 - near) }
      else if (r === "legL" || r === "legR") leg(r === "legL" ? "L" : "R"); else W[r === "shoeL" ? B.footL : B.footR] = 1
      const best = [...W.keys()].sort((a, b) => W[b] - W[a]).slice(0, 4), sum = best.reduce((s, k) => s + W[k], 0) || 1; best.forEach((k, j) => { si[i * 4 + j] = k; sw[i * 4 + j] = W[k] / sum })
    }
    // A sleeve is sewn in at the armhole: near the waistcoat it stays with the chest, further out it goes with the arm, and what lies under the waistcoat is left out.
    // Otherwise a swinging arm pushes its cloth out through the front. A seated man's lap is drawn in under his waistcoat
    if (kind === "man_walk" || kind === "seated_man") {
      // shirt and waistcoat touch at the neck and count as one piece above; by triangles alone they are two, and the waistcoat is the one that ends higher
      const own = Int32Array.from({ length: n }, (_, i) => i), root = (a: number) => { while (own[a] !== a) a = own[a] = own[own[a]]; return a }; for (let i = 0; i < ix.length; i += 3) { const a = root(ix[i]); own[root(ix[i + 1])] = a; own[root(ix[i + 2])] = a }
      const cloth = new Map<number, { n: number; lo: number; hi: number }>(); for (let i = 0; i < n; i++) if (this.roles[i] === "torso") { const k = root(i), y = p.getY(i), o = cloth.get(k) ?? { n: 0, lo: 9, hi: -9 }; o.n++; o.lo = Math.min(o.lo, y); o.hi = Math.max(o.hi, y); cloth.set(k, o) }
      const vest = [...cloth].filter(([, o]) => o.n > 500 && o.hi > f.L.sh[1]).sort((a, b) => b[1].lo - a[1].lo)[0], nn = g.attributes.normal, CELL = 0.08, cells = new Map<string, number[]>(), cell = (x: number, y: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`
      for (let i = 0, m = 0; i < n; i++) if (root(i) === vest[0] && m++ % 3 === 0) { const k = cell(p.getX(i), p.getY(i), p.getZ(i)), o = cells.get(k); if (o) o.push(i); else cells.set(k, [i]) }
      const under = new Uint8Array(n), sit = kind === "seated_man", hem = vest[1].lo + 0.02
      for (let i = 0; i < n; i++) { const r = this.roles[i], sleeve = r[0] === "a", lap = sit && (r === "seat" || r === "torso") && root(i) !== vest[0]; if (!sleeve && !lap) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let best = CELL * CELL, at = -1
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const k of cells.get(cell(x + a * CELL, y + b * CELL, z + c * CELL)) ?? []) { const d = (p.getX(k) - x) ** 2 + (p.getY(k) - y) ** 2 + (p.getZ(k) - z) ** 2; if (d < best) { best = d; at = k } }
        if (at < 0) continue; const nx = nn.getX(at), ny = nn.getY(at), nz = nn.getZ(at), out = (x - p.getX(at)) * nx + (y - p.getY(at)) * ny + (z - p.getZ(at)) * nz
        if (sleeve) {
          under[i] = (out < -0.004 && y > f.L.sh[1] - 0.26) || (y > f.L.sh[1] - 0.17 && nn.getX(i) * nx + nn.getY(i) * ny + nn.getZ(i) * nz < -0.1) /* the side that lies against the waistcoat */ ? 1 : 0; const h = (1 - sm(out, 0, 0.045)) * sm(y - f.L.sh[1], -0.2, -0.09); if (h <= 0) continue
          let slot = 0; for (let k = 0; k < 4; k++) { if (sw[i * 4 + k] < sw[i * 4 + slot]) slot = k } for (let k = 0; k < 4; k++) { if (si[i * 4 + k] === B.chest) slot = k; sw[i * 4 + k] *= 1 - h } if (si[i * 4 + slot] !== B.chest) { si[i * 4 + slot] = B.chest; sw[i * 4 + slot] = 0 } sw[i * 4 + slot] += h
        } else if (out > -0.015 && out < 0.04 && p.getY(at) > hem && best - out * out < 0.0005) p.setXYZ(i, x - nx * (out + 0.015), y - ny * (out + 0.015), z - nz * (out + 0.015)) }
      const keep: number[] = []; for (let i = 0; i < ix.length; i += 3) if (!(under[ix[i]] && under[ix[i + 1]] && under[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(keep)
    }
    // what is worn underneath is drawn in a little, so it never comes through what is worn on top
    if (kind === "man_walk" || kind === "seated_man") { const nn = g.attributes.normal, cuff = (l: Leg) => 1 - sm(along(l.an, V(l.an).sub(V(l.kn)).normalize()), -0.03, 0.03) /* the ankle inside the trouser leg */; for (let i = 0; i < n; i++) { const r = this.roles[i], y = p.getY(i), k = r[0] === "l" ? 0.034 * sm(y, 0.62, 0.74) : r[0] === "a" ? 0.012 * sm(y, f.L.sh[1] - 0.2, f.L.sh[1] - 0.1) * sm(f.L.sh[0] + 0.035 - Math.abs(p.getX(i)), 0, 0.045) : r[0] === "s" && r.startsWith("shoe") ? 0.02 * (P.fromBufferAttribute(p, i), cuff(r === "shoeL" ? f.legL! : f.legR!)) : 0; if (k) p.setXYZ(i, p.getX(i) - nn.getX(i) * k, y - nn.getY(i) * k, p.getZ(i) - nn.getZ(i) * k) } }
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0), 1.25)
    for (const [bone, l] of [[B.footL, f.legL], [B.footR, f.legR]] as const) { if (!l) continue; const fwd = V(l.toe).sub(V(l.an)).normalize(), down = new THREE.Vector3(0, -1, 0); down.addScaledVector(fwd, -down.dot(fwd)).normalize(); for (const t of [-1, -0.4, 0.4, 1]) { const d = down.clone().addScaledVector(fwd, t); let m = -9, at = -1; for (let i = 0; i < n; i++) if (si[i * 4] === bone && sw[i * 4] > 0.9) { const q = P.fromBufferAttribute(p, i).dot(d); if (q > m) { m = q; at = i } } if (at >= 0) this.soles.push({ bone, p: new THREE.Vector3().fromBufferAttribute(p, at) }) } }
    this.leg = f.legL ? V(f.legL.hip).distanceTo(V(f.legL.kn)) + V(f.legL.kn).distanceTo(V(f.legL.an)) : 0.8; if (f.legL && f.legR && this.soles.length === 8) this.gait = new Gait([f.legL, f.legR].map((l, i) => { const at = (k: number): V3 => { const q = this.soles[i * 4 + k].p; return [q.x - l.an[0], q.y - l.an[1], q.z - l.an[2]] }; const h = at(1), t = at(2), ball = Math.min(1, 0.15 / dist3(h, t)) /* shoes bend, so the foot turns over the ball, not over the tip */; return { ...l, heel: h, ball: h.map((v, j) => v + (t[j] - v) * ball) as V3, /* toes that are not found among the points still help to push off */ tip: h.map((v, j) => v + (t[j] - v) * Math.max(1, 0.2 / dist3(h, t))) as V3 } }), kind === "man_walk" ? 0.062 : 0.05); this.far = this.thin(0.01, 20) /* coarser ones open cracks along the seams that can be seen */; this.shade = this.thin(0.036, 0)
  }
  /** fewer triangles by letting neighbouring points share one of them; uses the same points, so it costs almost no memory */
  private thin(cell: number, uvs: number) {
    const g = this.geo, p = g.attributes.position, u = g.attributes.uv, ix = g.index!.array, to = new Map<string, number>(), at = new Int32Array(p.count), out: number[] = []; for (let i = 0; i < p.count; i++) { const k = `${this.piece[i]},${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)}${uvs ? `,${Math.floor(u.getX(i) * uvs)},${Math.floor(u.getY(i) * uvs)}` : ""}`; let q = to.get(k); if (q === undefined) to.set(k, (q = i)); at[i] = q }
    for (let i = 0; i < ix.length; i += 3) { const a = at[ix[i]], b = at[ix[i + 1]], c = at[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c) } const o = this.share(); o.setIndex(out); return o
  }
  private share() { const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(this.geo.attributes)) o.setAttribute(k, a); o.boundingSphere = this.geo.boundingSphere; return o }
  /** where a closed hand holds something, and how: x away from the back of the hand, y along the handle towards the thumb, z along the fingers */
  grip: Record<"L" | "R", { at: THREE.Vector3; frame: THREE.Matrix4 }> | null = null
  /** The hands are modelled open. This closes them round a handle: the fingers are rolled up from the knuckles on, the thumb goes over
   *  them. Returns the points and normals to use instead. */
  close() {
    const p = this.geo.attributes.position.clone() as THREE.BufferAttribute, n = this.geo.attributes.normal.clone() as THREE.BufferAttribute, si = this.geo.attributes.skinIndex, sw = this.geo.attributes.skinWeight, KNUCKLE = 0.088, MID = 0.012, R = 0.027, P = new THREE.Vector3(), N = new THREE.Vector3(); this.grip = {} as NonNullable<Rig["grip"]>
    for (const [s, bone, side] of [["L", B.handL, 1], ["R", B.handR, -1]] as const) {
      const wr = V(this.f[s].wr), u = V(this.f[s].tip).sub(wr).normalize(), back = new THREE.Vector3(side * 0.687, 0.453, 0.568); back.addScaledVector(u, -back.dot(u)).normalize(); const thumb = u.clone().cross(back).multiplyScalar(side).normalize(); if (thumb.y < 0) thumb.negate()
      this.grip[s] = { at: wr.clone().addScaledVector(u, KNUCKLE).addScaledVector(back, MID - R), frame: new THREE.Matrix4().makeBasis(u.clone().cross(thumb).negate(), thumb, u) }
      for (let i = 0; i < p.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === bone) w += sw.getComponent(i, k); if (w < 0.5) continue; P.fromBufferAttribute(p, i).sub(wr); N.fromBufferAttribute(n, i); let a = P.dot(u), b = P.dot(back), t = P.dot(thumb); if (a < 0.055) continue
        const own = sm(t, 0.028, 0.046) * (1 - sm(a, 0.112, 0.135)); if (own > 0) { const q = own * Math.min(1.35, Math.max(0, t - 0.026) / 0.034), l = t - 0.026, d = b - MID, r = q > 0.01 ? l / q : 0; if (q > 0.01) { t = 0.026 + (r + d) * Math.sin(q); b = MID - r + (r + d) * Math.cos(q); N.applyAxisAngle(u, (thumb.clone().cross(back).dot(u) > 0 ? -1 : 1) * q) } }
        const q = (Math.max(0, a - KNUCKLE) / R) * (1 - 0.55 * own); if (q > 0) { const d = b - MID; a = KNUCKLE + (R + d) * Math.sin(q); b = MID - R + (R + d) * Math.cos(q); N.applyAxisAngle(thumb, (back.clone().cross(u).dot(thumb) > 0 ? -1 : 1) * -q) }
        P.copy(wr).addScaledVector(u, a).addScaledVector(back, b).addScaledVector(thumb, t); p.setXYZ(i, P.x, P.y, P.z); n.setXYZ(i, N.x, N.y, N.z) }
    }
    return { p, n }
  }
  /** the same figure in clothes of another shade. white: colour of the pale cloth; dark: the same for the rest */
  dress(white: V3, dark: V3, read: (u: number, v: number) => number) {
    const c = this.geo.attributes.color, p = this.geo.attributes.position, u = this.geo.attributes.uv, a = new Float32Array(c.count * c.itemSize), hair = this.kind === "man_walk" || this.kind === "seated_man" ? null : { y: this.f.neck[1], z: this.f.neck[2] }
    for (let i = 0; i < c.count; i++) { let k: V3 = [1, 1, 1]; const r = this.roles[i]; if (r !== "head" && r !== "joined") { const l = read(u.getX(i), u.getY(i)); k = l > 0.5 ? white : l < 0.2 ? dark : k }
      // the scalp under the combed hair is dark, so the hair never looks thin at the temples
      else if (r === "head" && hair) { const y = p.getY(i) - hair.y, z = p.getZ(i) - hair.z, s = sm(y, 0.12, 0.15) * sm(0.055 + (y - 0.15) * 0.62 - z, -0.004, 0.012); if (s > 0) { const l = read(u.getX(i), u.getY(i)), d = THREE.MathUtils.lerp(1, Math.min(1, 0.05 / Math.max(0.05, l)), s); k = [d, d * 0.94, d * 0.92] } }
      for (let j = 0; j < c.itemSize; j++) a[i * c.itemSize + j] = j < 3 ? Math.max(c.getComponent(i, j), r[0] === "l" || r[0] === "a" ? 0.8 : 0) /* legs and arms move out of the shade they were modelled in */ * k[j] : c.getComponent(i, j) }
    const attr = new THREE.BufferAttribute(a, c.itemSize), near = this.share(), far = this.share(); near.setIndex(this.geo.index); far.setIndex(this.far.index); near.setAttribute("color", attr); far.setAttribute("color", attr); return { near, far }
  }
}

/** the carver's work, seen from where he sits: the chisel's edge on the wood, its lean, from edge to hand, from hand to the end that is struck, and from the right hand to the middle of the mallet's head */
export const WORK = { tip: new THREE.Vector3(0.1, 0.5, 0.5), lean: new THREE.Vector3(-0.08, 0.88, -0.42).normalize(), reach: 0.185, end: 0.085, head: 0.19 }

// ---------- one person's body ----------
export type Manner = { /** palms together: 0..1 */ namaste: number; /** turn of the head to the left, and up, in radians */ yaw: number; pitch: number; /** how far the shoulders lean forward */ bow: number; /** 0 = arms hang, 1 = arms as captured */ gesture: number; /** where loose cloth has swung to */ cloth: THREE.Vector3; breath: number; /** how high the hips are over the ground in the walk, and how much of the walk is in the pose, 0..1 */ hips?: number; walk?: number; /** for the carver: how high the mallet is, 0..1 */ craft?: number; /** and whether his hands are at work, 0..1 */ work?: number; /** uneven ground: how much higher than the body's own ground the left and the right foot stand, and how much weight each bears */ lift?: number[]; load?: number[]; /** how far the hips have come down so that the lower foot reaches its step */ drop?: number }
const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), t3 = new THREE.Vector3(), t4 = new THREE.Vector3(), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1)
const dir = (p: Pose, i: number, out: THREE.Vector3) => out.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).normalize()
export class Body {
  readonly skeleton: THREE.Skeleton
  private q = Array.from({ length: COUNT }, () => new THREE.Quaternion()); private at = Array.from({ length: COUNT }, () => new THREE.Vector3()); private J: THREE.Vector3[]; private rest: THREE.Vector3[]; private len: Record<"L" | "R", [number, number]>
  constructor(readonly rig: Rig) {
    const f = rig.f, bones = Array.from({ length: COUNT }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b }); this.skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4()))
    const none: Leg = { hip: f.pelvis, kn: f.pelvis, an: f.pelvis, toe: f.pelvis }, l = f.legL ?? none, r = f.legR ?? none; this.J = [f.pelvis, f.belly, f.chest, f.neck, f.L.sh, f.L.el, f.L.wr, f.R.sh, f.R.el, f.R.wr, l.hip, l.kn, l.an, r.hip, r.kn, r.an, f.pelvis, ...Array<V3>(4).fill([0, l.hip[1], 0])].map((q) => V(q))
    const d = (a: V3, b: V3) => V(b).sub(V(a)).normalize(); this.rest = [Y, Y, Y, Y, d(f.L.sh, f.L.el), d(f.L.el, f.L.wr), d(f.L.wr, f.L.tip), d(f.R.sh, f.R.el), d(f.R.el, f.R.wr), d(f.R.wr, f.R.tip), d(l.hip, l.kn), d(l.kn, l.an), d(l.an, l.toe), d(r.hip, r.kn), d(r.kn, r.an), d(r.an, r.toe), Y, Y, Y, Y, Y]
    this.len = { L: [V(f.L.sh).distanceTo(V(f.L.el)), V(f.L.el).distanceTo(V(f.L.wr))], R: [V(f.R.sh).distanceTo(V(f.R.el)), V(f.R.el).distanceTo(V(f.R.wr))] }
  }
  /** turn made of "left" and "up" */
  private frame(p: Pose, l: number, u: number, out: THREE.Quaternion) { dir(p, l, t1); dir(p, u, t2); t3.crossVectors(t1, t2).normalize(); t1.crossVectors(t2, t3); return out.setFromRotationMatrix(m4.makeBasis(t1, t2, t3)) }
  /** a limb hangs from the bone above it and points along d */
  private point(b: number, up: number, d: THREE.Vector3) { this.hangFrom(b, up); t4.copy(this.rest[b]).applyQuaternion(this.q[up]); this.q[b].setFromUnitVectors(t4, d).multiply(this.q[up]) }
  private hangFrom(b: number, up: number) { this.at[b].copy(this.J[b]).sub(this.J[up]).applyQuaternion(this.q[up]).add(this.at[up]) }
  private stiff(b: number, up: number) { this.hangFrom(b, up); this.q[b].copy(this.q[up]) }
  /** bends the arm so that the wrist arrives at w; the elbow falls towards pole */
  private reach(s: "L" | "R", w: THREE.Vector3, pole: THREE.Vector3, k: number, p: Pose) {
    const u = s === "L" ? B.uarmL : B.uarmR, [a, b] = this.len[s]; this.hangFrom(u, B.chest); const sh = this.at[u], d = w.clone().sub(sh), l = Math.min(d.length(), (a + b) * 0.995); d.normalize(); const c = (a * a + l * l - b * b) / (2 * l), h = Math.sqrt(Math.max(0, a * a - c * c)), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), e = d.clone().multiplyScalar(c).addScaledVector(side, h), fore = d.multiplyScalar(l).sub(e).normalize(); e.normalize()
    if (k < 1) { const i = s === "L" ? D.uarmL : D.uarmR; e.lerp(dir(p, i, t1), 1 - k).normalize(); fore.lerp(dir(p, i + 1, t1), 1 - k).normalize() } this.point(u, B.chest, e); this.point(u + 1, u, fore)
  }
  solve(p: Pose, m: Manner, root: THREE.Vector3) {
    const f = this.rig.f, { q, at, J } = this, sit = !f.legL, scale = this.rig.leg / 0.82
    if (sit) q[0].identity(); else this.frame(p, D.pelvisL, D.pelvisU, q[0]); at[0].copy(J[0]); if (!sit) { at[0].x += p[54] * scale; at[0].z += p[56] * scale } at[0].add(root)
    this.frame(p, D.chestL, D.chestU, q[2]); if (sit) q[2].slerp(qa.identity(), 0.45); if (f.arms === "pot") q[2].slerp(qa.identity(), 0.5); q[2].multiply(qa.setFromAxisAngle(X, m.bow + m.breath * 0.012)); q[1].copy(q[0]).slerp(q[2], 0.5); this.hangFrom(1, 0); this.hangFrom(2, 1)
    // the head keeps to its own business: it turns to whoever is being looked at
    dir(p, D.headF, t3); dir(p, D.headU, t2); t1.crossVectors(t2, t3).normalize(); t2.crossVectors(t3, t1); q[3].setFromRotationMatrix(m4.makeBasis(t1, t2, t3)); qb.identity().slerp(q[2], 0.35); q[3].slerp(qb, 0.35).premultiply(qa.setFromAxisAngle(X, -m.pitch + m.bow * 0.8)).premultiply(qa.setFromAxisAngle(Y, m.yaw)); this.hangFrom(3, 2)
    const n = m.namaste
    for (const s of ["L", "R"] as const) {
      const o = s === "L" ? 0 : 3, u = B.uarmL + o, e = u + 1, h = u + 2, side = s === "L" ? 1 : -1, i = D.uarmL + o
      if (f.arms === "joined" || f.arms === "lap") { // the hands stay together or on the lap, and rise a little when speaking or greeting
        const w = J[h].clone(); if (f.arms === "joined") { w.y += 0.13 * n + 0.025 * m.gesture * Math.max(-1, Math.min(1, p[(D.farmR) * 3 + 1] + 0.7)); w.z += 0.03 * n } else { const lift = Math.max(0, p[(i + 1) * 3 + 1] + 0.55) * m.gesture * 0.5; w.y += lift * 0.24 + 0.2 * n; w.z += -0.04 * n + lift * 0.05; w.x += (side * 0.035 - w.x) * n * 0.85; }
        w.sub(J[2]).applyQuaternion(q[2]).add(at[2]); const busy = m.work ?? 0; if (busy > 0) w.lerp(this.grasp(s, m.craft ?? 0), busy); this.reach(s, w, t2.set(side * 0.75, -1, -0.45).normalize().clone(), 1, p); if (f.arms === "joined") { q[h].copy(q[2]); at[h].copy(w) } else { this.hangFrom(h, e); q[h].copy(q[2]).slerp(qa.copy(q[e]), 0.35); if (n > 0) { t1.set(0, 0.9, 0.35).applyQuaternion(q[2]); t4.copy(this.rest[h]).applyQuaternion(q[e]); q[h].slerp(qa.setFromUnitVectors(t4, t1).multiply(q[e]), n) } if (busy > 0) q[h].slerp(this.fist[s], busy) }
      } else if (f.arms === "pot" && s === "L") { this.stiff(u, 2); this.stiff(e, u); this.stiff(h, e) }
      else { // arms hang loosely unless the captured gesture is wanted
        const g = m.gesture, a = dir(p, i, t1).clone(), b = dir(p, i + 1, t1).clone(), c = dir(p, i + 2, t1).clone(); if (g < 1) { t2.set(side * 0.13, -1, 0.02).normalize().applyQuaternion(q[2]); a.lerp(t2, 1 - g).normalize(); t2.set(side * 0.02, -1, 0.24).normalize().applyQuaternion(q[2]); b.lerp(t2, 1 - g).normalize(); t2.set(-side * 0.03, -1, 0.26).normalize().applyQuaternion(q[2]); c.lerp(t2, 1 - g).normalize() }
        // sleeves are wide: keep the arms clear of the body
        if (side * a.x < 0.1) { a.x = side * 0.1; a.normalize() }
        if (n > 0.001) { const one = f.arms === "pot", w = t2.set(side * (one ? 0.0 : 0.022), one ? 0.07 : 0.085, one ? 0.17 : 0.25).applyQuaternion(q[2]).add(at[2]).clone(); p[i * 3] = a.x; p[i * 3 + 1] = a.y; p[i * 3 + 2] = a.z; p[i * 3 + 3] = b.x; p[i * 3 + 4] = b.y; p[i * 3 + 5] = b.z; this.reach(s, w, t3.set(side * 0.8, -1, -0.1).normalize().clone(), n, p); t2.set(one ? 0.35 : 0, 0.93, one ? 0.1 : 0.3).normalize().applyQuaternion(q[2]); c.lerp(t2, n).normalize() } else { this.point(u, 2, a); this.point(e, u, b) }
        this.point(h, e, c)
      }
    }
    if (!sit) for (const o of [0, 3]) { const i = D.thighL + o, th = B.thighL + o; this.point(th, 0, dir(p, i, t1)); this.point(th + 1, th, dir(p, i + 1, t1)); this.point(th + 2, th + 1, dir(p, i + 2, t1)) }
    // standing, the lowest foot is on the ground; walking, the leg that bears the weight says how high the body is
    if (!sit) { let low = 9; for (const s of this.rig.soles) low = Math.min(low, t1.copy(s.p).sub(J[s.bone]).applyQuaternion(q[s.bone]).add(at[s.bone]).y); if (m.walk && m.hips) low += ((at[B.thighL].y + at[B.thighR].y) / 2 - m.hips - low) * m.walk; for (const a of at) a.y -= low }
    if (!sit && m.lift && m.load) this.climb(m, m.lift, m.load)
    q[B.cloth].copy(q[0]); at[B.cloth].copy(at[0]).add(m.cloth)
    if (this.rig.kind === "man_walk") { // the shirt lies on the legs: its front on the foremost thigh, its back on the hindmost
      qa.copy(q[0]).invert(); const L = t1.copy(this.rest[B.thighL]).applyQuaternion(q[B.thighL]).applyQuaternion(qa), l = Math.atan2(L.z, -L.y), R = t1.copy(this.rest[B.thighR]).applyQuaternion(q[B.thighR]).applyQuaternion(qa), r = Math.atan2(R.z, -R.y); [Math.max(l, r * 0.45, 0.02), Math.max(r, l * 0.45, 0.02), Math.min(l, r * 0.45, -0.02), Math.min(r, l * 0.45, -0.02)].forEach((a, i) => { const b = B.hemFL + i; q[b].copy(q[0]).multiply(qb.setFromAxisAngle(X, -a * 1.06)); this.hangFrom(b, 0); at[b].addScaledVector(m.cloth, 0.45) })
    }
    for (let b = 0; b < COUNT; b++) this.skeleton.bones[b].matrixWorld.compose(t1.copy(J[b]).applyQuaternion(q[b]).negate().add(at[b]), q[b], ONE)
  }
  /** stairs and kerbs: puts each foot on its own ground and bends the knee to suit */
  private climb(m: Manner, lift: number[], load: number[]) {
    const { q, at, J } = this, legs = [B.thighL, B.thighR], reach = (th: number): [number, number] => [J[th].distanceTo(J[th + 1]), J[th + 1].distanceTo(J[th + 2])]; let need = 0
    legs.forEach((th, i) => { const [a, b] = reach(th), foot = at[th + 2], flat = Math.hypot(foot.x - at[th].x, foot.z - at[th].z), long = (a + b) * 0.988; need = Math.max(need, load[i] * (at[th].y - foot.y - lift[i] - Math.sqrt(Math.max(0.01, long * long - flat * flat)))) })
    m.drop = (m.drop ?? 0) + (Math.min(0.4, need) - (m.drop ?? 0)) * 0.3; const feet = legs.map((th, i) => at[th + 2].clone().setY(at[th + 2].y + lift[i])), keep = legs.map((th) => q[th + 2].clone()); for (const a of at) a.y -= m.drop
    legs.forEach((th, i) => { if (Math.abs(lift[i]) < 0.004 && m.drop! < 0.004) return; const [a, b] = reach(th), knee = at[th + 1].clone().sub(at[th]), d = feet[i].sub(at[th]), l = Math.min(d.length(), (a + b) * 0.9995); d.normalize(); const c = (a * a + l * l - b * b) / (2 * l), h = Math.sqrt(Math.max(0, a * a - c * c)); knee.add(t3.set(0, 0, 0.2).applyQuaternion(q[0])); knee.addScaledVector(d, -knee.dot(d)).normalize(); const e = d.clone().multiplyScalar(c).addScaledVector(knee, h), shin = d.multiplyScalar(l).sub(e).normalize(); this.point(th, 0, e.normalize()); this.point(th + 1, th, shin); this.hangFrom(th + 2, th + 1); q[th + 2].copy(keep[i]) })
  }
  private fist = { L: new THREE.Quaternion(), R: new THREE.Quaternion() }
  /** The carver's hands. The chisel stands on the wood, and the mallet swings about the right elbow until its head meets the end of
   *  the chisel. Returns where the wrist has to be, and keeps the turn of the hand. up: how far the mallet is raised, 0..1 */
  private grasp(s: "L" | "R", up: number) {
    const { tip, lean, reach, end, head } = WORK, along = new THREE.Vector3(), at = new THREE.Vector3(), from = new THREE.Vector3(s === "L" ? 0.3 : -0.33, 0.7, 0.13)
    if (s === "L") { along.copy(lean); at.copy(tip).addScaledVector(lean, reach) }
    else { const flat = new THREE.Vector3(0.86, 0, 0.5); flat.addScaledVector(lean, -flat.dot(lean)).normalize(); const hit = tip.clone().addScaledVector(lean, reach + end + 0.043), elbow = hit.clone().addScaledVector(flat, -head - 0.2), a = up * 0.62, b = a + up * 0.3; at.copy(elbow).addScaledVector(flat, 0.2 * Math.cos(a)).addScaledVector(lean, 0.2 * Math.sin(a)); along.copy(flat).multiplyScalar(Math.cos(b)).addScaledVector(lean, Math.sin(b)) }
    const g = this.rig.grip![s], z = at.clone().sub(from); z.addScaledVector(along, -z.dot(along)).normalize(); const turn = this.fist[s].setFromRotationMatrix(m4.makeBasis(z.clone().cross(along).negate(), along, z)).multiply(qa.setFromRotationMatrix(g.frame).invert())
    return at.sub(t1.copy(g.at).sub(V(this.rig.f[s].wr)).applyQuaternion(turn))
  }
  /** puts a tool into a closed hand */
  hold(o: THREE.Object3D, s: "L" | "R") { const g = this.rig.grip![s]; o.matrixAutoUpdate = false; o.matrix.copy(this.skeleton.bones[s === "L" ? B.handL : B.handR].matrixWorld).multiply(m4.copy(g.frame).setPosition(g.at)) }
  /** ties something to the back; it is made in the measures of the standing figure */
  carry(o: THREE.Object3D) { o.matrixAutoUpdate = false; o.matrix.copy(this.skeleton.bones[B.chest].matrixWorld) }
  /** where the soles are now, for checking that feet do not slide */
  feet() { return this.rig.soles.map((s) => t1.copy(s.p).applyMatrix4(this.skeleton.bones[s.bone].matrixWorld).toArray()) }
}
