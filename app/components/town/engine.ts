// Runs the town: rendering, the walk, day and night, picking, credits.
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js"
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { buildLife, plantForest, type Spot } from "./life"
import { loadAssets, U } from "./materials"
import { buildSky } from "./sky"
import { createSound } from "./sound"
import { buildSquare } from "./square"
import type { V3 } from "./kit"

/** draws the town into its own multisampled target, so the effects that follow stay cheap */
class TownPass extends Pass {
  readonly rt: THREE.WebGLRenderTarget
  private quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: "varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, v); }" }))
  constructor(private scene: THREE.Scene, private cam: THREE.Camera, samples: number) { super(); this.needsSwap = false; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }) }
  setSize(w: number, h: number) { this.rt.setSize(w, h) }
  dispose() { this.rt.dispose(); this.quad.dispose() }
  render(r: THREE.WebGLRenderer, _write: THREE.WebGLRenderTarget, target: THREE.WebGLRenderTarget) {
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); (this.quad.material as THREE.ShaderMaterial).uniforms.t.value = this.rt.texture; r.setRenderTarget(target); this.quad.render(r)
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
  { p: [1.5, 15.5, 54], look: [-2, 12.4, 0], fov: 46, stop: 0 }, { p: [0.6, 8.6, 47.5], look: [-1, 6, 5], fov: 50 }, { p: [0.1, 1.72, 40], look: [-0.2, 2.7, 10] }, { p: [0, 1.7, 29.5], look: [-1.5, 4, 0] }, { p: [-0.4, 1.7, 19.4], look: [-5, 6, -13], fov: 58 }, { p: [-7.5, 1.7, 11.8], look: [-17, 2.4, 10] }, { p: [-16.8, 1.68, 10.1], look: [-30, 1.9, 10] },
  { p: [-24.4, 1.72, 13.6], look: [-29.5, 1.95, 7.3], fov: 60, stop: 1 }, { p: [-21.4, 1.68, 10.3], look: [-10, 1.8, 9.9] }, { p: [-9, 1.7, 9.4], look: [8, 2.2, 7] }, { p: [9.4, 1.72, 8.4], look: [17, 1.35, 8.4], fov: 56, stop: 2 }, { p: [4.4, 1.7, 1.6], look: [-7, 6, -14], fov: 60 },
  { p: [-7, 1.75, 1.6], look: [-7, 3.1, -12], fov: 56, stop: 3 }, { p: [-7, 4.1, -7.9], look: [-7, 8, -14], fov: 60 }, { p: [-7, 7.2, -10.7], look: [3, 2.6, 10], fov: 60 }, { p: [-4.4, 3.6, -3.6], look: [4, 1.6, 5.6], fov: 56 }, { p: [-0.6, 1.8, 6.4], look: [4.6, 1.6, 4.8], fov: 54 }, { p: [3.05, 1.6, 9.0], look: [4.75, 1.95, 3.6], fov: 52, stop: 4 },
]
const STOPS = WALK.flatMap((k, i) => (k.stop === undefined ? [] : [i]))
const GRADE = { uniforms: { tDiffuse: { value: null }, uFade: { value: 1 }, uNight: U.night, uPx: { value: new THREE.Vector2() }, uSharp: { value: 0.4 } }, vertexShader: "varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 vU; uniform sampler2D tDiffuse; uniform float uFade, uNight, uSharp; uniform vec2 uPx; void main(){ vec3 c = texture2D(tDiffuse, vU).rgb, n = texture2D(tDiffuse, vU + vec2(0., uPx.y)).rgb, s = texture2D(tDiffuse, vU - vec2(0., uPx.y)).rgb, e = texture2D(tDiffuse, vU + vec2(uPx.x, 0.)).rgb, w = texture2D(tDiffuse, vU - vec2(uPx.x, 0.)).rgb; vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w))); c = clamp(c + (c - (n + s + e + w) * .25) * uSharp, lo - .03, hi + .03); float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, mix(1.02, 1.08, uNight)); c = mix(c, c * c * (3. - 2. * c), .42); c *= mix(mix(vec3(.95, .98, 1.05), vec3(1.03, 1.0, .95), smoothstep(.15, .75, l)), vec3(.96, .99, 1.06), uNight); float d = length((vU - .5) * vec2(1.05, .9)); c *= 1. - smoothstep(.38, .95, d) * .55; gl_FragColor = vec4(c * uFade, 1.); }" }

