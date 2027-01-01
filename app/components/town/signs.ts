// The painted boards over the shops, four in a row, each four times as wide as high, and below them the paintings that
// are sold there (mandalas, seated figures, views of the town): all of them in one picture.
import * as THREE from "three"
import { SIGNS, type SignId } from "./content"
import type { Batch } from "./kit"

const W = 512, H = 128, COLS = 4, ROWS = Math.ceil(SIGNS.length / COLS), PW = 256, PH = 352, ALL = ROWS * H + PH
/** the first five paintings are thangkas, the other three views of the town */
export const THANGKAS = 5, PICTURES = 8
/** ground, letters, thin line */
const LOOK = { wood: ["#3b2416", "#e8c98a", "#a87a3c"], red: ["#6e1512", "#f2e6c8", "#c99a45"], black: ["#17171a", "#ece7da", "#8b8f94"], blue: ["#132a52", "#f3f0e6", "#7f98c4"], white: ["#cfc7b4", "#4a1512", "#8a6a4a"], green: ["#173426", "#efe6c6", "#8fa877"], museum: ["#d5cdc0", "#a3281c", "#a3281c"] } as const

function paint(q: CanvasRenderingContext2D, font: string) {
  SIGNS.forEach((s, i) => { const x = (i % COLS) * W, y = Math.floor(i / COLS) * H, [ground, ink, line] = LOOK[s.look]; q.fillStyle = ground; q.fillRect(x, y, W, H)
    // brushed, faded and rained on
    let k = i * 97 + 13; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let j = 0; j < 90; j++) { q.fillStyle = `rgba(${r() < 0.5 ? "255,240,210" : "0,0,0"},${0.02 + 0.035 * r()})`; q.fillRect(x + r() * W, y + r() * H, 20 + r() * 160, 1 + r() * 3) }
    q.strokeStyle = line; q.lineWidth = 3; q.strokeRect(x + 9, y + 9, W - 18, H - 18); q.fillStyle = ink; q.textAlign = "center"; q.textBaseline = "middle"
    if (s.look === "museum") { q.font = `62px ${font}`; q.fillText(s.nepali, x + W / 2, y + 58, W - 60); q.font = "700 34px Georgia, serif"; q.fillText(s.title, x + W / 2, y + 100, W - 60); return }
    let size = 60; const fit = (t: string, room: number) => { do q.font = `${size}px ${font}`; while (q.measureText(t).width > room && (size -= 2) > 12) }; fit(s.title, W - 54); q.fillText(s.title, x + W / 2, y + 50); size = 34; fit(s.nepali, W - 90); q.fillStyle = line; q.fillText(s.nepali, x + W / 2, y + 98) })
}

