// Textures, PBR materials with weathering, and model loading.
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import type { Mat } from "./kit"

/** values every shader shares */
export const U = { time: { value: 0 }, night: { value: 0 }, /** 1 = high sun, 0 = evening */ day: { value: 0 }, wind: { value: 0.35 }, noise: { value: null as THREE.Texture | null }, /** where the setting sun stands in the sky */ disc: { value: new THREE.Vector3(0, 0.2, -1).normalize() }, /** shadows of the people who walk about, and how to find a place in that picture */ folk: { value: null as THREE.DepthTexture | null }, folkM: { value: new THREE.Matrix4() } }

const smooth = (t: number) => t * t * (3 - 2 * t)
/** tiling noise: r = large blotches, g = medium, b = fine, a = fbm */
function noiseTexture() {
  const N = 256, d = new Uint8Array(N * N * 4), layer = (cells: number, s: number) => { let q = s; const g = new Float32Array(cells * cells).map(() => { q = (q * 16807) % 2147483647; return (q & 0xffff) / 0xffff }); return (x: number, y: number) => { const fx = (x / N) * cells, fy = (y / N) * cells, i = Math.floor(fx), j = Math.floor(fy), u = smooth(fx - i), v = smooth(fy - j), at = (a: number, b: number) => g[(a % cells) + (b % cells) * cells]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v } }
  const L = [4, 8, 16, 32, 64, 128].map((c, i) => layer(c, 7919 + i * 131)), mix = (x: number, y: number, a: number, n: number) => { let s = 0, w = 0; for (let i = 0; i < n; i++) { const k = 1 / (1 << i); s += L[a + i](x, y) * k; w += k } return s / w }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set([mix(x, y, 0, 4) * 255, mix(x, y, 2, 3) * 255, mix(x, y, 4, 2) * 255, mix(x, y, 0, 6) * 255], (y * N + x) * 4)
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}

/** wind that crosses the town in gusts: every moving thing reads the same moving pattern */
export const WIND = `float gust(vec2 p){ return .3 + 1.9 * smoothstep(.3, .72, texture2D(uNoise, p * .011 - vec2(uTime * .034, uTime * .012)).g); }
vec3 swing(vec3 p, float k, float ph){ float g = gust(p.xz), a = sin(uTime * 1.15 + ph) * .55 + sin(uTime * 2.3 + ph * 1.7) * .2; return vec3(.94, 0., .34) * (g * .5 + a * g * .6) * k * uWind + vec3(0., abs(a) * g * .16 * k * uWind, 0.); }`

/** sunlight that is left where somebody stands in it */
const FOLK = `\nuniform sampler2DShadow uFolk; uniform mat4 uFolkM;
float folkShade(){ vec3 q = (uFolkM * vec4(vW, 1.)).xyz; vec2 e = abs(q.xy - .5); if (max(e.x, e.y) > .495 || q.z > 1.) return 1.; q.z -= .0006; float o = .00055; return (texture(uFolk, q + vec3(o, o * .4, 0.)) + texture(uFolk, q + vec3(-o * .4, o, 0.)) + texture(uFolk, q + vec3(-o, -o * .4, 0.)) + texture(uFolk, q + vec3(o * .4, -o, 0.))) * .25; }`

