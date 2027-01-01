// Fasidega (Shilu Mahadev), the temple opposite Taha Falcha, as it was rebuilt after the earthquake of 2015: five wide terraces of brick, a
// narrow stair between elephants, lions and sitting animals, four porches on stone pillars, and a ribbed tower like a pumpkin, which
// gave it its name. The sizes (FASI in places.ts) were measured in photographs of the front; the base is the map's. The front looks to +z.
import * as THREE from "three"
import type { Batch, Mat, Openings, Stamp, V3 } from "./kit"
import { FASI } from "./places"

type P2 = [number, number]
type Row = [size: number, y: number]
const BRICK: V3 = [1.22, 1.02, 0.9], ROSE: V3 = [1.72, 1.36, 1.26], GREY: V3 = [1.5, 1.34, 1.14], DARK: V3 = [1.02, 0.92, 0.8], T = 0.74
const { tops, floor: F, stair: S, blocks } = FASI
const tinted = (b: Batch, t: V3, f: () => void) => { const t0 = b.tint; b.tint = t; f(); b.tint = t0 }
const SQUARE: P2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
/** the tower seen from above: narrow ribs, each set back a little, which make a square almost round */
const PUMPKIN: P2[] = [0, 1, 2, 3].flatMap((q) => ([[-0.3, 1], [0.3, 1], [0.3, 0.945], [0.46, 0.945], [0.46, 0.87], [0.61, 0.87], [0.61, 0.76], [0.76, 0.76], [0.76, 0.61], [0.87, 0.61], [0.87, 0.46], [0.945, 0.46], [0.945, 0.3]] as P2[]).map(([x, z]): P2 => { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; return [x * c + z * s, -x * s + z * c] }))

/** walls and mouldings on any outline, course by course from below; bricks keep their size */
function rise(b: Batch, mat: Mat, ring: P2[], rows: Row[], sh: [number, number] = [0.85, 1], depth = 1) {
  const n = ring.length, far = ring.map(([x, z]) => Math.max(Math.abs(x), Math.abs(z))), y0 = rows[0][1], y1 = rows[rows.length - 1][1], at = ([r, y]: Row, i: number): V3 => [ring[i % n][0] * r, y, ring[i % n][1] * r * depth]; let v = rows[0][1]
  for (let j = 0; j < rows.length - 1; j++) { const p = rows[j], q = rows[j + 1], out = q[0] - p[0], up = Math.hypot(out, q[1] - p[1]); if (up < 1e-5) continue; const under = out > 0.005 && q[1] - p[1] < out * 1.2 ? 0.5 : 1, lit = (y: number) => (sh[0] + ((sh[1] - sh[0]) * (y - y0)) / Math.max(0.01, y1 - y0)) * under; let u = 0
    for (let i = 0; i < n; i++) { const c = ring[(i + 1) % n], len = Math.hypot(c[0] - ring[i][0], (c[1] - ring[i][1]) * depth) * p[0], k0 = 0.72 + 0.28 * ((far[i] - 0.7) / 0.3), k1 = 0.72 + 0.28 * ((far[(i + 1) % n] - 0.7) / 0.3), round = n > 8; b.quad(mat, at(p, i), at(p, i + 1), at(q, i + 1), at(q, i), [u / T, v / T, (u + len) / T, v / T, (u + len) / T, (v + up) / T, u / T, (v + up) / T], round ? [lit(p[1]) * k0, lit(p[1]) * k1, lit(q[1]) * k1, lit(q[1]) * k0] : [lit(p[1]), lit(p[1]), lit(q[1]), lit(q[1])]); u += len }
    v += up }
}
/** something turned on a wheel, in bricks of their own size */
function turned(b: Batch, mat: Mat, pts: Row[], x = 0, z = 0, seg = 30) { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), uv = g.attributes.uv, r = Math.max(...pts.map((p) => p[0])), h = pts[pts.length - 1][1] - pts[0][1]; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * r * 6.283) / T, (uv.getY(i) * Math.abs(h) * 1.15) / T); b.geo(mat, g, x, 0, z) }
/** calls f for each side of a square or oblong, x along it and z outwards */
const four = (b: Batch, w: number, d: number, f: (half: number) => void) => { for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2).push(0, 0, q % 2 ? w : d); f(q % 2 ? d : w); b.pop().pop() } }
/** a stepped ledge of bricks: out, along, and back to the wall */
const ledge = (r: number, y: number, h: number, out: number): Row[] => [[r, y], [r + out * 0.35, y], [r + out * 0.35, y + h * 0.3], [r + out * 0.7, y + h * 0.3], [r + out * 0.7, y + h * 0.58], [r + out, y + h * 0.58], [r + out, y + h * 0.84], [r, y + h]]
const gilt = (b: Batch, x: number, y: number, z: number, k: number) => { b.push(x, y, z, 0, k); b.lathe("gold", [[0.3, 0], [0.34, 0.04], [0.5, 0.26], [0.53, 0.34], [0.4, 0.44], [0.26, 0.52], [0.3, 0.6], [0.38, 0.78], [0.38, 0.9], [0.28, 1.06], [0.15, 1.15], [0.22, 1.21], [0.22, 1.25], [0.1, 1.31], [0.13, 1.38], [0.07, 1.47], [0.1, 1.55], [0.1, 1.61], [0.03, 1.72], [0.01, 1.84]], 20); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; b.geo("gold", new THREE.SphereGeometry(0.1, 8, 6), Math.sin(a) * 0.47, 0.3, Math.cos(a) * 0.47, a, [1.1, 1.3, 0.7]) } b.pop() }
/** ring of petals in red clay below a gilded top */
const lotus = (b: Batch, x: number, y: number, z: number, r: number) => { turned(b, "dachi", [[r * 0.9, y], [r * 0.95, y + r * 0.1], [r * 0.9, y + r * 0.5], [r * 0.4, y + r * 0.56]], x, z, 18); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; b.geo("dachi", new THREE.SphereGeometry(r * 0.17, 7, 5), x + Math.sin(a) * r * 0.97, y + r * 0.36, z + Math.cos(a) * r * 0.97, a, [1, 1.5, 0.8]) } }

