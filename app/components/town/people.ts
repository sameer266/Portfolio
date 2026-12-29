// The townspeople: they walk about on errands, step round each other and the visitor, greet, stop to talk, and move on.
import * as THREE from "three"
import type { V3 } from "./kit"
import { U, weather, type Assets } from "./materials"
import { blend, Body, pose, readMotion, Rig, type Clip, type Kind, type Manner, type Pose } from "./rig"
import { FIG } from "./trees"
import { CARVER, tools } from "./craft"

// ---------- where people can walk ----------
/** things in the way. Circles: x, z, radius. Boxes: x0, x1, z0, z1 */
const ROUND = [[FIG.x, FIG.z, 2.05], [4.6, 4.4, 1.55], [-1.6, 3.6, 2.5], [8.6, -4.2, 0.9], [-13.2, -5.1, 1.0], [-0.8, -5.1, 1.0], [-13.5, 5.9, 1.55], [-12.2, 7.2, 0.6], [15.6, -8.6, 0.8], [CARVER.x, CARVER.z + 0.4, 1.3], [13.4, -10.2, 0.9], [12.3, 14.3, 1.0], [2.2, 32.2, 0.6], [2.3, 40, 0.6], [-2.05, 28.5, 0.6], [-3.3, -4.2, 0.4]] as const
const BOXES = [[-10.8, -3.2, -20, -3.2], [-17.1, 3.1, -20, -5.8], [3.6, 18, -20, -10.2], [-13.4, -7.8, -0.4, 3.8], [10.4, 18, 2, 14.2], [10.4, 18, 14, 20], [2.4, 6, 3, 9.2]] as const
const CELL = 0.4, GX = -15.6, GZ = -10.4, NX = 78, NZ = 143
const inside = (x: number, z: number) => (z < 19.2 ? x > -15.2 && x < 15.2 && z > -10.2 : x > -1.5 && x < 1.6 && z < 46.5)
const clear = (x: number, z: number, room = 0.34) => inside(x, z) && !ROUND.some(([a, c, r]) => Math.hypot(x - a, z - c) < r + room) && !BOXES.some(([a, b, c, d]) => x > a - room && x < b + room && z > c - room && z < d + room)
/** shortest way over a grid of the square and the lane, then pulled tight */
class Paths {
  private free = new Uint8Array(NX * NZ)
  constructor(extra: readonly (readonly [number, number, number])[]) { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = GX + i * CELL, z = GZ + j * CELL; this.free[j * NX + i] = clear(x, z) && !extra.some(([a, c, r]) => Math.hypot(x - a, z - c) < r + 0.3) ? 1 : 0 } }
  private cell(x: number, z: number) { const i = Math.round((x - GX) / CELL), j = Math.round((z - GZ) / CELL); let best = -1, d = 1e9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ || !this.free[v * NX + u]) continue; const e = (GX + u * CELL - x) ** 2 + (GZ + v * CELL - z) ** 2; if (e < d) { d = e; best = v * NX + u } } return best }
  private sees(a: number[], b: number[]) { const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.2); for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, i = Math.round((x - GX) / CELL), j = Math.round((z - GZ) / CELL); if (!this.free[j * NX + i]) return false } return true }
  find(x0: number, z0: number, x1: number, z1: number): number[][] {
    const s = this.cell(x0, z0), g = this.cell(x1, z1); if (s < 0 || g < 0) return []; const cost = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), gi = g % NX, gj = Math.floor(g / NX), h = (c: number) => Math.hypot((c % NX) - gi, Math.floor(c / NX) - gj), open: [number, number][] = [[h(s), s]]; cost[s] = 0
    while (open.length) { let m = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[m][0]) m = k; const c = open[m][1]; open[m] = open[open.length - 1]; open.pop(); if (c === g) break; const i = c % NX, j = Math.floor(c / NX); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = i + a, v = j + b, q = v * NX + u; if ((!a && !b) || u < 0 || v < 0 || u >= NX || v >= NZ || !this.free[q] || (a && b && (!this.free[j * NX + u] || !this.free[v * NX + i]))) continue; const w = cost[c] + Math.hypot(a, b); if (w < cost[q] - 1e-4) { cost[q] = w; from[q] = c; open.push([w + h(q), q]) } } }
    if (cost[g] > 1e8) return []; const way: number[][] = []; for (let c = g; c >= 0; c = from[c]) way.push([GX + (c % NX) * CELL, GZ + Math.floor(c / NX) * CELL]); way.reverse()
    const out = [way[0]]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !this.sees(way[i], way[j])) j--; out.push(way[j]); i = j } return out.slice(1)
  }
}
/** places worth walking to, and what to look at from there: x, z, look x, look z */
const ERRANDS = [[-9.2, 5.0, -10.6, 1.7], [-7, -2.9, -7, -16], [-13.9, 9.6, -17, 9.5], [1.9, 4.5, 4.6, 4.4], [8.9, 11.6, 16, 9], [9.2, -8.4, 10.6, -12], [6.9, -3.5, 8.6, -4.2], [-14.4, -2.2, -17, -5], [0, 24.5, 0, 40], [0.4, 44.5, 0, 60], [-4.5, 17.2, -7, -16], [6.8, 17, 10, 20], [0.2, -8.6, -4, -8], [-11.9, 15.8, -14, 20], [9.6, 0.4, 17, 4], [-12.2, -3.3, -13.2, -5.2]] as const

