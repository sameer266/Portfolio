// Runs the town: rendering, the walk, day and night, picking, credits.
import * as THREE from "three"
import { Packer } from "./pack"
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js"
import { buildLife, plantForest, type Spot } from "./life"
import { plantTrees } from "./trees"
import { loadAssets, U } from "./materials"
import { Finish } from "./finish"
import { Resolve } from "./resolve"
import { Shafts } from "./shafts"
import { buildSky } from "./sky"
import { createSound } from "./sound"
import { buildSquare } from "./square"
import type { V3 } from "./kit"

/** how far down and up the visitor can look, in radians */
const LOW = -0.75, HIGH = 1.36
export type Time = "day" | "evening" | "night"
/** draws the town at the size the machine can afford, then builds the full-size picture from it */
class TownPass {
  readonly rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4) }); private mid = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); private whole = new Resolve(); private w = 4; private h = 4; private part = 1
  air: Shafts | null = null; sun: THREE.DirectionalLight | null = null; glow = 0; tone = new THREE.Color();
  private quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null }, a: { value: null }, k: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t, a; uniform vec3 k; uniform vec2 px;\nvoid main(){ vec4 c = texture2D(t, v);\n if (k.x > 0.) { float s = 0.; for (float i = -1.; i < 2.; i++) for (float j = -1.; j < 2.; j++) s += texture2D(a, v + vec2(i, j) * px).r; c.rgb = c.rgb * (1. - min(.35, s / 9. * k.x * .5)) + k * s / 9.; } gl_FragColor = c; }" }))
  constructor(private scene: THREE.Scene, private cam: THREE.PerspectiveCamera) {}
  light(sun: THREE.DirectionalLight, air: Shafts) { this.air = air; this.sun = sun }
  setSize(w: number, h: number) { this.w = Math.round(w); this.h = Math.round(h); this.whole.setSize(this.w, this.h); this.scale(this.part) }
  /** how much of the full size is really drawn, along each side */
  scale(part: number) { this.part = part; const w = Math.max(4, Math.round(this.w * part)), h = Math.max(4, Math.round(this.h * part)); this.rt.setSize(w, h); this.mid.setSize(w, h); this.air?.setSize(w, h) }
  dispose() { this.air?.dispose(); this.rt.depthTexture?.dispose(); this.rt.dispose(); this.mid.dispose(); this.whole.dispose(); this.quad.dispose() }
  render(r: THREE.WebGLRenderer) {
    U.frame.value = (U.frame.value + 1) % 64; this.whole.before(this.cam, this.rt.width, this.rt.height); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); const u = (this.quad.material as THREE.ShaderMaterial).uniforms, on = this.glow > 0 && this.air?.render(r, this.rt.depthTexture!, this.cam, this.sun!); u.t.value = this.rt.texture; if (on) { u.a.value = this.air!.rt.texture; u.px.value.set(1.2 / this.air!.rt.width, 1.2 / this.air!.rt.height); u.k.value.set(this.tone.r, this.tone.g, this.tone.b).multiplyScalar(this.glow) } else u.k.value.set(0, 0, 0); let seen = this.rt.texture; if (on) { r.setRenderTarget(this.mid); this.quad.render(r); seen = this.mid.texture } this.whole.after(this.cam); return this.whole.render(r, this.rt, seen, this.cam)
  }
}

/** soft light from the whole sky, folded into nine numbers instead of a texture lookup per pixel */
function skyProbe(t: THREE.DataTexture) {
  const { width: w, height: h, data } = t.image as unknown as { width: number; height: number; data: Uint16Array | Float32Array }, sh = new THREE.SphericalHarmonics3(), d = new THREE.Vector3(), basis = new Array(9).fill(0) as number[], half = data instanceof Uint16Array; let sum = 0; const k = 8
  for (let y = 0; y < h; y += k) for (let x = 0; x < w; x += k) { const v = ((y + 0.5) / h - 0.5) * Math.PI, u = ((x + 0.5) / w - 0.5) * 2 * Math.PI, i = (y * w + x) * 4, a = Math.cos(v), f = (j: number) => Math.min(14, half ? THREE.DataUtils.fromHalfFloat(data[i + j]) : data[i + j]); d.set(Math.cos(v) * Math.cos(u), -Math.sin(v) * (t.flipY ? 1 : -1), Math.cos(v) * Math.sin(u)); THREE.SphericalHarmonics3.getBasisAt(d, basis); for (let j = 0; j < 9; j++) { sh.coefficients[j].x += f(0) * basis[j] * a; sh.coefficients[j].y += f(1) * basis[j] * a; sh.coefficients[j].z += f(2) * basis[j] * a } sum += a }
  sh.scale((4 * Math.PI) / sum); return new THREE.LightProbe(sh, 1)
}