/** the animal nobody is quite sure about, lion or bull: lean, sitting upright like a dog, its forelegs straight */
function sitting(b: Batch) {
  const ball = (x: number, y: number, z: number, s: V3, rx = 0) => b.geo("stone", new THREE.SphereGeometry(1, 14, 10), x, y, z, 0, s, rx)
  ball(0, 0.27, -0.2, [0.17, 0.25, 0.25], -0.3); ball(0, 0.47, -0.02, [0.14, 0.31, 0.16], -0.42); ball(0, 0.68, 0.11, [0.115, 0.2, 0.12], -0.25); ball(0, 0.91, 0.17, [0.105, 0.115, 0.13]); ball(0, 0.87, 0.3, [0.065, 0.06, 0.09]); for (const q of [-1, 1]) { ball(q * 0.08, 1.01, 0.12, [0.03, 0.06, 0.03]); ball(q * 0.15, 0.16, -0.12, [0.07, 0.16, 0.2]); ball(q * 0.16, 0.05, 0.06, [0.05, 0.05, 0.13]); b.lathe("stone", [[0.055, 0.02], [0.05, 0.08], [0.045, 0.3], [0.06, 0.6]], 9, q * 0.085, 0, 0.17); ball(q * 0.085, 0.04, 0.21, [0.055, 0.04, 0.09]) }
}
/** Nandi, the bull of Shiva, lying in the porch and looking at the door */
function nandi(b: Batch) {
  const ball = (x: number, y: number, z: number, s: V3, rx = 0) => b.geo("stone", new THREE.SphereGeometry(1, 16, 11), x, y, z, 0, s, rx)
  b.box("stone", -0.34, 0.34, 0, 0.12, -0.72, 0.62, "y"); ball(0, 0.37, -0.15, [0.25, 0.25, 0.5]); ball(0, 0.58, 0.14, [0.13, 0.13, 0.17]); ball(0, 0.56, 0.36, [0.14, 0.24, 0.17], 0.5); ball(0, 0.77, 0.53, [0.11, 0.12, 0.17], 0.35); ball(0, 0.71, 0.67, [0.075, 0.07, 0.07]); for (const q of [-1, 1]) { ball(q * 0.13, 0.81, 0.45, [0.07, 0.035, 0.03]); ball(q * 0.07, 0.91, 0.45, [0.025, 0.08, 0.025]); ball(q * 0.2, 0.2, 0.28, [0.07, 0.07, 0.22]); ball(q * 0.25, 0.22, -0.35, [0.09, 0.12, 0.24]) }
}

