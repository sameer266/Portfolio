// The workshop's boards: plain sal wood hung in the arcade of the house, one for each project. Title and emblem are cut
// into the timber and rubbed with lime, the way old shop signs are. Nothing here is gilded or painted, so the names stand out.
import * as THREE from "three"
import { PROJECTS } from "./content"
import type { Batch, V3 } from "./kit"

const W = 512, H = 272, COLS = 3 // one cell of the picture, and how many side by side
const GOLD = "#c3b193", CREAM = "#ece2cd" // the two tones of lime
const TIMBER = ["#66462f", "#714d34", "#5c412d", "#6b4831"]

type Pen = CanvasRenderingContext2D
/** drawn about (0, 0), inside a circle of radius 46 */
const EMBLEM: Record<string, (q: Pen, dark: string) => void> = {
  gosewa(q, d) { q.fillStyle = CREAM; q.beginPath(); q.roundRect(-42, -26, 84, 44, 9); q.fill(); q.fillStyle = d; for (let i = 0; i < 4; i++) q.fillRect(-35 + i * 18, -18, 14, 15); q.fillStyle = GOLD; q.fillRect(-42, 3, 84, 5); for (const x of [-23, 23]) { q.fillStyle = d; q.beginPath(); q.arc(x, 19, 11, 0, 7); q.fill(); q.fillStyle = GOLD; q.beginPath(); q.arc(x, 19, 7, 0, 7); q.fill() } },
  hellobajar(q, d) { q.fillStyle = CREAM; q.fillRect(-32, -4, 64, 34); q.fillStyle = d; q.fillRect(-24, 4, 20, 26); q.fillRect(4, 4, 20, 14); for (let i = 0; i < 6; i++) { q.fillStyle = i % 2 ? CREAM : GOLD; q.beginPath(); q.moveTo(-30 + i * 10, -30); q.lineTo(-20 + i * 10, -30); q.lineTo(-26.6 + i * 13.3, -6); q.arc(-33.3 + i * 13.3, -6, 6.7, 0, Math.PI); q.closePath(); q.fill() } },
  nepneed(q) { q.fillStyle = GOLD; q.fillRect(-2, -40, 4, 78); q.beginPath(); q.arc(0, -40, 5, 0, 7); q.fill(); for (let i = 0; i < 3; i++) { const w = 22 + i * 11, y = -26 + i * 17; q.fillStyle = i % 2 ? GOLD : CREAM; q.beginPath(); q.moveTo(-w, y + 9); q.quadraticCurveTo(0, y - 21, w, y + 9); q.closePath(); q.fill(); for (let j = -2; j <= 2; j++) { q.beginPath(); q.arc((j * w) / 2.4, y + 11, 3, 0, 7); q.fill() } } },
  recycle(q) { for (let i = 0; i < 3; i++) { q.save(); q.rotate((i * Math.PI * 2) / 3); q.strokeStyle = i ? CREAM : GOLD; q.fillStyle = q.strokeStyle; q.lineWidth = 11; q.beginPath(); q.arc(0, 0, 29, -1.95, -0.55); q.stroke(); q.translate(Math.cos(-0.42) * 29, Math.sin(-0.42) * 29); q.rotate(1.2); q.beginPath(); q.moveTo(-3, -14); q.lineTo(15, 0); q.lineTo(-3, 14); q.fill(); q.restore() } },
  cdn(q, d) { q.fillStyle = GOLD; for (let i = -2; i <= 2; i++) { q.save(); q.translate(0, 34); q.rotate(i * 0.55); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(-15, -26, 0, -50 + Math.abs(i) * 5); q.quadraticCurveTo(15, -26, 0, 0); q.fill(); q.restore() } q.fillStyle = CREAM; q.strokeStyle = d; q.lineWidth = 4; q.beginPath(); q.moveTo(0, 20); q.bezierCurveTo(-40, -8, -20, -36, 0, -17); q.bezierCurveTo(20, -36, 40, -8, 0, 20); q.stroke(); q.fill() },
  rides(q, d) { q.strokeStyle = GOLD; q.lineWidth = 5; q.setLineDash([9, 8]); q.beginPath(); q.moveTo(-38, 32); q.bezierCurveTo(-8, 40, -30, 6, 2, 26); q.stroke(); q.setLineDash([]); q.fillStyle = CREAM; q.beginPath(); q.moveTo(8, 32); q.bezierCurveTo(-28, -8, -14, -40, 8, -40); q.bezierCurveTo(30, -40, 44, -8, 8, 32); q.fill(); q.fillStyle = d; q.beginPath(); q.arc(8, -14, 10, 0, 7); q.fill() },
  gaupalika(q, d) { q.fillStyle = GOLD; q.beginPath(); q.moveTo(-42, -12); q.lineTo(0, -38); q.lineTo(42, -12); q.fill(); q.fillStyle = CREAM; q.fillRect(-36, -8, 72, 40); q.fillStyle = d; for (let i = 0; i < 4; i++) q.fillRect(-29 + i * 16, -2, 9, 28); q.fillStyle = GOLD; q.fillRect(-42, 28, 84, 7) },
  legend(q) { for (const [x, k, c] of [[-24, 0.84, GOLD], [24, 0.84, GOLD], [0, 1.08, CREAM]] as const) { q.fillStyle = c; q.beginPath(); q.arc(x, -20 * k, 11 * k, 0, 7); q.fill(); q.beginPath(); q.moveTo(x - 20 * k, 34); q.bezierCurveTo(x - 20 * k, -12 * k, x + 20 * k, -12 * k, x + 20 * k, 34); q.fill() } },
  school(q, d) { for (const s of [-1, 1]) { q.fillStyle = CREAM; q.beginPath(); q.moveTo(0, -4); q.quadraticCurveTo(s * 22, -18, s * 42, -8); q.lineTo(s * 42, 30); q.quadraticCurveTo(s * 22, 20, 0, 34); q.fill(); q.strokeStyle = d; q.lineWidth = 3; for (let i = 0; i < 3; i++) { q.beginPath(); q.moveTo(s * 9, 6 + i * 8); q.quadraticCurveTo(s * 22, -3 + i * 8, s * 34, 1 + i * 8); q.stroke() } } q.fillStyle = GOLD; q.beginPath(); q.moveTo(-30, -26); q.lineTo(0, -40); q.lineTo(30, -26); q.lineTo(0, -13); q.fill() },
  // the all-seeing eyes painted on every stupa
  scanner(q, d) { for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.fillStyle = CREAM; q.beginPath(); q.moveTo(5, 2); q.quadraticCurveTo(22, -15, 45, -4); q.quadraticCurveTo(26, 13, 5, 2); q.fill(); q.fillStyle = d; q.beginPath(); q.arc(24, -2, 7, 0, 7); q.fill(); q.strokeStyle = GOLD; q.lineWidth = 5; q.beginPath(); q.moveTo(5, -13); q.quadraticCurveTo(24, -32, 45, -17); q.stroke(); q.restore() } q.strokeStyle = GOLD; q.lineWidth = 4.5; q.beginPath(); q.arc(0, 21, 6, -2.6, 2.4); q.arc(0, 29, 10, -0.4, 1.9); q.stroke(); q.fillStyle = GOLD; q.beginPath(); q.arc(0, -26, 5, 0, 7); q.fill() },
  autopost(q, d) { q.fillStyle = GOLD; for (let i = 0; i < 12; i++) { q.save(); q.rotate((i * Math.PI) / 6); q.beginPath(); q.moveTo(-6, -31); q.lineTo(0, -45); q.lineTo(6, -31); q.fill(); q.restore() } q.fillStyle = CREAM; q.beginPath(); q.arc(0, 0, 30, 0, 7); q.fill(); q.strokeStyle = d; q.lineCap = "round"; q.lineWidth = 6; q.beginPath(); q.moveTo(0, -18); q.lineTo(0, 0); q.lineTo(13, 8); q.stroke() },
  bhaktapur(q) { for (let i = 0; i < 5; i++) { const w = 40 - i * 7.4, y = 12 - i * 13; q.fillStyle = CREAM; q.fillRect(-w * 0.5, y, w, 9); q.fillStyle = GOLD; q.beginPath(); q.moveTo(-w, y); q.lineTo(-w * 0.48, y - 8); q.lineTo(w * 0.48, y - 8); q.lineTo(w, y); q.fill() } q.fillRect(-1.5, -56, 3, 10); q.fillStyle = CREAM; q.fillRect(-30, 21, 60, 7); q.fillRect(-40, 28, 80, 8) },
}