type Key = { p: V3; look: V3; fov?: number; stop?: number }
/** the walk, step by step; stop = chapter number */
const WALK: Key[] = [
  { p: [1.5, 15.5, 54], look: [-2, 14.6, 0], fov: 46, stop: 0 }, { p: [0.6, 8.6, 47.5], look: [-1, 6, 5], fov: 50 }, { p: [0.1, 1.72, 40], look: [-0.2, 2.7, 10] }, { p: [0, 1.7, 29.5], look: [-1.5, 4, 0] }, { p: [-0.4, 1.7, 19.4], look: [-5, 6, -13], fov: 58 }, { p: [-6.8, 1.75, 9.3], look: [-17, 3.9, 7.4], fov: 58, stop: 1 }, { p: [-12.8, 1.7, 9.5], look: [-24, 2.0, 9.4] }, { p: [-17.1, 1.66, 9.46], look: [-30, 1.85, 9.8] }, { p: [-20.6, 1.68, 9.7], look: [-31, 1.9, 9.6] },
  // low by the plinth of the chaitya, then slowly up its whole height
  { p: [-27.9, 0.62, 14.9], look: [-30.0, 0.95, 13.3], fov: 50 }, { p: [-27.0, 0.5, 15.2], look: [-30.9, 2.9, 12.7], fov: 56 }, { p: [-25.9, 0.42, 15.6], look: [-31, 4.35, 12.6], fov: 64, stop: 2 },
  { p: [-23.9, 1.72, 12.2], look: [-30.6, 1.95, 4.8], fov: 60, stop: 3 }, { p: [-20.6, 1.68, 9.9], look: [-10, 1.8, 9.6] }, { p: [-17.1, 1.66, 9.46], look: [-6, 1.9, 9.2] }, { p: [-9, 1.7, 9.2], look: [8, 2.2, 7] }, { p: [8.15, 1.72, 8.2], look: [16, 1.42, 8.0], fov: 54, stop: 4 }, { p: [3.4, 1.7, 1.4], look: [-7, 10, -14], fov: 62 },
  { p: [-7, 1.75, 8.6], look: [-7, 10.9, -12], fov: 64, stop: 5 }, { p: [-7, 3.5, -5.1], look: [-7, 11, -14], fov: 62 }, { p: [-7, 7.0, -8.0], look: [-7, 12, -15], fov: 60 }, { p: [-7, 10.1, -10.7], look: [3, 5, 10], fov: 62 }, { p: [-6.4, 6.6, -4.4], look: [4, 1.6, 6], fov: 58 }, { p: [-2.6, 2.6, 3.4], look: [4.6, 1.6, 4.8], fov: 55 }, { p: [3.05, 1.6, 9.0], look: [4.75, 1.95, 3.6], fov: 52, stop: 6 },
]
/** the opening: over the roofs with the pigeons, down towards the square. Seconds, place, where to look */
const OPENING: { p: V3; look: V3; fov: number }[] = [{ p: [31, 33, 88], look: [-46, 40, -120], fov: 40 }, { p: [22, 27.5, 76], look: [-24, 27, -60], fov: 42 }, { p: [9, 20.5, 63], look: [-7, 18, -14], fov: 44 }], OPEN_S = 11
/** the last picture, once the lamp is lit: a few steps back and up, so the whole square is in it */
const LAST: { p: V3; look: V3 } = { p: [5.6, 2.5, 13.4], look: [0.9, 5.2, -2] }
const STOPS = WALK.flatMap((k, i) => (k.stop === undefined ? [] : [i]))

export type TownOptions = { base?: string; font: string; reduced: boolean; coarse: boolean; onProgress: (p: number) => void; onChapter: (i: number) => void; onPick: (id: string) => void; onTime: (time: Time) => void; /** the opening shot has ended */ onOpened: () => void; /** between two stops */ onTravel: (on: boolean) => void; /** the browser took the 3D away, mostly for want of memory */ onLost: () => void; /** use the light models, whatever the machine */ light?: boolean }
/** the browser gives no 3D at all: it is switched off, or it was after too many crashes */
export class NoWebGL extends Error {}
export type Town = Awaited<ReturnType<typeof createTown>>

