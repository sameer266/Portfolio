// Textures, PBR materials with weathering, and model loading.
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import type { Mat } from "./kit"

/** values every shader shares */
export const U = { time: { value: 0 }, night: { value: 0 }, wind: { value: 0.35 }, noise: { value: null as THREE.Texture | null } }

const smooth = (t: number) => t * t * (3 - 2 * t)
/** tiling noise: r = large blotches, g = medium, b = fine, a = fbm */
function noiseTexture() {
  const N = 256, d = new Uint8Array(N * N * 4), layer = (cells: number, s: number) => { let q = s; const g = new Float32Array(cells * cells).map(() => { q = (q * 16807) % 2147483647; return (q & 0xffff) / 0xffff }); return (x: number, y: number) => { const fx = (x / N) * cells, fy = (y / N) * cells, i = Math.floor(fx), j = Math.floor(fy), u = smooth(fx - i), v = smooth(fy - j), at = (a: number, b: number) => g[(a % cells) + (b % cells) * cells]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v } }
  const L = [4, 8, 16, 32, 64, 128].map((c, i) => layer(c, 7919 + i * 131)), mix = (x: number, y: number, a: number, n: number) => { let s = 0, w = 0; for (let i = 0; i < n; i++) { const k = 1 / (1 << i); s += L[a + i](x, y) * k; w += k } return s / w }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d.set([mix(x, y, 0, 4) * 255, mix(x, y, 2, 3) * 255, mix(x, y, 4, 2) * 255, mix(x, y, 0, 6) * 255], (y * N + x) * 4)
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}

type Wear = { bump?: number; grain?: number; macro?: number; grime?: number; moss?: number; puddle?: number; sway?: number; window?: boolean; leaf?: boolean }
/** Adds blotchy tint, rising damp, moss, puddles and wind to a standard material, using world position so nothing visibly repeats. */
export function weather<T extends THREE.Material>(m: T, w: Wear): T {
  const f = (n = 0) => n.toFixed(3); m.customProgramCacheKey = () => JSON.stringify(w)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: U.time, uNight: U.night, uWind: U.wind, uNoise: U.noise })
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vSeed; uniform float uTime, uWind;").replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 w4 = vec4(transformed, 1.); vec3 wn = objectNormal; vSeed = .5;
      #ifdef USE_INSTANCING
        w4 = instanceMatrix * w4; wn = mat3(instanceMatrix) * wn; vSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.98, 78.2, 37.7))) * 43758.5);
      #endif
      vW = (modelMatrix * w4).xyz; vWN = normalize(mat3(modelMatrix) * wn);
      ${w.sway ? `{ float g = sin(uTime * 1.3 + vW.x * .35 + vW.z * .3) + .5 * sin(uTime * 3.1 + vW.x * 1.1 + vW.y), k = ${f(w.sway)} * uWind * ${w.leaf ? "max(0., transformed.y)" : "(1. - uv.y)"}; transformed += vec3(g * k, abs(g) * k * -.12, g * k * .6); }` : ""}`)
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN; varying float vSeed; uniform float uTime, uNight; uniform sampler2D uNoise; float wet = 0.;")
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec3 an = abs(vWN); vec2 q = an.y > .8 ? vW.xz : an.x > an.z ? vW.zy + 17.3 : vW.xy; vec4 n1 = texture2D(uNoise, q * .043), n2 = texture2D(uNoise, q.yx * .21 + .37);
      diffuseColor.rgb *= mix(1., mix(.62, 1.34, n1.r * .6 + n2.g * .4), ${f(w.macro ?? 0.5)}); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(1.2, 1., .82), (n2.r * .9 - .12) * ${f((w.macro ?? 0.5) * 0.55)});
      ${w.grain ? `{ float g = texture2D(uNoise, vec2(vW.x * 5.5 + texture2D(uNoise, vW.xy * .8).r * .5, vW.y * .55)).b; diffuseColor.rgb *= mix(.55, 1.12, smoothstep(.25, .62, g)); }` : ""}
      ${w.grime ? `{ float g = smoothstep(1.3, -.1, vW.y + n2.r * 1.1 - .35) * ${f(w.grime)}; diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .43, .38), g); }` : ""}
      ${w.moss ? `{ float k = smoothstep(.56, .74, n1.r * .35 + n2.g * .4 + n2.b * .25 + max(vWN.y, 0.) * .03 + smoothstep(1.1, 0., vW.y) * .07) * ${f(w.moss)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .088, .04) * (.6 + n2.b), k); }` : ""}
      ${w.puddle ? `{ vec4 a = texture2D(uNoise, vW.xz * .031 + .12), b = texture2D(uNoise, vW.zx * .13); float damp = a.r * .72 + b.g * .28; wet = smoothstep(.635, .665, damp) * step(.9, vWN.y); float d = smoothstep(.5, .61, damp); diffuseColor.rgb *= mix(1., .62, d) * mix(1., .55, wet); float crack = smoothstep(.02, .0, abs(texture2D(uNoise, vW.xz * .057).a - .5)) * smoothstep(.45, .6, b.r); diffuseColor.rgb *= 1. - crack * .55 * (1. - wet); }` : ""}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, .045, wet);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      ${w.puddle ? "normal = normalize(mix(normal, normalize(vNormal), wet));" : ""}
      ${w.bump ? `{ float hb = ${w.grain ? `texture2D(uNoise, vec2(vW.x * 5.5 + texture2D(uNoise, vW.xy * .8).r * .5, vW.y * .55)).b * ${f(w.grain)}` : `texture2D(uNoise, q * .9).a * .035 + texture2D(uNoise, q * 3.7).b * .012`}; vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(hb) * r1 + dFdy(hb) * r2); normal = normalize(abs(dt) * normal + ${f(w.bump)} * gr); }` : ""}`)
    if (w.window) s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `{ float lit = step(.42, fract(vSeed * 7.31 + floor(vW.x * .31) * .137 + floor(vW.y * .4) * .37)); float fl = .92 + .08 * sin(uTime * (5. + vSeed * 4.) + vSeed * 40.); totalEmissiveRadiance = mix(vec3(1., .36, .07), vec3(1., .5, .17), vSeed) * lit * fl * uNight * (.75 + 1. * smoothstep(1., .1, length(vMapUv - vec2(.5, .4)))); }`)
  }
  return m
}

