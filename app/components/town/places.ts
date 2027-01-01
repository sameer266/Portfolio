// Where things stand. North of Bhaktapur's map is turned 18.8 degrees to the right of -z, so that Nyatapola stands square (see plan.ts).
// Some groups were modelled together round a point of their own; a Site moves such a group to its place without touching its numbers.
import * as THREE from "three"
import type { Batch, V3 } from "./kit"
import { PLOTS } from "./plan"

export class Site {
  readonly m = new THREE.Matrix4()
  /** from = the point the group was modelled round, to = where that point really is */
  constructor(readonly from: readonly [number, number], readonly to: readonly [number, number], readonly ry: number) { this.m.makeRotationY(ry).setPosition(to[0], 0, to[1]).multiply(new THREE.Matrix4().makeTranslation(-from[0], 0, -from[1])) }
  p(v: V3): V3 { return new THREE.Vector3(...v).applyMatrix4(this.m).toArray() as V3 }
  at(x: number, z: number): [number, number] { const [a, , c] = this.p([x, 0, z]); return [a, c] }
  /** everything f puts into these batches lands at the site */
  on(b: Batch[], f: () => void) { for (const q of b) { q.push(this.to[0], 0, this.to[1], this.ry); q.push(-this.from[0], 0, -this.from[1]) } f(); for (const q of b) q.pop().pop() }
}

/** the front of the palace runs this much off the x axis */
export const PALACE_TURN = 0.234
/** the Golden Gate, the palace beside it and the courtyard behind it */
export const COURT = new Site([-16.82, 9.46], [-129, -67], PALACE_TURN - Math.PI / 2)
/** the workshop with the project boards, on the west side of Taumadhi Square */
export const SHOP = new Site([17, 8], [-34.4, 6.4], Math.PI)
export const POTS = new Site([12.6, 14.6], [-30.6, 16.6], Math.PI)
/** small brick shrines stand at the four corners of Nyatapola: x, z, the way they face. The visitor's lamp hangs in the first */
export const CORNERS = [[4.5, -7.2, 0], [-18.5, -7.2, 0], [4.5, -25.4, Math.PI], [-18.5, -25.4, Math.PI]] as const
export const SHRINE = new Site([4.6, 4.4], [CORNERS[0][0], CORNERS[0][1]], 0)
export const TEMPLE = { x: -7, z: -15.9 }
/** the pavilion of two storeys on the south-west side of Taumadhi, half as wide and deep as it says */
export const CAFE = { x: -23.9, z: 32.1, ry: 0.14, w: 2.95, d: 4.1 }
/** where stone slabs lie instead of brick: the open middle of Taumadhi */
export const SLABS = { x0: -18, x1: 9, z0: -6, z1: 21 }
/** Bhairavnath closes Taumadhi Square on the east; its front looks west */
export const BHAIRAV = { x: 13.3, z: 14.1, ry: 0.137 - Math.PI / 2, w: 6.3, d: 5.2 }
/** where the monuments of Durbar Square stand: middle, the way they face */
export const DURBAR = {
  column: { x: -128.7, z: -55.3, ry: PALACE_TURN + Math.PI }, bell: { x: -120.3, z: -55.6, ry: PALACE_TURN - Math.PI / 2 }, redShrine: { x: -124.2, z: -66.6, ry: PALACE_TURN }, stoneShrine: { x: -101.4, z: -65.4, ry: PALACE_TURN }, vatsala: { x: -118.7, z: -47.6, ry: PALACE_TURN - Math.PI / 2 },
  mandap: { x: -112, z: -60.5, ry: PALACE_TURN }, siddhi: { x: -95.3, z: -67.2, ry: PALACE_TURN }, yantra: { x: -90.5, z: -79, ry: 0.42 }, pashupati: { x: -110.7, z: -34.8, ry: -0.13 + Math.PI }, fasidega: { x: -86.2, z: -106, ry: 0.306 },
  krishna: { x: -202.5, z: -39.8, ry: 0.27 }, kedarnath: { x: -174.3, z: -32.6, ry: 0.3 }, rameshwar: { x: -215.8, z: -44.4, ry: PALACE_TURN }, badrinath: { x: -218.5, z: -28.4, ry: 0.27 },
} as const
/** Taha Falcha round the south-east corner of Durbar Square (falcha.ts): its inner corner on the map, the way the south wing faces. A, d = length and depth of the
 *  south wing (along +x), B, D = of the east wing (along +z); the heights of the lower step, the floor and the hall are measured in a photograph */
