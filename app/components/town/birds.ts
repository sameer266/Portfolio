// Birds in the air: a flock of pigeons wheeling round the temple, kites soaring above it, and the pigeons on the ground,
// which burst up when somebody walks at them, circle once or twice and come back down to where they were.
import { inDurbar } from "./places"
import * as THREE from "three"
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a)
import { U } from "./materials"
import { SUN } from "./sky"
import type { Wing } from "./sound"

type Shape = { half: number; root: number; lead: (s: number) => number; chord: (s: number) => number; body: [number, number, number][]; tail: (u: number) => [number, number]; tailRoot: number }
const PIGEON: Shape = { half: 0.31, root: 0.03, lead: (s) => (s < 0.42 ? 0.07 + 0.12 * s : 0.12 - 0.2 * Math.pow((s - 0.42) / 0.58, 1.5)), chord: (s) => 0.15 * (1 - Math.pow(s, 3)) + 0.012, tailRoot: -0.1, tail: (u) => [u * 0.075, -0.25 + 0.02 * u * u],
  body: [[-0.17, 0.006, 0.004], [-0.11, 0.028, 0.002], [-0.04, 0.05, -0.004], [0.03, 0.057, -0.006], [0.08, 0.046, 0], [0.115, 0.03, 0.012], [0.14, 0.027, 0.021], [0.162, 0.021, 0.022], [0.176, 0.008, 0.016], [0.196, 0.001, 0.01]] }
/** the black kite: long wings with open fingers and a notched tail */
const KITE: Shape = { half: 0.74, root: 0.045, lead: (s) => (s < 0.45 ? 0.11 + 0.16 * s : 0.182 - 0.24 * Math.pow((s - 0.45) / 0.55, 1.7)), chord: (s) => 0.25 - 0.05 * s, tailRoot: -0.18, tail: (u) => [u * 0.15, -0.46 - 0.05 * Math.abs(u)],
  body: [[-0.3, 0.008, 0.004], [-0.18, 0.04, 0], [-0.04, 0.068, -0.006], [0.07, 0.072, -0.006], [0.14, 0.056, 0], [0.19, 0.04, 0.01], [0.225, 0.034, 0.014], [0.25, 0.024, 0.012], [0.268, 0.01, 0.002], [0.276, 0.001, -0.012]] }

/** k = how far out along the wing (signed), how far back across it, and which part: 0 body, 1 wing, 2 tail */
function build(q: Shape) {
  const p: number[] = [], n: number[] = [], k: number[] = [], idx: number[] = [], grid = (a: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = a + j * (w + 1) + i; idx.push(o, o + 1, o + w + 1, o + 1, o + w + 2, o + w + 1) } }
  const R = 9; q.body.forEach(([z, r, y]) => { for (let i = 0; i <= R; i++) { const a = (i / R) * Math.PI * 2; p.push(Math.cos(a) * r, y + Math.sin(a) * r * 0.92, z); n.push(Math.cos(a), Math.sin(a), 0); k.push(0, 0, 0) } }); grid(0, R, q.body.length - 1)
  for (const side of [-1, 1]) { const a = p.length / 3, SP = 12, CH = 4; for (let j = 0; j <= CH; j++) for (let i = 0; i <= SP; i++) { const s = i / SP, c = j / CH; p.push(side * q.root, Math.sin(Math.min(1, c * 1.25) * Math.PI) * 0.055 * q.chord(s) * (1 - s * 0.5) + 0.012, q.lead(s) - c * q.chord(s)); n.push(0, 1, 0); k.push(side * Math.max(s, 0.0001), c, 1) } grid(a, SP, CH) }
  { const a = p.length / 3, TW = 8; for (let j = 0; j <= 2; j++) for (let i = 0; i <= TW; i++) { const u = (i / TW) * 2 - 1, [x, z] = q.tail(u), c = j / 2; p.push(u * 0.022 * (1 - c) + x * c, 0.004, q.tailRoot * (1 - c) + z * c); n.push(0, 1, 0); k.push(u, c, 2) } grid(a, TW, 2) }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("k", new THREE.Float32BufferAttribute(k, 3)); g.setIndex(idx); return g
}