type Pen = CanvasRenderingContext2D
const disc = (q: Pen, x: number, y: number, a: number, c: string, b = a) => { q.fillStyle = c; q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill() }, shape = (q: Pen, c: string, ...p: number[]) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.closePath(); q.fill() }
/** petals round a middle, pointing outwards */
const petals = (q: Pen, x: number, y: number, n: number, r0: number, r1: number, c: string[], line: string) => { for (let i = 0; i < n; i++) { q.save(); q.translate(x, y); q.rotate((i / n) * Math.PI * 2); const w = (Math.PI * r0) / n; q.beginPath(); q.moveTo(0, r0); q.quadraticCurveTo(w * 1.7, (r0 + r1) / 2, 0, r1); q.quadraticCurveTo(-w * 1.7, (r0 + r1) / 2, 0, r0); q.fillStyle = c[i % c.length]; q.fill(); q.strokeStyle = line; q.lineWidth = 0.8; q.stroke(); q.restore() } }
/** somebody seated on a lotus, with two haloes */
function seated(q: Pen, x: number, y: number, k: number, skin: string, robe: string, gold: string) {
  disc(q, x, y - 20 * k, 40 * k, gold, 48 * k); disc(q, x, y - 20 * k, 37 * k, "#17335a", 45 * k); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; q.strokeStyle = gold; q.lineWidth = 0.7 * k; q.beginPath(); q.moveTo(x + Math.cos(a) * 22 * k, y - 20 * k + Math.sin(a) * 27 * k); q.lineTo(x + Math.cos(a) * 36 * k, y - 20 * k + Math.sin(a) * 44 * k); q.stroke() } disc(q, x, y - 47 * k, 16 * k, gold); disc(q, x, y - 47 * k, 14.5 * k, "#2f6a4c")
  for (let i = -4; i <= 4; i++) { disc(q, x + i * 9 * k, y + 26 * k, 5.5 * k, i % 2 ? "#c9738a" : "#3f6fa8", 8 * k) }
  shape(q, robe, x - 34 * k, y + 20 * k, x - 27 * k, y + 8 * k, x - 12 * k, y + 2 * k, x + 12 * k, y + 2 * k, x + 27 * k, y + 8 * k, x + 34 * k, y + 20 * k, x + 20 * k, y + 25 * k, x - 20 * k, y + 25 * k); shape(q, skin, x - 14 * k, y - 28 * k, x + 14 * k, y - 28 * k, x + 9 * k, y + 6 * k, x - 9 * k, y + 6 * k); shape(q, robe, x - 15 * k, y - 29 * k, x - 3 * k, y - 32 * k, x + 10 * k, y + 5 * k, x - 10 * k, y + 6 * k)
  q.strokeStyle = skin; q.lineWidth = 5 * k; q.lineCap = "round"; q.beginPath(); q.moveTo(x - 14 * k, y - 25 * k); q.quadraticCurveTo(x - 24 * k, y - 6 * k, x - 4 * k, y + 5 * k); q.moveTo(x + 14 * k, y - 25 * k); q.quadraticCurveTo(x + 24 * k, y - 6 * k, x + 20 * k, y + 13 * k); q.stroke(); disc(q, x, y - 34 * k, 4 * k, skin, 6 * k); disc(q, x, y - 45 * k, 8 * k, skin, 10 * k); disc(q, x, y - 52 * k, 8.4 * k, "#191a2c", 5.5 * k); disc(q, x, y - 58 * k, 3.6 * k, "#191a2c", 4 * k)
  q.strokeStyle = "#2a160e"; q.lineWidth = 0.9 * k; q.beginPath(); for (const e of [-1, 1]) { q.moveTo(x + e * 5.5 * k, y - 45 * k); q.quadraticCurveTo(x + e * 3.5 * k, y - 43.5 * k, x + e * 1.6 * k, y - 45 * k) } q.moveTo(x - 2 * k, y - 39.6 * k); q.quadraticCurveTo(x, y - 38.4 * k, x + 2 * k, y - 39.6 * k); q.stroke()
}
/** snow mountains behind soft green hills */
const range = (q: Pen, r: () => number, y: number, h: number, snow: string, shade: string) => { let x = -20; while (x < PW) { const w = 50 + r() * 60, t = h * (0.6 + 0.4 * r()); shape(q, shade, x, y, x + w / 2, y - t, x + w, y); shape(q, snow, x + w * 0.1, y - t * 0.2, x + w / 2, y - t, x + w * 0.56, y - t * 0.45, x + w * 0.42, y - t * 0.5, x + w * 0.36, y - t * 0.16); x += w * 0.62 } }
/** a temple with n roofs; y is the ground */
function pagoda(q: Pen, x: number, y: number, w: number, n: number) { let v = y; for (let i = 0; i < 3; i++) { shape(q, i % 2 ? "#8a4a34" : "#9c5a3e", x - w * (0.62 - i * 0.07), v, x + w * (0.62 - i * 0.07), v, x + w * (0.62 - i * 0.07), v - w * 0.07, x - w * (0.62 - i * 0.07), v - w * 0.07); v -= w * 0.07 } for (let i = 0; i < n; i++) { const k = 1 - i / (n + 0.7), a = w * 0.3 * k, h = w * 0.24 * (0.55 + 0.45 * k), e = w * 0.58 * k; shape(q, "#7c2f22", x - a, v, x + a, v, x + a, v - h, x - a, v - h); q.fillStyle = "#2a1510"; for (let j = -1; j <= 1; j++) q.fillRect(x + j * a * 0.6 - a * 0.13, v - h * 0.75, a * 0.26, h * 0.55); shape(q, "#4c261a", x - e, v - h * 0.72, x + e, v - h * 0.72, x + a * 0.8, v - h * 1.55, x - a * 0.8, v - h * 1.55); shape(q, "#c23a2a", x - e, v - h * 0.72, x + e, v - h * 0.72, x + e * 0.98, v - h * 0.64, x - e * 0.98, v - h * 0.64); v -= h * 1.4 } shape(q, "#d9a63a", x - w * 0.045, v, x, v - w * 0.24, x + w * 0.045, v) }

