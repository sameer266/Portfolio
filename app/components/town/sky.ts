// Sky with photographed clouds and snow peaks, real hills all round, sun and moon, near fields and mist.
import * as THREE from "three"
import { U, weather, type Assets } from "./materials"
import { rnd } from "./kit"
import { buildHills } from "./hills"
import { MID } from "./places"

export const SUN = new THREE.Vector3(52, 23, 17).normalize(), MOON = new THREE.Vector3(-26, 40, -34).normalize(), /** high sun, from the south-east */ NOON = new THREE.Vector3(25, 50, 33).normalize()
/** where the moon is drawn: above the snow peaks, a little lower than the light it casts */
const MOON_DISC = new THREE.Vector3(-0.225, 0.3057, -0.974).normalize()
export const TONE = { fogDay: new THREE.Color(0x958a86), fogNoon: new THREE.Color(0x9fb6cf), fogNight: new THREE.Color(0x090f1a) }
const lerp = THREE.MathUtils.lerp

const SKY_F = `varying vec3 vD; uniform float uTime, uNight, uDay; uniform sampler2D uNoise, uClouds, uPeaks, uHills, uDisc; uniform vec3 uSun, uMoon, uNoon;
const float PI = 3.14159265;
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 d = normalize(vD); float h = max(d.y, 0.), s = max(dot(d, uSun), 0.), az = atan(d.x, -d.z), el = asin(clamp(d.y, -1., 1.)) * 180. / PI;
  vec3 rim = mix(vec3(.50, .29, .22), vec3(1.12, .33, .038), pow(max(dot(normalize(d.xz), normalize(uSun.xz)), 0.), 5.) * .95);
  vec3 day = mix(rim, mix(vec3(.36, .25, .26), vec3(.78, .25, .07), pow(s, 4.)), smoothstep(.02, .20, h)); day = mix(day, mix(vec3(.17, .19, .31), vec3(.66, .21, .055), pow(s, 10.) * .85), smoothstep(.15, .42, h)); day = mix(day, vec3(.045, .085, .23), smoothstep(.36, .98, h)); day += vec3(1., .31, .025) * (pow(s, 9.) * .44 + pow(s, 70.) * .75 + pow(s, 700.) * 1.3) + vec3(9., 3.1, .30) * smoothstep(.99955, .99966, s);
  float ns = max(dot(d, uNoon), 0.); vec3 haze = vec3(.60, .74, .92), noon = mix(haze, vec3(.20, .42, .86), smoothstep(.0, .30, h)); noon = mix(noon, vec3(.065, .19, .60), smoothstep(.22, .95, h)); noon += vec3(1., .95, .82) * (pow(ns, 12.) * .16 + pow(ns, 180.) * .7) + vec3(16., 15., 13.) * smoothstep(.99962, .99974, ns);
  vec3 nig = mix(vec3(.026, .042, .078), vec3(.0035, .007, .02), smoothstep(0., .6, h));
  if (uNight > .001) {
    vec3 g = d * 210., i = floor(g); float r = hash(i), star = smoothstep(.986, 1., r) * smoothstep(.42, .05, length(fract(g) - .5)) * (.55 + .45 * sin(uTime * (1. + r * 3.) + r * 900.));
    vec3 band = normalize(vec3(.5, .42, -.55)); float md = dot(d, band) * 3.4, mw = exp(-md * md); nig += vec3(.010, .0115, .016) * mw * (.2 + 1.3 * smoothstep(.35, .7, texture2D(uNoise, d.xz * 1.6 + d.y).a)); nig += vec3(.85, .92, 1.) * star * (1.2 + mw * 2.) * smoothstep(.02, .2, h);
  }
  vec3 mr = normalize(cross(uMoon, vec3(0., 1., 0.))), mu = cross(mr, uMoon); vec2 m = vec2(dot(d, mr), dot(d, mu)) / .026; float ml = length(m), disc = smoothstep(1., .96, ml) * step(0., dot(d, uMoon)), near = max(dot(d, uMoon), 0.);
  nig += vec3(.25, .34, .5) * (pow(near, 900.) * .10 + pow(near, 40.) * .035); if (ml < 1.) nig = mix(nig, texture2D(uDisc, m * .5 + .5).rgb * vec3(1.02, .97, .86) * .92 + .015, disc);

  // clouds photographed at a real sunset, set so that their own sun stands where ours does; they drift very slowly to and fro and their edges keep changing
  vec2 cu = vec2(az / (2. * PI) + .5855 - .016 * sin(uTime * .004), (el - 3. * smoothstep(75., 45., el)) / 90.); cu += (texture2D(uNoise, cu * vec2(9., 3.) + uTime * .0012).rg - .5) * vec2(.0022, .006); vec2 cx = vec2(dFdx(cu.x), dFdy(cu.x)); cx -= floor(cx + .5); vec3 cl = textureGrad(uClouds, cu, vec2(cx.x, dFdx(cu.y)), vec2(cx.y, dFdy(cu.y))).rgb;
  float op = cl.g * smoothstep(3.5, 8., el), tone = (cl.r - .5) * 2.4, lit = smoothstep(-.9, 1.1, tone), by = pow(s, 5.), edge = op * (1. - op) * 4.;
  vec3 cd = mix(mix(mix(vec3(.070, .062, .115), vec3(.040, .014, .026), by), mix(vec3(.32, .23, .30), vec3(.50, .15, .085), by), smoothstep(-1.15, .05, tone)), mix(vec3(1.12, .72, .52), vec3(1.6, .60, .14), by), smoothstep(.10, 1.10, tone)) + vec3(1.9, .68, .11) * pow(s, 14.) * (edge * .7 + (1. - cl.b) * .4); cd = mix(cd, rim, smoothstep(14., 2., el) * .16);
  vec3 cn = mix(vec3(.008, .012, .022), vec3(.03, .041, .064), lit) + vec3(.2, .25, .33) * pow(near, 30.) * .22;
  noon = mix(noon, mix(mix(vec3(.40, .47, .60), vec3(1.55, 1.56, 1.60), smoothstep(-1.2, .95, tone)), haze, smoothstep(16., 3., el) * .45), op * (.72 + .26 * lit)); day = mix(day, cd, op * .96); nig = mix(nig, cn, op * .8 * (1. - disc * .4));

  // the horizon: one photographed quarter to the north with its snow peaks; its foothills run on, mirrored and lower, round the other three
  if (el < 17.) {
    float az2 = atan(-d.x, d.z); vec2 g1 = vec2(dFdx(az), dFdy(az)), g2 = vec2(dFdx(az2), dFdy(az2)); if (dot(g2, g2) < dot(g1, g1)) g1 = g2; g1 /= 1.5708; vec2 ge = vec2(dFdx(el), dFdy(el));
    float back = smoothstep(.6, -.4, cos(az)), tall = .88 * (1. - back * (.3 + .1 * sin(az * 3.))), u = az / 1.5708 + .5, e = (max(el, -1.) + 1.5) / tall;
    if (abs(az) < .7854) { vec2 q = vec2(u, (e - 6.9) / 12.52); if (q.y > 0. && q.y < 1.) { vec4 c = textureGrad(uPeaks, q, vec2(g1.x, ge.x / 11.), vec2(g1.y, ge.y / 11.)); float a = c.a * smoothstep(.7854, .66, abs(az)), l = dot(c.rgb, vec3(.3, .55, .15)); day = mix(day, mix(c.rgb * mix(vec3(.36, .33, .44), vec3(1.20, .80, .56), smoothstep(.25, .75, l)) * (1. - .35 * pow(s, 24.)) + vec3(1., .42, .10) * pow(s, 90.) * .5, rim, .03 + .26 * smoothstep(12., 6., el)), a); noon = mix(noon, mix(c.rgb * mix(vec3(.62, .74, 1.0), vec3(1.30, 1.32, 1.38), smoothstep(.25, .75, l)), haze, .10 + .34 * smoothstep(12., 6., el)), a); nig = mix(nig, vec3(.055, .075, .115) * (l * 1.5 + .10) + vec3(.006, .010, .018), a); } }
    float v = e / 14.88; if (v < 1.) { vec4 c = textureGrad(uHills, vec2(u, v), vec2(g1.x, ge.x / 13.), vec2(g1.y, ge.y / 13.)); float l = dot(c.rgb, vec3(.33)), sh = smoothstep(.42, .62, texture2D(uNoise, vec2(az * .4774648 - uTime * .0011, el * .05)).a);
      vec3 g = mix(vec3(l), c.rgb, .72) * vec3(1.0, .86, .68) * mix(1.15, .60, sh); day = mix(day, mix(g, rim, min(.96, .03 + .16 * smoothstep(5., 0., el) + .75 * smoothstep(.6, -.9, el) + back * .08)), c.a);
      noon = mix(noon, mix(mix(vec3(l), c.rgb, 1.25) * vec3(.80, 1.0, .72) * mix(1.25, .70, sh), haze, min(.94, .10 + .20 * smoothstep(5., 0., el) + .62 * smoothstep(.6, -.9, el) + back * .10)), c.a);
      vec3 hn = vec3(.005, .009, .017) + vec3(.05, .07, .11) * l; vec2 hc = vec2(az * 260., el * 6.); float home = step(.965, hash(vec3(floor(hc), 3.))) * smoothstep(.5, .1, length(fract(hc) - .5)) * smoothstep(.45, .62, texture2D(uNoise, vec2(az * 1.2732395, el * .06)).g) * smoothstep(6.5, 1., el); hn += vec3(1., .5, .16) * home * .9; nig = mix(nig, hn, c.a); }
  }
  gl_FragColor = vec4(mix(mix(day, noon, uDay), nig, uNight), 1.);
  #include <colorspace_fragment>
}`