// ---------- shadows of everybody who moves ----------
/** The town's own shadows are drawn once and kept; people get a second, smaller shadow picture that follows the visitor. */
class Shade {
  readonly scene = new THREE.Scene(); private cam: THREE.OrthographicCamera; private rt: THREE.WebGLRenderTarget; private bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  readonly mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
  constructor(size: number, private half: number) {
    this.cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 90); const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.folk.value = d
  }
  draw(r: THREE.WebGLRenderer, x: number, z: number, sun: THREE.Vector3) {
    const c = this.cam, texel = (this.half * 2) / this.rt.width; c.position.set(x, 0, z).addScaledVector(sun, 45); c.up.set(0, 1, 0); c.lookAt(x, 0, z); c.updateMatrixWorld(); t.set(x, 0, z).applyMatrix4(m.copy(c.matrixWorld).setPosition(0, 0, 0).transpose()); c.position.addScaledVector(t2.setFromMatrixColumn(c.matrixWorld, 0), Math.round(t.x / texel) * texel - t.x).addScaledVector(t2.setFromMatrixColumn(c.matrixWorld, 1), Math.round(t.y / texel) * texel - t.y); c.updateMatrixWorld(); U.folkM.value.multiplyMatrices(this.bias, c.projectionMatrix).multiply(c.matrixWorldInverse)
    const old = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c); r.setRenderTarget(old); r.shadowMap.autoUpdate = auto
  }
}
const t = new THREE.Vector3(), t2 = new THREE.Vector3(), m = new THREE.Matrix4()

