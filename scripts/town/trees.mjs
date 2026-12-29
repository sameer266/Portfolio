// Poly Haven trees (CC0, 1k glTF, up to 2.4 million leaf triangles) made light enough for a town full of them:
//   node trees.mjs <folder with one folder per tree> <out folder> <folder whose node_modules holds @gltf-transform/*, meshoptimizer, sharp> [names]
// Every modelled leaf becomes one flat card, some are left out and the rest grow to fill the gaps. Each file holds the tree twice:
// trunk, branches and leaves for close by, then the same three for far off. materials.ts relies on that order.
import { mkdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
const [, , src, out, tools, ...only] = process.argv, need = createRequire(join(resolve(tools), "x.js")), load = async (n) => { const m = await import(pathToFileURL(need.resolve(n)).href); return { ...m.default, ...m } }
const { Document, NodeIO } = await load("@gltf-transform/core"), { ALL_EXTENSIONS } = await load("@gltf-transform/extensions"), F = await load("@gltf-transform/functions"), { MeshoptEncoder, MeshoptSimplifier } = await load("meshoptimizer"), sharp = need("sharp")
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]); mkdirSync(out, { recursive: true })
/** h: height in metres; wood: triangles of trunk and branches; cards: number of leaves; each pair is [close, far] */
const TREES = {
  jacaranda: { dir: "jacaranda_tree", mesh: 0, trunk: "jacaranda_tree_trunk", branch: "jacaranda_tree_branches", leaf: "jacaranda_tree_leaves", h: 12, wood: [[2600, 3200], [420, 420]], cards: [6500, 1500], grow: [2.3, 3.9] },
  ficus: { dir: "island_tree_02", mesh: 0, trunk: "island_tree_02", branch: "island_tree_02_branches", leaf: "island_tree_02_leaves", h: 8, wood: [[2600, 2400], [420, 300]], cards: [8500, 2000], grow: [1.95, 3.7] },
  pine: { dir: "pine_sapling_small", mesh: 1, trunk: "pine_sapling_small_bark", leaf: "pine_sapling_small_twig", h: 11, wood: [[540, 0], [260, 0]], cards: [6000, 1500], grow: [1.35, 2.5] },
}
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) & 0xffffff) / 0xffffff
for (const [name, T] of Object.entries(TREES)) {
  if (only.length && !only.includes(name)) continue
  const f = join(src, T.dir, T.dir + ".gltf"), g = JSON.parse(readFileSync(f, "utf8")), bin = readFileSync(join(dirname(f), g.buffers[0].uri))
  const acc = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], o = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType]; return new C(bin.buffer.slice(o, o + { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type] * a.count * C.BYTES_PER_ELEMENT)) }
  const prim = (mat) => { const p = g.meshes[T.mesh].primitives.find((q) => g.materials[q.material].name === mat); return { P: acc(p.attributes.POSITION), U: acc(p.attributes.TEXCOORD_0), I: Uint32Array.from(acc(p.indices)), img: join(dirname(f), g.images[g.textures[g.materials[p.material].pbrMetallicRoughness.baseColorTexture.index].source].uri) } }
  /** triangles grouped into connected pieces, biggest first */
  const pieces = ({ P, I }) => {
    const id = new Map(), par = [], w = new Uint32Array(P.length / 3), find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a }
    for (let i = 0; i < w.length; i++) { const k = `${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)},${P[i * 3 + 2].toFixed(4)}`; let q = id.get(k); if (q === undefined) { q = par.length; id.set(k, q); par.push(q) } w[i] = q }
    for (let i = 0; i < I.length; i += 3) { const a = find(w[I[i]]); par[find(w[I[i + 1]])] = a; par[find(w[I[i + 2]])] = a }
    const m = new Map(); for (let i = 0; i < I.length; i += 3) { const r = find(w[I[i]]); let o = m.get(r); if (!o) m.set(r, (o = [])); o.push(I[i], I[i + 1], I[i + 2]) } return [...m.values()].sort((a, b) => b.length - a.length)
  }
  const trunk = prim(T.trunk), branch = T.branch ? prim(T.branch) : null, leaf = prim(T.leaf), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { P } of [trunk, leaf]) for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]) }
  // the foot of the trunk stands on the origin
  let fx = 0, fz = 0, n = 0; const low = lo[1] + (hi[1] - lo[1]) * 0.04; for (let i = 0; i < trunk.P.length; i += 3) if (trunk.P[i + 1] < low) { fx += trunk.P[i]; fz += trunk.P[i + 2]; n++ } fx /= n; fz /= n; const S = T.h / (hi[1] - lo[1]), put = (x, y, z) => [(x - fx) * S, (y - lo[1]) * S, (z - fz) * S]
  // one card per leaf: the flat piece of picture that fits its modelled shape best
  const cards = []; for (const t of pieces(leaf)) {
    const v = [...new Set(t)], c = [0, 0, 0, 0, 0]; let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const i of v) { for (let k = 0; k < 3; k++) c[k] += leaf.P[i * 3 + k] / v.length; const a = leaf.U[i * 2], b = leaf.U[i * 2 + 1]; c[3] += a / v.length; c[4] += b / v.length; u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b) }
    let uu = 0, uv = 0, vv = 0; const xu = [0, 0, 0], xv = [0, 0, 0]; for (const i of v) { const a = leaf.U[i * 2] - c[3], b = leaf.U[i * 2 + 1] - c[4]; uu += a * a; uv += a * b; vv += b * b; for (let k = 0; k < 3; k++) { const p = leaf.P[i * 3 + k] - c[k]; xu[k] += p * a; xv[k] += p * b } }
    const det = uu * vv - uv * uv; if (det < 1e-7 * (uu + vv) * (uu + vv)) continue; const A = xu.map((q, k) => (q * vv - xv[k] * uv) / det), B = xv.map((q, k) => (q * uu - xu[k] * uv) / det); cards.push({ c, A, B, box: [u0, u1, v0, v1] })
  }
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]] }
  const mid = [0, 1, 2].map((k) => cards.reduce((s, q) => s + q.c[k], 0) / cards.length), rad = [0, 1, 2].map((k) => Math.sqrt(cards.reduce((s, q) => s + (q.c[k] - mid[k]) ** 2, 0) / cards.length) * 1.9)
  const leaves = (count, grow) => { const P = [], N = [], U = [], C = [], I = []; for (const q of cards.slice(0, count)) {
      const o = P.length / 3, away = q.c.slice(0, 3).map((p, k) => (p - mid[k]) / rad[k]), r = Math.min(1, Math.hypot(...away)), n = [q.A[1] * q.B[2] - q.A[2] * q.B[1], q.A[2] * q.B[0] - q.A[0] * q.B[2], q.A[0] * q.B[1] - q.A[1] * q.B[0]], l = Math.hypot(...n) || 1, side = n[0] * away[0] + n[1] * away[1] + n[2] * away[2] < 0 ? -1 : 1, m = n.map((p, k) => (p / l) * side * 0.45 + (away[k] / (r || 1)) * 0.8 + (k === 1 ? 0.25 : 0)), ml = Math.hypot(...m) || 1
      const sh = (0.42 + 0.58 * r * r) * (0.86 + 0.28 * rnd()) // leaves deep in the crown sit in shade
      for (const [a, b] of [[0, 2], [1, 2], [1, 3], [0, 3]]) { const u = q.box[a], v = q.box[b]; P.push(...put(...[0, 1, 2].map((k) => q.c[k] + ((u - q.c[3]) * q.A[k] + (v - q.c[4]) * q.B[k]) * grow))); N.push(...m.map((p) => p / ml)); U.push(u, v); C.push(sh, sh, sh) } I.push(o, o + 1, o + 2, o, o + 2, o + 3) } return { P, N, U, C, I } }
  const timber = (p, tris) => { if (!p || !tris) return null; const part = pieces(p); let use = []; for (const t of part) { if (use.length / 3 > Math.max(p.I.length / 12, tris * 6)) break; use = use.concat(t) } const key = new Map(), one = new Uint32Array(p.P.length / 3); for (let i = 0; i < one.length; i++) { const k = `${p.P[i * 3].toFixed(4)},${p.P[i * 3 + 1].toFixed(4)},${p.P[i * 3 + 2].toFixed(4)}`; if (!key.has(k)) key.set(k, i); one[i] = key.get(k) }
    let [ix] = MeshoptSimplifier.simplify(Uint32Array.from(use, (i) => one[i]), p.P, 3, tris * 3, 1, []); if (ix.length > tris * 4) [ix] = MeshoptSimplifier.simplifySloppy(Uint32Array.from(use, (i) => one[i]), p.P, 3, null, tris * 3, 1)
    const id = new Map(), P = [], U = [], I = []; for (const i of ix) { if (!id.has(i)) { const q = put(p.P[i * 3], p.P[i * 3 + 1], p.P[i * 3 + 2]); id.set(i, P.length / 3); P.push(...q); U.push((q[0] + q[2]) * 0.7, q[1] * 0.45) } I.push(id.get(i)) }
    const N = new Array(P.length).fill(0), by = new Map(); for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], e = [0, 1, 2].map((k) => P[b + k] - P[a + k]), h = [0, 1, 2].map((k) => P[c + k] - P[a + k]), q = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]]; for (const o of [a, b, c]) { const k = [0, 1, 2].map((j) => P[o + j].toFixed(3)).join(); if (!by.has(k)) by.set(k, [0, 0, 0]); q.forEach((v, j) => (by.get(k)[j] += v)) } }
    for (let i = 0; i < P.length; i += 3) { const q = by.get([0, 1, 2].map((j) => P[i + j].toFixed(3)).join()) ?? [0, 1, 0], l = Math.hypot(...q); for (let j = 0; j < 3; j++) N[i + j] = l > 1e-9 ? q[j] / l : j === 1 ? 1 : 0 } return { P, N, U, C: P.map(() => 1), I } }
  // leaf picture: black becomes clear, and the leaf colour runs on under the clear part so that no dark rim shows
  const cut = async (file) => { const { data: d, info: { width: w, height: h } } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), a = Buffer.alloc(w * h), wide = await sharp(file).removeAlpha().raw().toBuffer(); let sum = [0, 0, 0], k = 0
    for (let i = 0; i < w * h; i++) { const m = Math.max(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]); a[i] = Math.max(0, Math.min(255, (m - 14) * 12)); if (m > 45) { for (let j = 0; j < 3; j++) sum[j] += d[i * 3 + j]; k++ } } sum = sum.map((q) => q / k)
    const o = Buffer.alloc(w * h * 4); for (let i = 0; i < w * h; i++) { const q = a[i] / 255; for (let j = 0; j < 3; j++) o[i * 4 + j] = wide[i * 3 + j] * q + sum[j] * (1 - q); o[i * 4 + 3] = a[i] } return sharp(o, { raw: { width: w, height: h, channels: 4 } }).resize(512, 512).webp({ quality: 84, alphaQuality: 90 }).toBuffer() }
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(), at = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf), mat = async (n, file, isLeaf) => { const m = doc.createMaterial(n).setRoughnessFactor(isLeaf ? 0.75 : 0.95).setMetallicFactor(0).setBaseColorTexture(doc.createTexture(n).setMimeType("image/webp").setImage(isLeaf ? await cut(file) : await sharp(file).resize(512, 512).webp({ quality: 78 }).toBuffer())); return isLeaf ? m.setAlphaMode("MASK").setAlphaCutoff(0.4).setDoubleSided(true) : m }
  const mats = [await mat("trunk", (branch ?? trunk).img), branch && (await mat("branch", branch.img)), await mat("leaf", leaf.img, true)], count = []
  for (const k of [0, 1]) { const parts = [timber(trunk, T.wood[k][0]), timber(branch, T.wood[k][1]), leaves(T.cards[k], T.grow[k])]; count.push(parts.map((p) => (p ? p.I.length / 3 : 0)).join("+")); parts.forEach((p, i) => { if (p) scene.addChild(doc.createNode(`${k ? "far" : "near"}${i}`).setMesh(doc.createMesh(`${k}${i}`).addPrimitive(doc.createPrimitive().setIndices(at("SCALAR", new Uint32Array(p.I))).setAttribute("POSITION", at("VEC3", new Float32Array(p.P))).setAttribute("NORMAL", at("VEC3", new Float32Array(p.N))).setAttribute("TEXCOORD_0", at("VEC2", new Float32Array(p.U))).setAttribute("COLOR_0", at("VEC3", new Float32Array(p.C))).setMaterial(mats[i])))) }) }
  await doc.transform(F.meshopt({ encoder: MeshoptEncoder, level: "medium" })); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder }), b = await io.writeBinary(doc); await io.write(join(out, name + ".glb"), doc)
  console.log(name, "leaf pieces", cards.length, "triangles near", count[0], "far", count[1], Math.round(b.length / 1024) + " KB", "width", ((hi[0] - lo[0]) * S).toFixed(1))
}
