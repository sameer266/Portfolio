// The middle hills between the fields and the snow peaks: terraced slopes, forest on the ridges, footpaths, villages of
// ochre and white farmhouses, a stupa and a hilltop temple. Everything here is seen from 300 m or more, so it is light.
import * as THREE from "three"
import { U, weather, type Assets } from "./materials"

const sm = THREE.MathUtils.smoothstep, MID = -40, /** where the ring begins and ends */ R0 = 285, R1 = 800
/** its own dice, so nothing else in the town moves */
const dice = (seed: number) => { let s = seed; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) } }
const hash = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b }
const fbm = (x: number, z: number) => noise(x, z) * 0.5 + noise(x * 2.1 + 7, z * 2.1) * 0.27 + noise(x * 4.3, z * 4.3 + 3) * 0.15 + noise(x * 8.9 + 1, z * 8.9) * 0.08

/** height of the hills above the fields; 0 inside the ring */
export function hill(x: number, z: number) {
  const r = Math.hypot(x, z - MID); if (r < R0) return 0
  const a = Math.atan2(x, MID - z), crest = 545 + 45 * Math.sin(a * 3 + 1) + 25 * Math.sin(a * 7 + 2), p = sm(r, R0, crest) * (1 - 0.6 * sm(r, crest, crest + 230)), top = 62 + 15 * Math.sin(a * 2 + 2.4) + 11 * Math.sin(a * 5 + 0.4) + 7 * Math.sin(a * 11 + 1)
  // spurs run down from the crest, with side valleys between them
  const n = fbm(x / 95 + 20, z / 95 + 40), spur = 1 - Math.abs(2 * noise(x / 120 + 3, z / 120 + 9) - 1); return p * top * (0.5 + 0.36 * spur + 0.42 * n) + p * (1 - p) * 26 * (n - 0.45)
}
/** 0 = fields, 1 = forest: on the ridges, on steep ground, and in the gullies */
export const wood = (x: number, z: number) => sm(fbm(x / 70 + 5, z / 70 + 60) + 0.0042 * (hill(x, z) - 34), 0.45, 0.56)

export function buildHills(scene: THREE.Scene, A: Assets, tier: number, base: (x: number, z: number) => number) {
  // ---- the ground, a ring of squares that grow with distance
  const NA = tier > 1 ? 420 : 240, NR = tier > 1 ? 54 : 34, g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []
  const high = (x: number, z: number) => Math.max(base(x, z), 0) * (1 - sm(Math.hypot(x, z - MID), 380, 520)) + hill(x, z)
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, r = R0 + (R1 - R0) * Math.pow(j / NR, 1.15), x = Math.sin(a) * r, z = MID - Math.cos(a) * r; pos.push(x, high(x, z) - (j ? 0 : 1.2), z); uv.push(x / 9, z / 9); col.push(wood(x, z), 1, 1) }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, b, d, a, d, c) }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("wood", new THREE.Float32BufferAttribute(col.filter((_, i) => i % 3 === 0), 1)); g.setIndex(idx); g.computeVertexNormals()
  const land = new THREE.Mesh(g, weather(new THREE.MeshLambertMaterial({ map: A.ground.hill[0] }), { macro: 0.3, hills: true })); land.receiveShadow = false; land.matrixAutoUpdate = false; scene.add(land)

  // ---- villages
  const rnd = dice(4241), homes: THREE.Matrix4[] = [], tint: THREE.Color[] = [], up = new THREE.Vector3(0, 1, 0), spots: [number, number][] = []
  for (let t = 0; t < 900 && spots.length < 22; t++) { const a = rnd(0, 6.283), r = rnd(330, 500), x = Math.sin(a) * r, z = MID - Math.cos(a) * r; if (wood(x, z) > 0.35 || spots.some(([p, q]) => Math.hypot(p - x, q - z) < 85)) continue; spots.push([x, z])
    for (let k = 0, n = Math.floor(rnd(9, 20)); k < n; k++) { const q = rnd(0, 6.283), d = Math.pow(rnd(), 0.7) * 38, hx = x + Math.cos(q) * d * 1.5, hz = z + Math.sin(q) * d; if (wood(hx, hz) > 0.6) continue; const s = rnd(0.68, 1.02); homes.push(new THREE.Matrix4().compose(new THREE.Vector3(hx, high(hx, hz) - 0.5, hz), new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(-hx, MID - hz) + rnd(-0.5, 0.5)), new THREE.Vector3(s * rnd(0.9, 1.35), s, s))); const l = rnd(0.85, 1.12); tint.push(new THREE.Color(l, l * rnd(0.93, 1.02), l * rnd(0.86, 1))) } }
  const house = new THREE.InstancedMesh(farmhouse(), lamplit(), homes.length); homes.forEach((m, i) => { house.setMatrixAt(i, m); house.setColorAt(i, tint[i]) }); house.frustumCulled = false; scene.add(house)

  // ---- a white stupa on one ridge, and a temple on another, as at Changu Narayan
  const summit = (a: number) => { let best = -1, o: [number, number, number] = [0, 0, 0]; for (let q = -0.09; q <= 0.09; q += 0.015) for (let r = 400; r < 600; r += 8) { const x = Math.sin(a + q) * r, z = MID - Math.cos(a + q) * r, h = high(x, z); if (h > best) { best = h; o = [x, h, z] } } return o }
  const place = (m: THREE.Mesh, a: number, s: number) => { const [x, y, z] = summit(a); m.position.set(x, y - 1, z); m.rotation.y = Math.atan2(-x, MID - z); m.scale.setScalar(s); scene.add(m); return [x, z] as const }
  const holy = [place(new THREE.Mesh(stupa(), lamplit()), -0.42, 1.5), place(new THREE.Mesh(temple(), lamplit()), 0.3, 1.5)]
  return { high, /** kept clear of trees */ open: (x: number, z: number) => holy.some(([a, b]) => Math.hypot(a - x, b - z) < 26) || spots.some(([a, b]) => Math.hypot((a - x) / 1.4, b - z) < 24) }
}