// ---------- people ----------
type Doing = "stand" | "walk" | "greet" | "talk" | "part"
type Look = { white: V3; dark: number; size: number }
class Person {
  readonly body: Body; readonly group = new THREE.Group(); readonly near: THREE.SkinnedMesh; readonly far: THREE.SkinnedMesh; readonly shade: THREE.SkinnedMesh
  x = 0; z = 0; vx = 0; vz = 0; face = 0; doing: Doing = "stand"; left = 0; way: number[][] = []; look = [0, 0]; friend: Person | null = null; /** speaks first, and uses the first of the two captured parts */ first = false; rest = 0; stuck = 0; greeted = 0; /** the carver's mallet and chisel */ kit: ReturnType<typeof tools> | null = null; private distant = false
  private step: number; private moving = 0; private talk = 0; private time: number; private turn = 0; private nod = 0; private root = new THREE.Vector3(); private swing = new THREE.Vector3(); private push = new THREE.Vector3(); private a = pose(); private b = pose(); private lastX = 0; private lastZ = 0; private lastFace = 0
  private how: Manner = { namaste: 0, yaw: 0, pitch: 0, bow: 0, gesture: 0, cloth: new THREE.Vector3(), breath: 0 }
  constructor(readonly rig: Rig, l: Look, read: (u: number, v: number) => number, x: number, z: number, readonly pace: number, readonly clips: Record<string, Clip>, readonly seed: number, readonly fixed = false) {
    this.body = new Body(rig); const g = rig.dress(l.white, l.dark, read), make = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const q = new THREE.SkinnedMesh(geo, mat); q.bindMode = THREE.DetachedBindMode; q.bind(this.body.skeleton, new THREE.Matrix4()); q.boundingSphere = rig.geo.boundingSphere!.clone(); return q }
    this.near = make(g.near, rig.mat); this.far = make(g.far, rig.mat); this.near.receiveShadow = this.far.receiveShadow = true; this.shade = make(rig.shade, new THREE.MeshBasicMaterial()); this.group.add(this.near, this.far); this.group.scale.setScalar(l.size); this.shade.scale.setScalar(l.size); this.x = this.lastX = x; this.z = this.lastZ = z; this.time = seed * 5.3; this.step = seed * 0.37
  }
  get seated() { return !this.rig.f.legL }
  get woman() { return this.rig.kind !== "man_walk" && this.rig.kind !== "seated_man" }
  private lift = 1; private hands: { open: { p: THREE.BufferAttribute; n: THREE.BufferAttribute }; shut: { p: THREE.BufferAttribute; n: THREE.BufferAttribute }; now: boolean } | null = null
  /** closes the hands round the tools, and opens them again for a greeting */
  private grab(on: boolean) { const g = this.near.geometry, h = (this.hands ??= { open: { p: g.attributes.position as THREE.BufferAttribute, n: g.attributes.normal as THREE.BufferAttribute }, shut: this.rig.close(), now: false }); if (h.now === on) return; h.now = on; const { p, n } = on ? h.shut : h.open; for (const m of [this.near, this.far]) { m.geometry.setAttribute("position", p); m.geometry.setAttribute("normal", n) } }
  /** angle of a point to the left of where the body faces */
  private side(x: number, z: number) { const a = Math.atan2(x - this.x, z - this.z) - this.face; return Math.atan2(Math.sin(a), Math.cos(a)) }
  /** speaking comes and goes; when one speaks the other mostly listens */
  private speaks(T: number) { const f = this.friend, s = f && this.first ? this.seed : f ? f.seed : this.seed, k = 0.5 + 0.5 * Math.sin(T * 0.62 + s * 3) + 0.25 * Math.sin(T * 1.31 + s); return THREE.MathUtils.smoothstep(this.first || !f ? k : 1.1 - k, 0.35, 0.75) }
  /** puts the body where it is, in the pose of the moment */
  show(T: number, dt: number, ground: number, eye: THREE.Vector3) {
    const { clips, a, b, how } = this, gait = this.rig.gait, talk = clips[this.first ? "talkA" : "talkB"], v = Math.hypot(this.vx, this.vz), ease = (k: number) => 1 - Math.exp(-dt * k), size = this.group.scale.x
    this.moving += ((this.seated ? 0 : THREE.MathUtils.smoothstep(v, 0.03, 0.3)) - this.moving) * ease(6); const pace = v / size, stride = gait?.stride(pace) ?? 1
    // feet and ground go at the same speed: the step advances by the distance really covered
    this.step += (v * dt) / (stride * size); this.time += dt
    talk.read(this.time * 0.92, a); if (this.moving > 0.001) { how.hips = gait?.step(b, this.step, pace, 0.85 + 0.3 * ((this.seed * 0.618) % 1)); blend(a, a, b, this.moving) }
    const speaking = this.doing === "talk" || (this.seated && this.friend) ? this.speaks(T) : 0; how.walk = this.moving; this.talk += (speaking - this.talk) * ease(2.2); how.gesture += ((this.moving > 0.5 ? 1 : this.doing === "talk" ? 0.12 + 0.88 * this.talk : this.seated ? this.talk : 0) - how.gesture) * ease(3)
    how.namaste += ((this.greeted > 0 ? 1 : 0) - how.namaste) * ease(4.2); how.breath = Math.sin(T * 1.5 + this.seed)
    // eyes: on the friend, on the visitor if close, else on the road or idly about
    const near = Math.hypot(eye.x - this.x, eye.z - this.z), at = this.friend ? this.side(this.friend.x, this.friend.z) : near < 4.2 && eye.y < 3 ? this.side(eye.x, eye.z) : this.moving > 0.5 ? 0.25 * Math.sin(T * 0.31 + this.seed * 2) : 0.55 * Math.sin(T * 0.23 + this.seed) * THREE.MathUtils.smoothstep(Math.sin(T * 0.37 + this.seed * 3), -0.2, 0.6)
    this.turn += (THREE.MathUtils.clamp(Math.abs(at) > 2 ? 0 : at, -1.05, 1.05) - this.turn) * ease(2.8); how.yaw = this.turn; const f = this.friend, up = f && this.seated !== f.seated ? (this.seated ? 0.35 : -0.35) : 0; this.nod += ((this.doing === "talk" && this.talk < 0.4 ? 0.07 * Math.max(0, Math.sin(T * 4.1 + this.seed)) * Math.max(0, Math.sin(T * 0.7 + this.seed)) : 0) - this.nod) * ease(9); how.pitch = up - this.nod; how.bow = how.namaste * 0.17
    // the carver: a few strokes, then a look at the work; he stops for a greeting
    if (this.kit) { const c = T % 7.5, on = c < 5.2 && how.namaste < 0.05, h = (T * 1.6) % 1, fall = Math.min(1, Math.max(0, (h - 0.68) / 0.16)); this.lift += ((on ? 1 : 0.45) - this.lift) * ease(5); how.craft = on ? THREE.MathUtils.smoothstep(h, 0.06, 0.6) * (1 - fall * fall) * this.lift : this.lift; how.work = 1 - THREE.MathUtils.smoothstep(how.namaste, 0.02, 0.4); how.gesture = 0; how.yaw *= 1 - how.work * (on ? 0.85 : 0.5); how.pitch -= how.work * (on ? 0.42 : 0.3); how.bow += 0.26 * how.work; this.grab(how.work > 0.5) }
    // hems and shawls: a weight on a spring, pulled by every start, stop, turn and gust
    if (dt > 0) { const ax = (this.x - this.lastX) / dt, az = (this.z - this.lastZ) / dt, c = Math.cos(this.face), s = Math.sin(this.face), gust = U.wind.value * (0.5 + 0.5 * Math.sin(T * 1.1 + this.x * 0.3)) * (0.6 + 0.4 * Math.sin(T * 2.7 + this.z)), lx = c * ax - s * az, lz = s * ax + c * az; let spin = this.face - this.lastFace; spin = Math.atan2(Math.sin(spin), Math.cos(spin)) / dt
      const wx = 0.94 * gust, wz = 0.34 * gust, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; t.set(-lx * 0.07 - spin * 0.02 + (c * wx - s * wz) * 0.07, 0, -lz * 0.075 + (s * wx + c * wz) * 0.07); for (let i = 0; i < n; i++) { this.push.addScaledVector(t2.copy(t).sub(this.swing).multiplyScalar(58), h).multiplyScalar(Math.exp(-h * 5.5)); this.swing.addScaledVector(this.push, h) } this.swing.clampLength(0, 0.16); how.cloth.copy(this.swing); how.cloth.y = this.swing.length() * 0.3 }
    this.lastX = this.x; this.lastZ = this.z; this.lastFace = this.face
    this.body.solve(a, how, this.root); if (this.kit) { this.body.hold(this.kit.mallet, "R"); this.body.hold(this.kit.chisel, "L"); this.kit.mallet.visible = this.kit.chisel.visible = how.work! > 0.5 } this.group.position.set(this.x, ground, this.z); this.group.rotation.y = this.face; this.shade.position.copy(this.group.position); this.shade.rotation.y = this.face; this.group.updateMatrixWorld(); this.shade.updateMatrixWorld()
    const d = Math.hypot(near, eye.y - 1); if (d > 21) this.distant = true; else if (d < 19) this.distant = false; this.near.visible = !this.distant; this.far.visible = this.distant
  }
}