/** the terraces: each wall has a foot and a ledge of moulded brick, big stones at its corners; the third and fourth are edged with pale stone */
function terraces(b: Batch) {
  tops.forEach(([h, y], i) => { const y0 = i ? tops[i - 1][1] : 0, H = y - y0, pale = i === 2 || i === 3
    tinted(b, BRICK, () => { rise(b, "oldbrick", SQUARE, [[h + 0.05, y0 - 0.15], [h + 0.05, y0 + 0.1], [h + 0.02, y0 + 0.16], [h, y0 + 0.17], [h, y - 0.34]], [0.74, 1]); rise(b, "dachi", SQUARE, [...ledge(h, y - 0.34, 0.2, 0.07), ...(pale ? [] : ledge(h, y - 0.13, 0.13, 0.12))], [0.9, 1]) })
    if (pale) tinted(b, [3.3, 3.1, 2.8], () => rise(b, "stone", SQUARE, [[h, y - 0.14], [h + 0.1, y - 0.14], [h + 0.1, y], [h, y]])); tinted(b, [0.95, 0.82, 0.74], () => b.box("paving", -h, h, y - 0.1, y - 0.004, -h, h, "yxXzZ"))
    // corner stones, long and short by turns
    tinted(b, GREY, () => { const n = Math.max(3, Math.round((H - 0.4) / 0.24)), t = (H - 0.5) / n; for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let k = 0; k < n; k++) { const a = k % 2 ? 0.44 : 0.26, c = k % 2 ? 0.26 : 0.44, v = y0 + 0.17 + k * t, e = 0.012; b.box("stone", x > 0 ? h - a : -h - e, x > 0 ? h + e : -h + a, v + 0.006, v + t - 0.006, z > 0 ? h - c : -h - e, z > 0 ? h + e : -h + c, `${x > 0 ? "x" : "X"}${z > 0 ? "z" : "Z"}`, [0.85, 1]) } }) })
}