function pictures(q: Pen) {
  const gold = "#c8963c", R = PW * 0.45
  for (let n = 0; n < PICTURES; n++) { let s = n * 331 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; r(); q.save(); q.beginPath(); q.rect(n * PW, ROWS * H, PW, PH); q.clip(); q.translate(n * PW, ROWS * H); const x = PW / 2, y = PH / 2
    if (n < 3) { // a mandala: fire, lotus, and a palace with four gates
      q.fillStyle = ["#142c50", "#5c1518", "#173a2c"][n]; q.fillRect(0, 0, PW, PH); for (let i = 0; i < 26; i++) { const e = i < 13 ? 34 : PH - 34, a = r() * PW, v = e + (r() - 0.5) * 44; for (let j = 0; j < 3; j++) disc(q, a + j * 7, v - (j % 2) * 4, 6, ["#c9b48a", "#7f98b0", "#b87b62"][i % 3], 4) }
      const wheel = ["#b5342a", "#d99a34", "#2f6a8c", "#3d7a4a", "#e3d6b8"]; for (let i = 0; i < 60; i++) { q.fillStyle = wheel[i % 5]; q.beginPath(); q.moveTo(x, y); q.arc(x, y, R, (i / 60) * 6.2832, ((i + 1.1) / 60) * 6.2832); q.fill() } disc(q, x, y, R * 0.93, gold); disc(q, x, y, R * 0.915, "#1a1a26"); q.fillStyle = gold; for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; disc(q, x + Math.cos(a) * R * 0.885, y + Math.sin(a) * R * 0.885, 1.6, gold) } disc(q, x, y, R * 0.86, gold); disc(q, x, y, R * 0.85, "#20385e"); petals(q, x, y, 32, R * 0.74, R * 0.85, ["#c9586a", "#4d86b0", "#d9a040", "#4e8a5c"], "#e8d6a4"); disc(q, x, y, R * 0.735, ["#6e1a1a", "#1c3a5e", "#7a2a18"][n])
      const S = R * 0.47; for (const [k, c] of [[1.13, gold], [1.1, "#1c2438"], [1.04, "#b8452f"], [0.98, "#e0c58c"]] as const) { q.fillStyle = c; q.fillRect(x - S * k, y - S * k, 2 * S * k, 2 * S * k); for (let i = 0; i < 4; i++) { q.save(); q.translate(x, y); q.rotate((i * Math.PI) / 2); q.fillRect(-S * 0.3 * k, -S * 1.32 * (0.9 + k * 0.1), S * 0.6 * k, S * 0.5); q.fillRect(-S * 0.46 * k, -S * 1.42 * (0.9 + k * 0.1), S * 0.92 * k, S * 0.14 * k); q.restore() } }
      const four = ["#d8a23a", "#a83426", "#2c4f86", "#3d7a52"]; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 - 0.7854, c = S * 0.93 * Math.SQRT2; shape(q, four[(i + n) % 4], x, y, x + Math.cos(a) * c, y + Math.sin(a) * c, x + Math.cos(a + 1.5708) * c, y + Math.sin(a + 1.5708) * c) } q.strokeStyle = "#f0dcae"; for (const k of [0.86, 0.76]) { q.lineWidth = k > 0.8 ? 1.6 : 0.8; q.strokeRect(x - S * k, y - S * k, 2 * S * k, 2 * S * k) }
      disc(q, x, y, S * 0.7, gold); disc(q, x, y, S * 0.67, "#1b2f52"); petals(q, x, y, 8, S * 0.27, S * 0.65, ["#c9586a", "#e0b45a"], "#f0dcae"); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 6.2832; disc(q, x + Math.cos(a) * S * 0.5, y + Math.sin(a) * S * 0.5, 2.6, "#efe2bd") } disc(q, x, y, S * 0.27, gold); disc(q, x, y, S * 0.24, "#7a1a1c"); seated(q, x, y + 3, 0.17, "#e0b070", "#c8502a", gold)
      for (const [a, c] of [[34, 34], [PW - 34, 34], [34, PH - 34], [PW - 34, PH - 34]]) seated(q, a, c + 5, 0.36, ["#d8a45c", "#5d8a64", "#c9c0a8"][n], "#a8322a", gold)
    } else if (n < THANGKAS) { // a seated figure in a landscape, smaller ones above, offerings below
      const g = q.createLinearGradient(0, 0, 0, PH); g.addColorStop(0, "#17406e"); g.addColorStop(0.42, "#7fa3b0"); g.addColorStop(0.5, "#5f8a56"); g.addColorStop(1, "#22482e"); q.fillStyle = n === 3 ? g : "#1c1016"; q.fillRect(0, 0, PW, PH); if (n === 3) range(q, r, 190, 60, "#e4e6e2", "#7f9cae"); for (let i = 0; i < 16; i++) { const a = r() * PW, v = 60 + r() * 90; for (let j = 0; j < 4; j++) disc(q, a + j * 8, v - (j % 2) * 5, 8, n === 3 ? "#d9d4c0" : "#6a2420", 5) }
      seated(q, x, y + 22, 1.72, n === 3 ? "#d8a458" : "#5c8f68", n === 3 ? "#b8401f" : "#a8322a", gold); for (let i = 0; i < 5; i++) seated(q, 32 + i * 48, 36, 0.4, ["#d8a458", "#e4dcc6", "#4a78a8"][i % 3], ["#a8322a", "#b87a24"][i % 2], gold); for (const e of [44, PW - 44]) seated(q, e, PH - 44, 0.62, "#d8a458", "#a8322a", gold); for (let i = -2; i <= 2; i++) { shape(q, gold, x + i * 20 - 8, PH - 34, x + i * 20 + 8, PH - 34, x + i * 20 + 5, PH - 20, x + i * 20 - 5, PH - 20); disc(q, x + i * 20, PH - 38, 6, ["#c9586a", "#e4dcc6", "#d99a34"][(i + 2) % 3]) }
    } else { // views for visitors: temple and mountains, by day, at sunset, and the street
      const sky = q.createLinearGradient(0, 0, 0, PH * 0.6), c = [["#4f86b8", "#dfe3d8"], ["#5a3a66", "#eea04e"], ["#8fb0c0", "#efe4c8"]][n - THANGKAS]; sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]); q.fillStyle = sky; q.fillRect(0, 0, PW, PH); range(q, r, 206, 104, n === 6 ? "#f4c49a" : "#f2f2ee", n === 6 ? "#80607c" : "#8fa6b6"); for (let i = 0; i < 9; i++) disc(q, i * 34 - 6, 216 + r() * 14, 34, n === 6 ? "#4a3c40" : "#5f7f54", 20); q.fillStyle = n === 6 ? "#6a4238" : "#b08462"; q.fillRect(0, 262, PW, PH - 262)
      for (let i = 0; i < 9; i++) { const a = i * 31 - 10, h = 34 + r() * 36; if (n < 7 && Math.abs(a + 14 - x) < 44) continue; shape(q, ["#9c5038", "#b0694a", "#8a4430"][i % 3], a, 272, a + 27, 272, a + 27, 272 - h, a, 272 - h); shape(q, "#54301f", a - 4, 272 - h, a + 31, 272 - h, a + 24, 262 - h, a + 3, 262 - h); q.fillStyle = "#2a1812"; for (let j = 0; j < 4; j++) q.fillRect(a + 5 + (j % 2) * 11, 272 - h + 8 + Math.floor(j / 2) * 15, 6, 9) } if (n < 7) pagoda(q, x, 296, 122, 5); else { pagoda(q, 78, 290, 78, 3); pagoda(q, 178, 300, 96, 2) }
      for (let i = 0; i < 16; i++) { const a = r() * PW, v = 292 + r() * 46, k = 0.6 + (v - 292) / 60; disc(q, a, v - 13 * k, 2.4 * k, "#4a2c1e"); shape(q, ["#a8281e", "#e4dcc6", "#22304e", "#c8862c"][i % 4], a - 3 * k, v, a + 3 * k, v, a + 2 * k, v - 11 * k, a - 2 * k, v - 11 * k) } for (let i = 0; i < 130; i++) { q.fillStyle = `rgba(${r() < 0.5 ? "255,236,200" : "40,20,20"},.10)`; q.fillRect(r() * PW, r() * PH, 4 + r() * 22, 2 + r() * 4) }
    }
    q.strokeStyle = n < THANGKAS ? gold : "#e6dcc4"; q.lineWidth = n < THANGKAS ? 5 : 14; q.strokeRect(3, 3, PW - 6, PH - 6); q.restore() }
}