export type People = ReturnType<typeof buildPeople>
export function buildPeople(scene: THREE.Scene, A: Assets, tier: number) {
  let s = 911; const rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) } // its own dice, so the rest of the town stays where it was
  const clips = readMotion(A.motion), rigs = new Map<Kind, { rig: Rig; read: (u: number, v: number) => number }>(), shade = new Shade(tier > 1 ? 1536 : 768, 15), all: Person[] = []
  const kind = (k: Kind) => { let o = rigs.get(k); if (o) return o; const part = A.models[k][0], q = part.mat as THREE.MeshStandardMaterial; q.transparent = false; q.alphaTest = 0.42; q.side = THREE.DoubleSide; if (q.map) q.map.anisotropy = 8; weather(q, { macro: 0.1, body: true })
    // reads how bright the painted cloth is at a point, to know which parts can be dyed
    const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(q.map!.image as CanvasImageSource, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data, read = (u: number, v: number) => { const i = (Math.min(N - 1, Math.max(0, Math.floor(v * N))) * N + Math.min(N - 1, Math.max(0, Math.floor(u * N)))) * 4; return (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255 }
    o = { rig: new Rig(k, part), read }; rigs.set(k, o); return o }
  const CLOTH: V3[] = [[1, 1, 1], [0.86, 0.8, 0.66], [0.72, 0.8, 0.9], [0.95, 0.84, 0.72], [0.7, 0.72, 0.66], [0.98, 0.9, 0.78]]
  const add = (k: Kind, x: number, z: number, face: number, y = 0, fixed = false) => { const { rig, read } = kind(k), i = all.length, p = new Person(rig, { white: k === "man_walk" || k === "seated_man" ? CLOTH[(i * 5) % 6] : [1, 1, 1].map(() => rnd(0.9, 1.04)) as V3, dark: rnd(0.75, 1.5), size: rnd(0.955, 1.045) }, read, x, z, k === "man_walk" ? rnd(0.88, 1.12) : k === "woman" ? rnd(0.66, 0.8) : rnd(0.58, 0.68), clips, i + 1, fixed); p.face = face; heights.set(p, y); all.push(p); scene.add(p.group); shade.scene.add(p.shade); p.shade.material = shade.mat; return p }, heights = new Map<Person, number>(), pair = (a: Person, b: Person, secs: number) => { a.friend = b; b.friend = a; a.first = true; b.first = false; a.doing = b.doing = "talk"; a.left = b.left = secs }
  // those who sit, talking to whoever sits next to them
  const e1 = add("seated_man", -14.2, -6.68, 0.25, 1.12, true), e2 = add("seated_woman", -15.15, -6.68, -0.1, 1.12, true); pair(e1, e2, 1e9)
  { const s0 = s, c = add("seated_man", CARVER.x, CARVER.z, CARVER.face, 0, true); s = s0; c.kit = tools(); c.group.add(c.kit.mallet, c.kit.chisel) }
  add("seated_man", 13.4, -10.2, -0.3, 0, true); add("seated_woman", 12.3, 14.3, -1.2, 0, true)
  const yard = add("seated_woman", -35.7, 8.6, 1.3, 0, true)
  // the courtyard: a neighbour has come in for a word
  const guest = add("woman", -34.35, 8.95, -1.8, 0, true); pair(guest, yard, 1e9)
  // the square: two pairs already deep in talk, others on their way
  pair(add("man_walk", -13.0, 13.3, 1.35), add("woman", -11.85, 13.55, -1.75), 46); pair(add("man_walk", 1.2, -3.4, 1.2), add("woman", 2.25, -3.0, -1.9), 34)
  const start: [Kind, number, number][] = [["woman_pot", 0.3, 22.2], ["man_walk", 0.6, 37], ["woman_pot", 9.4, -1.6], ["man_walk", 7.4, 16.6], ["woman", -5.2, 16.8], ["man_walk", 7.6, -7.4], ["man_walk", -4.4, 8.4], ["woman", 8.4, 0.4], ["man_walk", -0.6, 45], ["woman", -14, 1.6]]
  for (const [k, x, z] of start.slice(0, tier > 1 ? 10 : 5)) add(k, x, z, rnd(-3, 3))
  const paths = new Paths(all.filter((p) => p.seated && p.x > -20).map((p) => [p.x, p.z, 0.55] as const)), movers = all.filter((p) => !p.fixed)
  // soft dark under the feet where they meet the paving
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: "varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; void main(){ float d = max(0., 1. - length(v)); gl_FragColor = vec4(0., 0., 0., d * d * (3. - 2. * d) * .5); }" }), all.length); blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs)

  const errand = (p: Person) => { for (let i = 0; i < 6; i++) { const e = ERRANDS[Math.floor(rnd(0, ERRANDS.length - 0.001))]; if (Math.hypot(e[0] - p.x, e[1] - p.z) < 5 || movers.some((q) => q !== p && Math.hypot((q.way.at(-1)?.[0] ?? q.x) - e[0], (q.way.at(-1)?.[1] ?? q.z) - e[1]) < 1.6)) continue; const w = paths.find(p.x, p.z, e[0], e[1]); if (!w.length) continue; p.way = w; p.look = [e[2], e[3]]; p.doing = "walk"; p.stuck = 0; return } p.left = rnd(1, 3) }
  const turnTo = (p: Person, a: number, dt: number, speed = 3.2) => { let d = a - p.face; d = Math.atan2(Math.sin(d), Math.cos(d)); p.face += Math.sign(d) * Math.min(Math.abs(d), speed * dt * Math.min(1, 0.25 + Math.abs(d))); return Math.abs(d) }
  const met = new Map<string, number>(), key = (a: Person, b: Person) => (a.seed < b.seed ? `${a.seed},${b.seed}` : `${b.seed},${a.seed}`)
  const part = (p: Person) => { p.friend = null; p.doing = "stand"; p.left = rnd(0.2, 1); p.rest = rnd(16, 34) }

  /** one small step of everybody's day */
  const live = (T: number, dt: number, eye: THREE.Vector3) => {
    const low = eye.y < 3
    for (const p of all) {
      p.left -= dt; p.rest -= dt; p.greeted -= dt; let gx = 0, gz = 0; const f = p.friend
      // a greeting for the visitor, once in a while
      if (low && p.greeted < -50 && p.doing !== "walk" && p.doing !== "greet" && Math.hypot(eye.x - p.x, eye.z - p.z) < 3.4 && !(p.doing === "talk" && p.seed % 3)) p.greeted = 1.9
      if (p.fixed) continue
      if (p.doing === "walk") {
        const w = p.way[0]; if (!w) { p.doing = "stand"; p.left = rnd(3, 9) }
        else { const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), last = p.way.length === 1, v = p.pace * (last ? Math.min(1, 0.25 + d / 0.9) : 1); if (d < (last ? 0.22 : 0.45)) p.way.shift(); gx = (dx / (d || 1)) * v; gz = (dz / (d || 1)) * v }
        // friends who cross each other's path stop for a word
        if (p.rest < 0) for (const q of movers) { if (q === p || q.friend || q.rest > 0 || q.doing === "greet" || Math.hypot(q.x - p.x, q.z - p.z) > 2.5 || (met.get(key(p, q)) ?? -99) > T - 60 || p.z > 19.5) continue; met.set(key(p, q), T); p.friend = q; q.friend = p; p.first = true; q.first = false; p.doing = q.doing = "greet"; p.left = q.left = 3.2; break }
      } else if (p.doing === "stand") { turnTo(p, Math.atan2(p.look[0] - p.x, p.look[1] - p.z), dt, 2); if (p.left < 0) errand(p) }
      else if (f) {
        const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz), want = 1.12, facing = turnTo(p, Math.atan2(dx, dz), dt); if (Math.abs(d - want) > 0.12) { const v = THREE.MathUtils.clamp((d - want) * 1.4, -0.35, 0.8); gx = (dx / d) * v; gz = (dz / d) * v }
        if (p.doing === "greet") { if (p.greeted < -1 && facing < 0.5 && d < 1.7) p.greeted = 1.5; if (p.left < 0) { p.doing = "talk"; p.left = p.first ? rnd(12, 26) : 99 } }
        else if (p.doing === "talk" && p.first && p.left < 0) { p.doing = f.doing = "part"; p.left = f.left = 1.3; if (p.seed % 2) p.greeted = f.greeted = 1 } else if (p.doing === "part" && p.left < 0) { part(p); if (f.friend === p) part(f) }
      }
      // room for each other, for the visitor and for things that stand about
      if (p.doing === "walk" || f) { let ax = 0, az = 0; const step = (x: number, z: number, r: number, k: number) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.01; if (d > r) return; const q = ((r - d) / r) ** 1.3 * k, ahead = -(dx * p.vx + dz * p.vz) / d; ax += (dx / d) * q; az += (dz / d) * q; if (ahead > 0.05) { const h = Math.hypot(p.vx, p.vz) || 1; ax += (p.vz / h) * q * 0.9; az += (-p.vx / h) * q * 0.9 } /* both keep to their left, as traffic does in Nepal */ }
        for (const q of all) if (q !== p && q !== f) step(q.x, q.z, 1.25, 1.7); if (low && p.doing === "walk") step(eye.x, eye.z, 2.1, 2.2); if (p.doing === "walk") { gx += ax; gz += az } else { gx += ax * 0.3; gz += az * 0.3 } }
      const top = p.pace * 1.15, g = Math.hypot(gx, gz); if (g > top) { gx *= top / g; gz *= top / g } const k = 1 - Math.exp(-dt * 4.5); p.vx += (gx - p.vx) * k; p.vz += (gz - p.vz) * k; if (g < 0.01 && Math.hypot(p.vx, p.vz) < 0.02) p.vx = p.vz = 0
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; if (clear(nx, nz, 0.12) || !clear(p.x, p.z, 0.12)) { p.x = nx; p.z = nz } else if (clear(nx, p.z, 0.12)) { p.x = nx; p.vz *= 0.5 } else if (clear(p.x, nz, 0.12)) { p.z = nz; p.vx *= 0.5 } else p.vx = p.vz = 0
      if (p.doing === "walk") { const v = Math.hypot(p.vx, p.vz); if (v > 0.12) turnTo(p, Math.atan2(p.vx, p.vz), dt, 3.6); p.stuck = v < p.pace * 0.3 ? p.stuck + dt : 0; if (p.stuck > 2.5) { p.way = []; p.stuck = 0; errand(p) } }
    }
    // nobody ends up inside anybody else
    for (let i = 0; i < movers.length; i++) for (const q of all) { const p = movers[i]; if (p === q || (!q.fixed && q.seed < p.seed)) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01, o = 0.52 - d; if (o > 0) { const k = q.fixed ? 1 : 0.5; p.x -= (dx / d) * o * k; p.z -= (dz / d) * o * k; if (!q.fixed) { q.x += (dx / d) * o * k; q.z += (dz / d) * o * k } } }
  }
  const paving = (p: Person) => 0.035 * Math.sin(p.x * 0.7 + 1) * Math.cos(p.z * 0.6) + 0.004, place = new THREE.Vector3(), flat = new THREE.Quaternion(), wide = new THREE.Vector3()
  for (const p of movers) if (p.doing === "stand") { p.left = rnd(0, 4); p.look = [0, 0] }
  let clock = 0
  return {
    all,
    /** dt 0 keeps everybody still, for visitors who asked for less motion */
    tick(dt: number, eye: THREE.Vector3) { clock += dt; if (dt > 0) live(clock, dt, eye); all.forEach((p, i) => { const h = heights.get(p)!, y = h || paving(p); p.show(clock, dt, y, eye); blobs.setMatrixAt(i, m.compose(place.set(p.x, y + 0.022, p.z), flat, wide.setScalar(p.seated ? 1.35 : 0.95))) }); blobs.instanceMatrix.needsUpdate = true },
    /** draws their shadows round the place the visitor looks at */
    shadows(r: THREE.WebGLRenderer, cam: THREE.Camera, sun: THREE.Vector3) { cam.getWorldDirection(t); const k = Math.min(1, 10 / Math.max(0.1, Math.hypot(t.x, t.z) * 10)), x = THREE.MathUtils.clamp(cam.position.x + t.x * 9 * k, -36, 14), z = THREE.MathUtils.clamp(cam.position.z + t.z * 9 * k, -9, 42); shade.draw(r, x, z, sun) },
    dispose() { U.folk.value?.dispose() },
  }
}