/** red risers and worn stone treads between low slanting slabs; beside them three pairs of guardians on blocks of their own */
function stairs(b: Batch, elephant: Stamp, lion: Stamp) {
  const { half, z0, z1, steps } = S, up = F / steps, run = (z0 - z1) / steps, h5 = tops[4][0]
  for (let i = 0; i < steps; i++) { const y = up * (i + 1), z = z0 - run * i; tinted(b, [1.3, 0.72, 0.58], () => b.box("dachi", -half, half, y - up, y - 0.05, z - run, z, "xXyYz", [0.8, 1])); tinted(b, [1.5, 1.22, 1.02], () => b.box("stone", -half, half, y - 0.05, y, z - run - 0.02, z + 0.025, "xXyz")) }
  for (const q of [-1, 1]) { const x0 = q > 0 ? half : -half - 0.15, x1 = x0 + 0.15, slant = (za: number, zb: number) => { const ya = (F * (z0 - za)) / (z0 - z1) + 0.2, yb = (F * (z0 - zb)) / (z0 - z1) + 0.2; tinted(b, GREY, () => { b.quad("stone", [x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], [0, 0, 0.05, 0, 0.05, 0.9, 0, 0.9]); b.quad("stone", [x0, ya - 0.9, za], [x1, ya - 0.9, za], [x1, ya, za], [x0, ya, za], [0, 0, 0.05, 0, 0.05, 0.3, 0, 0.3], 0.85); for (const [x, f] of [[x0, -1], [x1, 1]]) { const p: V3[] = [[x, ya - 0.9, za], [x, yb - 0.9, zb], [x, yb, zb], [x, ya, za]]; if (f < 0) p.reverse(); b.quad("stone", p[0], p[1], p[2], p[3], [0, 0, 0.9, 0.3, 0.9, 0.6, 0, 0.3], 0.8) } }) }
    slant(z0 - 0.55, z0 - 3.2); slant(z0 - 3.3, z0 - 5.7); slant(z0 - 5.8, h5 - 0.05)
    // the sides of the stair above the last terrace
    tinted(b, ROSE, () => b.box("dachi", q > 0 ? half : -half - 0.3, q > 0 ? half + 0.3 : -half, tops[4][1], F - 0.2, z1 + 0.05, h5 - 0.2, "y", [0.8, 1]))
    blocks.forEach(([za, zb, y], i) => { const xa = half + 0.15, xb = FASI.out - (i ? 0.14 : 0), c = (xa + xb) / 2, w = (xb - xa) / 2, y0 = [-0.1, tops[0][1], tops[2][1]][i], H = y - y0, m = y0 + H * 0.52; b.push(q * c, 0, (za + zb) / 2); const d = (za - zb) / 2, slab = (e: number, a: number, k: number, sh: [number, number] = [0.9, 1]) => b.box("stone", -w - e, w + e, a, k, -d, d + e, "z", sh)
      tinted(b, GREY, () => { slab(-0.02, y0, y - 0.05, [0.72, 1]); slab(0.05, y0, y0 + 0.14, [0.75, 0.9]); slab(0.04, m - 0.1, m - 0.05); slab(0.08, m - 0.05, m + 0.02); slab(0.03, m + 0.02, m + 0.07); slab(0.03, y - 0.27, y - 0.21); slab(0.06, y - 0.21, y - 0.15) }); tinted(b, DARK, () => { slab(0.13, y - 0.12, y); for (let k = 0; k < 9; k++) b.box("stone", -w + ((k + 0.5) * 2 * w) / 9 - 0.045, -w + ((k + 0.5) * 2 * w) / 9 + 0.045, y - 0.16, y - 0.11, d, d + 0.1, "zY")
        if (!i) { b.geo("stone", new THREE.TorusGeometry(0.13, 0.035, 7, 16), 0, m + 0.03, d + 0.09, 0, [1.35, 0.62, 1]); b.geo("stone", new THREE.SphereGeometry(0.075, 10, 7), 0, m + 0.1, d + 0.1) } })
      b.pop(); const x = q * c, z = (za + zb) / 2; if (i === 0) elephant.at(b, x, y + 0.02, z - 0.1, 0, 0.9); else if (i === 1) lion.at(b, x, y + 0.02, z + 0.1, 0, 0.95); else tinted(b, GREY, () => { b.push(x, y, z - 0.05); sitting(b); b.pop() }) }) }
}

