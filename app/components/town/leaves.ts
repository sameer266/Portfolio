// Leaves for the trees. The files keep a few thousand single leaves for each tree, too few for a crown unless each is made as
// long as an arm. So every one of them becomes a whole spray: a twig with many leaves of natural size, painted once from the same
// photographed leaves when the page loads. It takes no more triangles than before.
import * as THREE from "three"

export type Species = "ficus" | "jacaranda" | "pine"
/** side of the picture; it holds four different sprays */
const P = 1024, C = P / 2
/** where the leaves lie in the photograph (left, top, width, height), and which way their stalk points, in quarter turns from down */
const CUT: Record<Species, [number, number, number, number, number][]> = {
  ficus: [[0.01, 0.01, 0.14, 0.39, 0], [0.16, 0.01, 0.18, 0.39, 0], [0.35, 0.03, 0.14, 0.34, 0], [0.51, 0.03, 0.15, 0.34, 0], [0.69, 0.02, 0.13, 0.4, 0], [0.01, 0.62, 0.18, 0.36, 0], [0.21, 0.57, 0.15, 0.41, 0], [0.41, 0.6, 0.16, 0.38, 0]],
  jacaranda: [[0, 0.32, 0.44, 0.38, 1], [0.16, 0.02, 0.84, 0.46, 1], [0.23, 0.58, 0.77, 0.42, 3]], pine: [],
}
/** [close by, far off]: how many of the leaves of the detailed tree become sprays, and how long a spray is in metres */
const USE: Record<Species, [[number, number], [number, number]]> = { ficus: [[0.56, 0.7], [0.34, 0.84]], jacaranda: [[0.52, 0.95], [0.34, 1.1]], pine: [[0.6, 0.62], [0.5, 0.68]] }
const dice = (seed: number) => { let s = seed; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * ((s & 0xffffff) / 0xffffff) } }

/** sharp: how many times finer than P the picture is painted */
function paint(kind: Species, photo: CanvasImageSource, aniso: number, sharp: number) {
  const Q = P * sharp
  const sheet = () => { const c = document.createElement("canvas"); c.width = c.height = Q; return c }, page = sheet(), x = page.getContext("2d", { willReadFrequently: true })!, rnd = dice(kind.length * 7919)
  // the photograph three times: leaves at the back of a spray stand in the shade of those in front
  const shades = [0.68, 0.36, 0].map((k) => { const c = document.createElement("canvas"); c.width = c.height = 512; const q = c.getContext("2d")!; q.drawImage(photo, 0, 0, 512, 512); if (k) { q.globalCompositeOperation = "source-atop"; q.fillStyle = `rgba(14,22,8,${k})`; q.fillRect(0, 0, 512, 512) } return c })
  const leaf = (px: number, py: number, a: number, size: number, shade: number, flat: number) => { const q = CUT[kind][Math.floor(rnd(0, CUT[kind].length - 0.001))], [u, v, w, h, turn] = q, W = w * 512, H = h * 512, long = turn ? W : H, k = size / long; x.save(); x.translate(px, py); x.rotate(a); x.scale(k * flat * (rnd() < 0.5 ? -1 : 1), k); x.rotate((-turn * Math.PI) / 2); /* the foot of the stalk is at the origin, the leaf points up */ x.drawImage(shades[shade], u * 512, v * 512, W, H, turn === 1 ? 0 : turn === 3 ? -W : -W / 2, turn ? -H / 2 : -H, W, H); x.restore() }
  const twig = (pts: [number, number][], w: number) => { x.strokeStyle = kind === "pine" ? "#4a3826" : "#5b4a30"; x.lineCap = "round"; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke() }
  x.scale(sharp, sharp); x.imageSmoothingQuality = "high"
  for (let i = 0; i < 4; i++) {
    x.save(); x.beginPath(); x.rect((i % 2) * C + 3, Math.floor(i / 2) * C + 3, C - 6, C - 6); x.clip(); x.translate((i % 2) * C + C / 2, Math.floor(i / 2) * C + C - 8)
    // a stem that bends a little, with side twigs left and right
    // (short enough that no leaf is cut off at the edge of its quarter)
    const tall = kind === "pine" ? 0.74 : kind === "ficus" ? 0.68 : 0.56, lean = rnd(-0.16, 0.16), bow = rnd(-0.5, 0.5), stem = (t: number): [number, number] => [C * 0.8 * t * (lean + bow * t * 0.35), -C * tall * t], arms: { at: [number, number]; a: number; l: number }[] = [], n = kind === "jacaranda" ? 7 : 9
    for (let k = 0; k < n; k++) { const t = 0.12 + (0.8 * k) / (n - 1), side = k % 2 ? 1 : -1; arms.push({ at: stem(t), a: side * (rnd(0.75, 1.15) - t * 0.35), l: C * (kind === "jacaranda" ? 0.12 : rnd(0.2, 0.29)) * (1.1 - t * 0.55) }) } arms.push({ at: stem(0.92), a: lean + bow * 0.4, l: C * 0.12 })
    twig([0, 0.25, 0.5, 0.75, 0.95].map(stem), 5); for (const q of arms) twig([q.at, [q.at[0] + Math.sin(q.a) * q.l, q.at[1] - Math.cos(q.a) * q.l]], 2.6)
    if (kind === "pine") {
      const needle = (px: number, py: number, a: number, l: number, shade: number) => { const g = [0.5, 0.75, 1][shade] * rnd(0.85, 1.15); x.strokeStyle = `rgb(${72 * g},${96 * g},${48 * g})`; x.lineWidth = rnd(1.6, 2.5); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.sin(a) * l * 0.5, py - Math.cos(a) * l * 0.5, px + Math.sin(a + 0.12) * l, py - Math.cos(a + 0.12) * l); x.stroke() }
      for (let shade = 0; shade < 3; shade++) for (const q of [...arms, { at: [0, 0] as [number, number], a: lean, l: C * 0.72 }]) for (let k = 0, m = Math.round(q.l * 0.3); k < m; k++) { const t = 0.1 + (0.9 * k) / m; needle(q.at[0] + Math.sin(q.a) * q.l * t, q.at[1] - Math.cos(q.a) * q.l * t, q.a + rnd(-1.05, 1.05) * (1.1 - t * 0.35), C * rnd(0.085, 0.14), shade) }
    } else for (let shade = 0; shade < 3; shade++) for (const q of arms) {
      if (kind === "jacaranda") { if ((arms.indexOf(q) + shade) % 3 && shade < 2) continue; leaf(q.at[0], q.at[1], q.a + rnd(-0.25, 0.25), C * rnd(0.28, 0.38), shade, rnd(0.75, 1)) }
      else for (let k = 0, m = shade ? 4 : 3; k < m; k++) { const t = 0.2 + (0.8 * (k + rnd(0, 0.7))) / m, last = shade === 2 && k === m - 1; leaf(q.at[0] + Math.sin(q.a) * q.l * Math.min(1, t), q.at[1] - Math.cos(q.a) * q.l * Math.min(1, t), q.a + (last ? rnd(-0.2, 0.2) : (rnd() < 0.5 ? -1 : 1) * rnd(0.45, 1.15)), C * rnd(0.095, 0.14), shade, rnd(0.6, 1)) }
    } x.restore()
  }
  // the colour of the leaves runs on under the clear part, so that no dark rim shows from afar
  const d = x.getImageData(0, 0, Q, Q).data, out = new Uint8Array(d.length), sum = [0, 0, 0]; let m = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { for (let k = 0; k < 3; k++) sum[k] += d[i + k]; m++ } for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; for (let k = 0; k < 3; k++) out[i + k] = a > 0.02 ? d[i + k] : sum[k] / m; out[i + 3] = d[i + 3] }
  const t = new THREE.DataTexture(out, Q, Q); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t
}