/** ground height: flat under the town, rising in low steps where it ends; the big hills beyond are part of the sky */
export function land(x: number, z: number) {
  const r = Math.hypot(x - MID.x, z + 40), n = (a: number, b: number, s: number) => Math.sin(x * s + a) * Math.cos(z * s * 1.13 + b); let h = THREE.MathUtils.smoothstep(r, 225, 430) * (15 + 7 * n(1, 2, 0.012) + 5 * n(4, 0.6, 0.027)) * (z < MID.z ? 1 : 0.7) + (r > 215 ? 2.2 * n(2, 5, 0.06) * Math.min(1, (r - 215) / 40) : 0)
  h = Math.max(-0.4, h - 0.4); if (h > 0.6) { const st = 1.5, k = h / st, f = k - Math.floor(k); h = lerp(h, (Math.floor(k) + THREE.MathUtils.smoothstep(f, 0.72, 1)) * st, 0.9) } return h
}

export function buildSky(scene: THREE.Scene, A: Assets, tier: number) {
  // drawn after everything solid, so only the sky that is really visible is worked out
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.time, uNight: U.night, uDay: U.day, uNoon: { value: NOON }, uNoise: U.noise, uClouds: { value: A.clouds }, uPeaks: { value: A.peaks }, uHills: { value: A.hills }, uDisc: { value: A.moon }, uSun: U.disc, uMoon: { value: MOON_DISC } }, vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }", fragmentShader: SKY_F })); dome.frustumCulled = false; dome.renderOrder = 1; scene.add(dome)
  scene.fog = new THREE.FogExp2(0xd9c6b0, 0.0024)
  // terraced fields
  const N = tier > 1 ? 170 : 130, g = new THREE.PlaneGeometry(860, 860, N, N); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + MID.x, z = p.getZ(i) - 60; p.setY(i, land(x, z) - 40 * THREE.MathUtils.smoothstep(Math.hypot(x - MID.x, z + 40), 300, 330) /* the hills take over from here */) } g.computeVertexNormals(); const nn = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); col.set([1, 1, 1].map((k) => k * (nn.getY(i) < 0.9 ? 0.65 : 1)), i * 3); uv.setXY(i, x / 9, z / 9) } g.setAttribute("color", new THREE.BufferAttribute(col, 3))
  const hills = new THREE.Mesh(g, weather(new THREE.MeshStandardMaterial({ map: A.ground.hill[0], normalMap: A.ground.hill[1], vertexColors: true, roughness: 1 }), { macro: 0.35, fields: true })); hills.position.set(MID.x, -0.15, -60); hills.receiveShadow = false; scene.add(hills); const ridges = buildHills(scene, A, tier, land)
  // sun and moon share one shadow light
  const sun = new THREE.DirectionalLight(0xffd9b0, 5.4); sun.castShadow = true; sun.shadow.mapSize.setScalar(tier > 1 ? 4096 : 2048); const sc = sun.shadow.camera; sc.left = -46; sc.right = 46; sc.top = 40; sc.bottom = -40; sc.near = 10; sc.far = 190; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2; sun.shadow.autoUpdate = false; sun.target.position.set(0, 0, 2); scene.add(sun, sun.target)
  const fill = new THREE.HemisphereLight(0xbcd3ee, 0x8a5b3c, 0.55); scene.add(fill)
  // drifting mist in the valley
  const mist: THREE.Mesh[] = [], mm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.time, uNight: U.night, uDay: U.day, uNoise: U.noise }, vertexShader: "varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: "varying vec2 vU; varying vec3 vP; uniform float uTime, uNight, uDay; uniform sampler2D uNoise; void main(){ float n = texture2D(uNoise, vec2(vP.x * .004 + uTime * .0016, vP.y * .02 + vP.z * .01)).a, a = smoothstep(.36, .7, n) * smoothstep(0., .35, vU.y) * smoothstep(1., .35, vU.y) * smoothstep(0., .15, vU.x) * smoothstep(1., .85, vU.x); gl_FragColor = vec4(mix(mix(vec3(.58, .41, .31), vec3(.66, .76, .88), uDay), vec3(.10, .15, .23), uNight), a * mix(mix(.17, .13, uDay), .22, uNight)); }" })
  for (const [z, y, w, h] of [[-105, 8, 420, 18], [-160, 12, 560, 24], [-230, 19, 760, 32]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mm); m.position.set(MID.x + rnd(-20, 20), y, z - 35); m.renderOrder = 2; scene.add(m); mist.push(m) }
  const day = new THREE.Color(0xffbd80), late = new THREE.Color(0xff8f55), moon = new THREE.Color(0xaebfdd), hd = new THREE.Color(0xb0b8d2), hn = new THREE.Color(0x36466a), gd = new THREE.Color(0x9c7458), gn = new THREE.Color(0x1a1a24), white = new THREE.Color(0xfff0dc), blue = new THREE.Color(0xb4cdf0), bounce = new THREE.Color(0xa48c74); let side = -1
  return {
    sun, fill, hills, mist, ridges,
    /** the shadow picture covers 90 m; it is drawn again when the visitor has gone some way, looking at (x, z) */
    follow(x: number, z: number) { const c = sun.target.position; if (Math.hypot(c.x - x, c.z - z) < 17) return; sun.position.x += x - c.x; sun.position.z += z - c.z; c.set(x, 0, z); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); sun.shadow.needsUpdate = true },
    /** n: 0 sun, 1 night. d: 0 evening, 1 the middle of the day */
    set(n: number, d = 0) {
      U.night.value = n; U.day.value = d; (scene.fog as THREE.FogExp2).color.lerpColors(TONE.fogDay, TONE.fogNoon, d).lerp(TONE.fogNight, n); (scene.fog as THREE.FogExp2).density = lerp(lerp(0.00098, 0.00092, d), 0.0036, n); const k = n > 0.5 ? 1 : d > 0.5 ? 2 : 0, dim = Math.pow(Math.abs(n * 2 - 1), 0.9) * (k === 1 ? 1 : Math.pow(Math.abs(d * 2 - 1), 0.6)) // the light goes down before it changes sides
      if (k === 1) sun.color.copy(moon); else if (k === 2) sun.color.copy(white); else sun.color.lerpColors(day, late, Math.min(1, n * 3)); sun.intensity = [7.4, 0.95, 6.2][k] * dim; fill.color.lerpColors(hd, blue, d).lerp(hn, n); fill.groundColor.lerpColors(gd, bounce, d).lerp(gn, n); fill.intensity = lerp(lerp(1.45, 1.9, d), 1.35, n)
      if (k !== side) { side = k; sun.position.copy([SUN, MOON, NOON][k]).multiplyScalar(92).add(sun.target.position); sun.shadow.needsUpdate = true }
    },
  }
}