/** plain coloured shapes; "lit" parts glow after dark */
class Shape {
  p: number[] = []; c: number[] = []; l: number[] = []
  add(g: THREE.BufferGeometry, c: number, lit = 0) { const e = g.index ? g.toNonIndexed() : g, q = new THREE.Color(c); this.p.push(...(e.attributes.position.array as Float32Array)); for (let i = 0; i < e.attributes.position.count; i++) { this.c.push(q.r, q.g, q.b); this.l.push(lit) } return this }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: number, lit = 0) { return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c, lit) }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("lit", new THREE.Float32BufferAttribute(this.l, 1)); g.computeVertexNormals(); return g }
}
function lamplit() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uNight = U.night; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float lit; varying float vLit;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLit = lit;\n#ifdef USE_INSTANCING\nvLit *= step(.45, fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5));\n#endif"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vLit; uniform float uNight;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vec3(1., .46, .13) * vLit * uNight * 2.2;") }; return m
}
/** two floors, ochre below and white above, under a gabled roof with wide eaves */
function farmhouse() {
  const s = new Shape(); s.box(0, -2, 0, 8.4, 4.7, 5.4, 0x8a4a20).box(0, 2.7, 0, 8.4, 2.5, 5.4, 0xc9bfa9); for (const x of [-2.6, 0, 2.6]) { s.box(x, 3.4, 2.72, 0.9, 1.1, 0.1, 0x2a1a12, 1); s.box(x, x ? 0.9 : 0, 2.72, x ? 0.8 : 1.1, x ? 1 : 1.9, 0.1, 0x2a1a12, x > 0 ? 1 : 0) }
  const e = 1.1, y = 4.9, h = 2.5, w = 4.2 + e, d = 2.7 + e, tri = (...v: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g }
  s.add(tri(-w, y, d, w, y, d, w, y + h, 0, -w, y, d, w, y + h, 0, -w, y + h, 0), 0x5a3427).add(tri(w, y, -d, -w, y, -d, -w, y + h, 0, w, y, -d, -w, y + h, 0, w, y + h, 0), 0x5a3427); for (const k of [-1, 1]) s.add(tri(k * 4.2, 5.1, 2.7, k * 4.2, 5.1, -2.7, k * 4.2, 6.9, 0), 0xbfb49d); return s.build()
}
function stupa() {
  const s = new Shape(), l = (pts: number[][], n = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n); s.box(0, -4, 0, 19, 5, 19, 0xcfc7b6).box(0, 1, 0, 15.5, 1, 15.5, 0xe4decf); s.add(l([[6.6, 2], [6.8, 2.8], [6.5, 4.6], [5.2, 6.6], [3, 7.9], [1.5, 8.3]]), 0xf1ede2).box(0, 8.1, 0, 3, 2, 3, 0xb9853a, 0.25); s.add(l([[1.7, 10.1], [1.5, 10.9], [1.2, 12], [0.8, 13.4], [0.3, 14.6], [0, 15.6]], 14), 0xb9853a, 0.25); return s.build()
}
function temple() {
  const s = new Shape(); s.box(0, -4, 0, 17, 5.2, 17, 0x8c4a35).box(0, 1.2, 0, 13, 1, 13, 0x9b5640); let y = 2.2; for (const [w, r, h] of [[7, 11.5, 4.2], [5, 8.2, 2.4], [3, 5.2, 2]]) { s.box(0, y, 0, w, h, w, 0x7e3a28); for (const k of [-1, 1]) s.box(k * w * 0.28, y + 0.8, w / 2 + 0.03, 0.8, h * 0.45, 0.1, 0x1d110b, 1); y += h; s.add(new THREE.CylinderGeometry(w * 0.3, r * 0.72, 2.6, 4, 1).rotateY(Math.PI / 4).translate(0, y + 0.7, 0), 0x643628); y += 1.5 } s.add(new THREE.ConeGeometry(0.6, 3, 8).translate(0, y + 1.8, 0), 0xc9933f, 0.2); return s.build()
}