function lines(id: string, title: string) { const w = id === "scanner" ? ["WordPress", "Scanner"] : title.split(" "), cut = (h: number) => [w.slice(0, h).join(" "), w.slice(h).join(" ")], long = (t: string[]) => Math.max(...t.map((k) => k.length)); return w.length < 2 ? w : w.slice(1).map((_, i) => cut(i + 1)).sort((a, c) => long(a) - long(c))[0] }
/** cut = the height map: white is the face of the board, dark is cut away */
function carve(q: Pen, font: string, wood: CanvasImageSource, cut: boolean) {
  PROJECTS.forEach((p, i) => {
    const base = TIMBER[(i * 3 + (i > 5 ? 1 : 0)) % 4]; q.save(); q.translate((i % COLS) * W, Math.floor(i / COLS) * H); q.beginPath(); q.rect(0, 0, W, H); q.clip(); q.fillStyle = cut ? "#fff" : base; q.fillRect(0, 0, W, H)
    q.globalAlpha = cut ? 0.22 : 0.5; { const f = (wood as ImageBitmap).width / 1024; q.drawImage(wood, ((i * 97) % 400) * f, ((i * 61) % 500) * f, 512 * f, 272 * f, 0, 0, W, H) }; q.globalAlpha = 1
    if (!cut) { q.fillStyle = base; q.globalAlpha = 0.35; q.fillRect(0, 0, W, H); q.globalAlpha = 1 }
    // one groove round the edge
    const groove = (d: number, c: string, w: number) => { q.strokeStyle = c; q.lineWidth = w; q.strokeRect(17 + d, 17 + d, W - 34, H - 34) }; if (cut) groove(0, "#555", 5); else { groove(1.6, "rgba(255,226,186,.22)", 4); groove(0, "rgba(18,9,5,.8)", 4) }
    if (cut) q.filter = "blur(1.4px) brightness(0.35)"
    q.save(); q.translate(100, H / 2); q.scale(1.18, 1.18); if (!cut) { q.shadowColor = "rgba(10,4,2,.9)"; q.shadowOffsetX = -2; q.shadowOffsetY = -3 } EMBLEM[p.id]?.(q, base); q.restore()
    const t = lines(p.id, p.title); q.textAlign = "left"; q.textBaseline = "middle"; let s = t.length > 1 ? 66 : 84; const fits = () => { q.font = `${s}px ${font}`; return t.every((k) => q.measureText(k).width <= W - 172 - 36) }; while (!fits()) s -= 2
    t.forEach((k, j) => { const y = H / 2 + 5 + (j - (t.length - 1) / 2) * s * 1.06; if (!cut) { q.fillStyle = "rgba(10,4,2,.85)"; q.fillText(k, 170, y - 3); q.fillStyle = "rgba(255,226,186,.18)"; q.fillText(k, 173, y + 2) } q.fillStyle = cut ? "#444" : CREAM; q.fillText(k, 172, y) }); q.restore()
  })
}

