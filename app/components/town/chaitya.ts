// The chaitya of the courtyard: a stone votive stupa about six metres tall, built the way the old ones in the valley are.
// Stepped plinth, four Buddhas facing the four directions, lotus, dome, harmika, thirteen rings and a gilt finial.
import * as THREE from "three"
import { Batch, Stamp, rnd, type Mat } from "./kit"
import type { Assets } from "./materials"
import { COURT } from "./places"

/** a turned stone, darker in the grooves where rain and dust collect */
function turned(b: Batch, mat: Mat, pts: [number, number][], y = 0, seg = 56, x = 0, z = 0) { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), n = pts.length, c = new Float32Array(g.attributes.position.count * 3), sh = pts.map(([r, h]) => 1 - Math.min(0.5, Math.max(0, ...pts.map(([q, k]) => (Math.abs(k - h) < 0.13 ? q - r : 0))) * 4.5)); for (let i = 0; i < c.length; i++) c[i] = sh[Math.floor(i / 3) % n]; g.setAttribute("color", new THREE.BufferAttribute(c, 3)); b.geo(mat, g, x, y, z) }
/** a ring of lotus petals: each one swells, folds down its middle and curls at the tip */
function petals(b: Batch, r: number, y: number, n: number, h: number, out: number, o: { down?: boolean; fat?: number } = {}) {
  const w = ((2 * Math.PI * r) / n) * 1.04, p: number[] = [], sh: number[] = [], ix: number[] = [], nu = 8, nv = 8
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = (i / nu) * 2 - 1, v = j / nv, dk = (0.5 + 0.5 * Math.min(1, v * 1.8)) * (1 - 0.35 * u * u * (1 - v)); sh.push(dk, dk, dk); const wide = Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * (1 - v) * 0.62)), 0.6) * (v > 0.55 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.55) / 0.45, 2.2))) : 1), belly = Math.sin(Math.PI * Math.min(1, v * 1.05)) * 0.35; p.push((u * w * wide) / 2, v * h * (o.down ? -1 : 1), (o.fat ?? 0.05) * (1 - u * u) * (1 - v * 0.45) + out * (v * v * 0.9 + belly) - 0.012 * (1 - Math.abs(u)) * (Math.abs(u) < 0.15 ? 1 : 0)) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; if (o.down) ix.push(a, c, a + 1, a + 1, c, c + 1); else ix.push(a, a + 1, c, a + 1, c + 1, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(sh, 3)); g.setIndex(ix); g.computeVertexNormals()
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; b.geo("granite", g, Math.sin(a) * r, y, Math.cos(a) * r, a, [1, rnd(0.97, 1.03), 1]) }
}
/** square course with a moulded edge: list of [half width, height] from the bottom up */
function course(b: Batch, y: number, list: [number, number][], mat: Mat = "granite") { for (const [h, t] of list) { b.box(mat, -h, h, y, y + t, -h, h, "", [0.78, 1]); y += t } return y }
/** everything above the niches; also used small, for the four at the corners */
function dome(b: Batch, y: number, small = false) {
  const seg = small ? 28 : 64; petals(b, 0.98, y + 0.02, small ? 16 : 28, 0.3, 0.1); turned(b, "granite", [[0.6, 0.0], [1.0, 0.004], [1.04, 0.1], [0.98, 0.2]], y, seg); if (!small) { petals(b, 0.93, y + 0.2, 28, 0.2, 0.05); for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2; b.geo("granite", bead, Math.sin(a) * 0.965, y + 0.43, Math.cos(a) * 0.965, 0, 0.034) } }
  // the dome: full at the shoulder, a raised band round it
  const d: [number, number][] = [[0.97, 0.18], [0.955, 0.38], [0.945, 0.46], [0.975, 0.48], [0.975, 0.53], [0.945, 0.55]]; for (let i = 0; i <= 22; i++) { const t = i / 22, a = t * Math.PI * 0.5; d.push([0.945 * Math.pow(Math.cos(a), 0.86) + 0.0 + (1 - Math.cos(a)) * 0.2, 0.58 + Math.pow(Math.sin(a), 1.12) * 0.86]) } turned(b, "granite", d, y, seg); y += 1.4
  // harmika: a small square storey under a stepped eave
  y = course(b, y, [[0.36, 0.05], [0.32, 0.05], [0.27, 0.26], [0.31, 0.04], [0.36, 0.05], [0.42, 0.05], [0.37, 0.035]])
  if (!small) for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.box("granite", -0.19, 0.19, y - 0.45, y - 0.25, 0.27, 0.283, "z", [0.5, 0.6]); for (const s of [-1, 1]) { b.box("granite", s * 0.235 - 0.025, s * 0.235 + 0.025, y - 0.485, y - 0.225, 0.26, 0.3, "z"); b.geo("granite", bead, s * 0.36, y - 0.02, 0.36, 0, [0.05, 0.09, 0.05]) } b.pop() }
  // thirteen steps to the summit
  const r: [number, number][] = []; for (let i = 0; i < 13; i++) { const w = 0.3 * Math.pow(1 - i / 15.5, 0.92), h = i * 0.083; r.push([w * 0.82, h], [w, h + 0.018], [w * 1.02, h + 0.04], [w, h + 0.062], [w * 0.8, h + 0.078]) } turned(b, small ? "granite" : "gold", r, y, small ? 18 : 36); y += 1.08
  petals(b, 0.06, y - 0.01, 10, 0.07, 0.05, { fat: 0.015 }); turned(b, small ? "granite" : "gold", [[0.05, 0], [0.2, 0.05], [0.215, 0.07], [0.19, 0.085], [0.06, 0.1], [0.11, 0.17], [0.13, 0.25], [0.1, 0.33], [0.035, 0.4], [0.055, 0.44], [0.022, 0.5], [0.004, 0.68]], y, small ? 14 : 28); return y + 0.68
}
const bead = new THREE.SphereGeometry(1, 10, 8)