export type TownOptions = { base?: string; font: string; reduced: boolean; coarse: boolean; onProgress: (p: number) => void; onChapter: (i: number) => void; onPick: (id: string) => void; onNight: (on: boolean) => void }
export type Town = Awaited<ReturnType<typeof createTown>>

export async function createTown(canvas: HTMLCanvasElement, o: TownOptions) {
  const tier = o.coarse || (navigator.hardwareConcurrency ?? 8) < 6 ? 1 : 2, r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.45; r.info.autoReset = false
  let dead = false, W = 1, H = 1; const best = () => Math.min(devicePixelRatio || 1, tier > 1 ? 1.5 : 1.25); let ratio = best()
  const A = await loadAssets(o.base ?? "/town", Math.min(tier > 1 ? 16 : 8, r.capabilities.getMaxAnisotropy()), (p) => o.onProgress(p * 0.7)), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, 0.12, 1300), breathe = () => new Promise((f) => setTimeout(f, 0))
  const pm = new THREE.PMREMGenerator(r), env = pm.fromEquirectangular(A.hdr).texture; pm.dispose()
  const probe = skyProbe(A.hdr); scene.add(probe); A.hdr.dispose(); const shiny = [A.mats.paving, A.mats.brass, A.mats.carve] as THREE.MeshStandardMaterial[]; for (const m of shiny) m.envMap = env; for (const n of ["lamp", "karuwa", "brasspot", "lakhey"]) A.models[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.envMap = env; shiny.push(m) }); const mood = (n: number) => { probe.intensity = 1 - 0.95 * n; for (const m of shiny) m.envMapIntensity = (m === A.mats.paving ? 0.8 : 1) * (1 - 0.93 * n) }; mood(0); await breathe()
  const sky = buildSky(scene, A, tier), square = buildSquare(scene, A, tier); o.onProgress(0.78); await breathe(); const life = buildLife(scene, A, square, tier, o.font); o.onProgress(0.84); await breathe()
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), comp = new EffectComposer(r, rt), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.1, 0.6, 1), grade = new ShaderPass(GRADE); grade.uniforms.uNight = U.night; const main = new TownPass(scene, cam, 2); comp.addPass(main); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(grade)
  const forest = plantForest(r, scene, A, tier > 1 ? 2200 : 1000), sound = createSound(); sky.set(0); forest.set(0)
  const host = canvas.parentElement!, size = () => { W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight; r.setPixelRatio(ratio); r.setSize(W, H, false); comp.setPixelRatio(ratio); comp.setSize(W, H); bloom.setSize(W * ratio * 0.34, H * ratio * 0.34); grade.uniforms.uPx.value.set(1 / (W * ratio), 1 / (H * ratio)); cam.aspect = W / H }; size()
  r.setRenderTarget(main.rt); cam.position.set(1.5, 15, 54); cam.lookAt(0, 5, 0); await r.compileAsync(scene, cam); r.setRenderTarget(null); o.onProgress(1)

  // ---- the walk
  const angles = (p: V3 | THREE.Vector3, l: V3): [number, number] => { const [x, y, z] = Array.isArray(p) ? p : [p.x, p.y, p.z], dx = l[0] - x, dy = l[1] - y, dz = l[2] - z; return [Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))] }
  const view = WALK.map((k) => angles(k.p, k.look)); for (let i = 1; i < view.length; i++) { while (view[i][0] - view[i - 1][0] > Math.PI) view[i][0] -= 2 * Math.PI; while (view[i][0] - view[i - 1][0] < -Math.PI) view[i][0] += 2 * Math.PI }
  const at = new THREE.Vector3(), cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), sample = (t: number, f: (i: number) => number) => { const i = Math.min(WALK.length - 2, Math.floor(t)), q = t - i, g = (k: number) => f(Math.max(0, Math.min(WALK.length - 1, k))); return cr(g(i - 1), g(i), g(i + 1), g(i + 2), q) }
  const END = WALK.length - 1; let t = 0, goal = 0, speedCap = 1.5, chapter = 0, idle = 0, night = 0, nightGoal = 0, fade = 0, fadeGoal = 1, credits = false, before = 0, tc = 0, mx = 0, my = 0, sx = 0, sy = 0, drag = 0, yawDrag = 0, running = true, clock = performance.now(), heavy = 0, frames = 0, spent = 0, still = 0, resting = false, glow = true, floor = tier > 1 ? 0.8 : 0.72, wait = 5, cool = 0, focus = null as Spot | null, focusOf = null as Spot | null, fw = 0, panelX = 0, panelY = 0, step = 0, touching = false, reduced = o.reduced, after: (() => void) | null = null
  const cut = (f: () => void) => { fadeGoal = 0; after = f }, clampT = (x: number) => Math.max(0, Math.min(END, x))
  const nearest = (x: number) => STOPS.reduce((b, s, i) => (Math.abs(s - x) < Math.abs(STOPS[b] - x) ? i : b), 0)
  const markers = new Map<string, HTMLElement>(), pv = new THREE.Vector3(), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), aim = new THREE.Vector3()

  /** leaves room for the narration on the left at the stops where it would cover something */
  const storyShift = (x: number) => { const f = (s: number, k: number) => k * Math.max(0, 1 - Math.abs(x - s) / 2); return f(STOPS[1], 0.07) + f(STOPS[2], 0.13) + f(STOPS[3], 0.17) + f(STOPS[4], 0.13) }
  const setNight = (on: boolean) => { nightGoal = on ? 1 : 0; sound.bell(on ? 0.8 : 1.1); if (reduced && !credits) night = nightGoal; o.onNight(on) }
  const level = [best(), best()] // walking, resting
  const frame = () => {
    if (dead) return; requestAnimationFrame(frame); const now = performance.now(), raw = now - clock; clock = now; if (!running) return; const dt = Math.min(raw / 1000, 0.06); U.time.value += reduced ? dt * 0.25 : dt
    fade += Math.sign(fadeGoal - fade) * Math.min(Math.abs(fadeGoal - fade), dt * (after || fadeGoal ? 2.2 : 1.6)); if (after && fade <= 0) { const f = after; after = null; f(); fadeGoal = 1 } grade.uniforms.uFade.value = fade * fade * (3 - 2 * fade)
    if (night !== nightGoal) { night += Math.sign(nightGoal - night) * Math.min(Math.abs(nightGoal - night), dt / 4); const n = night * night * (3 - 2 * night); sky.set(n); forest.set(n); mood(n) } const n = U.night.value; if (reduced && n !== night) { sky.set(night); forest.set(night); mood(night) }
    U.wind.value = (reduced ? 0.08 : 0.32 + 0.5 * n) * (0.75 + 0.25 * Math.sin(U.time.value * 0.31) + 0.2 * Math.sin(U.time.value * 0.83)); bloom.enabled = glow && n > 0.02; bloom.strength = 0.31 * n; bloom.threshold = 1.1 - 0.45 * n; r.toneMappingExposure = 1.45 + 0.25 * n
    if (!focus && !credits) { idle += dt; if (idle > 0.55 && !touching) { const s = STOPS[nearest(goal)]; if (Math.abs(goal - s) < 0.45) goal += (s - goal) * Math.min(1, dt * 2.5) } }
    const d = goal - t, mv = Math.sign(d) * Math.min(Math.abs(d) * (1 - Math.exp(-dt * 3)), speedCap * dt); t = clampT(t + mv); const c = nearest(t); if (c !== chapter && !credits) { chapter = c; o.onChapter(c) }
    sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3); if (!touching) yawDrag *= Math.exp(-dt * 1.2)
    at.set(sample(t, (i) => WALK[i].p[0]), sample(t, (i) => WALK[i].p[1]), sample(t, (i) => WALK[i].p[2])); let yaw = sample(t, (i) => view[i][0]), pitch = sample(t, (i) => view[i][1]), fov = sample(t, (i) => WALK[i].fov ?? 56); step += Math.abs(mv) * 9; if (!reduced) at.y += Math.sin(step) * 0.022 * Math.min(1, Math.abs(mv / dt || 0))
    fw += ((focus ? 1 : 0) - fw) * (reduced ? 1 : 1 - Math.exp(-dt * 3.4)); if (focus) focusOf = focus; if (focusOf && fw > 0.001) { const k = fw, f = focusOf, [fy, fp] = angles(f.cam, f.look); let dy = fy - yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; at.lerp(aim.set(...f.cam), k); yaw += dy * k; pitch += (fp - pitch) * k; fov += (50 - fov) * k }
    if (W < H && !credits) { const back = (6 * Math.max(0, 1 - Math.abs(t - STOPS[2])) + 4 * Math.max(0, 1 - Math.abs(t - STOPS[3]))) * (1 - fw); at.x += Math.sin(yaw) * back; at.z += Math.cos(yaw) * back } // upright phones step back to fit the wide stops
    if (credits) { tc += dt * (reduced ? 0 : 1); const a = tc * 0.018; at.set(3 + Math.sin(a) * 15, 17.5 - Math.min(3.5, tc * 0.035), 44 - Math.min(16, tc * 0.16)); [yaw, pitch] = angles(at.clone(), [-6, 15.5, -30]); fov = 50 }
    const look = reduced ? 0.25 : 1; yaw += -sx * 0.11 * look + yawDrag; pitch += -sy * 0.06 * look; const wide = cam.aspect, hf = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * wide), minH = (focusOf && fw > 0.5 ? 36 : 50) * (Math.PI / 180); cam.fov = hf < minH ? Math.min(82, (2 * Math.atan(Math.tan(minH / 2) / wide) * 180) / Math.PI) : fov
    cam.position.copy(at); cam.rotation.set(pitch, yaw, 0, "YXZ"); const sway = credits || W < 760 ? 0 : storyShift(t) * W * (1 - fw), rise = credits || W >= 760 ? 0 : H * 0.12 * (1 - fw); if (fw > 0.01 || sway || rise) cam.setViewOffset(W, H, panelX * fw - sway, panelY * fw + rise, W, H); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    life.tick(U.time.value, n, at, sky.sun.shadow.needsUpdate); sound.set(n, Math.max(0, 1 - at.distanceTo(aim.set(-33, 1, 5)) / 16))
    const close = Math.max(0, 1 - Math.abs(t - STOPS[chapter]) * 3); for (const s of life.spots) { const el = markers.get(s.id); if (!el) continue; const on = s.chapter === chapter && close > 0.05 && !focus && !credits && !fadeOff(); pv.copy(s.at).project(cam); const vis = on && pv.z < 1 && Math.abs(pv.x) < 0.97 && Math.abs(pv.y) < 0.93; el.style.opacity = vis ? String(close) : "0"; el.style.visibility = vis ? "visible" : "hidden"; if (vis) el.style.transform = `translate(${((pv.x + 1) / 2) * W}px, ${((1 - pv.y) / 2) * H}px)` }
    // resolution: a little softer while walking if the machine needs it, as sharp as it can manage whenever you stop to look
    if (!(window as { LOCK_QUALITY?: number }).LOCK_QUALITY) {
      still = Math.abs(mv) < 0.0015 && (fw < 0.02 || fw > 0.98) ? still + dt : 0; cool -= dt; const rest = still > 0.4, use = (q: number) => { q = Math.max(floor, Math.min(best(), q)); if (Math.abs(q - ratio) > 0.02) { ratio = q; size() } }
      if (rest !== resting) { resting = rest; frames = spent = 0; use(level[rest ? 1 : 0]) }
      else if (raw < 250) { frames++; spent += raw; if (spent > 1500) { const ms = spent / frames, limit = rest ? 38 : 25, i = rest ? 1 : 0; frames = spent = 0
        if (ms > limit) { heavy = ratio <= floor + 0.02 && ms > 48 ? heavy + 1 : 0; level[i] = Math.max(floor, ratio * Math.max(0.8, Math.sqrt(limit / ms))); wait = Math.min(60, wait * 2); cool = wait; use(level[i]); if (heavy > 2) { glow = false; floor = 0.6 } }
        else if (ms < (rest ? 30 : 18.5) && cool <= 0 && ratio < best() - 0.02) { level[i] = Math.min(best(), ratio * 1.12); cool = wait; use(level[i]) } } }
    }
    r.info.reset(); comp.render(dt)
  }
  const fadeOff = () => fade < 0.5
  // ---- input
  const off: (() => void)[] = [], listen = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Window, k: K, f: (e: HTMLElementEventMap[K]) => void, op?: AddEventListenerOptions) => { el.addEventListener(k, f as EventListener, op); off.push(() => el.removeEventListener(k, f as EventListener)) }
  const push = (d: number) => { if (focus || credits || after) return; idle = 0; speedCap = 1.7; goal = clampT(goal + d); if (Math.abs(goal - t) > 2.4) goal = t + Math.sign(goal - t) * 2.4 }
  const pickAt = (x: number, y: number) => { const b = canvas.getBoundingClientRect(); mouse.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2); ray.setFromCamera(mouse, cam); const list = life.spots.filter((s) => s.chapter === chapter), h = ray.intersectObjects(list.map((s) => s.hit), false)[0]; return h && Math.abs(t - STOPS[chapter]) < 0.5 ? list.find((s) => s.hit === h.object)! : null }
  let lx = 0, ly = 0, moved = 0
  listen(host, "wheel", (e) => { if ((e.target as HTMLElement).closest("[data-scroll]")) return; e.preventDefault(); push(Math.max(-0.5, Math.min(0.5, (e.deltaMode ? e.deltaY * 30 : e.deltaY) * 0.0034))) }, { passive: false })
  listen(canvas, "pointerdown", (e) => { touching = true; lx = e.clientX; ly = e.clientY; moved = 0; drag = e.pointerType === "mouse" ? 0 : 1; canvas.setPointerCapture(e.pointerId) })
  listen(window, "pointermove", (e) => { if (e.pointerType === "mouse") { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1 } if (touching) { const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (!focus && !credits) { yawDrag = Math.max(-1.1, Math.min(1.1, yawDrag + dx * 0.0032)); if (drag) push(-dy * 0.0085) } } else if (e.target === canvas) canvas.style.cursor = !focus && !credits && pickAt(e.clientX, e.clientY) ? "pointer" : "" })
  listen(window, "pointerup", (e) => { if (!touching) return; touching = false; if (moved < 8 && e.target === canvas) { if (credits) return; const s = focus ? null : pickAt(e.clientX, e.clientY); if (s) o.onPick(s.id); else if (focus) o.onPick("") } }); listen(window, "pointercancel", () => (touching = false))
  const ro = new ResizeObserver(size); ro.observe(host); const vis = () => { running = !document.hidden; clock = performance.now() }; document.addEventListener("visibilitychange", vis)
  frame()

  const api = {
    r, cam, scene, comp, U, stops: STOPS, spots: life.spots,
    get t() { return t }, get night() { return night },
    /** view(x, y, z, lookX, lookY, lookZ) for checking a spot by eye */
    debug(p: V3, l: V3) { focus = { id: "debug", at: new THREE.Vector3(), chapter: 0, label: "", cam: p, look: l, hit: new THREE.Object3D() }; fw = 1; panelX = panelY = 0 },
    walk: push,
    goTo(i: number) { focus = null; idle = 9; const s = STOPS[Math.max(0, Math.min(STOPS.length - 1, i))]; if (reduced || Math.abs(s - t) > 8.5) cut(() => { t = goal = s }); else { speedCap = Math.max(1.5, Math.abs(s - t) / 3.6); goal = s } },
    jump(x: number) { t = goal = x; idle = 9 },
    focus(id: string | null, px = 0, py = 0) { panelX = px; panelY = py; const s = id ? (life.spots.find((k) => k.id === id) ?? null) : null; focus = s; if (s) { sound.knock(); goal = STOPS[s.chapter]; speedCap = 3 } },
    setNight, setReduced(v: boolean) { reduced = v },
    credits(on: boolean) { if (on) cut(() => { focus = null; fw = 0; before = nightGoal; credits = true; tc = 0; nightGoal = night = 1; sky.set(1); forest.set(1); mood(1); o.onNight(true) }); else cut(() => { credits = false; nightGoal = night = before; sky.set(before); forest.set(before); mood(before); o.onNight(before > 0.5) }) },
    marker(id: string, el: HTMLElement | null) { if (el) markers.set(id, el); else markers.delete(id) },
    sound: (v: boolean) => sound.toggle(v), bell: () => sound.bell(),
    dispose() { dead = true; off.forEach((f) => f()); ro.disconnect(); document.removeEventListener("visibilitychange", vis); sound.dispose(); scene.traverse((q) => { const m = q as THREE.Mesh; m.geometry?.dispose?.(); for (const k of [m.material].flat()) { if (!k) continue; for (const x of Object.values(k)) if (x instanceof THREE.Texture) x.dispose(); k.dispose?.() } }); main.dispose(); comp.dispose(); rt.dispose(); r.dispose() },
  }
  return api
}
