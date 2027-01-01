// The townspeople: they walk about on errands, step round each other and the visitor, greet, stop to talk, and move on.
import * as THREE from "three"
import type { V3 } from "./kit"
import { U, weather, type Assets } from "./materials"
import { blend, Body, pose, readMotion, Rig, type Clip, type Kind, type Manner, type Pose } from "./rig"
import { CARVER, tools } from "./craft"
import { clear as open, COURT, DABALI, GOODS, inDurbar, POTS, SOLIDS, type Solid } from "./places"

// ---------- where people can walk ----------
/** everything in places.ts, and what else stands about here: the carver, pigeons being fed, baskets */
const WAYS: Solid[] = [...SOLIDS, { x: CARVER.x, z: CARVER.z - 0.4, r: 1.3 }, { x: -15.5, z: 16.2, r: 2.5 }, { x: -139, z: -51.5, r: 1.8 }]
/** the two places where people walk about: Taumadhi Square and Durbar Square. x0, x1, z0, z1 */
const AREAS = [[-33, 6, -4, 34], [-168, -98, -72, -39], /* only for those who have something to tell: the lane between the squares */ [-122, -33, -24, 3]] as const, areaAt = (x: number) => (inDurbar(x) ? 1 : 0)
const inside = (x: number, z: number, area = areaAt(x)) => { const a = AREAS[area]; return x > a[0] && x < a[1] && z > a[2] && z < a[3] }
const clear = (x: number, z: number, room = 0.34, area?: number) => inside(x, z, area) && open(x, z, room, WAYS)
const CELL = 0.4
/** shortest way over a grid of one of the squares, then pulled tight */
class Paths {
  private free: Uint8Array; private NX: number; private NZ: number; private GX: number; private GZ: number
  constructor(area: (typeof AREAS)[number], extra: readonly (readonly [number, number, number])[]) { const [x0, x1, z0, z1] = area; this.GX = x0; this.GZ = z0; this.NX = Math.ceil((x1 - x0) / CELL); this.NZ = Math.ceil((z1 - z0) / CELL); const { NX, NZ, GX, GZ } = this, near = WAYS.filter((q) => { const m = "r" in q ? q.r : q.w + q.d; return q.x > x0 - m && q.x < x1 + m && q.z > z0 - m && q.z < z1 + m }); this.free = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = GX + i * CELL, z = GZ + j * CELL; this.free[j * NX + i] = open(x, z, 0.34, near) && !extra.some(([a, c, r]) => Math.hypot(x - a, z - c) < r + 0.3) ? 1 : 0 } }
  private cell(x: number, z: number) { const { NX, NZ, GX, GZ } = this, i = Math.round((x - GX) / CELL), j = Math.round((z - GZ) / CELL); let best = -1, d = 1e9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= NX || v >= NZ || !this.free[v * NX + u]) continue; const e = (GX + u * CELL - x) ** 2 + (GZ + v * CELL - z) ** 2; if (e < d) { d = e; best = v * NX + u } } return best }
  private sees(a: number[], b: number[]) { const { NX, GX, GZ } = this, n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.2); for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, i = Math.round((x - GX) / CELL), j = Math.round((z - GZ) / CELL); if (!this.free[j * NX + i]) return false } return true }
  find(x0: number, z0: number, x1: number, z1: number): number[][] {
    const { NX, NZ, GX, GZ } = this, s = this.cell(x0, z0), g = this.cell(x1, z1); if (s < 0 || g < 0) return []; const cost = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), gi = g % NX, gj = Math.floor(g / NX), h = (c: number) => Math.hypot((c % NX) - gi, Math.floor(c / NX) - gj)
    // the open ends, cheapest first (a heap)
    const heap: [number, number][] = [], put = (e: [number, number]) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p } heap[i] = e }, take = () => { const top = heap[0], e = heap.pop()!; if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= e[0]) break; heap[i] = heap[k]; i = k } heap[i] = e } return top[1] }; put([h(s), s]); cost[s] = 0
    while (heap.length) { const c = take(); if (c === g) break; const i = c % NX, j = Math.floor(c / NX); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = i + a, v = j + b, q = v * NX + u; if ((!a && !b) || u < 0 || v < 0 || u >= NX || v >= NZ || !this.free[q] || (a && b && (!this.free[j * NX + u] || !this.free[v * NX + i]))) continue; const w = cost[c] + Math.hypot(a, b); if (w < cost[q] - 1e-4) { cost[q] = w; from[q] = c; put([w + h(q), q]) } } }
    if (cost[g] > 1e8) return []; const way: number[][] = []; for (let c = g; c >= 0; c = from[c]) way.push([GX + (c % NX) * CELL, GZ + Math.floor(c / NX) * CELL]); way.reverse()
    const out = [way[0]]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !this.sees(way[i], way[j])) j--; out.push(way[j]); i = j } return out.slice(1)
  }
}
/** places worth walking to, and what to look at from there: x, z, look x, look z */
const ERRANDS: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[-9.2, 5.0, -10.6, 1.7], [-7, -2.9, -7, -16], [-26.4, 6, -34, 6.4], [-2.6, 7.6, -0.4, 7], [4.2, 12.6, 9, 13.6], [2, -2, -4, -8], [-30.4, 1.2, -34, 3], [-19, 21.6, -10, 26], [-12, 21.4, -8, 27], [-26.6, 13, -30, 16], [-19.5, 1, -13, 5], [4, 20, 9, 18], [-23, -2.4, -14, -10], [-4, 15, -7, -16], [-29, 26, -24, 30], [2.6, 32.6, 0, 40]],
  [[-131, -62.6, -129, -67], [-125.8, -64.6, -129, -67], [-131, -57.4, -128.7, -55.3], [-120.4, -57.8, -120.1, -55], [-116.6, -67, -114, -73], [-107, -68.8, -108, -74], [-105.4, -61, -112, -60.5], [-124.6, -47, -118.7, -47.6], [-146, -58, -150, -64], [-152, -47, -140, -56], [-160, -54.5, -153, -64], [-141, -56.8, -143, -64], [-134, -45.8, -129, -55], [-127, -41, -120, -36], [-106, -52, -112, -48], [-149, -42.6, -150, -38], [-101, -64.4, -95.3, -67.2]],
]