/** a porch: two free pillars of stone with heavy brackets, flat arches between, and a small tower of its own on top. z = 0 is the middle of the temple */
function porch(b: Batch, o: Openings) {
  const Z = 5.1, W = 1.22, y = F, H = 1.75, base = tops[4][1]
  // plinth in mouldings, floor
  tinted(b, ROSE, () => { const m = (r: number, d: number): [number, number, number, number] => [-r, r, 2.2, d]; for (const [r, d, a, c] of [[1.98, 5.66, base, base + 0.22], [1.9, 5.58, base + 0.22, base + 0.34], [1.82, 5.5, base + 0.34, F - 0.42], [1.9, 5.58, F - 0.42, F - 0.32], [1.98, 5.66, F - 0.32, F - 0.2]]) { const [x0, x1, z0, z1] = m(r, d); b.box("dachi", x0, x1, a, c, z0, z1, "z", [0.85, 1]) } })
  tinted(b, GREY, () => { b.box("stone", -1.9, 1.9, F - 0.2, F - 0.1, 2.2, 5.56, "yz"); b.box("stone", -1.75, 1.75, F - 0.1, F, 2.2, 5.42, "yz") })
  // pillars: square, in carved stages, with a round belt
  tinted(b, GREY, () => { for (const x of [-W, W]) for (const z of [Z, 3.25]) { b.push(x, y, z); const sq = (r: number, a: number, c: number) => b.box("stone", -r, r, a, c, -r, r, "", [0.85, 1]); sq(0.22, 0, 0.14); sq(0.18, 0.14, 0.22); sq(0.145, 0.22, 0.62); sq(0.175, 0.62, 0.69); b.lathe("stone", [[0.17, 0.69], [0.17, 0.75], [0.13, 0.78], [0.15, 0.98], [0.13, 1.16], [0.17, 1.2], [0.17, 1.26]], 12); sq(0.14, 1.26, 1.5); sq(0.18, 1.5, 1.57); sq(0.21, 1.57, 1.64); sq(0.25, 1.64, H); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); b.geo("stone", new THREE.SphereGeometry(0.1, 9, 6), 0, 0.42, 0.14, 0, [0.9, 1.35, 0.35]); b.geo("stone", new THREE.SphereGeometry(0.08, 9, 6), 0, 1.38, 0.135, 0, [1, 1, 0.35]); b.pop() } b.pop() } })
  tinted(b, DARK, () => { const Y = y + H
    for (const x of [-W, W]) { b.push(x, Y, Z); b.box("stone", -0.2, 0.2, 0, 0.5, -0.2, 0.2, "y"); const s = Math.sign(x); for (const [dx, dz, r] of [[s, 0, (s * Math.PI) / 2], [0, 1, 0], [-s, 0, (-s * Math.PI) / 2], [0, -1, Math.PI]]) { b.push(dx * 0.2, 0, dz * 0.2, r); b.box("stone", -0.13, 0.13, 0.04, 0.2, 0, 0.14, "z", [0.8, 1]); b.box("stone", -0.13, 0.13, 0.2, 0.34, 0, 0.27, "z", [0.8, 1]); b.box("stone", -0.15, 0.15, 0.34, 0.5, 0, 0.36, "z", [0.85, 1]); b.geo("stone", new THREE.SphereGeometry(0.1, 9, 7), 0, 0.15, 0.17, 0, [1, 0.9, 0.9]); b.pop() } b.pop() }
    // flat arches with scrolls in the corners, on the front and both sides
    const arch = (half: number) => { const n = 12, lip = (k: number): P2 => { const e = Math.abs((k / n) * 2 - 1); return [-half + (2 * half * k) / n, Y + 0.34 - 0.5 * Math.max(0, (e - 0.42) / 0.58) ** 1.5] }; for (let k = 0; k < n; k++) { const [x0, a] = lip(k), [x1, c] = lip(k + 1); b.quad("stone", [x0, a, 0.1], [x1, c, 0.1], [x1, Y + 0.52, 0.1], [x0, Y + 0.52, 0.1], [x0 / 3, a / 3, x1 / 3, c / 3, x1 / 3, 0, x0 / 3, 0]); b.quad("stone", [x1, c, -0.1], [x0, a, -0.1], [x0, Y + 0.52, -0.1], [x1, Y + 0.52, -0.1], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.6); b.quad("stone", [x0, a, -0.1], [x1, c, -0.1], [x1, c, 0.13], [x0, a, 0.13], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 0.5); b.quad("stone", [x0, a, 0.13], [x1, c, 0.13], [x1, c + 0.06, 0.13], [x0, a + 0.06, 0.13], [0, 0, 0.1, 0, 0.1, 0.1, 0, 0.1], 1.25) } }
    b.push(0, 0, Z); arch(W - 0.14); b.pop(); for (const q of [-1, 1]) { b.push(q * W, 0, 4.17, (q * Math.PI) / 2); arch(0.78); b.pop() } })
  tinted(b, GREY, () => b.box("stone", -W - 0.28, W + 0.28, y + H + 0.5, y + H + 0.74, 2.4, Z + 0.28, "z", [0.5, 1]))
  // brick above: a deep double ledge, a room with two thin belts and one small window, two roofs, a bell
  const Y = y + H + 0.74; b.push(0, 0, 3.95); tinted(b, ROSE, () => { const R = 1.32
    rise(b, "dachi", SQUARE, [[1.4, Y], ...ledge(1.4, Y + 0.02, 0.44, 0.38), [1.42, Y + 0.56], ...ledge(1.4, Y + 0.64, 0.34, 0.24), [R + 0.04, Y + 1.04], [R + 0.04, Y + 1.12], [R, Y + 1.13], [R, Y + 1.6], [R + 0.05, Y + 1.61], [R + 0.05, Y + 1.68], [R, Y + 1.69], [R, Y + 2.1], [R + 0.05, Y + 2.11], [R + 0.05, Y + 2.18], [R, Y + 2.19], [R, Y + 2.5], ...ledge(R, Y + 2.5, 0.42, 0.44), [R + 0.02, Y + 3.06], [R + 0.02, Y + 3.3], ...ledge(R, Y + 3.3, 0.32, 0.3), [0.86, Y + 3.86], [0.7, Y + 3.9]])
    four(b, R, R, (h) => { for (const [v, e] of [[0.34, 0.24], [2.74, 0.26]]) for (let x = -h - e + 0.05; x < h + e; x += 0.17) b.box("dachi", x, x + 0.085, Y + v - 0.1, Y + v - 0.01, 0, e + 0.03, "zY", [0.7, 0.9]) })
    turned(b, "dachi", [[0.72, Y + 3.82], [0.86, Y + 3.88], [0.86, Y + 3.98], [0.74, Y + 4.04], [0.68, Y + 4.08], [0.6, Y + 4.3], [0.55, Y + 4.6], [0.48, Y + 4.82], [0.34, Y + 5.0], [0.2, Y + 5.08]], 0, 0, 24); lotus(b, 0, Y + 5.04, 0, 0.24) }); gilt(b, 0, Y + 5.16, 0, 0.46)
  four(b, 1.32, 1.32, () => { b.push(0, Y + 1.5, 0); b.box("wood", -0.11, 0.11, 0, 0.25, 0, 0.012, "zyYxX", [0.05, 0.05]); tinted(b, [1.7, 0.84, 0.68], () => { b.box("dachi", -0.24, 0.24, -0.07, 0, 0, 0.1, "z"); for (const q of [-1, 1]) b.box("dachi", q * 0.15 - 0.04, q * 0.15 + 0.04, 0, 0.25, 0, 0.08, "zy"); b.box("dachi", -0.25, 0.25, 0.25, 0.32, 0, 0.12, "z"); b.geo("dachi", new THREE.SphereGeometry(0.16, 12, 7), 0, 0.34, 0.03, 0, [1.1, 0.95, 0.45]) }); b.pop() }); b.pop()
  // the door to the room, a dark ceiling
  b.box("wood", -0.62, 0.62, y, y + 1.95, 2.9, 3.13, "zy", [0.5, 0.6]); o.door.at(b, 0, y, 3.15, 0, [1.05, 0.98, 1]); tinted(b, [0.6, 0.55, 0.5], () => b.box("stone", -W, W, y + H + 0.44, y + H + 0.5, 2.6, Z, "xXYzZ", [0.5, 0.5]))
}

