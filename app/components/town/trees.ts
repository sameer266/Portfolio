// Trees with real branches and leaves: a sacred fig on a stone platform in the square, others in gardens between the houses.
import * as THREE from "three"
import { Batch, Stamp, type Mat } from "./kit"
import type { Assets } from "./materials"

/** the fig in the square. People walk round its platform, see people.ts */
export const FIG = { x: 12.1, z: -3.9, half: 1.35 }
type Kind = "jacaranda" | "ficus" | "pine"
/** x, z, size, turn, kind, and whether the visitor comes near enough to need the detailed one. Houses keep clear of them, see square.ts */
export const GARDENS: readonly (readonly [number, number, number, number, Kind, boolean?])[] = [
  [26.6, -7, 1.0, 0.4, "jacaranda", true], [27, 13.5, 0.95, 2.1, "ficus", true], [13.8, -34.5, 1.05, 1.2, "jacaranda"], [-4, -37.5, 1.1, 3.6, "jacaranda"], [-25, -36.5, 1.15, 5.1, "ficus"],
  [12.6, 31.5, 0.85, 0.9, "ficus", true], [-12.8, 31, 0.8, 2.8, "ficus", true], [13.2, 43, 0.62, 4.0, "jacaranda", true], [-13.4, 45, 0.6, 5.5, "ficus", true], [-46.5, -3, 1.1, 1.9, "jacaranda"], [-47, 13, 1.05, 0.2, "ficus"], [-30, 28.5, 1.0, 3.1, "jacaranda"], [31, -28, 0.95, 2.2, "pine"], [38, 30, 1.0, 1.0, "jacaranda"],
]
/** the old garden trees stand higher than the roofs around them */
const TALL: Record<Kind, number> = { jacaranda: 1.22, ficus: 1.5, pine: 1.3 }
export type Lot = { x: number; z: number; /** 0 to 1, decides kind, size and turn */ dice: number }

/** lots: plots of the outer town that hold a garden instead of a house */
export function plantTrees(scene: THREE.Scene, A: Assets, tier: number, lots: Lot[]) {
  const M = A.mats as Record<Mat, THREE.Material>, b = new Batch(), kinds = Object.fromEntries((["jacaranda", "ficus", "pine"] as const).map((k) => { const p = A.models[k], n = p.length / 2; return [k, { near: new Stamp(p.slice(0, n)), far: new Stamp(p.slice(n)) }] })) as Record<Kind, { near: Stamp; far: Stamp }>
  const put = (k: Kind, x: number, y: number, z: number, size: number, turn: number, near = false) => kinds[k][near ? "near" : "far"].at(b, x, y, z, turn, [size, size * (0.94 + 0.12 * Math.abs(Math.sin(x * 3.1 + z))), size])
  // the fig, on a platform where people rest their loads
  { const { x, z, half: h } = FIG; b.push(x, 0, z, 0.03); b.box("stone", -h - 0.32, h + 0.32, -0.1, 0.2, -h - 0.32, h + 0.32, "y", [0.72, 0.95]); b.box("dachi", -h, h, 0.2, 0.58, -h, h, "yY", [0.75, 1]); for (const [x0, x1, z0, z1] of [[-h - 0.07, h + 0.07, h - 0.36, h + 0.07], [-h - 0.07, h + 0.07, -h - 0.07, -h + 0.36], [-h - 0.07, -h + 0.36, -h + 0.36, h - 0.36], [h - 0.36, h + 0.07, -h + 0.36, h - 0.36]]) b.box("stone", x0, x1, 0.58, 0.7, z0, z1, ""); b.tint = [0.42, 0.33, 0.24]; b.box("rock", -h + 0.34, h - 0.34, 0.55, 0.64, -h + 0.34, h - 0.34, "xXyzZ"); b.tint = [1, 1, 1]; b.pop(); put("ficus", x, 0.6, z, 1.0, 0.7, true) }
  for (const [x, z, s, turn, k, near] of GARDENS) put(k, x, -0.15, z, s * TALL[k], turn, near && tier > 1)
  lots.forEach(({ x, z, dice }, i) => { if (tier < 2 && i % 2) return; const d = dice * 97.3, k: Kind = dice < 0.42 ? "jacaranda" : dice < 0.8 ? "ficus" : "pine"; put(k, x + Math.sin(d) * 1.1, -0.2, z + Math.cos(d) * 1.1, TALL[k] * (0.86 + 0.34 * (d % 1)), d); if (dice > 0.3 && dice < 0.75) put(dice < 0.5 ? "ficus" : "jacaranda", x - Math.sin(d) * 2.6, -0.2, z - Math.cos(d) * 2.6, 0.75 + 0.3 * ((d * 7) % 1), d * 3) })
  b.build(M, scene); for (const k of Object.values(kinds)) for (const s of [k.near, k.far]) if (s.list.length) for (const q of s.split(36)) q.build(scene)
}