/** The people with a story: name in FOLK (content.ts), figure, where they stand, which area they keep to, the shade of their dark cloth.
 *  They stay in one area, so that they can always find a way. */
const CAST: readonly (readonly [string, Kind, number, number, number, V3])[] = [
  ["guide", "man_walk", -151.5, -51.4, 1, [0.55, 0.62, 0.7]], ["maya", "woman", -141.2, -57.2, 1, [1.5, 1.4, 1.4]], ["laxmi", "woman_pot", -122.4, -52.6, 1, [1.2, 1.2, 1.2]],
  ["bishnu", "man_walk", -112.6, -17.6, 2, [1.7, 1.05, 0.6]], ["sunita", "woman", -24.6, 9.6, 0, [1.3, 1.3, 1.5]], ["gopal", "man_walk", 1.2, 6.8, 0, [0.4, 0.72, 0.5]],
]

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
type Look = { white: V3; dark: V3; size: number }
/** the visitor's own figure: how much of a run is in the walk (0..1), metres in one round of steps where stairs decide it, the ground under its feet */
export type Own = { run: number; pace: number | null; air: boolean; y: number; high: (x: number, z: number) => number }
/** somebody who has something to tell, and where they want to be now; near: how close is close enough */
export type Goal = { x: number; z: number; near: number; fast: number }
export class Person {
  readonly body: Body; readonly group = new THREE.Group(); readonly near: THREE.SkinnedMesh; readonly far: THREE.SkinnedMesh; readonly shade: THREE.SkinnedMesh
  x = 0; z = 0; vx = 0; vz = 0; face = 0; doing: Doing = "stand"; left = 0; way: number[][] = []; look = [0, 0]; friend: Person | null = null; /** speaks first, and uses the first of the two captured parts */ first = false; rest = 0; stuck = 0; greeted = 0; /** the carver's mallet and chisel */ kit: ReturnType<typeof tools> | null = null; private distant = false; own: Own | null = null; /** has a name and a story, see FOLK in content.ts */ folk = ""; area = 0; goal: Goal | null = null; hidden = false; pack: THREE.Group | null = null; /** when the way was last thought over, and to where */ plan = 0; aim = [1e9, 0]
  private step: number; private mix = pose(); private from = [0, 0]; private lift2 = [0, 0]; private moving = 0; private talk = 0; private time: number; private turn = 0; private nod = 0; private root = new THREE.Vector3(); private swing = new THREE.Vector3(); private push = new THREE.Vector3(); private a = pose(); private b = pose(); private lastX = 0; private lastZ = 0; private lastFace = 0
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
  /** where each foot stands: on the step it has landed on, or on its way to the next one */
  private feet(own: Own, stride: number, dt: number, size: number) {
    const { from, lift2, how } = this, S = 0.62 + (0.37 - 0.62) * own.run, c = Math.cos(this.face), s = Math.sin(this.face), load = (how.load ??= [1, 1]), ramp = THREE.MathUtils.smoothstep
    for (const i of [0, 1]) { const f = (((this.step + i * 0.5) % 1) + 1) % 1, side = (i ? -0.09 : 0.09) * size, at = (z: number) => own.high(this.x + side * c + z * size * s, this.z - side * s + z * size * c); let h: number
      if (own.air) { h = own.y + (i ? 0.07 : 0.2); load[i] = 0 } else if (this.moving < 0.25) { h = from[i] = at(0.02); load[i] = 1 }
      else if (f < S) { h = at(stride * (S / 2 - f) + 0.03); from[i] = h; load[i] = 1 }
      else { const t = (f - S) / (1 - S), to = at((1 - f) * stride + (stride * S) / 2), d = to - from[i]; h = from[i] + d * (d > 0 ? ramp(t, 0, 0.62) : ramp(t, 0.38, 1)) + (Math.abs(d) > 0.08 ? 0.07 * Math.sin(Math.PI * t) : 0); load[i] = ramp(t, 0.8, 1) }
      lift2[i] += (Math.max(-0.5, Math.min(0.55, h - own.y)) - lift2[i]) * (1 - Math.exp(-dt * 26)) } how.lift = [lift2[0] / size, lift2[1] / size]
  }
  /** puts the body where it is, in the pose of the moment */
  show(T: number, dt: number, ground: number, eye: THREE.Vector3) {
    const { clips, a, b, how } = this, gait = this.rig.gait, talk = clips[this.first ? "talkA" : "talkB"], v = Math.hypot(this.vx, this.vz), ease = (k: number) => 1 - Math.exp(-dt * k), size = this.group.scale.x
    this.moving += ((this.seated ? 0 : THREE.MathUtils.smoothstep(v, 0.03, 0.3)) - this.moving) * ease(6); const pace = v / size, own = this.own, stride = own?.pace ? own.pace / size : gait ? (own ? THREE.MathUtils.lerp(gait.stride(pace), gait.leap(pace), own.run) : gait.stride(pace)) : 1
    // feet and ground go at the same speed: the step advances by the distance really covered
    this.step += own?.air ? 0 : (v * dt) / (stride * size); this.time += dt
    talk.read(this.time * 0.92, a); if (this.moving > 0.001) { how.hips = gait?.step(b, this.step, pace, 0.85 + 0.3 * ((this.seed * 0.618) % 1), own?.pace ? own.pace / size : undefined); if (own && gait && own.run > 0.01) { const h = gait.run(this.mix, this.step, pace); blend(b, b, this.mix, own.run); how.hips = how.hips! + (h - how.hips!) * own.run } blend(a, a, b, this.moving) }
    if (own) this.feet(own, stride, dt, size)
    const speaking = this.doing === "talk" || (this.seated && this.friend) ? this.speaks(T) : 0; how.walk = this.moving; this.talk += (speaking - this.talk) * ease(2.2); how.gesture += ((this.moving > 0.5 ? 1 : this.doing === "talk" ? (own ? 0.12 : 0.12 + 0.88 * this.talk) : this.seated ? this.talk : 0) - how.gesture) * ease(3)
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
    this.body.solve(a, how, this.root); if (this.pack) this.body.carry(this.pack); if (this.kit) { this.body.hold(this.kit.mallet, "R"); this.body.hold(this.kit.chisel, "L"); this.kit.mallet.visible = this.kit.chisel.visible = how.work! > 0.5 } this.group.position.set(this.x, ground, this.z); this.group.rotation.y = this.face; this.shade.position.copy(this.group.position); this.shade.rotation.y = this.face; this.group.updateMatrixWorld(); this.shade.updateMatrixWorld()
    const d = Math.hypot(near, eye.y - 1); if (d > 21) this.distant = true; else if (d < 19) this.distant = false; this.near.visible = !this.distant; this.far.visible = this.distant
  }
}