export type Board = { id: string; title: string; at: V3; cam: V3; ry: number }
export const BOARD = { w: 1.72, h: 0.914 }
/** b stands in front of the workshop, facing the square. */
export function buildWorkshop(scene: THREE.Object3D, b: Batch, planks: THREE.MeshStandardMaterial, font: string): Board[] {
  const wood = (planks.map as THREE.Texture).image as CanvasImageSource, sheet = (k: number, cut: boolean) => { const c = document.createElement("canvas"); c.width = COLS * W * k; c.height = 4 * H * k; const q = c.getContext("2d", { willReadFrequently: true /* kept in ordinary memory: from the graphics card it sometimes came back black */ })!; q.scale(k, k); const t = new THREE.CanvasTexture(c), draw = () => { carve(q, font, wood, cut); t.needsUpdate = true }; t.anisotropy = 8; draw(); return { t, draw } }
  const face = sheet(2, false), cut = sheet(2, true); face.t.colorSpace = THREE.SRGBColorSpace; document.fonts?.load(`40px ${font}`).then(() => { face.draw(); cut.draw() }).catch(() => {})
  const mat = new THREE.MeshStandardMaterial({ map: face.t, bumpMap: cut.t, bumpScale: 3, roughness: 0.8, emissive: 0xffffff, emissiveMap: face.t, emissiveIntensity: 0.3 }), boards: Board[] = [], pos: number[] = [], nor: number[] = [], uv: number[] = [], pitch = 1.9, { w, h } = BOARD
  // two rails to hang from, and a bench that the lower row leans against
  for (const y of [2.5, 1.44]) b.box("wood", -5.75, 5.75, y - 0.04, y + 0.03, 0.0, 0.07); b.box("planks", -5.8, 5.8, 0.46, 0.53, -0.02, 0.5, "", [0.7, 1]); for (let i = 0; i < 7; i++) b.box("wood", -5.7 + i * 1.88, -5.6 + i * 1.88, 0.2, 0.46, 0.04, 0.44)
  PROJECTS.forEach((p, i) => {
    const low = i > 5, x = (i % 6 - 2.5) * pitch; b.push(x, low ? 0.985 : 1.985, low ? 0.16 : 0.12, 0, 1, low ? -0.1 : 0.04)
    const n = new THREE.Vector3(0, 0, 1).transformDirection(b.m), P = (a: number, c: number, d: number): V3 => new THREE.Vector3(a, c, d).applyMatrix4(b.m).toArray() as V3, v = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (const k of [0, 1, 2, 0, 2, 3]) { const [s, t] = v[k]; pos.push(...P((s * w) / 2, (t * h) / 2, 0.03)); nor.push(n.x, n.y, n.z); uv.push(((i % COLS) + (s + 1) / 2) / COLS, 1 - (Math.floor(i / COLS) + (1 - t) / 2) / 4) }
    b.box("planks", -w / 2, w / 2, -h / 2, h / 2, -0.03, 0.028, "Z", [0.7, 1]); if (!low) for (const k of [-1, 1]) b.box("wood", k * w * 0.36 - 0.012, k * w * 0.36 + 0.012, h / 2 - 0.02, h / 2 + 0.09, -0.012, 0.012, "", [0.5, 0.6])
    // a beaded moulding round each board
    const t0 = b.tint; b.tint = [1.7, 1.45, 1.2]; for (const k of [-1, 1]) { const y = k * (h / 2 + 0.012), e = k * (w / 2 + 0.02); b.frieze("rope", -w / 2 - 0.045, w / 2 + 0.045, y - 0.024, y + 0.024, -0.03, 0.055); b.jamb("rope", e - 0.026, e + 0.026, -h / 2, h / 2, -0.03, 0.05) } b.tint = t0
    boards.push({ id: p.id, title: p.title, at: P(0, 0, 0.04), cam: P(0.02, 0.03, 2.3), ry: Math.atan2(n.x, n.z) }); b.pop()
  })
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return boards
}