export type Part = { geo: THREE.BufferGeometry; mat: THREE.Material }
export type Models = Record<string, Part[]>
export type Assets = { mats: Record<Mat, THREE.MeshStandardMaterial | THREE.MeshLambertMaterial>; models: Models; hdr: THREE.DataTexture; himal: THREE.Texture; ground: Record<"grass" | "hill" | "rock", THREE.Texture[]>; manager: THREE.LoadingManager }

const MODELS = ["basket", "brasspot", "chaitya", "claypot", "dog", "door", "incense", "karuwa", "ladder", "lakhey", "lamp", "lion", "man_walk", "naga", "peacock", "pigeon", "planter", "seated_man", "seated_woman", "shrub", "spout", "stool", "strut", "torana", "tree", "wheel", "woman", "woman_pot"]

/** turns a quantised model into plain float geometry with its transform applied, so it can be instanced */
function bake(root: THREE.Object3D): Part[] {
  const out: Part[] = []; root.updateMatrixWorld(true); root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = new THREE.BufferGeometry(); if (m.geometry.index) g.setIndex(m.geometry.index); for (const k of ["position", "normal", "uv", "color"]) { const a = m.geometry.attributes[k]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)) } g.applyMatrix4(m.matrixWorld); if (!g.attributes.normal) g.computeVertexNormals(); out.push({ geo: g, mat: m.material as THREE.Material }) }); return out
}