const VERT = `attribute vec3 k; attribute vec4 iP, iD, iF; uniform float uHalf; varying vec3 vW, vN, vK, vUp; varying float vTone, vZ;
void main(){
  vec3 p = position; float s = abs(k.x), sd = sign(k.x), amp = iF.y, ph = iF.x; vK = k; vTone = iD.w; vZ = position.z;
  if (k.z > .5 && k.z < 1.5) {
    // two joints: the outer wing follows the inner one late, folds in on the way up and opens on the way down
    float a = .10 + iF.z * .25 + sin(ph) * amp, b = -.06 + sin(ph - .95) * amp * .85, up = max(0., cos(ph)) * amp, inner = min(s, .42), outer = max(0., s - .42) * (1. - .28 * up);
    p.x += sd * uHalf * (inner * cos(a) + outer * cos(a + b)); p.y += uHalf * (inner * sin(a) + outer * sin(a + b)); p.z -= uHalf * outer * up * .55; p.y += (k.y - .3) * cos(ph) * amp * .10 * s * uHalf;
  } else if (k.z > 1.5) { p.x *= 1. + iF.z * 1.1; p.y -= k.y * iF.z * .05 * uHalf * 3.; }
  p.y -= sin(ph) * amp * .07 * uHalf; p *= iP.w; vec3 n = normal, up3 = vec3(0., 1., 0.);
  float cb = cos(iD.z), sb = sin(iD.z), cp = cos(iD.y), sp = sin(iD.y), cy = cos(iD.x), sy = sin(iD.x);
  mat3 B = mat3(cb, sb, 0., -sb, cb, 0., 0., 0., 1.), P = mat3(1., 0., 0., 0., cp, -sp, 0., sp, cp), Y = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy), M = Y * P * B;
  vec3 w = M * p + iP.xyz; vW = w; vN = M * n; vUp = M * up3; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`
const FRAG = `uniform vec3 uSun; uniform float uNight, uKite; varying vec3 vW, vN, vK, vUp; varying float vTone, vZ;
void main(){
  float s = abs(vK.x), c = vK.y, wing = step(.5, vK.z) * step(vK.z, 1.5), tail = step(1.5, vK.z); vec3 v = normalize(cameraPosition - vW), n = vK.z > .5 ? normalize(cross(dFdx(vW), dFdy(vW))) : normalize(vN); if (dot(n, v) < 0.) n = -n;
  float below = step(dot(n, vUp), 0.) * step(.5, vK.z); vec3 col;
  if (uKite > .5) {
    if (wing > .5 && s > .74 && abs(fract(c * 4.6 + .1) - .5) > .56 - (s - .74) * 1.15) discard; // open fingers
    col = mix(vec3(.13, .078, .045), vec3(.21, .13, .075), step(.5, wing) * (1. - c) * .7); col = mix(col, vec3(.035, .025, .02), wing * smoothstep(.62, .92, s)); col = mix(col, vec3(.42, .31, .20), wing * below * smoothstep(.52, .60, s) * smoothstep(.76, .66, s) * step(.25, c)); col = mix(col, vec3(.25, .13, .06), tail); col *= .86 + .14 * sin(s * 46.) * wing * step(.45, c);
  } else {
    vec3 grey = mix(vec3(.24, .25, .30), vec3(.40, .41, .46), wing); float white = step(.86, vTone), dark = step(vTone, .18);
    float bars = wing * (1. - below) * step(s, .5) * (smoothstep(.52, .55, c) * smoothstep(.66, .63, c) + smoothstep(.76, .79, c) * smoothstep(.92, .89, c)); col = mix(grey, vec3(.05, .05, .06), max(bars, wing * smoothstep(.70, .95, s + c * .12) * .8)); col = mix(col, vec3(.05, .05, .06), tail * smoothstep(.72, .8, c)); col = mix(col, vec3(.62, .62, .66), wing * below * smoothstep(.9, .5, s));
    if (vK.z < .5) { col = mix(col, vec3(.05, .13, .11), smoothstep(.075, .105, vZ) * smoothstep(.15, .125, vZ)); col = mix(col, vec3(.10, .11, .14), smoothstep(.125, .15, vZ)); col = mix(col, vec3(.05), smoothstep(.172, .18, vZ)); }
    col = mix(col, vec3(.78, .75, .70), white * (1. - .4 * wing * smoothstep(.8, 1., s))); col = mix(col, col * vec3(.42, .34, .32), dark);
  }
  // sunlight on the feathers, a little of it coming through them, and light from the sky and the warm roofs
  float day = max(0., 1. - uNight * 2.), d = dot(n, uSun), through = max(-d, 0.) * .45 * step(.5, vK.z); vec3 light = vec3(3.0, 1.35, .42) * (max(d, 0.) + through) * day + mix(vec3(.50, .33, .25), vec3(.46, .49, .60), n.y * .5 + .5) * mix(1., .10, min(1., uNight * 1.6));
  gl_FragColor = vec4(col * light, 0.); // alpha 0: moves by itself, see resolve.ts
}`

