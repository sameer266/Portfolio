// Turns motion capture (BVH) into the small file the townspeople move by: public/town/motion.bin
// Run: node scripts/town/motion.mjs <folder with the .bvh files>
// Source: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, BVH conversion by Bruce Hahne (free to use, also commercially).
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

/** name, file, first and last second, how it repeats */
const CLIPS = [
  { name: "walk", file: "08_04", cycle: true },
  { name: "stroll", file: "07_04", cycle: true },
  { name: "talkA", file: "18_08" }, { name: "talkB", file: "19_08" },
]
const FPS = 24, NAMES = ["pelvisL", "pelvisU", "chestL", "chestU", "headF", "headU", "uarmL", "farmL", "handL", "uarmR", "farmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"]

// ---- a little linear algebra; rotations are rows of three numbers
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l) }
const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])), app = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2])
const rot = (ax, deg) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return ax === "X" ? [[1, 0, 0], [0, c, -s], [0, s, c]] : ax === "Y" ? [[c, 0, s], [0, 1, 0], [-s, 0, c]] : [[c, -s, 0], [s, c, 0], [0, 0, 1]] }
const lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

function bvh(path) {
  const t = readFileSync(path, "utf8").split(/\s+/).filter(Boolean), J = []; let i = 0; const up = []
  for (; t[i] !== "MOTION"; i++) {
    if (t[i] === "ROOT" || t[i] === "JOINT") J.push({ name: t[++i], parent: up.at(-1) ?? null, ch: [] })
    else if (t[i] === "End") J.push({ name: J.at(-1).name + "End", parent: up.at(-1), ch: [] }), i++
    else if (t[i] === "{") up.push(J.at(-1)); else if (t[i] === "}") up.pop()
    else if (t[i] === "OFFSET") { J.at(-1).off = [+t[i + 1], +t[i + 2], +t[i + 3]]; i += 3 }
    else if (t[i] === "CHANNELS") { const n = +t[i + 1]; J.at(-1).ch = t.slice(i + 2, i + 2 + n); i += 1 + n }
  }
  const n = +t[i + 2], dt = +t[i + 5], w = J.reduce((s, j) => s + j.ch.length, 0), D = t.slice(i + 6).map(Number); if (D.length < n * w) throw new Error(`${path}: ${D.length} numbers, expected ${n * w}`)
  /** the whole body at one moment */
  const frame = (f) => { const P = {}, R = {}; let c = f * w; for (const j of J) { let r = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; const p = [...j.off]; for (const k of j.ch) { const v = D[c++]; if (k.endsWith("position")) p["XYZ".indexOf(k[0])] = v; else r = mul(r, rot(k[0], v)) } if (j.parent) { R[j.name] = mul(R[j.parent.name], r); P[j.name] = add(P[j.parent.name], app(R[j.parent.name], p)) } else { R[j.name] = r; P[j.name] = p } } return { P, R } }
  return { n, dt, frame }
}
const dirs = ({ P, R }) => { const d = (a, b) => unit(sub(P[b], P[a])); return [unit(sub(P.LeftUpLeg, P.RightUpLeg)), d("Hips", "Spine"), unit(sub(P.LeftArm, P.RightArm)), d("Spine", "Neck"), app(R.Head, [0, 0, 1]), app(R.Head, [0, 1, 0]), d("LeftArm", "LeftForeArm"), d("LeftForeArm", "LeftHand"), d("LeftHand", "LeftHandIndex1"), d("RightArm", "RightForeArm"), d("RightForeArm", "RightHand"), d("RightHand", "RightHandIndex1"), d("LeftUpLeg", "LeftLeg"), d("LeftLeg", "LeftFoot"), d("LeftFoot", "LeftToeBase"), d("RightUpLeg", "RightLeg"), d("RightLeg", "RightFoot"), d("RightFoot", "RightToeBase")] }