/** in the numbers of the courtyard, see COURT in places.ts */
export const CHAITYA = { x: -31, z: 12.6, half: 2.3, top: 7.05 }
export function buildChaitya(A: Assets, scene: THREE.Object3D) {
  const b = new Batch(), M = A.mats as Record<Mat, THREE.Material>, at0 = COURT.p([CHAITYA.x, 0, CHAITYA.z]); b.push(...at0, COURT.ry + 0.02)
  // steps of brick and stone, worn by people walking round
  b.box("stone", -2.3, 2.3, -0.1, 0.2, -2.3, 2.3, "y", [0.72, 1]); b.box("dachi", -2.0, 2.0, 0.2, 0.44, -2.0, 2.0, "yY", [0.7, 0.95]); b.box("stone", -2.08, 2.08, 0.44, 0.56, -2.08, 2.08, "y")
  // plinth: mouldings, a frieze of lotus and a cornice
  let y = course(b, 0.56, [[1.72, 0.12], [1.66, 0.05], [1.6, 0.05], [1.5, 0.34], [1.56, 0.05], [1.62, 0.05], [1.7, 0.07], [1.66, 0.04]])
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2)
    for (let i = -4; i <= 4; i++) { b.push(i * 0.325, 0.95, 1.5); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.geo("granite", bead, Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0, 0, [0.036, 0.036, 0.02], 0, 0) } b.geo("granite", bead, 0, 0, 0.006, 0, [0.036, 0.036, 0.026]); b.pop(); if (i < 4) b.box("granite", i * 0.325 + 0.145, i * 0.325 + 0.18, 0.79, 1.11, 1.49, 1.525, "z") }
    b.pop() }
  const deck = y; petals(b, 1.12, deck + 0.16, 32, 0.15, 0.16, { down: true }); turned(b, "granite", [[1.3, 0], [1.3, 0.03], [1.1, 0.12], [1.16, 0.2], [1.05, 0.24]], deck, 56); y = deck + 0.2
  // the square body with its four niches
  const body = y; y = course(b, y, [[0.88, 0.07], [0.83, 0.05], [0.74, 1.3], [0.8, 0.05], [0.86, 0.05], [0.93, 0.06], [1.02, 0.07], [0.96, 0.05], [0.82, 0.08], [0.88, 0.05]])
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); for (const s of [-1, 1]) { b.box("granite", s * 0.66 - 0.09, s * 0.66 + 0.09, body + 0.12, body + 1.42, 0.6, 0.79, "z", [0.85, 1]); for (const h of [0.2, 0.7, 1.2]) b.geo("granite", bead, s * 0.66, body + 0.12 + h, 0.79, 0, [0.055, 0.075, 0.03]) } b.box("granite", -0.56, 0.56, body, body + 0.16, 0.7, 1.02, "z"); b.box("granite", -0.5, 0.5, body - 0.12, body, 0.7, 0.96, "z"); b.pop() }
  const top = dome(b, y); // four small ones on the corners of the plinth
  for (const q of [0, 1, 2, 3]) { b.push(0, deck, 0, (q * Math.PI) / 2); b.push(1.36, 0, 1.36, 0, 0.23); let k = course(b, 0, [[0.95, 0.2], [0.8, 0.5], [0.95, 0.12], [1.05, 0.12]]); k = dome(b, k, true); b.pop(); b.pop() }
  // rice, vermilion and flowers left at each Buddha's feet
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.tint = [1, 0.35, 0.2]; for (let i = 0; i < 26; i++) b.geo("cloth", bead, rnd(-0.3, 0.3), body + 0.165, rnd(0.86, 1.0), 0, [0.014, 0.006, 0.014]); b.tint = [1, 1, 1]; b.pop() }
  const at = new Batch(); at.m.copy(b.m); b.pop(); const meshes: THREE.Object3D[] = [...b.build(M, scene)]
  ;["buddha_e", "buddha_n", "buddha_w", "buddha_s"].forEach((n, i) => { const s = new Stamp(A.models[n]); at.push(0, 0, 0, Math.PI / 2 + (i * Math.PI) / 2); s.at(at, 0, body + 0.15, 0.9, 0, [0.98, 0.86, 1]); at.pop(); meshes.push(...s.build(scene)) }); return { meshes, top, deck, body }
}