export const TAHA = { x: -53.9, z: -59.6, ry: Math.PI + 0.0232, A: 47.2, B: 22.1, d: 4.4, D: 5.4, low: 0.78, floor: 1.36, head: 2.2, aisle: 2.05, /** the flight of stairs to the hall */ stair: { x: 23.6, w: 1.75, z: 0.24, steps: 7, tread: 0.27 }, /** steps and a stone in the inner corner */ corner: { x: 2.3, w: 1.7, steps: 2, tread: 0.3, z: 0.75, y: 1.08 } } as const
export const FALCHA = new Site([0, 0], [TAHA.x, TAHA.z], TAHA.ry)
/** the domed shrine at the free end of Taha Falcha, its door towards the hall; the two lions in the open square */
export const DOME = { x: FALCHA.at(-7, 22.9)[0], z: FALCHA.at(-7, 22.9)[1], ry: TAHA.ry + Math.PI / 2 }, LIONS = { x: -76.6, z: -79.1, ry: 1.9 }
/** Fasidega, measured in photographs of its front (fasidega.ts). tops: half the width and the height of each terrace; floor: of the porches;
 *  stair: half its width, where it begins and ends; blocks for the guardians: front, back, height; out: how far they reach to the side */
export const FASI = { tops: [[10.8, 1.69], [9.83, 3.06], [8.51, 4.18], [7.36, 5.2], [6.61, 5.97]], floor: 7.35, stair: { half: 0.68, z0: 13.75, z1: 5.5, steps: 30 }, blocks: [[14.0, 10.7, 1.7], [10.65, 8.4, 3.6], [8.35, 6.5, 5.5]], out: 2.4 } as const
/** the falcha on the south side of the lower square: middle of the front, the way it faces, length, depth */
export const REST = [[-143.65, -33.15, -2.945, 36, 3.5]] as const
/** the house for tea and coffee at the bend where the lane begins, and the Namaste Restaurant beside Nyatapola: middle of the front, the way it faces, width, depth */
export const TEA = { x: -115.5, z: -14.3, ry: Math.PI - 0.02, w: 6.6, d: 6 }, NAMASTE = { x: 12.2, z: -9.7, ry: 0.248, w: 5.9, d: 6 }
/** what lies behind and beside the palace: two green ponds (middle, width, depth), the white gate at the west end, a small temple of red brick beside Fasidega */
export const PONDS = [[-187.6, -74.8, 11.2, 14.3], [-181, -103, 8, 9]] as const
export const WESTGATE = { x: -231.5, z: -50.4, ry: PALACE_TURN - Math.PI / 2 }, SMALL = { x: -73, z: -112, ry: 0.27 }
/** trees of the palace gardens, as the photographs from the air show them */
export const YARDS = [[-176, -91], [-190, -90], [-197, -84], [-201, -76], [-176, -76], [-172, -128], [-160, -131], [-150, -134], [-186, -118]] as const
/** the platform on which dances and plays are given, in front of the south side of Taumadhi */
export const DABALI = { x0: -17, x1: 1.5, z0: 22.6, z1: 31, h: 0.36 }
/** middle of the town */
export const MID = { x: -78, z: -30 }
/** how far out of the middle a point is: the houses end at 80, the fields begin there */
export const out = (x: number, z: number) => Math.hypot((x - MID.x) * 0.55, (z - MID.z) * 0.72)