type Wear = { fields?: boolean; /** far hills: terraces, forest and paths, told apart by the attribute "wood" */ hills?: boolean; flag?: boolean; speck?: number; bump?: number; grain?: number; macro?: number; grime?: number; moss?: number; puddle?: number; sway?: number; window?: boolean; lamplit?: boolean; /** height of the neck: the figure breathes, shifts its weight and looks around */ alive?: number; leaf?: boolean; /** leaves drawn as flat cards: lit the same from both sides, and glowing a little with the sun behind them */ card?: boolean; /** moved by a skeleton */ body?: boolean }
/** Adds blotchy tint, rising damp, moss, puddles and wind to a standard material, using world position so nothing visibly repeats. */
export function weather<T extends THREE.Material>(m: T, w: Wear): T {
  const f = (n = 0) => n.toFixed(3); m.customProgramCacheKey = () => JSON.stringify(w)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: U.time, uNight: U.night, uWind: U.wind, uNoise: U.noise, uFolk: U.folk, uFolkM: U.folkM })
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vSeed; uniform float uTime, uWind; uniform sampler2D uNoise;\n" + WIND + (w.flag ? "\nattribute vec4 aw;" : "") + (w.hills ? "\nattribute float wood; varying float vWood;" : "")).replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 w4 = vec4(transformed, 1.); vec3 wn = objectNormal; vSeed = .5;
      #ifdef USE_INSTANCING
        w4 = instanceMatrix * w4; wn = mat3(instanceMatrix) * wn; vSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.98, 78.2, 37.7))) * 43758.5);
      #endif
      vW = (modelMatrix * w4).xyz; vWN = normalize(mat3(modelMatrix) * wn);
      ${w.hills ? "vWood = wood;" : ""}
      ${w.alive ? `{ float ph = vSeed * 40., br = sin(uTime * 1.5 + ph), up = smoothstep(${f(w.alive)} - .55, ${f(w.alive)}, position.y); transformed += vec3(sin(uTime * .37 + ph) * .012 + sin(uTime * .83 + ph * 2.) * .004, br * .0025, sin(uTime * .29 + ph) * .006) * up + objectNormal * max(0., br) * .0035 * up * smoothstep(${f(w.alive)} + .02, ${f(w.alive)} - .1, position.y);
        float look = smoothstep(.25, .8, sin(uTime * .23 + ph)) * .42 - smoothstep(.35, .85, sin(uTime * .19 + ph * 1.7 + 2.)) * .36, hd = smoothstep(${f(w.alive)} - .02, ${f(w.alive)} + .09, position.y) * look; transformed.xz = mat2(cos(hd), -sin(hd), sin(hd), cos(hd)) * transformed.xz; }` : ""}
      ${w.flag ? `{ /* aw: how freely this part of the string hangs, distance below the string, phase, place across the flag */ float g = gust(vW.xz), k = uWind * (.45 + g), e = aw.y * (1. + .4 * abs(aw.w)), a = uTime * (5. + 2.5 * g) - aw.y * 5.5 + aw.z + aw.w * 2.6; transformed += swing(vW, aw.x, floor(aw.z)); vec3 side = normalize(vec3(objectNormal.x, 0., objectNormal.z)); transformed += side * (sin(a) * .11 + sin(a * 1.7 + 2.) * .045) * e * k + vec3(.94, .55, .34) * e * k * .15; vNormal = normalize(vNormal + normalMatrix * vec3(0., 1., 0.) * cos(a) * e * k * 1.5 + normalMatrix * cross(side, vec3(0., 1., 0.)) * cos(a) * k * e); }` : ""}
      ${w.sway ? `{ float gu = gust(vW.xz), g = gu * .7 + (sin(uTime * 1.3 + vW.x * .35 + vW.z * .3) + .5 * sin(uTime * 3.1 + vW.x * 1.1 + vW.y)) * (.35 + .6 * gu), k = ${f(w.sway)} * uWind * ${w.leaf ? "max(0., transformed.y)" : "(1. - uv.y)"}; transformed += vec3(g * k, abs(g) * k * -.12, g * k * .6); ${w.leaf ? "transformed += vec3(sin(uTime * 6.1 + vW.y * 9. + vW.x * 7.), sin(uTime * 7.3 + vW.z * 8.), cos(uTime * 5.3 + vW.x * 8.)) * .016 * uWind * gu * smoothstep(.4, 1.2, transformed.y);" : ""} }` : ""}`)
    // the shadow of the courtyard tree stirs with its leaves
    s.vertexShader = s.vertexShader.replace("#include <shadowmap_vertex>", "#include <shadowmap_vertex>\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n{ float k = smoothstep(8.5, 2.5, distance(vW.xz, vec2(-37., 11.))) * uWind * gust(vW.xz); vDirectionalShadowCoord[0].xy += k * vec2(sin(uTime * 1.5) * .0011 + sin(uTime * 3.7) * .0004, sin(uTime * 2.1) * .0008); }\n#endif")
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vSeed; uniform float uTime, uNight; uniform sampler2D uNoise; float wet = 0.;" + (w.hills ? "\nvarying float vWood;" : "") + (w.body ? "" : FOLK))
      .replace("#include <lights_fragment_begin>", w.body ? "#include <lights_fragment_begin>" : THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "$& directLight.color *= folkShade();"))
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec3 an = abs(vWN); vec2 q = an.y > .8 ? vW.xz : an.x > an.z ? vW.zy + 17.3 : vW.xy; vec4 n1 = texture2D(uNoise, q * .043), n2 = texture2D(uNoise, q.yx * .21 + .37);
      diffuseColor.rgb *= mix(1., mix(.62, 1.34, n1.r * .6 + n2.g * .4), ${f(w.macro ?? 0.5)}); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(1.2, 1., .82), (n2.r * .9 - .12) * ${f((w.macro ?? 0.5) * 0.55)});
      diffuseColor.rgb *= mix(1.05, .74, smoothstep(.47, .6, texture2D(uNoise, vW.xz * .0052 + vW.y * .003 - vec2(uTime * .0016, uTime * .0007)).a) * (1. - uNight)); // shadows of passing clouds
      ${w.fields ? `{ /* small plots of rice, mustard, vegetables and stubble, with banks between them */ vec2 f = vW.xz + (texture2D(uNoise, vW.xz * .006).rg - .5) * 46.; f = vec2(f.x * .92 + f.y * .38, f.y * .92 - f.x * .38); float row = floor(f.y / 6.5); vec2 cell = vec2(floor(f.x / 17. + fract(sin(row * 91.7) * 437.5)), row), e = vec2(fract(f.x / 17. + fract(sin(row * 91.7) * 437.5)), fract(f.y / 6.5)); float k = fract(sin(dot(cell, vec2(12.9, 78.2))) * 43758.5); vec3 c = k < .34 ? vec3(.20, .30, .055) : k < .6 ? vec3(.33, .34, .07) : k < .78 ? vec3(.48, .39, .10) : k < .9 ? vec3(.11, .20, .05) : vec3(.30, .20, .10); float furrow = sin(f.y * 7.) * smoothstep(120., 30., length(vViewPosition)); float bank = smoothstep(.0, .05, e.x) * smoothstep(1., .95, e.x) * smoothstep(.0, .12, e.y) * smoothstep(1., .9, e.y); diffuseColor.rgb = c * (.55 + 1.1 * dot(diffuseColor.rgb, vec3(.6))) * mix(.5, 1. + furrow * .1, bank); }` : ""}
      ${w.hills ? `{ vec4 a = texture2D(uNoise, vW.xz * .0061), b = texture2D(uNoise, vW.xz * .027 + .3), c = texture2D(uNoise, vW.xz * .13); float lum = dot(diffuseColor.rgb, vec3(.6)), y = vW.y + (b.g - .5) * 2.6;
        /* terraces follow the slope: each step has its own crop, and a bank of dark earth and grass below it */ float st = y / 2.3, lev = floor(st), f = fract(st), far = clamp(fwidth(st) * 1.4, 0., 1.); vec2 u = vec2(vW.x * .8 + vW.z * .6, vW.z * .8 - vW.x * .6); float k = fract(sin(dot(vec3(floor(u.x / 24. + lev * .37), floor(u.y / 31. + lev * .61), lev), vec3(12.9, 78.2, 37.7))) * 43758.5);
        vec3 crop = k < .32 ? vec3(.19, .27, .06) : k < .56 ? vec3(.30, .33, .08) : k < .72 ? vec3(.46, .38, .11) : k < .88 ? vec3(.13, .21, .055) : vec3(.33, .20, .11); float bank = mix(smoothstep(.0, .10, f) * smoothstep(.60, .46, f) + smoothstep(.60, .74, f) * .45, .72, far); vec3 field = crop * (.40 + .80 * lum) * mix(.24, 1.12, bank);
        float wd = smoothstep(.38, .62, vWood + (b.b - .5) * .55 + (c.g - .5) * .3); vec3 trees = mix(vec3(.030, .058, .022), vec3(.115, .165, .055), smoothstep(.30, .72, c.b * .6 + b.b * .4)) * (.75 + .5 * a.r); vec3 q2 = mix(field, trees, wd);
        float path = smoothstep(.0065, .002, abs(a.g - .5)) * (1. - wd * .8); q2 = mix(q2, vec3(.40, .30, .19), path * .75); float slip = smoothstep(.70, .76, b.r) * smoothstep(.93, .82, vWN.y); q2 = mix(q2, vec3(.36, .24, .15), slip * .7); diffuseColor.rgb = q2; }` : ""}
      ${w.grain ? `{ float g = texture2D(uNoise, vec2(vW.x * 5.5 + texture2D(uNoise, vW.xy * .8).r * .5, vW.y * .55)).b; diffuseColor.rgb *= mix(.55, 1.12, smoothstep(.25, .62, g)); }` : ""}
      ${w.speck ? `{ vec4 a = texture2D(uNoise, q * 1.7), b = texture2D(uNoise, q.yx * 5.3 + .2); float pit = smoothstep(.40, .27, b.b) * .5 + smoothstep(.42, .25, a.b) * .4; diffuseColor.rgb *= mix(1., (.80 + .42 * a.g * b.g * 2.) * (1. - pit * .55), ${f(w.speck)}); }` : ""}
      ${w.grime ? `{ float g = smoothstep(1.3, -.1, vW.y + n2.r * 1.1 - .35) * ${f(w.grime)}; diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .43, .38), g); }` : ""}
      ${w.moss ? `{ float k = smoothstep(.56, .74, n1.r * .35 + n2.g * .4 + n2.b * .25 + max(vWN.y, 0.) * .03 + smoothstep(1.1, 0., vW.y) * .07) * ${f(w.moss)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .088, .04) * (.6 + n2.b), k); }` : ""}
      ${w.puddle ? `{ vec4 a = texture2D(uNoise, vW.xz * .031 + .12), b = texture2D(uNoise, vW.zx * .13); float damp = a.r * .72 + b.g * .28; wet = smoothstep(.635, .665, damp) * step(.9, vWN.y); float d = smoothstep(.5, .61, damp); diffuseColor.rgb *= mix(1., .62, d) * mix(1., .55, wet); float crack = smoothstep(.02, .0, abs(texture2D(uNoise, vW.xz * .057).a - .5)) * smoothstep(.45, .6, b.r); diffuseColor.rgb *= 1. - crack * .55 * (1. - wet); }` : ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, .045, wet);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      ${w.card ? "normal = normalize(vNormal);" : ""}
      ${w.puddle ? "normal = normalize(mix(normal, normalize(vNormal), wet));" : ""}
      ${w.bump ? `{ float hb = ${w.grain ? `texture2D(uNoise, vec2(vW.x * 5.5 + texture2D(uNoise, vW.xy * .8).r * .5, vW.y * .55)).b * ${f(w.grain)}` : `texture2D(uNoise, q * .9).a * .035 + texture2D(uNoise, q * 3.7).b * .012`}; vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(hb) * r1 + dFdy(hb) * r2); normal = normalize(abs(dt) * normal + ${f(w.bump)} * gr); }` : ""}`)
    // lamplight behind the lattice: it comes through the gaps between the carved bars
    if (w.lamplit) s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `{ float own = abs(vSeed - .5) < .0001 ? fract(sin(floor((7. - vW.z) / .51455) * 12.9 + floor(vW.x * .5) * 4.1) * 437.5) : fract(vSeed * 7.31), room = own, lit = own < .28 ? .06 : .55 + .45 * own, fl = .93 + .07 * sin(uTime * (5. + room * 4.) + room * 40.); float gap = smoothstep(.034, .012, dot(texture2D(map, vMapUv).rgb, vec3(.3333))); totalEmissiveRadiance = vec3(1., .40, .09) * lit * fl * uNight * mix(.014 + .5 * gap, .065, smoothstep(.006, .04, max(fwidth(vMapUv.x), fwidth(vMapUv.y)))); }`)
    if (w.window) s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `{ float lit = step(.42, abs(vSeed - .5) > .0001 ? fract(vSeed * 7.31) : fract(vSeed * 7.31 + floor(vW.x * .31) * .137 + floor(vW.z * .47) * .213 + floor(vW.y * .4) * .37)); float fl = .92 + .08 * sin(uTime * (5. + vSeed * 4.) + vSeed * 40.); totalEmissiveRadiance = mix(vec3(1., .30, .04), vec3(1., .42, .10), vSeed) * lit * fl * uNight * (.1 + .26 * smoothstep(1., .1, length(vMapUv - vec2(.5, .4)))); }`)
  }
  return m
}