type Bird = { p: THREE.Vector3; v: THREE.Vector3; o: THREE.Vector3; yaw: number; pitch: number; bank: number; phase: number; amp: number; flare: number; size: number; tone: number; seed: number; rate: number; /** seconds until its wings may be heard again */ mute: number }
const bird = (size: number, tone: number): Bird => ({ p: new THREE.Vector3(), v: new THREE.Vector3(0, 0, 1), o: new THREE.Vector3(), yaw: 0, pitch: 0, bank: 0, phase: rnd(0, 6.3), amp: 0.6, flare: 0, size, tone, seed: rnd(0, 50), rate: rnd(0.92, 1.08), mute: 0 })
class Flight {
  readonly mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute[]; count = 0
  constructor(shape: Shape, cap: number, kite: boolean) {
    const g = build(shape); this.a = ["iP", "iD", "iF"].map((k) => { const q = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q })
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uHalf: { value: shape.half }, uSun: { value: SUN }, uNight: U.night, uKite: { value: kite ? 1 : 0 } }, vertexShader: VERT, fragmentShader: FRAG })); this.mesh.frustumCulled = false
  }
  begin() { this.count = 0 }
  put(b: Bird) { const i = this.count++; this.a[0].setXYZW(i, b.p.x, b.p.y, b.p.z, b.size); this.a[1].setXYZW(i, b.yaw, b.pitch, b.bank, b.tone); this.a[2].setXYZW(i, b.phase, b.amp, b.flare, 0) }
  end(show: boolean) { (this.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = this.count; this.mesh.visible = show && this.count > 0; for (const q of this.a) q.needsUpdate = true }
}

