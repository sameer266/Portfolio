// The carver's yard in front of the project boards: a lattice window of fresh sal wood half done, chisels laid out on a
// cloth, beams waiting their turn, and shavings all over the ground. The carver himself is one of the townspeople.
import * as THREE from "three"
import { tiki, type Batch } from "./kit"
import { WORK } from "./rig"
import { SHOP } from "./places"

/** where the carver sits, and which way he faces; read by people.ts */
const SEAT = [11.4, 5.7] as const, [cx, cz] = SHOP.at(...SEAT)
export const CARVER = { x: cx, z: cz, face: 0.05 + SHOP.ry }

/** b stands in front of the workshop, facing the square: x runs along the wall, z out into the square */
export function buildCraft(scene: THREE.Object3D, b: Batch) {
  const t0 = b.tint, fresh = [1.75, 1.45, 1.1] as const, tone = (k = 1) => { b.tint = [fresh[0] * k, fresh[1] * k, fresh[2] * k] }
  // the window he works on, lying on two blocks, low enough that no board is hidden
  b.push(-1.25, 0, 5.45, -0.42); tone(2.3); for (const z of [0.12, -0.72]) b.box("planks", -0.75, 0.75, 0, z > 0 ? 0.3 : 0.42, z - 0.05, z + 0.05); b.push(0, 0.4, 0.12, 0, 0.84, -1.36); tone(1.25); tiki(b, 0.78, 0.8); b.pop(); b.pop()
  // cloth with tools in a row
  b.push(0.75, 0.05, 5.0, 0.16); b.tint = [0.52, 0.5, 0.46]; b.box("white", -0.6, 0.6, 0, 0.008, -0.26, 0.26); const rod = new THREE.CylinderGeometry(1, 0.8, 1, 8).rotateX(Math.PI / 2)
  for (let i = 0; i < 7; i++) { const x = -0.48 + i * 0.13, l = 0.12 + (i % 3) * 0.02; tone(2.2 + (i % 3) * 0.3); b.geo("planks", rod, x, 0.028, 0.1, 0.04 * (i % 2), [0.017, 0.017, l]); b.tint = [0.75, 0.78, 0.82]; b.box("granite", x - 0.006 - (i % 3) * 0.003, x + 0.006 + (i % 3) * 0.003, 0.018, 0.026, -0.18 + (i % 2) * 0.03, 0.05) }
  tone(2.4); b.geo("planks", new THREE.CylinderGeometry(0.052, 0.045, 0.15, 12), 0.47, 0.06, -0.08, 0, 1, Math.PI / 2, 0.4); b.geo("planks", rod, 0.47, 0.05, 0.1, 0.1, [0.016, 0.016, 0.26]); b.pop()
  // beams stacked to dry, and a carved piece that is finished
  b.push(3.3, 0, 3.55, 0.05); const beam = (x: number, y: number, w: number, k: number) => { tone(k * 2.2); b.box("planks", -1.25 + x, 1.25 + x, y, y + 0.15, w, w + 0.19, "", [0.8, 1]) }; b.tint = t0; for (const x of [-0.8, 0.8]) b.box("planks", x - 0.06, x + 0.06, 0, 0.12, -0.3, 0.42); beam(0, 0.12, -0.28, 0.62); beam(0.06, 0.12, -0.07, 0.78); beam(-0.05, 0.12, 0.15, 0.55); beam(0.1, 0.27, -0.17, 0.85); beam(-0.02, 0.27, 0.05, 0.7); tone(0.9); b.frieze("vine", -0.95, 0.75, 0.42, 0.58, -0.08, 0.08, true); b.pop(); b.tint = t0

  // shavings: thin curls, thick round the work and scattered beyond
  let s = 77; const rnd = (a = 0, c = 1) => { s = (s * 16807) % 2147483647; return a + (c - a) * ((s & 0xffffff) / 0xffffff) }
  const curl = new THREE.PlaneGeometry(0.02, 1, 1, 9), p = curl.attributes.position; for (let i = 0; i < p.count; i++) { const a = (p.getY(i) + 0.5) * 5.2, r = 0.011 + 0.0022 * a; p.setXYZ(i, p.getX(i) + 0.0035 * a, r * Math.sin(a) + 0.014, r * Math.cos(a)) } curl.computeVertexNormals()
  const N = 900, m = new THREE.InstancedMesh(curl, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), N), q = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < N; i++) { const a = rnd(0, 6.283), d = Math.pow(rnd(), 1.7) * 1.9, k = rnd(0.45, 1.05), l = rnd(0.55, 1); q.position.set(...SHOP.p([SEAT[0] - 0.05 + Math.cos(a) * d * 0.8, 0.045, SEAT[1] + 0.75 + Math.sin(a) * d])); q.rotation.set(rnd(-0.4, 0.4), rnd(0, 6.283), rnd(-0.4, 0.4)); q.scale.set(k, k, k * rnd(0.8, 1.5)); q.updateMatrix(); m.setMatrixAt(i, q.matrix); m.setColorAt(i, c.setRGB(0.4 * l, 0.235 * l, 0.115 * l)) } m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m)
}

/** what he holds: a mallet in the right hand, a chisel in the left */
export function tools() {
  const pale = new THREE.MeshLambertMaterial({ color: 0xa87a4a }), steel = new THREE.MeshLambertMaterial({ color: 0x8d949b }), g = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; return m }
  // both are held at the origin, with the handle along y; the lengths follow WORK in rig.ts
  const mallet = new THREE.Group(), chisel = new THREE.Group(), { reach, end, head } = WORK; mallet.add(g(new THREE.CylinderGeometry(0.0125, 0.0145, head + 0.08, 10), pale, (head - 0.08) / 2), g(new THREE.CylinderGeometry(0.043, 0.043, 0.115, 16), pale, head)); chisel.add(g(new THREE.CylinderGeometry(0.0155, 0.0115, end + 0.05, 10), pale, (end - 0.05) / 2), g(new THREE.CylinderGeometry(0.0165, 0.0165, 0.008, 10), steel, end - 0.004), g(new THREE.BoxGeometry(0.016, reach - 0.05, 0.005), steel, -(reach + 0.05) / 2)); return { mallet, chisel }
}