export type Part = { geo: THREE.BufferGeometry; mat: THREE.Material }
export type Models = Record<string, Part[]>
export type Assets = { mats: Record<Mat, THREE.MeshStandardMaterial | THREE.MeshLambertMaterial>; models: Models; hdr: THREE.DataTexture; clouds: THREE.Texture; peaks: THREE.Texture; hills: THREE.Texture; moon: THREE.Texture; ground: Record<"grass" | "hill" | "rock", THREE.Texture[]>; manager: THREE.LoadingManager; /** captured walking and talking, see rig.ts */ motion: ArrayBuffer }

const MODELS = ["basket", "brasspot", "buddha_e", "buddha_n", "buddha_s", "buddha_w", "claypot", "baghini", "dog", "door", "incense", "karuwa", "ladder", "lakhey", "lamp", "laltin", "sukunda", "elephant", "gate", "gilt_elephant", "gilt_lion", "griffin", "ficus", "jacaranda", "pine", "singhini", "stonelion", "wrestler", "man_walk", "naga", "peacock", "pigeon", "planter", "seated_man", "seated_woman", "shrub", "spout", "stool", "strut", "torana", "tree", "wheel", "woman", "woman_pot"]

/** turns a quantised model into plain float geometry with its transform applied, so it can be instanced */
function bake(root: THREE.Object3D): Part[] {
  const out: Part[] = []; root.updateMatrixWorld(true); root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = new THREE.BufferGeometry(); if (m.geometry.index) g.setIndex(m.geometry.index); for (const k of ["position", "normal", "uv", "color"]) { const a = m.geometry.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)) } g.applyMatrix4(m.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals(); out.push({ geo: g, mat: m.material as THREE.Material }) }); return out
}

