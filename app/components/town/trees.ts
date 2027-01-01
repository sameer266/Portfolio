// Trees with real branches and leaves, in gardens between the houses. None near Taumadhi Square, where none stand.
import * as THREE from "three"
import { Batch, Stamp } from "./kit"
import type { Assets } from "./materials"

type Kind = "jacaranda" | "ficus" | "pine"
/** the old garden trees stand higher than the roofs around them */
const TALL: Record<Kind, number> = { jacaranda: 1.22, ficus: 1.5, pine: 1.3 }
export type Lot = { x: number; z: number; /** 0 to 1, decides kind, size and turn */ dice: number; /** given for trees the visitor walks past: they are drawn from the detailed models */ size?: number }

/** lots: open ground between the houses */
export function plantTrees(scene: THREE.Scene, A: Assets, tier: number, lots: Lot[]) {
  const b = new Batch(), kinds = Object.fromEntries((["jacaranda", "ficus", "pine"] as const).map((k) => { const p = A.models[k], n = p.length / 2; return [k, { near: new Stamp(p.slice(0, n)), far: new Stamp(p.slice(n)) }] })) as Record<Kind, { near: Stamp; far: Stamp }>
  const put = (k: Kind, x: number, y: number, z: number, size: number, turn: number, near = false) => kinds[k][near ? "near" : "far"].at(b, x, y, z, turn, [size, size * (0.94 + 0.12 * Math.abs(Math.sin(x * 3.1 + z))), size])
  lots.forEach(({ x, z, dice, size }, i) => { if (tier < 2 && i % 2) return; const large = size ?? 0.62 /* they stand in narrow yards */; const d = dice * 97.3, k: Kind = dice < 0.42 ? "jacaranda" : dice < 0.8 ? "ficus" : "pine"; put(k, x + Math.sin(d) * 1.1, -0.2, z + Math.cos(d) * 1.1, TALL[k] * large * (0.86 + 0.34 * (d % 1)), d, tier > 1 && (size !== undefined || Math.min(Math.hypot(x + 28, z), Math.hypot(x + 128, z + 55)) < 26)); if (dice > 0.3 && dice < 0.75) put(dice < 0.5 ? "ficus" : "jacaranda", x - Math.sin(d) * 2.6, -0.2, z - Math.cos(d) * 2.6, 0.5 + 0.2 * ((d * 7) % 1), d * 3) })
  for (const k of Object.values(kinds)) for (const s of [k.near, k.far]) if (s.list.length) s.buildIn(scene, 36)
}