export async function createTown(canvas: HTMLCanvasElement, o: TownOptions) {
  // asked for here and not by three, which would report a browser without 3D as an error of the page
  const gl = canvas.getContext("webgl2", { alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" }); if (!gl) throw new NoWebGL("no WebGL")
  const tier = o.light || o.coarse || (navigator.hardwareConcurrency ?? 8) < 6 ? 1 : 2, r = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, powerPreference: "high-performance", stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.45; r.info.autoReset = false
  r.debug.checkShaderErrors = process.env.NODE_ENV !== "production" || location.hash.includes("shaders") // asking for errors makes the page wait for every shader in turn
  canvas.addEventListener("webglcontextlost", () => { if (!dead) o.onLost() }, { once: true })
  let dead = false, W = 1, H = 1; const best = () => Math.min(devicePixelRatio || 1, tier > 1 ? 2 : 1.25); let ratio = best(), part = tier > 1 ? 1 : 0.75
  const air = tier > 1 ? new Shafts() : null; air?.warm(r)
  const packer = new Packer(r)
  const A = await loadAssets(o.base ?? "/town", tier > 1, Math.min(tier > 1 ? 16 : 8, r.capabilities.getMaxAnisotropy()), (p) => o.onProgress(p * 0.7), (t, normal) => { r.initTexture(t); if (normal !== undefined) packer.pack(t, normal) }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, 0.12, 1300), breathe = () => new Promise((f) => setTimeout(f, 0))
  const pm = new THREE.PMREMGenerator(r), env = pm.fromEquirectangular(A.hdr).texture; pm.dispose()
  const probe = skyProbe(A.hdr), dusky = probe.sh.clone(), clearSky = probe.sh.clone(); /* the same light with the red taken out, for the middle of the day */ clearSky.coefficients.forEach((c, i) => { const l = c.x * 0.3 + c.y * 0.55 + c.z * 0.15; if (i) c.set(l * 0.3, l * 0.34, l * 0.4); else c.set(l * 0.95, l * 1.05, l * 1.25) }); scene.add(probe); A.hdr.dispose(); const shiny = [A.mats.brass, A.mats.gold, A.models.gate[0].mat, A.mats.carve] as THREE.MeshStandardMaterial[]; for (const m of shiny) m.envMap = env; for (const n of ["lamp", "karuwa", "brasspot", "lakhey"]) A.models[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.envMap = env; shiny.push(m) }); const mood = (n: number, d = 0) => { probe.sh.copy(dusky).lerp(clearSky, d); probe.intensity = 1 - 0.95 * n; for (const m of shiny) m.envMapIntensity = (m.metalness > 0.7 ? 1.35 : 1) * (1 - 0.93 * n) * (1 - 0.45 * d) }; mood(0); await breathe()
  const sky = buildSky(scene, A, tier), valley = [...scene.children], square = buildSquare(scene, A, tier, o.font); o.onProgress(0.78); await breathe(); plantTrees(scene, A, tier, square.lots); const life = buildLife(scene, A, square, tier, o.font); o.onProgress(0.84); await breathe()
  const main = new TownPass(scene, cam), last = new Finish(), { bloom } = last, grade = last.m; if (air) main.light(sky.sun, air); const comp = { main, last, render() { last.render(r, main.render(r)) } }
  const forest = plantForest(r, scene, A, tier > 1 ? 6400 : 2300, sky.ridges), sound = createSound(o.base); sky.set(0); forest.set(0); { const seen = new Set<THREE.Object3D>([...valley, ...square.open]); scene.traverse((q) => { if (seen.has(q) || (q as THREE.Light).isLight || (q.type === "Mesh" && q.renderOrder < 0)) q.layers.enable(1) }); scene.children[scene.children.length - 1].layers.enable(1) }
  const host = canvas.parentElement!, size = () => { W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight; r.setPixelRatio(ratio); r.setSize(W, H, false); main.setSize(W * ratio, H * ratio); last.setSize(W * ratio, H * ratio); cam.aspect = W / H }; main.scale(part); size()
  /* stone and planks are drawn from once more, when the lettering has its font */ await packer.all(scene, [A.mats.stone.map!, A.mats.planks.map!], [A.clouds, A.peaks, A.hills, A.moon], breathe)
  r.setRenderTarget(main.rt); cam.position.set(1.5, 15, 54); cam.lookAt(0, 5, 0); await r.compileAsync(scene, cam); r.setRenderTarget(null); o.onProgress(1)

  // ---- the walk
  const angles = (p: V3 | THREE.Vector3, l: V3): [number, number] => { const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z], dx = l[0] - x, dy = l[1] - y, dz = l[2] - z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))] }
  const view = WALK.map((k) => angles(k.p, k.look)); for (let i = 1; i < view.length; i++) { while (view[i][0] - view[i - 1][0] > Math.PI) view[i][0] -= 2 * Math.PI; while (view[i][0] - view[i - 1][0] < -Math.PI) view[i][0] += 2 * Math.PI }
  const at = new THREE.Vector3(), cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), sample = (t: number, f: (i: number) => number) => { const i = Math.min(WALK.length - 2, Math.floor(t)), q = t - i, g = (k: number) => f(Math.max(0, Math.min(WALK.length - 1, k))); return cr(g(i - 1), g(i), g(i + 1), g(i + 2), q) }
  const END = WALK.length - 1; let shaded = false, room = 1, roomGoal = 1, t = 0, goal = 0, speedCap = 1.5, chapter = 0, idle = 0, night = 0, nightGoal = 0, noon = 0, noonGoal = 0, time = "evening" as Time, light = "evening" as Time /* what comes back when the lamp goes out */, fade = 0, fadeGoal = 1, credits = false, before = "evening" as Time, tc = 0, mx = 0, my = 0, sx = 0, sy = 0, drag = 0, yawDrag = 0, pitchDrag = 0, basePitch = 0, held = 0, running = true, clock = performance.now(), heavy = 0, frames = 0, spent = 0, still = 0, resting = false, glow = true, floor = tier > 1 ? 0.85 : 0.6 /* the owner wants detail before speed */,  wait = 5, cool = 0, focus = null as Spot | null, focusOf = null as Spot | null, fw = 0, panelX = 0, panelY = 0, step = 0, touching = false, reduced = o.reduced, after: (() => void) | null = null, open = o.reduced ? 1 : 0, hurry = false, opened = o.reduced, vel = 0, linger = 0, roll = 0, lastYaw = 0, travel = false, sinceOpen = 0, dusk = 0, steady = 0, rolling = false, applied = -1, appliedDay = -1, lit = 0, passed = false
  const cut = (f: () => void) => { fadeGoal = 0; after = f }, clampT = (x: number) => Math.max(0, Math.min(END, x))
  const nearest = (x: number) => STOPS.reduce((b, s, i) => (Math.abs(s - x) < Math.abs(STOPS[b] - x) ? i : b), 0)
  // ---- looking at one thing from every side
  let oa = 0, oaTo = 0, oe = 0, oeTo = 0, or = 1, orTo = 1, handled = false, alone = false, lift = 1, spun = null as THREE.Object3D | null, reshade = 0
  const setAlone = (on: boolean) => { if (alone === on) return; alone = on; cam.layers.set(on ? 1 : 0); sky.sun.shadow.needsUpdate = true }, home = new THREE.Vector3(), box = new THREE.Box3(), stage = square.stage, settle = () => { if (!spun) return; spun.rotation.y = 0; spun.position.copy(home); stage.visible = false; reshade = 0.01; spun = null }, raise = (m: THREE.Object3D) => { box.setFromObject(m); stage.scale.set(box.max.x - box.min.x + 0.12, 1, box.max.z - box.min.z + 0.12); home.copy(m.position); m.position.set(stage.position.x, 0.5, stage.position.z); stage.visible = true; reshade = 0.01; spun = m }
  const aimAt = (s: Spot | null) => { focus = s; const q = s?.orbit; settle(); if (!s) return; if (q) { oa = oaTo = 0; lift = q.rise && !reduced ? 0 : 1; oe = oeTo = q.el; or = orTo = q.r * (W < H ? 1.25 : 1); handled = false; if (q.turn) raise(q.turn) } goal = STOPS[s.chapter]; speedCap = 3 }
  const orbit = (s: Spot, dt: number) => { const q = s.orbit!; if (!handled && !reduced) oaTo += dt * 0.22; const k = Math.min(1, dt * 9); oa += (oaTo - oa) * k; const az = q.az + (q.turn ? 0 : -oa); lift = Math.min(1, lift + (dt / (q.rise ?? 1)) * (handled ? 5 : 1)); if (lift < 1) oaTo -= dt * 0.12; oeTo = Math.max(q.lo(az, or), Math.min(q.hi, oeTo)); oe += (oeTo - oe) * k; or += (orTo - or) * k; if (q.turn) { q.turn.rotation.y = stage.rotation.y = oa; if (Math.abs(oaTo - oa) > 0.002) reshade = 0.3 } const e = Math.max(oe, q.lo(az, or)), h = Math.cos(e) * or; s.cam = [q.c[0] + Math.sin(az) * h, q.c[1] + Math.sin(e) * or, q.c[2] + Math.cos(az) * h]; s.look = lift < 1 ? [q.c[0], q.c[1] - 2.7 * (1 - lift * lift * (3 - 2 * lift)), q.c[2]] : q.c }
  const turnBy = (da: number, de: number) => { handled = true; oaTo += da; oeTo += de }, zoomBy = (k: number) => { const q = focus?.orbit; if (q) { handled = true; orTo = Math.max(q.near, Math.min(q.far, orTo * k)) } }
  const markers = new Map<string, HTMLElement>(), pv = new THREE.Vector3(), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), aim = new THREE.Vector3()

  /** leaves room for the narration on the left at the stops where it would cover something */
  const storyShift = (x: number) => { const f = (s: number, k: number) => k * Math.max(0, 1 - Math.abs(x - s) / 2); return Math.max(f(STOPS[1], 0.15), f(STOPS[2], 0.13), f(STOPS[3], 0.07), f(STOPS[4], 0.165), f(STOPS[5], 0.12), f(STOPS[6], 0.13)) }
  const setTime = (to: Time, at = reduced) => { if (to === time) return; time = to; if (to !== "night") light = to; nightGoal = to === "night" ? 1 : 0; noonGoal = to === "day" ? 1 : 0; if (at) { night = nightGoal; noon = noonGoal } o.onTime(to) }, setNight = (on: boolean) => { sound.bell(on ? 0.8 : 1.1); setTime(on ? "night" : light) }
  const level = [part, part] // walking, resting
  const frame = () => {
    if (dead) return; requestAnimationFrame(frame); const now = performance.now(), raw = now - clock; clock = now; if (!running) return; const dt = Math.min(raw / 1000, 0.06); U.time.value += reduced ? dt * 0.25 : dt
    fade += Math.sign(fadeGoal - fade) * Math.min(Math.abs(fadeGoal - fade), dt * (after || fadeGoal ? 2.2 : 1.6)); if (after && fade <= 0) { const f = after; after = null; f(); yawDrag = pitchDrag = 0; fadeGoal = 1 } grade.uniforms.uFade.value = fade * fade * (3 - 2 * fade)
    if (night !== nightGoal) night += Math.sign(nightGoal - night) * Math.min(Math.abs(nightGoal - night), dt / 5.5); if (noon !== noonGoal) noon += Math.sign(noonGoal - noon) * Math.min(Math.abs(noonGoal - noon), dt / 4.5)
    { const q = Math.max(0, Math.min(1, (t - STOPS[3]) / (END - STOPS[3]))), late = 0.37 * q * q * (3 - 2 * q); dusk += (late - dusk) * (reduced ? 1 : Math.min(1, dt * 1.5)); if (Math.abs(late - dusk) < 0.0005) dusk = late; const m = night * night * (3 - 2 * night), dn = noon * noon * (3 - 2 * noon), du = dusk * (1 - dn), e = du + (1 - du) * m; if (Math.abs(e - applied) > 0.0008 || Math.abs(dn - appliedDay) > 0.0008 || ((e !== applied || dn !== appliedDay) && (m === 0 || m === 1) && dusk === late)) { applied = e; appliedDay = dn; sky.set(e, dn); forest.set(e, dn); mood(e, dn) } } const n = U.night.value, dy1 = U.day.value * (1 - n)
    U.wind.value = (reduced ? 0.06 : 0.5 + 0.15 * n) * (0.85 + 0.25 * Math.sin(U.time.value * 0.21) + 0.12 * Math.sin(U.time.value * 0.53)); main.glow = glow ? (n < 0.5 ? 0.5 * (1 - n * 2) * (1 - 0.86 * dy1) : (n - 0.5) * 0.024) : 0; main.tone.set(n < 0.5 ? (dy1 > 0.5 ? 0xe8f0ff : 0xffc48c) : 0x7f9fd8); bloom.enabled = glow; bloom.strength = 0.13 + 0.18 * n - 0.05 * dy1; bloom.threshold = 1.25 - 0.6 * n; r.toneMappingExposure = 1.45 + 0.25 * n - 0.1 * dy1
    if (focus?.orbit) orbit(focus, dt); if (reshade > 0) { reshade -= dt; if (reshade <= 0) sky.sun.shadow.needsUpdate = true }
    if (!focus && !credits) { idle += dt; if (idle > 0.55 && !touching) { const s = STOPS[nearest(goal)]; if (Math.abs(goal - s) < 0.45) goal += (s - goal) * Math.min(1, dt * 2.5) } }
    const d = goal - t, wish = Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-dt * 3)), (/* the climb up the chaitya takes its time */ !reduced && Math.abs(goal - STOPS[2]) < 0.45 && d > 0 && t > STOPS[2] - 2.2 ? 0.48 : speedCap) * dt) / Math.max(dt, 0.001); vel = reduced || Math.abs(wish) < Math.abs(vel) || wish * vel < 0 ? wish : vel + (wish - vel) * (1 - Math.exp(-dt * 2.6)); const mv = vel * dt; t = clampT(t + mv); /* steps off gently, arrives gently */ const c = nearest(t); if (c !== chapter && !credits) { chapter = c; o.onChapter(c) }
    sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3); if (!touching) { held += dt; const back = Math.exp(-dt * (Math.abs(vel) > 0.12 || focus ? 1.8 : /* stay with what they are looking at, then drift home */ held > 8 ? 0.5 : 0)); yawDrag *= back; pitchDrag *= back }
    at.set(sample(t, (i) => WALK[i].p[0]), sample(t, (i) => WALK[i].p[1]), sample(t, (i) => WALK[i].p[2])); let yaw = sample(t, (i) => view[i][0]), pitch = sample(t, (i) => view[i][1]), fov = sample(t, (i) => WALK[i].fov ?? 56); step += Math.abs(mv) * 9; if (!reduced) at.y += Math.sin(step) * 0.022 * Math.min(1, Math.abs(mv / dt || 0))
    fw += ((focus ? 1 : 0) - fw) * (reduced ? 1 : 1 - Math.exp(-dt * 3.4)); if (focus) focusOf = focus; if (focusOf && fw > 0.001) { const k = fw, f = focusOf, [fy, fp] = angles(f.cam, f.look); let dy = fy - yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; at.lerp(aim.set(...f.cam), k); yaw += dy * k; pitch += (fp - pitch) * k; fov += (50 - fov) * k }
    if (W < H && !credits) { const back = (Math.max(0, 1 - Math.abs(t - STOPS[1])) + 7 * Math.max(0, 1 - Math.abs(t - STOPS[4])) + 8.5 * Math.max(0, 1 - Math.abs(t - STOPS[5]))) * (1 - fw); at.x += Math.sin(yaw) * back; at.z += Math.cos(yaw) * back } // upright phones step back to fit the wide stops
    if (credits) { tc += dt * (reduced ? 0 : 1); const a = tc * 0.018; at.set(3 + Math.sin(a) * 15, 17.5 - Math.min(3.5, tc * 0.035), 44 - Math.min(16, tc * 0.16)); [yaw, pitch] = angles(at.clone(), [-6, 15.5, -30]); fov = 50 }
    const look = (reduced ? 0.25 : 1) * (focus?.orbit ? 1 - 0.8 * fw : 1); 
    // the opening, the last picture, and the small movements of a camera held by a person
    if (!opened) { steady = raw < 110 ? steady + 1 : 0; if (steady > 4 || U.time.value > 2) rolling = true; /* wait for the first pictures to come smoothly */ if (rolling) open = Math.min(1, open + dt / (hurry ? 1.6 : OPEN_S)); if (!passed && open > 0.012) { passed = true; aim.set(OPENING[0].look[0] - OPENING[0].p[0], 0, OPENING[0].look[2] - OPENING[0].p[2]).normalize(); life.pass(at.set(...OPENING[0].p), aim); at.set(...WALK[0].p) }
      const e = open * open * open * (open * (6 * open - 15) + 10), q = e * 3, i = Math.min(2, Math.floor(q)), f = q - i, K = (j: number) => { const v = j < 0 ? OPENING[0] : j > 2 ? WALK[0] : OPENING[j]; const [a, b] = angles(v.p, v.look); return [...v.p, a, b, v.fov ?? 46] }, [a, b, c2, d2] = [K(i - 1), K(i), K(i + 1), K(i + 2)], g = (j: number) => cr(a[j], b[j], c2[j], d2[j], f), k = 1 - Math.min(1, Math.abs(t - STOPS[0]) * 1.2); at.lerp(aim.set(g(0), g(1), g(2)), k); yaw += (g(3) - yaw) * k; pitch += (g(4) - pitch) * k; fov += (g(5) - fov) * k; if (open >= 1) { opened = true; o.onOpened() } }
    { const want = nightGoal > 0.5 && chapter === 6 && !credits && Math.abs(t - END) < 0.6 ? 1 : 0; lit = reduced ? want : lit + Math.sign(want - lit) * Math.min(Math.abs(want - lit), dt / (want ? 6.5 : 2.5)); if (lit > 0 && !credits) { const k = lit * lit * (3 - 2 * lit) * (1 - fw), [ly2, lp] = angles(LAST.p, LAST.look); at.lerp(aim.set(...LAST.p), k); let dy = ly2 - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * k; pitch += (lp - pitch) * k; fov += (54 - fov) * k } }
    { const T = U.time.value, go = Math.min(1, Math.abs(vel)); linger = go < 0.02 && !focus && !credits && opened ? linger + dt : linger * Math.exp(-dt * 1.6); let dy = (yaw - lastYaw) / Math.max(dt, 0.001); lastYaw = yaw; if (Math.abs(dy) > 3) dy = 0; roll += (Math.max(-0.02, Math.min(0.02, dy * 0.03)) - roll) * Math.min(1, dt * 2.2)
      if (!reduced) { const settle2 = 1 - Math.exp(-linger / 8); fov *= 1 - 0.06 * settle2; fov += 2.5 * go * (1 - fw); yaw += Math.sin(T * 0.13) * 0.009 * settle2 + (Math.sin(T * 0.71) + Math.sin(T * 1.13 + 2)) * 0.0007; pitch += (Math.sin(T * 0.83 + 1) + Math.sin(T * 1.31)) * 0.0006 } }
    // the sun goes down a little with every step, and a little by itself while you stand and watch
    { sinceOpen += opened && !credits ? dt : 0; const e = opened ? 0 : 1 - open * open * (3 - 2 * open), el = ((11.7 + 3.4 * e - Math.min(1.5, sinceOpen / 60) - t * 0.34 - 5.5 * Math.min(1, night * 2.4)) * Math.PI) / 180, az = 0.012; U.disc.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) }
    { const far = !credits && opened && !focus && Math.abs(t - STOPS[nearest(t)]) > 0.42 && Math.abs(vel) > 0.12; if (far !== travel) { travel = far; o.onTravel(far) } }
    basePitch = pitch; { const k = credits ? 0 : 1 - fw; yaw += -sx * 0.11 * look + yawDrag * k; pitch += -sy * 0.06 * look; if (pitchDrag) pitch = Math.max(Math.min(pitch, LOW), Math.min(Math.max(pitch, HIGH), pitch + pitchDrag * k)) } const wide = cam.aspect, hf = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * wide), minH = (focusOf && fw > 0.5 ? 36 : 50) * (Math.PI / 180); cam.fov = hf < minH ? Math.min(82, (2 * Math.atan(Math.tan(minH / 2) / wide) * 180) / Math.PI) : fov
    cam.position.copy(at); cam.rotation.set(pitch, yaw, reduced ? 0 : roll, "YXZ"); room += (roomGoal - room) * (reduced ? 1 : 1 - Math.exp(-dt * 2.6)); if (Math.abs(roomGoal - room) < 0.002) room = roomGoal; const sway = credits || W < 760 ? 0 : room * storyShift(t) * W * (1 - fw) * (1 - lit * 0.4), rise = credits || W >= 760 ? 0 : room * H * (0.12 + 0.045 * Math.max(0, 1 - Math.abs(t - STOPS[5]))) * (1 - fw); if (fw > 0.01 || sway || rise) cam.setViewOffset(W, H, panelX * fw - sway, panelY * fw + rise, W, H); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); { pv.copy(U.disc.value).multiplyScalar(600).add(cam.position).project(cam); const edge = Math.max(Math.abs(pv.x), Math.abs(pv.y)); (grade.uniforms.uSunP.value as THREE.Vector4).set(pv.x * 0.5 + 0.5, pv.y * 0.5 + 0.5, pv.z < 1 ? Math.max(0, 1 - n * 2.4) * (1 - dy1) * Math.min(1, Math.max(0, (1.02 - edge) * 8)) : 0, cam.aspect) }
    { life.look(yaw, opened && !focus && !credits && Math.abs(vel) < 0.3); life.tick(U.time.value, n, at, sky.sun.shadow.needsUpdate, dt, Math.abs(vel) * 6, reduced); for (const w of life.heard) sound.wings(w) } sound.set(n, Math.max(0, 1 - at.distanceTo(aim.set(-33, 1, 5)) / 16))
    const close = Math.max(0, 1 - Math.abs(t - STOPS[chapter]) * 3); for (const s of life.spots) { const el = markers.get(s.id); if (!el) continue; const on = s.chapter === chapter && close > 0.05 && !focus && !credits && opened && !fadeOff(); pv.copy(s.at).project(cam); const vis = on && pv.z < 1 && Math.abs(pv.x) < 0.97 && Math.abs(pv.y) < 0.93; el.style.opacity = vis ? String(close) : "0"; el.style.visibility = vis ? "visible" : "hidden"; if (vis) el.style.transform = `translate(${((pv.x + 1) / 2) * W}px, ${((1 - pv.y) / 2) * H}px)` }
    // resolution: a little softer while walking if the machine needs it, as sharp as it can manage whenever you stop to look
    if (!(window as { LOCK_QUALITY?: number }).LOCK_QUALITY) {
      still = Math.abs(mv) < 0.0015 && (fw < 0.02 || fw > 0.98) ? still + dt : 0; cool -= dt; const rest = still > 0.4, least = rest ? (tier > 1 ? 1 : 0.75) : floor /* a view that stands still is worth more than speed */, use = (q: number) => { q = Math.max(least, Math.min(1, q)); if (Math.abs(q - part) > 0.02) { part = q; main.scale(q) } }
      if (rest !== resting) { resting = rest; frames = spent = 0; use(level[rest ? 1 : 0]) }
      else if (raw < 250) { frames++; spent += raw; if (spent > 1500) { const ms = spent / frames, limit = rest ? 34 : 25, i = rest ? 1 : 0; frames = spent = 0
        if (ms > limit) { heavy = part <= least + 0.02 && ms > (tier > 1 ? 110 : 60) ? heavy + 1 : 0; level[i] = Math.max(least, part * Math.max(0.8, Math.sqrt(limit / ms))); wait = Math.min(60, wait * 2); cool = wait; use(level[i]); if (heavy > 2) { heavy = 0; if (ratio > 1) { ratio = Math.max(1, ratio * 0.8); size() } else glow = false } }
        else if (ms < (rest ? 30 : 18.5) && cool <= 0 && part < 0.98) { level[i] = Math.min(1, part * 1.12); cool = wait; use(level[i]) } } }
    }
    r.info.reset(); if (!alone && (at.y < 11 || !shaded)) { shaded = true /* once at least: nothing that reads this picture can be drawn before it exists */; life.people.shadows(r, cam, sunward.copy(sky.sun.position).sub(sky.sun.target.position).normalize()); } comp.render()
  }
  const fadeOff = () => fade < 0.5, sunward = new THREE.Vector3()
  // ---- input
  const off: (() => void)[] = [], listen = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, k: K, f: (e: HTMLElementEventMap[K]) => void, op?: AddEventListenerOptions) => { el.addEventListener(k, f as EventListener, op); off.push(() => el.removeEventListener(k, f as EventListener)) }
  const push = (d: number) => { if (!opened) { hurry = true; return } if (focus || credits || after) return; idle = 0; speedCap = 1.7; goal = clampT(goal + d); if (Math.abs(goal - t) > 2.4) goal = t + Math.sign(goal - t) * 2.4 }
  /** drag sideways to look round, up to look up at the roofs and the sky */
  const lookBy = (dx: number, dy: number) => { if (focus || credits || !opened) return; held = 0; yawDrag = Math.max(-1.1, Math.min(1.1, yawDrag + dx * 0.0032)); pitchDrag = Math.max(LOW - basePitch, Math.min(HIGH - basePitch, pitchDrag - dy * 0.0032)) }
  const pickAt = (x: number, y: number) => { const b = canvas.getBoundingClientRect(); mouse.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2); ray.setFromCamera(mouse, cam); const list = life.spots.filter((s) => s.chapter === chapter), left = chapter === 5 ? square.statues.map((p) => p[1]) : []; if (Math.abs(t - STOPS[chapter]) > 0.5) return null; const h = ray.intersectObjects([...list.map((s) => s.hit), ...left], true)[0]; return h ? list.find((s) => s.hit === h.object || s.id === h.object.userData.spot) ?? null : null }
  let lx = 0, ly = 0, moved = 0, spread = 0; const fingers = new Map<number, [number, number]>(), gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
  listen(host, "wheel", (e) => { if ((e.target as HTMLElement).closest("[data-scroll]")) return; e.preventDefault(); if (focus?.orbit) return zoomBy(Math.exp(Math.max(-90, Math.min(90, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * 0.0016)); push(Math.max(-0.5, Math.min(0.5, (e.deltaMode ? e.deltaY * 30 : e.deltaY) * 0.0034))) }, { passive: false })
  listen(canvas, "pointerdown", (e) => { hurry = true; touching = true; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) spread = gap(); lx = e.clientX; ly = e.clientY; moved = 0; drag = e.pointerType === "mouse" ? 0 : 1; canvas.setPointerCapture(e.pointerId) })
  listen(window, "pointermove", (e) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1 } if (touching && fingers.size === 2 && fingers.has(e.pointerId)) { const [fx, fy] = fingers.get(e.pointerId)!; lookBy((e.clientX - fx) / 2, (e.clientY - fy) / 2); fingers.set(e.pointerId, [e.clientX, e.clientY]); const d = gap(); moved += 9; zoomBy(spread / Math.max(20, d)); spread = d; lx = e.clientX; ly = e.clientY } else if (touching) { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (focus?.orbit) turnBy(dx * 0.0075, dy * 0.005); if (!focus && !credits) { lookBy(dx, drag ? 0 : dy); if (drag) push(-dy * 0.0085) } } else if (e.target === canvas) canvas.style.cursor = focus?.orbit ? "grab" : !focus && !credits && pickAt(e.clientX, e.clientY) ? "pointer" : "" })
  listen(window, "pointerup", (e) => { fingers.delete(e.pointerId); if (!touching) return; if (fingers.size) { [lx, ly] = [...fingers.values()][0]; return } touching = false; if (moved < 8 && e.target === canvas) { if (credits) return; const s = focus ? null : pickAt(e.clientX, e.clientY); if (s) o.onPick(s.id); else if (focus && !focus.orbit) o.onPick("") } }); listen(window, "pointercancel", (e) => { fingers.delete(e.pointerId); touching = fingers.size > 0 })
  const ro = new ResizeObserver(size); ro.observe(host); const vis = () => { running = !document.hidden; clock = performance.now() }; document.addEventListener("visibilitychange", vis)
  frame()

  const api = {
    r, cam, scene, comp, U, stops: STOPS, spots: life.spots,
    get t() { return t }, get night() { return night }, get day() { return noon }, get time() { return time }, people: life.people,
    /** view(x, y, z, lookX, lookY, lookZ) for checking a spot by eye */
    debug(p: V3, l: V3) { focus = { id: "debug", at: new THREE.Vector3(), chapter: 0, label: "", cam: p, look: l, hit: new THREE.Object3D() }; fw = 1; panelX = panelY = 0; if (!opened) { opened = true; open = 1; o.onOpened() } },
    walk: push,
    look: lookBy, callBirds: life.callBirds,
    turn: turnBy, zoom: zoomBy,
    goTo(i: number, slow = false) { hurry = true; const held = alone || !!spun; if (!held) aimAt(null); idle = 9; const s = STOPS[Math.max(0, Math.min(STOPS.length - 1, i))]; if (reduced || held || Math.abs(s - t) > 8.5) cut(() => { setAlone(false); aimAt(null); if (reduced || held) fw = 0; t = goal = s }); else { speedCap = slow ? Math.max(0.85, Math.abs(s - t) / 6.2) : Math.max(1.5, Math.abs(s - t) / 3.6); goal = s } },
    jump(x: number) { if (!opened) { opened = true; open = 1; o.onOpened() } t = goal = x; idle = 9 },
    /** cuts the opening short */
    hurry() { hurry = true },
    /** plays the opening again */
    replay() { t = goal = 0; vel = 0; if (!reduced) { open = 0; hurry = opened = passed = false } },
    focus(id: string | null, px = 0, py = 0) { panelX = px; panelY = py; const s = id ? (life.spots.find((k) => k.id === id) ?? null) : null; if (s) sound.knock(); const solo = !!s?.orbit?.alone, staged = !!s?.orbit?.turn; if (solo !== alone || staged || spun) cut(() => { setAlone(solo); aimAt(s); fw = solo || staged ? 1 : 0; if (s) t = goal = STOPS[s.chapter] }); else aimAt(s) },
    setNight, setTime(to: Time) { if (to !== time) sound.bell(to === "night" ? 0.8 : 1.1); setTime(to) }, setReduced(v: boolean) { reduced = v }, /** the story is on screen, so the view leaves room for it */ setRoom(v: boolean) { roomGoal = v ? 1 : 0 },
    credits(on: boolean) { if (on) cut(() => { setAlone(false); aimAt(null); fw = 0; before = time; credits = true; tc = 0; setTime("night", true) }); else cut(() => { credits = false; setTime(before, true) }) },
    marker(id: string, el: HTMLElement | null) { if (el) markers.set(id, el); else markers.delete(id) },
    sound: (v: boolean) => sound.toggle(v), bell: () => sound.bell(),
    dispose() { dead = true; life.people.dispose(); off.forEach((f) => f()); ro.disconnect(); document.removeEventListener("visibilitychange", vis); sound.dispose(); scene.traverse((q) => { const m = q as THREE.Mesh; m.geometry?.dispose?.(); for (const k of [m.material].flat()) { if (!k) continue; for (const x of Object.values(k)) if (x instanceof THREE.Texture) x.dispose(); k.dispose?.() } }); main.dispose(); last.dispose(); r.dispose() },
  }
  return api
}