/** the visitor's rucksack: canvas and leather, with the straps laid over the figure as it really is */
function rucksack(rig: Rig) {
  const p = rig.geo.attributes.position, g = new THREE.Group(), cloth = (color: number, roughness: number) => { const m = new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide }); weather(m, { macro: 0.12, body: true }); return m }, canvas = cloth(0x45422f, 0.95), leather = cloth(0x5a3a20, 0.7), put = (geo: THREE.BufferGeometry, m: THREE.Material) => { const q = new THREE.Mesh(geo, m); q.receiveShadow = true; g.add(q) }
  /** the outermost point of the body near x, y */
  const edge = (x: number, y: number, s: number) => { let z = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 0.03 && Math.abs(p.getY(i) - y) < 0.03) z = Math.max(z, p.getZ(i) * s); return z * s }, crest = (x: number) => { let y = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 0.02 && Math.abs(p.getZ(i)) < 0.05 && p.getY(i) < 1.52) y = Math.max(y, p.getY(i)); return y }
  const soft = (w: number, h: number, d: number, r: number, x: number, y: number, z: number, sag = 0) => { const geo = new THREE.BoxGeometry(w, h, d, 10, 12, 8), q = geo.attributes.position, c = new THREE.Vector3(), o = new THREE.Vector3(); for (let i = 0; i < q.count; i++) { c.fromBufferAttribute(q, i); o.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, c.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, c.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, c.z))); c.sub(o).normalize().multiplyScalar(r).add(o); const k = 1 + sag * (0.5 - c.y / h) * 0.5; q.setXYZ(i, c.x * k + x, c.y + y, c.z * k + z) } geo.computeVertexNormals(); return geo }
  const back = Math.min(edge(0, 1.3, -1), edge(0, 1.2, -1), edge(0.08, 1.32, -1)); put(soft(0.31, 0.42, 0.16, 0.06, 0, 1.2, back - 0.07, 0.16), canvas); put(soft(0.23, 0.17, 0.07, 0.03, 0, 1.1, back - 0.17), canvas); put(soft(0.33, 0.13, 0.19, 0.05, 0, 1.39, back - 0.075), canvas); put(soft(0.2, 0.09, 0.09, 0.04, 0, 1.475, back - 0.05), leather)
  const ribbon = (at: THREE.Vector3[], w: number) => { const c = new THREE.CatmullRomCurve3(at), n = 26, geo = new THREE.PlaneGeometry(1, 1, 1, n), q = geo.attributes.position; for (let i = 0; i <= n; i++) { const v = c.getPoint(i / n); q.setXYZ(i * 2, v.x - w / 2, v.y, v.z); q.setXYZ(i * 2 + 1, v.x + w / 2, v.y, v.z) } geo.computeVertexNormals(); return geo }, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  for (const s of [-1, 1]) { const x = 0.095 * s, top = crest(x) + 0.014, f = (y: number, u = x) => v(u, y, edge(u, y, 1) + 0.014); put(ribbon([v(x, 1.36, back - 0.02), v(x, (top + 1.39) / 2, back * 0.75), v(x, top, -0.02), v(x, top - 0.03, 0.05), f(1.36), f(1.28), f(1.2), f(1.13, x * 1.12)], 0.045), leather); put(ribbon([v(0.07 * s, 1.42, back - 0.165), v(0.07 * s, 1.3, back - 0.168), v(0.07 * s, 1.18, back - 0.212), v(0.07 * s, 1.08, back - 0.214)], 0.024), leather) }
  return g
}