const src = process.argv[2]; if (!src) { console.error("node scripts/town/motion.mjs <folder with the .bvh files>"); process.exit(1) }
const head = [], body = []; let at = 0
for (const c of CLIPS) {
  const m = bvh(join(src, c.file + ".bvh")), all = Array.from({ length: m.n - 3 }, (_, i) => { const f = m.frame(i + 3) /* the first frame is only a T-pose */; return { d: dirs(f), p: f.P.Hips, leg: len(sub(f.P.LeftUpLeg, f.P.LeftLeg)) + len(sub(f.P.LeftLeg, f.P.LeftFoot)) } }), unitM = 0.82 / all[0].leg // everything is measured against a leg of 0.82 m
  // face +z: where they walk to, or where the chest looks on average
  let fwd = [0, 0, 0]; if (c.cycle) fwd = sub(all.at(-1).p, all[0].p); else for (const f of all) { const l = f.d[2]; fwd = add(fwd, [-l[2], 0, l[0]]) } const yaw = (-Math.atan2(fwd[0], fwd[2]) * 180) / Math.PI, Y = rot("Y", yaw); for (const f of all) { f.d = f.d.map((v) => app(Y, v)); f.p = app(Y, f.p).map((v) => v * unitM) }
  let a = 0, b = all.length - 1, stride = 0
  if (c.cycle) { // one whole step pair, cut where the body comes back to the same pose
    let best = 1e9; const cost = (i, j) => all[i].d.reduce((s, v, k) => s + (k > 5 ? len(sub(v, all[j].d[k])) ** 2 : 0), 0); for (let i = Math.floor(m.n * 0.15); i < m.n * 0.6; i++) for (let j = i + Math.round(0.85 / m.dt); j < Math.min(all.length, i + Math.round(1.9 / m.dt)); j++) { const e = cost(i, j) + 0.5 * cost(Math.max(0, i - 3), Math.max(0, j - 3)); if (e < best) { best = e; a = i; b = j } } stride = len([all[b].p[0] - all[a].p[0], 0, all[b].p[2] - all[a].p[2]])
  }
  const secs = (b - a) * m.dt, n = Math.round(secs * FPS), at2 = (x) => { const q = a + (x / n) * (b - a), i = Math.min(all.length - 2, Math.floor(q)), k = q - i, f = all[i], g = all[i + 1]; return { d: f.d.map((v, j) => lerp(v, g.d[j], k)), p: lerp(f.p, g.p, k) } }
  const F = Array.from({ length: n }, (_, i) => at2(i)), last = at2(n)
  // the body moves along by itself in the town, so only its sway is kept here
  if (c.cycle) { const p0 = F[0].p, v = sub(last.p, p0); F.forEach((f, i) => { f.p = [f.p[0] - p0[0] - (v[0] * i) / n, f.p[1], f.p[2] - p0[2] - (v[2] * i) / n] }) } else { const mid = F.reduce((s, f) => add(s, f.p), [0, 0, 0]).map((v) => v / n); F.forEach((f) => { f.p = [f.p[0] - mid[0], f.p[1], f.p[2] - mid[2]] }) }
  // the end runs into the beginning without a jump
  const over = c.cycle ? Math.round(n * 0.2) : Math.round(FPS * 1.4), first = F.map((f) => ({ d: f.d.map((v) => [...v]), p: [...f.p] })), end = { d: last.d, p: c.cycle ? F[0].p.map((v, k) => (k === 1 ? last.p[1] : v)) : F[n - 1].p }
  for (let i = 0; i < over; i++) { const k = (i + 1) / over, e = k * k * (3 - 2 * k), f = F[n - over + i], t = first[0]; f.d = f.d.map((v, j) => add(v, sub(t.d[j], end.d[j]).map((q) => q * e))); f.p = add(f.p, sub(t.p, end.p).map((q) => q * e)) }
  // hips, chest and head stand upright on average, whatever the actor's habits
  for (const [u, l, tilt] of [[1, 0, 0.02], [3, 2, 0.05]]) { const s = F.reduce((q, f) => add(q, f.d[u]), [0, 0, 0]), pitch = Math.atan2(s[2], s[1]) - tilt, Q = rot("X", (-pitch * 180) / Math.PI); F.forEach((f) => { f.d[u] = app(Q, f.d[u]); f.d[l] = app(Q, f.d[l]) }) }
  { const s = F.reduce((q, f) => add(q, f.d[4]), [0, 0, 0]), pitch = Math.atan2(-s[1], Math.hypot(s[0], s[2])) - 0.04, Q = rot("X", (-pitch * 180) / Math.PI); F.forEach((f) => { f.d[4] = app(Q, f.d[4]); f.d[5] = app(Q, f.d[5]) }) }
  // the markers sat a little in front of the knee, which reads as a leg that never straightens: take that constant bend out, half from the thigh, half from the shin
  for (const [t, s] of [[12, 13], [15, 16]]) { const pit = (v) => (Math.atan2(v[2], -v[1]) * 180) / Math.PI, bend = F.map((f) => pit(f.d[t]) - pit(f.d[s])).sort((x, y) => x - y), extra = Math.max(0, bend[Math.floor(n * (c.cycle ? 0.04 : 0.4))] - 4), lean = c.cycle ? 0 : F.reduce((q, f) => q + (pit(f.d[t]) + pit(f.d[s])) / 2, 0) / n; F.forEach((f) => { f.d[t] = app(rot("X", extra / 2 + lean), f.d[t]); f.d[s] = app(rot("X", -extra / 2 + lean), f.d[s]); if (!c.cycle) f.d[s + 1] = app(rot("X", -extra / 2 + lean), f.d[s + 1]) }); console.log("  knee", extra.toFixed(1), "lean", lean.toFixed(1)) }
  const out = new Int16Array(n * (NAMES.length * 3 + 3)); let o = 0; for (const f of F) { for (const v of f.d) for (const q of unit(v)) out[o++] = Math.round(q * 32000); for (const q of f.p) out[o++] = Math.round(q * 8000) }
  head.push({ name: c.name, at, n, secs: +secs.toFixed(3), stride: +stride.toFixed(3) }); at += out.length; body.push(Buffer.from(out.buffer)); console.log(c.name, n, "frames", secs.toFixed(2), "s", c.cycle ? `stride ${stride.toFixed(2)} m, ${(stride / secs).toFixed(2)} m/s` : "")
}
let h = JSON.stringify({ fps: FPS, dirs: NAMES, clips: head }); while ((Buffer.byteLength(h) + 4) % 4) h += " "
const hb = Buffer.from(h), size = Buffer.alloc(4); size.writeUInt32LE(hb.length); const file = join(import.meta.dirname, "../../public/town/motion.bin"), all = Buffer.concat([size, hb, ...body]); writeFileSync(file, all); console.log(file, all.length, "bytes")