const want = new THREE.Vector3(), push = new THREE.Vector3(), before = new THREE.Vector3(), lead = new THREE.Vector3(), leadV = new THREE.Vector3(), aim = new THREE.Vector3()
/** steers towards a wished-for speed; turning leans the body, climbing works the wings harder, sinking lets them glide */
function fly(b: Bird, wish: THREE.Vector3, dt: number, grip: number, t: number) {
  before.copy(b.v); push.copy(wish).sub(b.v).multiplyScalar(grip).clampLength(0, 17); b.v.addScaledVector(push, dt); b.p.addScaledVector(b.v, dt); const flat = Math.hypot(b.v.x, b.v.z), speed = b.v.length(); if (flat > 0.25) { const y = Math.atan2(b.v.x, b.v.z); let d = y - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * Math.min(1, dt * 10) }
  const side = (push.x * b.v.z - push.z * b.v.x) / Math.max(0.6, flat); b.bank += (-Math.max(-1.15, Math.min(1.15, Math.atan(side / 9.8))) - b.bank) * Math.min(1, dt * 5); b.pitch += (Math.asin(Math.max(-0.85, Math.min(0.85, b.v.y / Math.max(1.5, speed)))) * 0.8 + b.flare * 0.7 - b.pitch) * Math.min(1, dt * 6)
  const glide = b.v.y < -0.35 && b.flare < 0.1 && Math.sin(t * 0.9 + b.seed) > -0.35, a = glide ? 0.04 : Math.min(1.12, 0.62 + Math.max(0, b.v.y) * 0.09 + b.flare * 0.4); b.amp += (a - b.amp) * Math.min(1, dt * 7); b.phase += dt * 6.283 * b.rate * (glide ? 2 : 5.4 + Math.max(0, b.v.y) * 0.55 + b.flare * 2)
}
/** middle of the round: the square where the visitor is; the flock flies over with them */
const HOMES = [[-4, -8], [-122, -52]], home = new THREE.Vector2(...HOMES[1])
/** the road the flock follows round the temple */
const road = (t: number, out: THREE.Vector3) => { const a = 0.35 * t * 0.92 + 0.35 * Math.sin(t * 0.17); return out.set(home.x + Math.cos(a) * (25 + 3 * Math.sin(t * 0.13)), 20.5 + 2.6 * Math.sin(a * 2 + 0.8) + 1.4 * Math.sin(t * 0.31), home.y + Math.sin(a) * 24) }