export type People = ReturnType<typeof buildPeople>
export function buildPeople(scene: THREE.Scene, A: Assets, tier: number) { WAYS.push(...GOODS); 
  let s = 911; const rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) } // its own dice, so the rest of the town stays where it was
  const clips = readMotion(A.motion), rigs = new Map<Kind, { rig: Rig; read: (u: number, v: number) => number }>(), shade = new Shade(tier > 1 ? 1536 : 768, 15), all: Person[] = [], roads: (Paths | undefined)[] = []
  const kind = (k: Kind) => { let o = rigs.get(k); if (o) return o; const part = A.models[k][0], q = part.mat as THREE.MeshStandardMaterial; q.transparent = false; q.alphaTest = 0.42; q.side = THREE.DoubleSide; if (q.map) q.map.anisotropy = 8; weather(q, { macro: 0.1, body: true })
    // reads how bright the painted cloth is at a point, to know which parts can be dyed
    const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(q.map!.image as CanvasImageSource, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data, read = (u: number, v: number) => { const i = (Math.min(N - 1, Math.max(0, Math.floor(v * N))) * N + Math.min(N - 1, Math.max(0, Math.floor(u * N)))) * 4; return (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255 }
    o = { rig: new Rig(k, part), read }; rigs.set(k, o); return o }
  const CLOTH: V3[] = [[1, 1, 1], [0.86, 0.8, 0.66], [0.72, 0.8, 0.9], [0.95, 0.84, 0.72], [0.7, 0.72, 0.66], [0.98, 0.9, 0.78]]
  const add = (k: Kind, x: number, z: number, face: number, y = 0, fixed = false, wear: Partial<Look> = {}) => { const { rig, read } = kind(k), i = all.length, white = k === "man_walk" || k === "seated_man" ? CLOTH[(i * 5) % 6] : [1, 1, 1].map(() => rnd(0.9, 1.04)) as V3, dark = rnd(0.75, 1.5), p = new Person(rig, { white, dark: [dark, dark, dark], size: rnd(0.955, 1.045), ...wear }, read, x, z, k === "man_walk" ? rnd(0.88, 1.12) : k === "woman" ? rnd(0.66, 0.8) : rnd(0.58, 0.68), clips, i + 1, fixed); p.face = face; heights.set(p, y); all.push(p); scene.add(p.group); shade.scene.add(p.shade); p.shade.material = shade.mat; return p }, heights = new Map<Person, number>(), pair = (a: Person, b: Person, secs: number) => { a.friend = b; b.friend = a; a.first = true; b.first = false; a.doing = b.doing = "talk"; a.left = b.left = secs }
  // those who sit, talking to whoever sits next to them
  const e1 = add("seated_man", -14.2, -6.68, 0.25, 1.12, true), e2 = add("seated_woman", -15.15, -6.68, -0.1, 1.12, true); pair(e1, e2, 1e9)
  let carver!: Person; { const s0 = s, c = add("seated_man", CARVER.x, CARVER.z, CARVER.face, 0, true); s = s0; c.kit = tools(); c.group.add(c.kit.mallet, c.kit.chisel); carver = c }
  add("seated_man", -16.2, 22.3, Math.PI, DABALI.h, true); add("seated_woman", ...POTS.at(12.3, 14.3), -1.2 + POTS.ry, 0, true)
  const yard = add("seated_woman", ...COURT.at(-35.7, 8.6), 1.3 + COURT.ry, 0, true)
  // the courtyard: a neighbour has come in for a word
  const guest = add("woman", ...COURT.at(-34.35, 8.95), -1.8 + COURT.ry, 0, true); pair(guest, yard, 1e9)
  // the square: two pairs already deep in talk, others on their way
  pair(add("man_walk", -5.0, 13.3, 1.35), add("woman", -3.85, 13.55, -1.75), 46); pair(add("man_walk", -134.6, -56.6, 1.2), add("woman", -133.5, -56.2, -1.9), 34)
  // and one couple sits on the steps of Chyasilin Mandap
  pair(add("seated_man", -115.9, -57.3, -0.6, 0.62, true), add("seated_woman", -115.2, -56.7, -0.3, 0.62, true), 1e9)
  const start: [Kind, number, number][] = [["man_walk", -139, -58.5], ["woman_pot", -124.4, -47], ["man_walk", -26, 9.4], ["woman", -5.2, 16.8], ["woman_pot", -29.4, 2], ["man_walk", -4.4, 8.4], ["woman", -150, -51], ["man_walk", -106, -66.6], ["man_walk", -156, -46.5], ["woman", -20.6, 2], ["man_walk", -116.8, -66.8], ["woman_pot", 3.6, 18]]
  for (const [k, x, z] of start.slice(0, tier > 1 ? 12 : 6)) add(k, x, z, rnd(-3, 3))
  // those who come up to the visitor, and the visitor's own figure; all out of sight until somebody plays
  const still = all.filter((p) => p.fixed).map((p) => [p.x, p.z, 0.55] as const), folk = new Map<string, Person>(); for (const [id, k, x, z, area, dark] of CAST) { const p = add(k, x, z, 0, 0, true, { dark, white: [1, 1, 1], size: 1 }); p.folk = id; p.area = area; p.hidden = true; folk.set(id, p) }
  const me = add("man_walk", 0, 0, 0, 0, true, { white: [0.62, 0.6, 0.56], dark: [2.6, 0.5, 0.32], size: 1.02 }); me.hidden = true; me.pack = rucksack(me.rig); me.group.add(me.pack)
  /** the ways of one square, or of the lane, worked out when somebody first needs them */ const paths = (i: number) => (roads[i] ??= new Paths(AREAS[i], still)), movers = all.filter((p) => !p.fixed)
  // soft dark under the feet where they meet the paving
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: "varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 v; void main(){ float d = max(0., 1. - length(v)); gl_FragColor = vec4(0., 0., 0., d * d * (3. - 2. * d) * .5); }" }), all.length); blobs.frustumCulled = false; blobs.renderOrder = 1; scene.add(blobs)

  const errand = (p: Person) => { for (let i = 0; i < 6; i++) { const here = areaAt(p.x), list = ERRANDS[here], e = list[Math.floor(rnd(0, list.length - 0.001))]; if (Math.hypot(e[0] - p.x, e[1] - p.z) < 5 || movers.some((q) => q !== p && Math.hypot((q.way.at(-1)?.[0] ?? q.x) - e[0], (q.way.at(-1)?.[1] ?? q.z) - e[1]) < 1.6)) continue; const w = paths(here).find(p.x, p.z, e[0], e[1]); if (!w.length) continue; p.way = w; p.look = [e[2], e[3]]; p.doing = "walk"; p.stuck = 0; return } p.left = rnd(1, 3) }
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
      if (p.hidden || (p.fixed && !p.folk)) continue
      if (p.folk) { const g = p.goal, d = g ? Math.hypot(g.x - p.x, g.z - p.z) : 0; p.way.length = g && d > g.near ? p.way.length : 0; p.doing = p.friend ? "talk" : p.doing === "walk" ? "stand" : p.doing; if (g && d > g.near) { if (T - p.plan > 0.9 || !p.way.length) { p.plan = T; if (Math.hypot(g.x - p.aim[0], g.z - p.aim[1]) > 0.8 || !p.way.length) { p.aim = [g.x, g.z]; p.way = paths(p.area).find(p.x, p.z, g.x, g.z) } } const w = p.way[0]; if (w) { const dx = w[0] - p.x, dz = w[1] - p.z, e = Math.hypot(dx, dz) || 0.01, v = p.pace * g.fast * (d < g.near + 1 ? 0.45 + 0.55 * (d - g.near) : 1); if (e < 0.4 && p.way.length > 1) p.way.shift(); gx = (dx / e) * v; gz = (dz / e) * v; p.doing = "walk" } } if (p.doing !== "walk") turnTo(p, Math.atan2(p.look[0] - p.x, p.look[1] - p.z), dt, 4) }
      else      if (p.doing === "walk") {
        const w = p.way[0]; if (!w) { p.doing = "stand"; p.left = rnd(3, 9) }
        else { const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), last = p.way.length === 1, v = p.pace * (last ? Math.min(1, 0.25 + d / 0.9) : 1); if (d < (last ? 0.22 : 0.45)) p.way.shift(); gx = (dx / (d || 1)) * v; gz = (dz / (d || 1)) * v }
        // friends who cross each other's path stop for a word
        if (p.rest < 0) for (const q of movers) { if (q === p || q.friend || q.rest > 0 || q.doing === "greet" || Math.hypot(q.x - p.x, q.z - p.z) > 2.5 || (met.get(key(p, q)) ?? -99) > T - 60) continue; met.set(key(p, q), T); p.friend = q; q.friend = p; p.first = true; q.first = false; p.doing = q.doing = "greet"; p.left = q.left = 3.2; break }
      } else if (p.doing === "stand") { turnTo(p, Math.atan2(p.look[0] - p.x, p.look[1] - p.z), dt, 2); if (p.left < 0) errand(p) }
      else if (f) {
        const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz), want = 1.12, facing = turnTo(p, Math.atan2(dx, dz), dt); if (Math.abs(d - want) > 0.12) { const v = THREE.MathUtils.clamp((d - want) * 1.4, -0.35, 0.8); gx = (dx / d) * v; gz = (dz / d) * v }
        if (p.doing === "greet") { if (p.greeted < -1 && facing < 0.5 && d < 1.7) p.greeted = 1.5; if (p.left < 0) { p.doing = "talk"; p.left = p.first ? rnd(12, 26) : 99 } }
        else if (p.doing === "talk" && p.first && p.left < 0) { p.doing = f.doing = "part"; p.left = f.left = 1.3; if (p.seed % 2) p.greeted = f.greeted = 1 } else if (p.doing === "part" && p.left < 0) { part(p); if (f.friend === p) part(f) }
      }
      // room for each other, for the visitor and for things that stand about
      if (p.doing === "walk" || (f && !p.folk)) { let ax = 0, az = 0; const step = (x: number, z: number, r: number, k: number) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 0.01; if (d > r) return; const q = ((r - d) / r) ** 1.3 * k, ahead = -(dx * p.vx + dz * p.vz) / d; ax += (dx / d) * q; az += (dz / d) * q; if (ahead > 0.05) { const h = Math.hypot(p.vx, p.vz) || 1; ax += (p.vz / h) * q * 0.9; az += (-p.vx / h) * q * 0.9 } /* both keep to their left, as traffic does in Nepal */ }
        for (const q of all) if (q !== p && q !== f && !q.hidden && !(p.folk && q === me)) step(q.x, q.z, 1.25, 1.7); if (me.friend && !me.hidden && p !== me.friend) { step((me.x + me.friend.x) / 2, (me.z + me.friend.z) / 2, 2.6, 3); step(eye.x, eye.z, 2.4, 3) } if (low && me.hidden && p.doing === "walk") step(eye.x, eye.z, 2.1, 2.2); if (p.doing === "walk") { gx += ax; gz += az } else { gx += ax * 0.3; gz += az * 0.3 } }
      const top = p.pace * 1.15 * (p.goal?.fast ?? 1), here = p.folk ? p.area : undefined, g = Math.hypot(gx, gz); if (g > top) { gx *= top / g; gz *= top / g } const k = 1 - Math.exp(-dt * 4.5); p.vx += (gx - p.vx) * k; p.vz += (gz - p.vz) * k; if (g < 0.01 && Math.hypot(p.vx, p.vz) < 0.02) p.vx = p.vz = 0
      const nx = p.x + p.vx * dt, nz = p.z + p.vz * dt; if (clear(nx, nz, 0.12, here) || !clear(p.x, p.z, 0.12, here)) { p.x = nx; p.z = nz } else if (clear(nx, p.z, 0.12, here)) { p.x = nx; p.vz *= 0.5 } else if (clear(p.x, nz, 0.12, here)) { p.z = nz; p.vx *= 0.5 } else p.vx = p.vz = 0
      if (p.doing === "walk") { const v = Math.hypot(p.vx, p.vz); if (v > 0.12) turnTo(p, Math.atan2(p.vx, p.vz), dt, 3.6); p.stuck = v < p.pace * 0.3 ? p.stuck + dt : 0; if (p.stuck > 2.5) { p.way = []; p.stuck = 0; if (!p.folk) errand(p) } }
    }
    // nobody ends up inside anybody else
    for (let i = 0; i < movers.length; i++) for (const q of all) { const p = movers[i]; if (p === q || q.hidden || (!q.fixed && q.seed < p.seed)) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 0.01, o = 0.52 - d; if (o > 0) { const k = q.fixed ? 1 : 0.5; p.x -= (dx / d) * o * k; p.z -= (dz / d) * o * k; if (!q.fixed) { q.x += (dx / d) * o * k; q.z += (dz / d) * o * k } } }
  }
  const paving = (p: Person) => 0.035 * Math.sin(p.x * 0.7 + 1) * Math.cos(p.z * 0.6) + 0.004, place = new THREE.Vector3(), flat = new THREE.Quaternion(), wide = new THREE.Vector3()
  for (const p of movers) if (p.doing === "stand") { p.left = rnd(0, 4); p.look = areaAt(p.x) ? [-129, -67] : [-7, -16] }
  let clock = 0, begun = false; const FAR = new THREE.Vector3(1e4, 1e4, 1e4)
  return {
    all, me, folk, /** sits at his bench; can be talked to, but never gets up */ carver,
    /** who is in reach, for the visitor to be stopped by */ crowd: (x: number, z: number, r: number) => all.filter((p) => p !== me && !p.hidden && Math.abs(p.x - x) < r && Math.abs(p.z - z) < r),
    /** dt 0 keeps everybody still, for visitors who asked for less motion */
    tick(dt: number, eye: THREE.Vector3, /** seconds for the visitor's own figure, which moves even when all else keeps still */ own = 0, seen = true) { clock += dt; if (dt > 0) live(clock, dt, eye); all.forEach((p, i) => { const off = (begun && Math.hypot(p.x - eye.x, p.z - eye.z) > 85) || (begun && p.hidden); if (off && !p.group.visible) return; if (p === me && !off) { p.show(clock, Math.max(dt, own), p.own!.y, FAR); p.group.visible = seen; p.shade.visible = true; blobs.setMatrixAt(i, m.compose(place.set(p.x, p.own!.high(p.x, p.z) + 0.022, p.z), flat, wide.setScalar(p.own!.air ? 0.6 : 0.95))); return } p.group.visible = p.shade.visible = !off /* those in the other square are out of sight */; const h = heights.get(p)!, y = h || paving(p); p.show(clock, dt, y, eye); blobs.setMatrixAt(i, m.compose(place.set(p.x, y + 0.022, p.z), flat, wide.setScalar(off && p.hidden ? 0 : p.seated ? 1.35 : 0.95))) }); blobs.instanceMatrix.needsUpdate = true; begun = true },
    /** draws their shadows round the place the visitor looks at */
    shadows(r: THREE.WebGLRenderer, cam: THREE.Camera, sun: THREE.Vector3) { cam.getWorldDirection(t); const k = Math.min(1, 10 / Math.max(0.1, Math.hypot(t.x, t.z) * 10)), x = cam.position.x + t.x * 9 * k, z = cam.position.z + t.z * 9 * k; shade.draw(r, x, z, sun) },
    dispose() { U.folk.value?.dispose() },
  }
}