export async function loadAssets(base: string, aniso: number, onProgress: (p: number) => void): Promise<Assets> {
  const manager = new THREE.LoadingManager(); let total = 1, done = 0; const step = () => onProgress(++done / total)
  const tl = new THREE.TextureLoader(manager), tex = async (n: string, srgb = false) => { const t = await tl.loadAsync(`${base}/t/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; step(); return t }
  U.noise.value = noiseTexture()
  const gl = new GLTFLoader(manager); gl.setMeshoptDecoder(MeshoptDecoder); const set = (n: string, r = true) => Promise.all([tex(n + "_d", true), tex(n + "_n"), ...(r ? [tex(n + "_r")] : [])])
  const sets = ["brick", "oldbrick", "tile", "paving", "planks", "wood", "stone", "rock", "plaster", "grass", "hill"]; total = sets.length * 3 + 4 + MODELS.length + 5
  const [loaded, carve, lattice, hdr, himal, models, paint, bird] = await Promise.all([
    Promise.all(sets.map((s) => set(s))), set("carve", false), set("lattice", false), new HDRLoader(manager).loadAsync(`${base}/sky.hdr`).then((t) => { step(); return t }), tex("himal", true),
    Promise.all(MODELS.map(async (n) => { const g = await gl.loadAsync(`${base}/m/${n}.glb`); step(); return [n, bake(g.scene)] as const })), tex("lakhey_d", true), set("peacock", false),
  ])
  const T = Object.fromEntries(sets.map((s, i) => [s, loaded[i]])) as Record<string, THREE.Texture[]>
  const std = (t: THREE.Texture[] | null, o: THREE.MeshStandardMaterialParameters, w: Wear) => weather(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...(t ? { map: t[0], normalMap: t[1], roughnessMap: t[2] ?? null } : {}), ...o }), w), nS = (x: number) => new THREE.Vector2(x, x)
  /** matte surfaces skip the glossy lighting model: same look, far cheaper per pixel */
  const matte = (t: THREE.Texture[], o: THREE.MeshLambertMaterialParameters & { normalScale: THREE.Vector2 }, w: Wear) => weather(new THREE.MeshLambertMaterial({ vertexColors: true, map: t[0], normalMap: t[1], ...o }), w)
  const mats: Assets["mats"] = {
    brick: matte(T.brick, { color: 0xc7aa9a, normalScale: nS(1.2) }, { macro: 0.7, grime: 0.9, moss: 0.35 }), oldbrick: matte(T.oldbrick, { color: 0xe8d2c2, normalScale: nS(1.4) }, { macro: 0.6, grime: 0.8, moss: 0.6 }),
    dachi: matte(T.oldbrick, { color: 0xdcbcaa, normalScale: nS(1.1) }, { macro: 0.55, grime: 0.7, moss: 0.55 }),
    carve: std(carve, { color: 0x8a6048, normalScale: nS(1.15), roughness: 0.8 }, { macro: 0.45 }), lattice: std(lattice, { color: 0x86604a, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, normalScale: nS(1.2) }, { macro: 0.3 }),
    wood: matte(T.wood, { color: 0x4d3122, normalScale: nS(1.2) }, { macro: 0.6 }), planks: matte(T.planks, { color: 0x7c5c44, normalScale: nS(1.2) }, { macro: 0.6 }),
    tile: matte(T.tile, { color: 0xb9b2a8, normalScale: nS(1.4) }, { macro: 0.85, moss: 0.75 }), paving: std(T.paving, { color: 0xffe4c8, normalScale: nS(1.1) }, { macro: 0.55, puddle: 1, moss: 0.3 }),
    stone: matte(T.stone, { color: 0xc6bcae, normalScale: nS(1.2) }, { macro: 0.55, grime: 0.25, moss: 0.16 }), rock: matte(T.rock, { normalScale: nS(1.2) }, { macro: 0.5 }), plaster: matte(T.plaster, { normalScale: nS(1), color: 0xffe8cf }, { macro: 0.7, grime: 0.8 }),
    brass: std(null, { color: 0xa8752e, metalness: 0.85, roughness: 0.42 }, { macro: 0.5 }),
    glow: std(null, { color: 0x070504, roughness: 0.75, vertexColors: false, map: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) }, { window: true, macro: 0 }),
    cloth: std(null, { color: 0xffffff, roughness: 0.92, side: THREE.DoubleSide }, { macro: 0.35 }), red: std(null, { color: 0x5e100c, roughness: 0.95, side: THREE.DoubleSide }, { macro: 0.5 }), white: std(null, { color: 0xd9cfbb, roughness: 0.9 }, { macro: 0.5, grime: 0.6 }), ochre: std(null, { color: 0xc07a1c, roughness: 0.9 }, { macro: 0.5 }),
  }
  ;(mats.glow.map as THREE.DataTexture).needsUpdate = true
  hdr.mapping = THREE.EquirectangularReflectionMapping
  const M = Object.fromEntries(models) as Models
  // close-up pieces carry their own painting or carving, laid on from the front
  const front = (n: string, w: number, h: number) => M[n].forEach(({ geo }) => { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / w + 0.5, p.getY(i) / h + 0.5], i * 2); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)) })
  front("lakhey", 0.8, 0.8); front("peacock", 2.66304, 1.5504)
  M.peacock.forEach((p) => { p.mat = weather(new THREE.MeshStandardMaterial({ map: bird[0], normalMap: bird[1], normalScale: nS(1.15), color: 0xcfc4bc, roughness: 0.46, side: THREE.DoubleSide }), { macro: 0.25 }) })
  M.naga.forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.72; m.color.set(0xb08a70); weather(m, { macro: 0.4 }) })
  for (const n of ["strut"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.65; m.color.setScalar(1); weather(m, { macro: 0.35 }) })
  M.lakhey.forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.map = paint; m.roughness = 0.34; m.color.setRGB(0.62, 0.5, 0.48); weather(m, { macro: 0.1 }) }); M.pigeon.forEach((p) => (p.mat as THREE.MeshStandardMaterial).color.set(0xc9a988))
  for (const n of ["lion", "spout", "chaitya"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; m.roughness = 0.95; if (n === "chaitya") m.color.setRGB(1.9, 1.75, 1.55); else m.color.set(n === "lion" ? 0x9a9184 : 0xd8d0c4); weather(m, { macro: 0.9, grime: 0.7, moss: 0.5, bump: 1.6 }) })
  for (const n of ["tree", "shrub"]) M[n].forEach((p) => { const m = p.mat as THREE.MeshStandardMaterial; if (m.map) m.map.anisotropy = 4; if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = 0.4; m.side = THREE.DoubleSide; m.depthWrite = true } weather(m, { macro: 0.4, sway: n === "tree" ? 0.028 : 0.05, leaf: true }) })
  return { mats, models: M, hdr, himal, ground: { grass: T.grass, hill: T.hill, rock: T.rock }, manager }
}