export type Ground = { x: number; z: number; r: number; p: number; k: number; /** which flock on the ground it belongs to */ c: number }
export function buildBirds(scene: THREE.Scene, ground: Ground[], centres: number[][], tier: number) {
  const pigeons = new Flight(PIGEON, 40 + ground.length, false), kites = new Flight(KITE, 4, true); scene.add(pigeons.mesh, kites.mesh)
  const flock = Array.from({ length: tier > 1 ? 30 : 18 }, () => { const b = bird(rnd(1.15, 1.35), rnd()); b.o.set(rnd(-1, 1) * 3.6, rnd(-1, 1) * 1.5, rnd(-1, 1) * 4.2); return b }), soar = Array.from({ length: 3 }, (_, i) => { const b = bird(rnd(1.15, 1.35), 0.5); b.o.set(17 + i * 5, 33 + i * 4.5, i * 2.3); return b }), away = ground.map((q) => ({ b: bird(q.k * 1.02, rnd(0.2, 1)), s: 0, t: 0, wait: -1 }))
  let begun = false, ft = 0, gaze = 0, free = false, next = 9, visit = -1, sweep = 1, quiet = 0; const spot = new THREE.Vector3(), VISIT = 13
  // now and then the flock leaves its round and sweeps low over the visitor, across the view from one side to the other
  const lane = (u: number, out: THREE.Vector3) => { road(ft, out); if (visit < 0) return out; const k = Math.max(0, Math.min(1, u)), w = Math.sin(Math.PI * k) ** 2, e = w * w * (3 - 2 * w), s = (k - 0.5) * 58 * sweep; aim.set(spot.x + Math.cos(gazeAt) * s, spot.y + Math.abs(s) * 0.12, spot.z - Math.sin(gazeAt) * s); return out.lerp(aim, e) }; let gazeAt = 0
  /** notes the pigeons whose wings can be heard, nearest things first come first served, never a wall of them */
  const listen = (b: Bird, dt: number, eye: THREE.Vector3, up: boolean, out: Wing[]) => { b.mute -= dt; if (b.mute > 0 || quiet > 0) return; const x = b.p.x - eye.x, y = b.p.y - eye.y, z = b.p.z - eye.z, far = Math.hypot(x, y, z); if (far > 15 || b.amp < 0.2) return; const c = Math.cos(gaze), s = Math.sin(gaze), pan = (px: number, pz: number) => (px * c - pz * s) / Math.max(1.5, Math.hypot(px, y, pz)); out.push({ from: pan(x, z), to: pan(x + b.v.x * 1.2, z + b.v.z * 1.2), far, up }); b.mute = rnd(1.8, 2.6); quiet = 0.2 + far * 0.016 }
  const heard: Wing[] = []
  return {
    /** wings to be heard this moment */
    heard,
    /** which way the visitor looks, and whether they are standing free to be flown over */
    look(yaw: number, isFree: boolean) { gaze = yaw; free = isFree },
    /** calls the flock over now */
    call() { next = 0 },
    /** true while that bird is off the ground */
    up: (i: number) => away[i].s > 0,
    /** the flock comes in from behind the viewer and flies on ahead */
    pass(from: THREE.Vector3, dir: THREE.Vector3) { for (const b of flock) { b.p.copy(from).addScaledVector(dir, rnd(-13, -3)); b.p.x += b.o.x * 1.3 + 5.5; b.p.y += b.o.y - 1.6; b.p.z += b.o.z; b.v.copy(dir).multiplyScalar(13) } begun = true },
    tick(t: number, dt: number, eye: THREE.Vector3, pace: number, night: number, calm: boolean): number {
      const show = night < 0.5; let burst = 0; heard.length = 0; quiet -= dt; pigeons.begin(); kites.begin()
      if (show && dt > 0) {
        // the flock: everyone keeps a loose place behind the leader, and the whole shape stretches and folds
        if (!calm) { ft += dt; { const [hx, hz] = HOMES[inDurbar(eye.x) ? 1 : 0], L = Math.hypot(hx - home.x, hz - home.y), k = L ? Math.min(1, (dt * 9) / L) : 0; home.x += (hx - home.x) * k; home.y += (hz - home.y) * k }
          if (visit < 0) { if (free) next -= dt; if (next <= 0 && free) { // only when the temple does not stand between the flock and the visitor
            road(ft + VISIT * 0.3, lead); spot.set(eye.x - Math.sin(gaze) * 8, Math.max(eye.y + 4.2, 13), eye.z - Math.cos(gaze) * 8); const ax = lead.x - home.x, az = lead.z - home.y, bx = spot.x - home.x, bz = spot.z - home.y; if (ax * bx + az * bz > 0.05 * Math.hypot(ax, az) * Math.hypot(bx, bz)) { road(ft + VISIT * 0.3 + 0.2, leadV).sub(lead); gazeAt = gaze; sweep = leadV.x * Math.cos(gaze) - leadV.z * Math.sin(gaze) < 0 ? -1 : 1; visit = 0; next = rnd(20, 34) } else if (next < -20) next = 6 } }
          else if ((visit += dt / VISIT) >= 1) visit = -1
          lane(visit, lead); ft += 0.1; lane(visit + 0.1 / VISIT, leadV).sub(lead).multiplyScalar(10); ft -= 0.1; const h = Math.atan2(leadV.x, leadV.z), ch = Math.cos(h), sh = Math.sin(h), k = 1 + 0.35 * Math.sin(ft * 0.4); for (const b of flock) { const ox = b.o.x * k + Math.sin(ft * 0.7 + b.seed) * 0.7, oy = b.o.y + Math.sin(ft * 0.9 + b.seed * 2) * 0.5, oz = b.o.z / k + Math.sin(ft * 0.5 + b.seed * 3) * 0.9; aim.set(lead.x + ox * ch + oz * sh, lead.y + oy, lead.z - ox * sh + oz * ch); if (!begun) { b.p.copy(aim); b.v.copy(leadV) } want.copy(aim).sub(b.p); if (want.lengthSq() > 500) want.setLength(12.5); else want.multiplyScalar(0.8).clampLength(0, 7).add(leadV).clampLength(0, 16); fly(b, want, dt, 2.4, ft); listen(b, dt, eye, false, heard); pigeons.put(b) } begun = true }
        // kites: wide slow circles on still wings, with a few lazy beats now and then
        soar.forEach((b, i) => { const dir = i % 2 ? -1 : 1, w = (0.24 - i * 0.03) * dir, a = t * w + b.o.z, r = b.o.x + Math.sin(t * 0.09 + i) * 3; b.p.set(-9 + i * 9 + Math.cos(a) * r, b.o.y + Math.sin(t * 0.12 + i * 2) * 2.5, -16 + Math.sin(a) * r); b.yaw = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir); b.bank = dir * (0.34 + 0.07 * Math.sin(t * 0.7 + i * 3)); b.pitch = 0.03 * Math.sin(t * 0.5 + i); const beat = Math.max(0, Math.sin(t * 0.33 + i * 2.1) - 0.86) / 0.14; b.amp = 0.03 + 0.42 * beat; b.phase += dt * 6.283 * 2.1; b.flare = 0.25; kites.put(b) })
        // the ones on the ground
        away.forEach((q, i) => {
          const g = ground[i], c = centres[g.c], b = q.b, near = Math.hypot(g.x - eye.x, g.z - eye.z)
          if (q.s === 0) {
            if (!calm && eye.y < 4 && pace > 0.9 && near < 11 && q.wait < 0) ground.forEach((o, j) => { if (o.c === g.c && away[j].s === 0 && away[j].wait < 0) away[j].wait = Math.hypot(o.x - g.x, o.z - g.z) * 0.09 + rnd(0, 0.28) }) // one goes and the rest follow
            if (q.wait >= 0 && (q.wait -= dt) < 0) { q.s = 1; q.t = 0; q.wait = -1; burst++; b.p.set(g.x, 0.14, g.z); const a = Math.atan2(g.x - eye.x, g.z - eye.z) + rnd(-0.7, 0.7); b.yaw = a; b.o.set(Math.sin(a), rnd(0, 1), Math.cos(a)); b.v.set(b.o.x * 1.5, 3.2, b.o.z * 1.5); b.mute = 0; b.amp = 1; b.flare = 0.6 }
            return
          }
          q.t += dt; const high = c[3], turn = q.t * 0.95 * (g.c % 2 ? -1 : 1) + b.seed * 0.02 + Math.atan2(b.o.z, b.o.x)
          if (q.s === 1) { want.set(b.o.x * 3.6, 6.4, b.o.z * 3.6); b.flare += (0 - b.flare) * Math.min(1, dt * 1.6); if (b.p.y > high * 0.6) { q.s = 2; q.t = 0 } }
          else if (q.s === 2) { const r = c[4] + b.o.y * 2.2; aim.set(c[0] + Math.cos(turn) * r, high + b.o.y * 2.4 + Math.sin(q.t * 0.8 + b.seed) * 0.7, c[1] + Math.sin(turn) * r); want.copy(aim).sub(b.p).multiplyScalar(1.1).clampLength(0, 9.5); if (q.t > 7 + b.o.y * 3 && Math.hypot(c[0] - eye.x, c[1] - eye.z) > (pace > 0.5 ? 9 : 5.5)) q.s = 3 }
          else { aim.set(g.x, 0.1, g.z); const flat = Math.hypot(aim.x - b.p.x, aim.z - b.p.z); aim.y += Math.min(high, flat * 0.75); want.copy(aim).sub(b.p); const d = Math.hypot(flat, b.p.y - 0.1); want.setLength(Math.min(7.5, 0.5 + d * 1.15)); b.flare += ((d < 2.6 ? 1 : 0) - b.flare) * Math.min(1, dt * 4); if (d < 0.2) { q.s = 0; q.t = 0; g.r = b.yaw; b.flare = 0; return } }
          fly(b, want, dt, q.s === 3 ? 3.2 : 2.2, t); if (b.p.y < 0.1) b.p.y = 0.1; listen(b, dt, eye, q.s === 1, heard); pigeons.put(b)
        })
      }
      pigeons.end(show); kites.end(show); return burst
    },
  }
}