/** one of the paintings, w by h metres, its middle at x, y */
export function picture(b: Batch, n: number, x: number, y: number, z: number, w: number, h: number) { const u = (n * PW + 2) / (COLS * W), v = (n * PW + PW - 2) / (COLS * W), t = (PH - 2) / ALL, X = w / 2, Y = h / 2; b.quad("sign", [x - X, y - Y, z], [x + X, y - Y, z], [x + X, y + Y, z], [x - X, y + Y, z], [u, 0.002, v, 0.002, v, t, u, t]) }

/** puts the picture into the material. It is painted again when the font has arrived */
export function paintSigns(mat: THREE.Material, font: string, fine: boolean) {
  const k = fine ? 1 : 0.5, c = document.createElement("canvas"); c.width = COLS * W * k; c.height = ALL * k; const q = c.getContext("2d", { willReadFrequently: true })!; q.scale(k, k); paint(q, font); pictures(q)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; (mat as THREE.MeshStandardMaterial).map = t; document.fonts?.load(`40px ${font}`, "Aअ").then(() => { paint(q, font); t.needsUpdate = true }).catch(() => {})
}

/** a board w metres wide (and a quarter as high, unless h is given), its middle at the origin, its back 5 cm behind; it looks to +z */
export function sign(b: Batch, id: SignId, w: number, h = w / 4) {
  const i = SIGNS.findIndex((s) => s.id === id), u = (i % COLS) / COLS, n = ALL / H, v = 1 - (Math.floor(i / COLS) + 1) / n, x = w / 2, y = h / 2, t0 = b.tint; b.tint = [1, 1, 1]
  b.quad("sign", [-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0], [u + 0.002, v + 0.004, u + 1 / COLS - 0.002, v + 0.004, u + 1 / COLS - 0.002, v + 1 / n - 0.004, u + 0.002, v + 1 / n - 0.004])
  for (const q of [-1, 1]) { b.box("wood", q * (x + 0.012) - 0.018, q * (x + 0.012) + 0.018, -y - 0.03, y + 0.03, -0.05, 0.02, "z"); b.box("wood", -x, x, q * (y + 0.012) - 0.018, q * (y + 0.012) + 0.018, -0.05, 0.02, "zxX") } b.box("wood", -x, x, -y, y, -0.05, -0.002, "ZxXyY"); b.tint = t0
}