export async function loadAssets(base: string, aniso: number, onProgress: (p: number) => void, upload: (t: THREE.Texture) => void): Promise<Assets> {
  const manager = new THREE.LoadingManager(); let total = 1, done = 0; const step = () => onProgress(++done / total)
  /* pictures are unpacked away from the main thread, so the page does not freeze while they arrive */ const tl = new THREE.TextureLoader(manager), bl = new THREE.ImageBitmapLoader(manager).setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }), tex = async (n: string, srgb = false) => { const url = `${base}/t/${n}.webp`, t = await bl.loadAsync(url).then((i) => { const x = new THREE.Texture(i as unknown as HTMLImageElement); x.flipY = false; x.needsUpdate = true; return x }, () => tl.loadAsync(url)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (/^(clouds|hills|peaks|moon)$/.test(n)) { t.wrapT = THREE.ClampToEdgeWrapping; if (n === "hills") t.wrapS = THREE.MirroredRepeatWrapping; if (n === "peaks") t.wrapS = THREE.ClampToEdgeWrapping; if (n === "clouds") { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter } } upload(t) /* one by one as they arrive, not all at once before the first picture */; step(); return t }
  U.noise.value = noiseTexture()
  const gl = new GLTFLoader(manager); gl.setMeshoptDecoder(MeshoptDecoder); const set = (n: string, r = true) => Promise.all([tex(n + "_d", true), tex(n + "_n"), ...(r ? [tex(n + "_r")] : [])])
  const sets = ["brick", "oldbrick", "tile", "paving", "planks", "wood", "stone", "rock", "plaster", "grass", "hill"]; total = sets.length * 3 + 4 + MODELS.length + 11
  const [loaded, carve, lattice, hdr, [clouds, peaks, hills, moon], models, paint, bird, gilt, motion] = await Promise.all([
    Promise.all(sets.map((s) => set(s))), set("carve", false), set("lattice", false), new HDRLoader(manager).loadAsync(`${base}/sky.hdr`).then((t) => { step(); return t }), Promise.all([tex("clouds"), tex("peaks", true), tex("hills", true), tex("moon", true)]),
    Promise.all(MODELS.map(async (n) => { const g = await gl.loadAsync(`${base}/m/${n}.glb`); step(); return [n, bake(g.scene)] as const })), tex("lakhey_d", true), set("peacock", false), set("gate", false),
    fetch(`${base}/motion.bin`).then((q) => { if (!q.ok) throw new Error(`motion.bin: ${q.status}`); return q.arrayBuffer() }).then((q) => { step(); return q }),
  ])
  const T = Object.fromEntries(sets.map((s, i) => [s, loaded[i]])) as Record<string, THREE.Texture[]>
  const std = (t: THREE.Texture[] | null, o: THREE.MeshStandardMaterialParameters, w: Wear) => weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...(t ? { map: t[0], normalMap: t[1], roughnessMap: t[2] ?? null } : {}), ...o }), w), nS = (x: number) => new THREE.Vector2(x, x)
  /** matte surfaces skip the glossy lighting model: same look, far cheaper per pixel */
  const matte = (t: THREE.Texture[], o: THREE.MeshLambertMaterialParameters & { normalScale: THREE.Vector2 }, w: Wear) => weather(new THREE.MeshLambertMaterial({ vertexColors: true, map: t[0], normalMap: t[1], ...o }), w)
  const mats: Assets["mats"] = {
    brick: matte(T.brick, { color: 0xc7aa9a, normalScale: nS(1.2) }, { macro: 0.7, grime: 0.9, moss: 0.35 }), oldbrick: matte(T.oldbrick, { color: 0xe8d2c2, normalScale: nS(1.4) }, { macro: 0.6, grime: 0.8, moss: 0.6 }),
    dachi: matte(T.oldbrick, { color: 0xdcbcaa, normalScale: nS(1.1) }, { macro: 0.55, grime: 0.7, moss: 0.55 }),
    carve: std(carve, { color: 0x8a6048, normalScale: nS(1.15), roughness: 0.8 }, { macro: 0.45 }), lattice: std(lattice, { color: 0x86604a, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, normalScale: nS(1.2) }, { macro: 0.3, lamplit: true }),
    wood: matte(T.wood, { color: 0x4d3122, normalScale: nS(1.2) }, { macro: 0.6 }), planks: matte(T.planks, { color: 0x7c5c44, normalScale: nS(1.2) }, { macro: 0.6 }),
    tile: matte(T.tile, { color: 0xb9b2a8, normalScale: nS(1.4) }, { macro: 0.85, moss: 0.75 }), paving: std(T.paving, { color: 0xffe4c8, normalScale: nS(1.1) }, { macro: 0.55, puddle: 1, moss: 0.3 }),
    stone: matte(T.stone, { color: 0xc6bcae, normalScale: nS(1.2) }, { macro: 0.55, grime: 0.25, moss: 0.16 }), rock: matte(T.rock, { normalScale: nS(1.2) }, { macro: 0.5 }), plaster: matte(T.plaster, { normalScale: nS(1), color: 0xffe8cf }, { macro: 0.7, grime: 0.8 }),
    /* cut stone without a picture: grain, pits and lichen come from the shader, at the same scale everywhere */ granite: std(null, { color: 0x968b7b, roughness: 0.94 }, { macro: 0.85, moss: 0.42, bump: 0.2, speck: 0.95, grime: 0.35 }),
    brass: std(null, { color: 0xa8752e, metalness: 0.85, roughness: 0.42 }, { macro: 0.5 }),
    gold: std(null, { color: 0xd68a22, metalness: 0.92, roughness: 0.33 }, { macro: 0.45, bump: 0.12 }),
    glaze: matte(T.oldbrick, { color: 0xe87c62, normalScale: nS(0.45) }, { macro: 0.4, grime: 0.45, moss: 0.15 }),
    glow: std(null, { color: 0x070504, roughness: 0.75, vertexColors: false, map: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) }, { window: true, macro: 0 }),
    cloth: std(null, { color: 0xffffff, roughness: 0.92, side: THREE.DoubleSide }, { macro: 0.35 }), red: std(null, { color: 0x5e100c, roughness: 0.95, side: THREE.DoubleSide }, { macro: 0.5, sway: 0.1 }), white: std(null, { color: 0xd9cfbb, roughness: 0.9 }, { macro: 0.5, grime: 0.6 }), ochre: std(null, { color: 0xc07a1c, roughness: 0.9 }, { macro: 0.5 }),
  }
  ;(mats.glow.map as THREE.DataTexture).needsUpdate = true
  hdr.mapping = THREE.EquirectangularReflectionMapping
  const M = Object.fromEntries(models) as Models
  // close-up pieces carry their own painting or carving, laid on from the front
  const front = (n: string, w: number, h: number, mid = 0.5) => M[n].forEach(({ geo }) => { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / w + 0.5, p.getY(i) / h + mid], i * 2); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)) })
  front("lakhey", 0.8, 0.8); front("gate", 3.63929, 4.01964, 0); front("peacock", 2.66304, 1.5504)
  M.peacock.forEach((p) => { p.mat = weather(new THREE.MeshStandardMaterial({ map: bird[0], normalMap: bird[1], normalScale: nS(1.15), color: 0xcfc4bc, roughness: 0.46, side: THREE.DoubleSide }), { macro: 0.25 }) })
  M.gate.forEach((p) => { p.mat = weather(new THREE.MeshStandardMaterial({ map: gilt[0], normalMap: gilt[1], normalScale: nS(1.25), color: 0xffcb70, metalness: 0.9, roughness: 0.35 }), { macro: 0.4 }) }); for (const n of ["gilt_elephant", "gilt_lion"]) M[n].forEach((p) => (p.mat = mats.gold))
  for (const n of ["buddha_e", "buddha_n", "buddha_s", "buddha_w", "wrestler", "elephant", "stonelion", "griffin", "baghini", "singhini"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.94; if (n.startsWith("buddha")) m.color.setRGB(1.25, 1.17, 1.06); else m.color.set(0xcbbfa9); weather(m, { macro: 0.85, moss: 0.3, bump: 0.17, speck: 0.85 }) })
  M.naga.forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.72; m.color.set(0xb08a70); weather(m, { macro: 0.4 }) })
  for (const n of ["strut"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.65; m.color.setScalar(1); weather(m, { macro: 0.35 }) })
  M.sukunda.forEach((p) => (p.mat = mats.brass)); M.dog.forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.color.setRGB(1.0, 0.6, 0.31); m.roughness = 0.95; weather(m, { macro: 0.25, bump: 0.05 }) })
  M.laltin.forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; if (m.transparent || m.opacity < 1) { m.transparent = true; m.opacity = 0.22; m.depthWrite = false; m.roughness = 0.12; m.color.set(0xffe9c4) } else { m.metalness = 0.35; m.roughness = 0.62; m.color.setRGB(1.5, 1.35, 1.2) } })
  M.lakhey.forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.map = paint; m.roughness = 0.34; m.color.setRGB(0.62, 0.5, 0.48); weather(m, { macro: 0.1 }) }); M.pigeon.forEach((p) => (p.mat as THREE.MeshStandardMaterial).color.set(0xc9a988))
  for (const n of ["spout"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.95; m.color.set(0xb9b0a2); weather(m, { macro: 0.7, grime: 0.5, moss: 0.4, bump: 0.3, speck: 1 }) })
  for (const n of ["jacaranda", "ficus", "pine"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial, card = m.alphaTest > 0; if (m.map) m.map.anisotropy = 4; const tint = card ? (n === "pine" ? 0xb8c9a0 : n === "ficus" ? 0xc9d6a4 : 0xd6e0b0) : 0xe0d2c4; p.mat = weather(new THREE.MeshLambertMaterial({ map: m.map, vertexColors: true, color: tint, alphaTest: m.alphaTest, side: card ? THREE.DoubleSide : THREE.FrontSide }), { macro: card ? 0.35 : 0.5, sway: 0.011, leaf: true, card }) })
  for (const n of ["tree", "shrub"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; if (m.map) m.map.anisotropy = 4; if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.4; m.side = THREE.DoubleSide; m.depthWrite = true } weather(m, { macro: 0.4, sway: n === "tree" ? 0.028 : 0.05, leaf: true }) })
  return { mats, models: M, hdr, clouds, peaks, hills, moon, ground: { grass: T.grass, hill: T.hill, rock: T.rock }, manager, motion }
}