/** a spray at the place of every leaf that is used, growing outwards from the crown */
function sprays(kind: Species, old: THREE.BufferGeometry, far: boolean) {
  const [share, long] = USE[kind][far ? 1 : 0], p = old.attributes.position, c = old.attributes.color, box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute), mid = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5), rnd = dice(far ? 5303 : 9173); mid.y -= half.y * 0.25
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], at = new THREE.Vector3(), out = new THREE.Vector3(), along = new THREE.Vector3(), across = new THREE.Vector3(), face = new THREE.Vector3(), v = new THREE.Vector3()
  for (let i = 0; i + 3 < p.count; i += 4) {
    if (rnd() > share) continue; at.set(0, 0, 0); let l = 0; for (let k = 0; k < 4; k++) { at.x += p.getX(i + k) / 4; at.y += p.getY(i + k) / 4; at.z += p.getZ(i + k) / 4; l += (c ? c.getY(i + k) : 1) / 4 }
    if (kind === "pine") { out.set(at.x, 0, at.z).normalize().multiplyScalar(1); out.y = 0.18 + (0.7 * (at.y - box.min.y)) / (half.y * 2) } else out.copy(at).sub(mid).divide(half); const depth = kind === "pine" ? 0.8 : Math.min(1, out.length()); out.normalize()
    along.copy(out).add(v.set(rnd(-0.8, 0.8), rnd(-0.45, 0.55), rnd(-0.8, 0.8))).normalize(); face.set(rnd(-1, 1), rnd(-0.2, 1.3), rnd(-1, 1)).addScaledVector(out, 0.5); across.crossVectors(along, face).normalize(); const s = long * rnd(0.75, 1.2), w = s * rnd(0.85, 1), cell = Math.floor(rnd(0, 3.999)), flip = rnd() < 0.5, u0 = (cell % 2) / 2, v0 = Math.floor(cell / 2) / 2, base = pos.length / 3, shade = l * (0.62 + 0.46 * depth * depth) * rnd(0.86, 1.12), warm = rnd(0.86, 1.1)
    for (const [a, b] of [[-0.5, 1], [0.5, 1], [0.5, 0], [-0.5, 0]]) { v.copy(at).addScaledVector(across, a * w).addScaledVector(along, (b - 0.42) * s); pos.push(v.x, v.y, v.z); v.copy(out).addScaledVector(across, a * 0.7).addScaledVector(along, (b - 0.4) * 0.5).normalize(); nor.push(v.x, v.y, v.z); uv.push(u0 + (flip ? 0.5 - a : 0.5 + a) / 2, v0 + (1 - b) / 2); const tip = shade * (0.74 + 0.38 * b); col.push(tip * warm, tip, tip * 0.94) } idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g
}

/** parts: trunk, branches and leaves for close by, then the same for far off */
export function foliage(kind: Species, parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[], fine: boolean) {
  const n = parts.length / 2, full = parts.map((p) => p.geo); let map: THREE.Texture | null = null
  parts.forEach((p, i) => { const m = p.mat as THREE.MeshStandardMaterial; if (!m.alphaTest || !m.map) return; map ??= paint(kind, m.map.image as CanvasImageSource, fine ? 8 : 4, fine ? 2 : 1); p.geo = sprays(kind, full[i % n], i >= n) }); full.forEach((g, i) => { if (g !== parts[i].geo) g.dispose() }); return map as THREE.Texture | null
}