export function fasidega(b: Batch, o: Openings, x: { lion: Stamp; elephant: Stamp }) {
  terraces(b); stairs(b, x.elephant, x.lion)
  tinted(b, ROSE, () => {
    const base = tops[4][1]
    rise(b, "dachi", PUMPKIN, [[3.5, base - 0.05], [3.5, base + 0.25], [3.4, base + 0.32], [3.4, base + 0.5], [3.28, base + 0.56], [3.28, F - 0.35], ...ledge(3.28, F - 0.35, 0.26, 0.14), [3.05, F + 0.02], ...ledge(3.0, F + 0.3, 0.2, 0.1), [2.95, F + 0.6], [2.95, F + 1.3], ...ledge(2.95, F + 1.3, 0.16, 0.09), [2.95, F + 2.3], ...ledge(2.95, F + 2.35, 0.36, 0.3), [3.0, F + 2.85], ...ledge(3.0, F + 2.9, 0.34, 0.32), [2.98, F + 3.3]], [0.82, 1])
    // the shaft swells a little and then draws in
    const shaft: Row[] = [], R = (t: number) => 2.98 + 0.13 * Math.sin(Math.min(1, t * 1.5) * Math.PI) - 0.74 * Math.max(0, (t - 0.34) / 0.66) ** 1.9; for (let i = 0; i <= 22; i++) shaft.push([R(i / 22), F + 3.3 + (9.3 * i) / 22]); rise(b, "dachi", PUMPKIN, shaft, [0.94, 1.06])
    const C = F + 12.6, r = R(1); rise(b, "dachi", PUMPKIN, [[r, C], [r + 0.1, C], [r + 0.1, C + 0.1], [r + 0.2, C + 0.1], [r + 0.2, C + 0.2], [r + 0.3, C + 0.2], [r + 0.3, C + 0.32], [1.5, C + 0.74], [1.2, C + 0.76]], [1, 1.05])
    // teeth of brick hang below the crown, one or two to each rib
    PUMPKIN.forEach(([px, pz], i) => { const [qx, qz] = PUMPKIN[(i + 1) % PUMPKIN.length], L = Math.hypot(qx - px, qz - pz) * r; if (L < 0.2) return; b.push(((px + qx) / 2) * r, 0, ((pz + qz) / 2) * r, Math.atan2(-(qz - pz), qx - px)); const n = Math.max(1, Math.round(L / 0.24)); for (let k = 0; k < n; k++) { const c = -L / 2 + (L * (k + 0.5)) / n; b.box("dachi", c - 0.055, c + 0.055, C - 0.2, C + 0.02, -0.02, 0.1, "zY", [0.75, 0.95]) } b.pop() })
    turned(b, "dachi", [[1.5, C + 0.7], [1.42, C + 0.74], [1.28, C + 0.95], [1.17, C + 1.25], [1.1, C + 1.6], [1.06, C + 1.95], [1.0, C + 2.2], [0.88, C + 2.46], [0.7, C + 2.68], [0.5, C + 2.8]], 0, 0, 40); lotus(b, 0, C + 2.74, 0, 0.64)
    // small windows low on the slanting sides
    for (let q = 0; q < 4; q++) { b.push(0, 0, 0, Math.PI / 4 + (q * Math.PI) / 2); b.geo("dachi", new THREE.SphereGeometry(0.17, 12, 8), 0, F + 3.75, 3.22, 0, [1, 1.25, 0.5]); b.pop() }
  })
  const C = F + 12.6, G = C + 3.0; gilt(b, 0, G, 0, 1.0); b.lathe("gold", [[0.022, G - 0.2], [0.02, G + 1.7]], 6, -0.58, 0, 0); b.box("gold", -0.6, 0, G + 1.52, G + 1.55, -0.012, 0.012); for (const q of [-1, 0, 1]) b.box("gold", -0.58 + q * 0.085 - 0.014, -0.58 + q * 0.085 + 0.014, G + 1.7, G + (q ? 1.95 : 2.05), -0.014, 0.014); b.box("gold", -0.68, -0.48, G + 1.68, G + 1.72, -0.016, 0.016)
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, (q * Math.PI) / 2); porch(b, o)
    // heads of stone look out of the shaft
    tinted(b, DARK, () => { b.box("stone", -0.13, 0.13, F + 8.72, F + 8.95, 2.7, 3.2, "z"); b.geo("stone", new THREE.SphereGeometry(0.21, 12, 9), 0, F + 9.0, 3.24); b.geo("stone", new THREE.SphereGeometry(0.11, 10, 7), 0, F + 9.0, 3.45, 0, [1, 0.8, 1.3]); for (const s of [-1, 1]) b.geo("stone", new THREE.SphereGeometry(0.06, 8, 6), s * 0.16, F + 9.18, 3.18) }); b.pop() }
  tinted(b, [0.5, 0.46, 0.42], () => { b.push(-4.25, F, 0.15, Math.PI / 2); nandi(b); b.pop() })
}