/** something that cannot be walked through: a round thing, or a box with its own direction */
export type Solid = { x: number; z: number; r: number } | { x: number; z: number; w: number; d: number; ry: number }
const box = (x: number, z: number, w: number, d: number, ry = 0): Solid => ({ x, z, w, d, ry }), span = (x0: number, x1: number, z0: number, z1: number, s?: Site): Solid => { const [x, z] = s ? s.at((x0 + x1) / 2, (z0 + z1) / 2) : [(x0 + x1) / 2, (z0 + z1) / 2]; return box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, s?.ry ?? 0) }
const round = (x: number, z: number, r: number, s?: Site): Solid => { const [a, c] = s ? s.at(x, z) : [x, z]; return { x: a, z: c, r } }, D = DURBAR
/** the west wing of the palace, the museum: from its corner by the Golden Gate */
const WING = new Site([0, 0], [-129, -67], PALACE_TURN)
/** these are closed for the townspeople; the visitor may climb the first three and the falcha and go into the others, see ground.ts */
const CLOSED: Solid[] = [span(-10.8, -3.2, -20, -3.2), span(-17.1, 3.1, -26, -5.8), span(DABALI.x0, DABALI.x1, DABALI.z0, DABALI.z1), span(10.4, 24, 0.6, 14.4, SHOP), span(-60, -16.2, -22, 24, COURT), span(-1, TAHA.A + 1.3, -TAHA.d, 1.9, FALCHA), span(-TAHA.D, 1.3, -TAHA.d, TAHA.B + 1.3, FALCHA)]
export const OPEN_SOLIDS: Solid[] = [
  // Taumadhi Square
  box(BHAIRAV.x + Math.sin(BHAIRAV.ry) * 0.75, BHAIRAV.z + Math.cos(BHAIRAV.ry) * 0.75, BHAIRAV.w + 0.9, BHAIRAV.d + 1.75, BHAIRAV.ry), round(-13.2, -5.1, 1), round(-0.8, -5.1, 1), round(-3.3, -4.2, 0.4), ...CORNERS.map(([x, z]) => box(x, z, 1, 1)), box(CAFE.x, CAFE.z, CAFE.w + 0.9, CAFE.d + 0.9, CAFE.ry),
  span(10.6, 15.4, 13.4, 17.4, POTS),
  // Durbar Square
  span(-48, -1.7, -7.6, 0.75, WING), span(-27.6, -24.9, 0.6, 2.35, WING), span(-21.9, -19.2, 0.6, 2.35, WING), span(-7.4, -5.7, 0.7, 1.6, WING), round(D.column.x, D.column.z, 1.5), box(DOME.x, DOME.z, 1.45, 1.55, DOME.ry), box(LIONS.x, LIONS.z, 1.75, 1.4, LIONS.ry), box(D.bell.x, D.bell.z, 2.7, 1.95, D.bell.ry), box(D.redShrine.x, D.redShrine.z, 1.4, 1.4, D.redShrine.ry), box(D.stoneShrine.x, D.stoneShrine.z, 1.4, 1.4, D.stoneShrine.ry), ...REST.map(([x, z, ry, L, d]) => box(x - Math.sin(ry) * (d / 2 - 0.75), z - Math.cos(ry) * (d / 2 - 0.75), L / 2 + 0.4, d / 2 + 0.8, ry)), box(D.vatsala.x, D.vatsala.z, 5, 5, D.vatsala.ry), round(D.mandap.x, D.mandap.z, 4.6), box(D.siddhi.x, D.siddhi.z + 1, 3.4, 5, D.siddhi.ry), box(D.pashupati.x, D.pashupati.z, 8, 8.6, D.pashupati.ry), box(D.kedarnath.x, D.kedarnath.z, 4, 4, D.kedarnath.ry),
  ...[...PLOTS.filter((q) => q[5] < 40), ...[TEA, NAMASTE].map((q) => [q.x, q.z, q.w, q.d, q.ry] as const)].map(([x, z, w, d, ry]) => box(x - (Math.sin(ry) * (d - 0.7)) / 2, z - (Math.cos(ry) * (d - 0.7)) / 2, w / 2 + 0.05, d / 2 + 0.35, ry)),
]
export const SOLIDS: Solid[] = [...CLOSED, ...OPEN_SOLIDS]
/** the goods in front of shops in side walls; square.ts puts them here when it has opened the shops */
export const GOODS: Solid[] = []
/** true where nothing stands within `room` metres */
export const clear = (x: number, z: number, room = 0.34, list = SOLIDS) => !list.some((s) => { const a = x - s.x, c = z - s.z; if ("r" in s) return a * a + c * c < (s.r + room) ** 2; const p = Math.cos(s.ry), q = Math.sin(s.ry); return Math.abs(a * p - c * q) < s.w + room && Math.abs(a * q + c * p) < s.d + room })
/** closest to Nyatapola, or to the Golden Gate? */
export const inDurbar = (x: number) => x < -78
