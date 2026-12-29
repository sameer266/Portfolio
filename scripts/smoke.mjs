// Walks the built site in a real browser: npm run build && npm run smoke [-- <screenshot folder>]
// No dependencies: drives an installed Chrome or Edge over the DevTools protocol. Set BROWSER_PATH to choose one.
import { spawn } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { createServer } from "node:net"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const root = resolve(import.meta.dirname, ".."), shots = resolve(process.argv[2] ?? join(root, ".next", "smoke"))
const sleep = (ms) => new Promise((f) => setTimeout(f, ms))
const browserPath = [
  process.env.BROWSER_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p))
if (!browserPath) throw new Error("No Chrome or Edge found. Set BROWSER_PATH.")
if (!existsSync(join(root, ".next", "BUILD_ID"))) throw new Error("No build found. Run npm run build first.")
mkdirSync(shots, { recursive: true })

const until = async (what, ms, f) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = await f(); if (v) return v }
  throw new Error(`Timed out waiting for ${what}`)
}
const port = await new Promise((f) => { const s = createServer().listen(0, () => { const p = s.address().port; s.close(() => f(p)) }) })
const base = `http://localhost:${port}`, profile = mkdtempSync(join(tmpdir(), "smoke-"))
const server = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(port)], { cwd: root, stdio: "ignore" })
const browser = spawn(browserPath, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--window-size=1280,720", "about:blank"], { stdio: "ignore" })
const watchdog = setTimeout(() => { console.error("FAIL  gave up after 150 s"); server.kill(); browser.kill(); process.exit(1) }, 150_000)

const problems = []
const check = (ok, what) => { console.log(`${ok ? "ok   " : "FAIL "} ${what}`); if (!ok) problems.push(what) }
let ws
try {
  await until("the server", 20_000, () => fetch(base, { method: "HEAD" }).then((r) => r.ok, () => false))
  const portFile = join(profile, "DevToolsActivePort")
  const debugPort = await until("the browser", 20_000, () => existsSync(portFile) && readFileSync(portFile, "utf8").split("\n")[0])
  const page = await until("a tab", 10_000, async () => (await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json()).find((t) => t.type === "page"))
  ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((f, r) => { ws.onopen = f; ws.onerror = r })

  let id = 0
  const waiting = new Map(), errors = []
  const send = (method, params = {}) => new Promise((f, r) => { waiting.set(++id, [f, r]); ws.send(JSON.stringify({ id, method, params })) })
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) { const [f, r] = waiting.get(m.id); waiting.delete(m.id); return m.error ? r(new Error(m.error.message)) : f(m.result) }
    const p = m.params
    if (m.method === "Runtime.exceptionThrown") errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
    if (m.method === "Runtime.consoleAPICalled" && p.type === "error") errors.push(p.args.map((a) => a.value ?? a.description).join(" "))
    if (m.method === "Network.responseReceived" && p.response.status >= 400 && p.response.url.startsWith(base)) errors.push(`${p.response.status} ${p.response.url}`)
  }
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  const shoot = async (name) => writeFileSync(join(shots, `${name}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"))
  const size = (width, height, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile })
  const heading = `document.querySelector("section[aria-live] h1, section[aria-live] h2")?.textContent`
  for (const d of ["Page", "Runtime", "Network"]) await send(`${d}.enable`)

  await size(1280, 720)
  const start = Date.now()
  await send("Page.navigate", { url: `${base}/#debug` }) // #debug exposes the engine as window.T
  await until("the town to load", 90_000, () => run("!!window.T"))
  console.log(`      town ready in ${((Date.now() - start) / 1000).toFixed(1)} s, on ${await run(`(() => { const g = T.r.getContext(), e = g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "unknown GPU" })()`)}`)

  await sleep(2500) // the opening flight
  check(!(await run(`(() => { const g = T.r.getContext(); while (g.getError()); return new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(() => f(g.getError())))) })()`)), "the opening draws without graphics errors")
  await shoot("opening")

  const { stops, spots, marks } = await run(`({ stops: T.stops, spots: T.spots.map((s) => s.id), marks: [...document.querySelectorAll("[data-spot]")].map((e) => e.dataset.spot) })`)
  const lone = [...marks.filter((m) => !spots.includes(m)), ...spots.filter((s) => !marks.includes(s))]
  check(!lone.length, `every mark has a place in the scene, and the reverse${lone.length ? `: ${lone}` : ""}`)

  const chapters = await run(`document.querySelectorAll("#chapters button[aria-current], #chapters li:not([class]) button").length`)
  check(chapters === stops.length, `${chapters} chapters in the menu, ${stops.length} stops on the walk`)
  const seen = new Set(), where = `JSON.stringify(T.people.all.filter((p) => !p.fixed).map((p) => [p.x, p.z]))`, before = JSON.parse(await run(where))
  for (const [i, s] of stops.entries()) {
    await run(`T.jump(${s})`)
    await sleep(1500)
    seen.add(await run(heading))
    await shoot(`stop-${i}`)
  }
  check(seen.size === stops.length && !seen.has(undefined), `a story at every stop: ${[...seen].join(", ")}`)

  const walked = JSON.parse(await run(where)).filter(([x, z], i) => Math.hypot(x - before[i][0], z - before[i][1]) > 0.5).length
  const lame = await run('T.people.all.filter((p) => !p.seated && (!p.rig.gait || p.rig.soles.length !== 8)).length')
  check(lame === 0, lame ? `${lame} people have lost their feet and would slide instead of walk` : "everybody who walks has two feet and a walk")
  check(walked >= 3, `${walked} of ${before.length} townspeople have walked somewhere`)

  await run("T.setReduced(true)") // reduced motion skips the slow change of light, and everybody stands still
  await sleep(300)
  const still = await run(where)
  for (const [i, time] of ["day", "evening", "night"].entries()) {
    await run(`document.querySelectorAll('[role="group"] button')[${i}].click()`)
    await sleep(1200)
    check((await run("T.time")) === time, `the ${time} button works`)
    for (const s of [0, 5]) { await run(`T.jump(${stops[s]})`); await sleep(900); await shoot(`${time}-${s}`) }
  }
  check(still === (await run(where)), "nobody walks when motion is reduced")
  await run("T.setTime('evening'), T.setReduced(false)")

  const closed = []
  for (const m of marks.filter((m) => m !== "lamp")) {
    await run(`document.querySelector('[data-spot="${m}"]').click()`)
    await sleep(120)
    if (!(await run(`!!document.querySelector('[role="dialog"] h2')?.textContent`))) closed.push(m)
  }
  check(!closed.length, `${marks.length - 1} cards open${closed.length ? `, except ${closed}` : ""}`)
  await sleep(1500)
  await shoot("card")

  await size(390, 844, true)
  await run(`document.querySelector('[role="dialog"] button[aria-label="Close"]').click()`)
  await run("T.jump(0)")
  await sleep(2000)
  await shoot("phone")
  check(await run("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll on a phone")

  // without 3D the visitor gets everything as a page, both when it stops during the visit and when there is none to begin with
  await size(1280, 720)
  const plain = () => run(`!!document.querySelector("main [role=status] + button") && document.body.innerText.includes("GoSewa")`)
  await run(`T.r.getContext().getExtension("WEBGL_lose_context").loseContext()`)
  check(await until("the page after 3D stops", 5000, plain).catch(() => false), "when 3D stops, the town turns into a page")
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `{ const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a) } }` })
  await send("Page.navigate", { url: `${base}/?no3d` })
  check(await until("the page without 3D", 15_000, () => plain().catch(() => false)).catch(() => false), "without 3D, the town is a page")
  await shoot("no3d")
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier })

  await send("Page.navigate", { url: `${base}/classic` })
  await until("the classic page", 15_000, () => run(`!!document.querySelector("#hero h1")`).catch(() => false))
  await sleep(1500)
  await shoot("classic")
  check(true, "/classic renders")

  check(!errors.length, `no page errors${errors.length ? `:\n      ${[...new Set(errors)].join("\n      ")}` : ""}`)
  await send("Browser.close").catch(() => {})
} catch (e) {
  check(false, e.message)
} finally {
  clearTimeout(watchdog)
  ws?.close()
  server.kill()
  browser.kill()
  await sleep(500)
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) } catch { console.log(`      could not remove ${profile}`) }
}
console.log(`      screenshots: ${shots}`)
process.exit(problems.length ? 1 : 0)
