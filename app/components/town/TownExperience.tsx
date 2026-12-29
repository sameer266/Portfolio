"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { CARDS, CHAPTERS, CONTACT, GUARDS, NO3D, PROJECTS, RESUME, SKILLS } from "./content"
import Credits from "./Credits"
import type { Time, Town } from "./engine"
import s from "./town.module.css"

type Phase = "loading" | "ready" | "failed"
const SPOTS: [string, number, string][] = [["gate", 1, "The Golden Gate"], ["palace", 1, "The Palace of Fifty-five Windows"], ["drive", 2, "The chaitya"], ["spout", 3, "The water spout"], ["peacock", 3, "The peacock window"], ["lakhey", 3, "The Lakhey mask"], ["tulsi", 3, "The tulsi plant"], ["dog", 3, "The dog"], ...PROJECTS.map((p) => [p.id, 4, p.title] as [string, number, string]), ["temple", 5, "Nyatapola"], ...GUARDS.map((g) => [g.id, 5, `${g.pair}: ${SKILLS[g.skill][0]}`] as [string, number, string]), ["work", 5, "Work"], ["study", 5, "Study"], ["lamp", 6, "The oil lamp"], ["contact", 6, "Come and talk"]]
const LINES = ["Opening the shutters", "Sweeping the square", "Stringing the marigolds", "Filling the lamps"]

const Lamp = ({ lit }: { lit: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={lit ? s.lit : undefined}><path className={s.flame} d="M16 3c3.4 4.2 4.6 6.6 4.6 9a4.6 4.6 0 0 1-9.2 0c0-2.4 1.2-4.8 4.6-9z" /><path d="M4 18h24c-.6 4.6-4 7.2-8.4 7.8L21 29H11l1.4-3.2C8 25.2 4.600 22.600 4 18z" fill="currentColor" /></svg>
)
const Arrow = ({ flip }: { flip?: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M4 9c4-4 12-4.500 16 1.500M4 9V3.500M4 9h5.500" /><path d="M20 16c-3 3-9 3.500-13 .5" opacity=".45" /></svg>
const Sound = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500v7h5l6.500 5.500V7L10 12.500z" fill="currentColor" />{on ? <path d="M21 11.500c2.400 2.400 2.400 6.600 0 9M24.500 8c4.400 4.400 4.400 11.600 0 16" /> : <path d="M22 12.500l7 7M29 12.500l-7 7" />}</svg>
)

const TIMES: { id: Time; label: string }[] = [{ id: "day", label: "Day" }, { id: "evening", label: "Evening" }, { id: "night", label: "Night" }]
const Hour = ({ time }: { time: Time }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{time === "day" ? <><circle cx="16" cy="16" r="5.200" fill="currentColor" /><path d="M16 4.500v3M16 24.500v3M4.500 16h3M24.500 16h3M7.900 7.900l2.100 2.100M22 22l2.100 2.100M24.100 7.900 22 10M10 22l-2.100 2.100" /></> : time === "evening" ? <><path d="M10 20.500a6 6 0 0 1 12 0z" fill="currentColor" /><path d="M4 20.500h24M8 25.500h16M16 8v3M6.500 12.500l2.200 2M25.500 12.500l-2.200 2" /></> : <path d="M25 19.500A10.500 10.500 0 0 1 12.500 7 10.500 10.500 0 1 0 25 19.500z" fill="currentColor" />}</svg>
)

export default function TownExperience({ children, displayFont }: { children: ReactNode; displayFont: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), town = useRef<Town | null>(null), card = useRef<HTMLElement>(null), opener = useRef<HTMLElement | null>(null)
  const [phase, setPhase] = useState<Phase>("loading"), [why, setWhy] = useState<"none" | "lost">("none"), [progress, setProgress] = useState(0), [chapter, setChapter] = useState(0), [time, setTime] = useState<Time>("evening"), [sound, setSound] = useState(false), [reduced, setReduced] = useState(false), [menu, setMenu] = useState(false), [open, setOpen] = useState<string | null>(null), [credits, setCredits] = useState(false), [opened, setOpened] = useState(false), [travel, setTravel] = useState(false), [film, setFilm] = useState(false), [told, setTold] = useState(true)
  const night = time === "night", nightRef = useRef(false), openRef = useRef<string | null>(null); nightRef.current = night; openRef.current = open

  const close = useCallback(() => { setOpen(null); town.current?.focus(null); const el = opener.current; opener.current = null; el?.focus({ preventScroll: true }); if (el?.dataset.spot) setTimeout(() => { if (document.activeElement === document.body && !openRef.current) el.focus({ preventScroll: true }) }, 1400) /* marks stay hidden until the walk is back */ }, [])
  const show = useCallback((id: string) => {
    if (!id) return close()
    if (id === "lamp") return town.current?.setNight(!nightRef.current)
    if (!CARDS[id]) return
    if (!openRef.current) opener.current = document.activeElement as HTMLElement
    const small = innerWidth < 760; town.current?.focus(id, small ? 0 : Math.min(230, innerWidth * 0.17), small ? innerHeight * 0.19 : CARDS[id].turn ? -30 : 0); setMenu(false); setOpen(id)
  }, [close])
  const go = useCallback((i: number) => { setFilm(false); setOpen(null); setMenu(false); opener.current = null; town.current?.goTo(i) }, [])

  useEffect(() => {
    let gone = false, lost = false; const still = matchMedia("(prefers-reduced-motion: reduce)").matches; setReduced(still); setOpened(still)
    const light = () => { try { return sessionStorage.getItem("town-light") === "1" } catch { return false } }
    import("./engine").then(({ createTown }) => gone ? null : createTown(canvas.current!, { font: `${displayFont}, Georgia, serif`, reduced: still, coarse: matchMedia("(pointer: coarse)").matches, onProgress: (p) => !gone && setProgress(p), onChapter: setChapter, onPick: (id) => show(id), onTime: setTime, onOpened: () => setOpened(true), onTravel: setTravel, light: light(), onLost: () => { if (gone) return; lost = true; /* the next try uses the light models, or it would end the same way */ try { sessionStorage.setItem("town-light", "1") } catch {} const t = town.current; town.current = null; t?.dispose(); setWhy("lost"); setPhase("failed") } }))
      .then((t) => { if (!t) return; if (gone || lost) return t.dispose(); town.current = t; document.querySelectorAll<HTMLElement>("[data-spot]").forEach((el) => t.marker(el.dataset.spot!, el)); setPhase("ready"); if (process.env.NODE_ENV !== "production" || location.hash === "#debug") Object.assign(window, { T: t }) })
      .catch((e) => { if (lost || e?.message === "no WebGL") console.warn("The town is shown as a page:", e?.message); else console.error(e); if (!gone) setPhase("failed") })
    return () => { gone = true; town.current?.dispose(); town.current = null }
  }, [displayFont, show])

  useEffect(() => {
    if (phase !== "ready" || credits) return
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const on = openRef.current, step = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) ? -1 : 0
      if (e.key === "Escape") { if (menu) setMenu(false); else if (on) close(); return }
      if (on && CARDS[on]?.turn) { const t = town.current, a = e.key; if (/^Arrow/.test(a)) { e.preventDefault(); t?.turn(a === "ArrowLeft" ? -0.3 : a === "ArrowRight" ? 0.3 : 0, a === "ArrowUp" ? 0.12 : a === "ArrowDown" ? -0.12 : 0) } else if (a === "+" || a === "=") t?.zoom(0.88); else if (a === "-") t?.zoom(1.14); return }
      if (!on && e.shiftKey && /^Arrow/.test(e.key)) { e.preventDefault(); town.current?.look(e.key === "ArrowLeft" ? 60 : e.key === "ArrowRight" ? -60 : 0, e.key === "ArrowUp" ? -60 : e.key === "ArrowDown" ? 60 : 0); return }
      if (!step) return; if (on) { const i = PROJECTS.findIndex((p) => p.id === on); if (i >= 0 && /Left|Right/.test(e.key)) { e.preventDefault(); show(PROJECTS[(i + step + 12) % 12].id) } return }
      e.preventDefault(); go(Math.max(0, Math.min(CHAPTERS.length - 1, chapter + step)))
    }
    addEventListener("keydown", key); return () => removeEventListener("keydown", key)
  }, [phase, credits, chapter, menu, close, go, show])
  useEffect(() => { if (open) card.current?.focus({ preventScroll: true }) }, [open])

  // the walk by itself: stops at every place long enough to read it, lights the lamp at the end, and hands over at the first touch
  useEffect(() => {
    if (!film || travel || !opened || credits) return
    const k = CHAPTERS[chapter], last = chapter === CHAPTERS.length - 1, id = setTimeout(() => { if (!last) town.current?.goTo(chapter + 1, true); else { town.current?.setNight(true); setTold(true); setFilm(false) } }, last ? 9000 : 4200 + k.text.length * 38)
    return () => clearTimeout(id)
  }, [film, travel, opened, credits, chapter])
  useEffect(() => {
    if (!film) return; const stop = (e: Event) => { if (!(e.target as HTMLElement).closest?.("[data-film]")) setFilm(false) }, ev = ["pointerdown", "wheel", "keydown"]
    ev.forEach((e) => addEventListener(e, stop, { capture: true, passive: true })); return () => ev.forEach((e) => removeEventListener(e, stop, { capture: true }))
  }, [film])
  useEffect(() => { if (phase !== "ready" || opened) return; const key = () => town.current?.hurry(); addEventListener("keydown", key); return () => removeEventListener("keydown", key) }, [phase, opened])

  // the story shows at the start, in the walk that plays by itself, and when asked for; exploring puts it away
  const telling = told || film
  useEffect(() => { setTold(chapter === 0) }, [chapter])
  useEffect(() => { town.current?.setRoom(telling) }, [telling, phase])
  useEffect(() => {
    if (phase !== "ready" || !opened) return; let x = 0, y = 0; const down = (e: PointerEvent) => { x = e.clientX; y = e.clientY }, away = (e: Event) => { if (e.target === canvas.current) setTold(false) }, drag = (e: PointerEvent) => { if (e.buttons && Math.hypot(e.clientX - x, e.clientY - y) > 8) away(e) }
    addEventListener("pointerdown", down); addEventListener("pointermove", drag); addEventListener("wheel", away, { passive: true }); return () => { removeEventListener("pointerdown", down); removeEventListener("pointermove", drag); removeEventListener("wheel", away) }
  }, [phase, opened])

  const roll = (on: boolean, then?: () => void) => { setFilm(false); setOpen(null); setMenu(false); town.current?.credits(on); setTimeout(() => { setCredits(on); then?.() }, 480) }
  const c = CHAPTERS[chapter], detail = open ? CARDS[open] : null, deck = PROJECTS.some((p) => p.id === open) ? PROJECTS : GUARDS, project = open ? deck.findIndex((p) => p.id === open) : -1, ready = phase === "ready"
  const lampLabel = night ? "Put out the lamps" : "Light the lamps", next = TIMES[(TIMES.findIndex((k) => k.id === time) + 1) % 3]

  if (phase === "failed") return <main className={s.fallback}><p role="status">{NO3D[why]}</p><button type="button" onClick={() => location.reload()}>{NO3D.again}</button>{children}</main>
  return (
    <main className={s.town} data-night={night || undefined} data-time={time} data-still={reduced || undefined} data-opening={(ready && !opened) || undefined} data-film={film || undefined}>
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <div className={s.text}>{children}</div>

      {!credits && (
        <header className={s.nav} inert={!ready || !opened}>
          <button className={s.brand} onClick={() => go(0)}>Sameer Baiju</button>
          <nav id="chapters" aria-label="Chapters" className={menu ? s.menuOpen : undefined}>
            <ul>{CHAPTERS.map((k, i) => <li key={k.id}><button aria-current={i === chapter ? "step" : undefined} onClick={() => go(i)}>{k.nav}</button></li>)}
              <li className={s.extra}><button aria-pressed={reduced} onClick={() => { setReduced(!reduced); town.current?.setReduced(!reduced) }}>{reduced ? "Motion is reduced" : "Reduce motion"}</button></li>
              <li className={s.extra}><a href="/classic">Earlier version</a></li></ul>
          </nav>
          <div className={s.tools}>
            <button aria-pressed={sound} aria-label={sound ? "Turn sound off" : "Turn sound on"} title={sound ? "Turn sound off" : "Turn sound on"} onClick={() => { town.current?.sound(!sound); setSound(!sound) }}><Sound on={sound} /></button>
            <div className={s.times} role="group" aria-label="Time of day">{TIMES.map((k) => <button key={k.id} aria-pressed={k.id === time} aria-label={k.label} title={k.label} onClick={() => town.current?.setTime(k.id)}><Hour time={k.id} /></button>)}</div>
            <button className={s.timeNow} aria-label={`${TIMES.find((k) => k.id === time)!.label} now. Change to ${next.label.toLowerCase()}`} onClick={() => town.current?.setTime(next.id)}><Hour time={time} /></button>
            <button className={s.burger} aria-expanded={menu} aria-controls="chapters" aria-label="Menu" onClick={() => setMenu(!menu)}><i /><i /><i /></button>
          </div>
        </header>
      )}

      {/* brass marks on things that can be touched; the engine moves them */}
      <div className={s.marks} hidden={credits}>{SPOTS.map(([id, ch, label]) => <button key={id} data-spot={id} data-flip={id === "palace" || ch === 4 || (ch === 5 && GUARDS.some((g) => g.id === id)) || undefined} style={{ visibility: "hidden" }} onClick={() => show(id)} aria-label={id === "lamp" ? lampLabel : label}><b /><span>{id === "lamp" ? lampLabel : label}</span></button>)}</div>

      {ready && !opened && (
        <div className={s.opening}><p lang="ne">साँझ</p><p>An Evening in the Valley</p><button onClick={() => town.current?.hurry()}>Skip the opening</button></div>
      )}

      {ready && opened && !credits && !detail && (
        <section className={s.story} data-travel={travel || !telling || undefined} key={c.id + (c.night && night ? "-lit" : c.day && time === "day" ? "-day" : "")} aria-live="polite">
          <button className={s.hide} aria-label="Hide the text" onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setTold(false) }}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          <div className={s.titles}>{chapter === 0 ? <h1>{c.title}</h1> : <h2>{c.title}</h2>}<p className={s.nepali} lang="ne">{c.nepali}</p></div>
          <p>{night && c.night ? c.night : time === "day" && c.day ? c.day : c.text}</p>
          <div className={s.actions}>
            {chapter === 0 && <><button className={s.brass} onClick={() => go(1)}>Walk in</button><button className={s.ghost} data-film onClick={() => { setFilm(true); town.current?.goTo(1, true) }}>Play the walk</button><a className={s.ghost} href={RESUME.href} download>Résumé</a></>}
            {chapter === 6 && <>{!night && <button className={s.brass} onClick={() => town.current?.setNight(true)}>Light the lamp</button>}<a className={night ? s.brass : s.ghost} href={`mailto:${CONTACT.email}`}>Email me</a><button className={s.ghost} onClick={() => show("contact")}>Other ways</button></>}
            {chapter === 4 && <button className={s.brass} onClick={() => show(PROJECTS[0].id)}>Take down a board</button>}
            {chapter > 0 && chapter < 6 && <button className={chapter === 4 ? s.ghost : s.brass} onClick={() => go(chapter + 1)}>{["", "Through the gate", "Into the courtyard", "On to the workshop", "To the temple steps", "Down to the lantern"][chapter]}</button>}
          </div>
          {c.hint && !(chapter === 6 && night) && <p className={s.hint}>{c.hint}</p>}
        </section>
      )}

      {detail && (
        <aside className={s.card} ref={card} tabIndex={-1} role="dialog" aria-label={detail.title} data-scroll data-turn={detail.turn || undefined} key={detail.id}>
          <button className={s.close} onClick={close} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          {detail.shot && <img className={s.shot} src={detail.shot} width={800} height={500} alt={`The first page of ${detail.title}`} />}
          <h2>{detail.title}</h2>
          <p className={s.kicker}>{detail.kicker}</p>
          <p>{detail.text}</p>
          {detail.id === "contact" && <address><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><a href={CONTACT.tel}>{CONTACT.phone}</a><span>{CONTACT.place}</span></address>}
          {detail.turn && <div className={s.turn}><div role="group" aria-label="Turn and zoom"><button aria-label="Turn left" onClick={() => town.current?.turn(-0.6, 0)}><Arrow /></button><button aria-label="Turn right" onClick={() => town.current?.turn(0.6, 0)}><Arrow flip /></button><button aria-label="Closer" onClick={() => town.current?.zoom(0.8)}>+</button><button aria-label="Further away" onClick={() => town.current?.zoom(1.25)}>−</button></div><span>Drag to turn, scroll or pinch to zoom</span></div>}
          {detail.list && <dl>{detail.list.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
          {detail.tags && <ul className={s.tags}>{detail.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
          {detail.id === "lakhey" && <div className={s.badge}><iframe src="https://tryhackme.com/api/v2/badges/public-profile?userPublicId=1257602" title="Sameer’s TryHackMe badge" loading="lazy" scrolling="no" /></div>}
          {detail.note && <p className={s.note}>{detail.note}</p>}
          {detail.turn && <div className={s.links}><button className={s.brass} onClick={close}>Back to the walk</button></div>}
          {detail.links && <div className={s.links}>{detail.links.map((l, i) => <a key={l.href} className={i ? s.link : s.brass} href={l.href} download={l.download} {...(/^http/.test(l.href) ? { target: "_blank", rel: "noreferrer" } : {})}>{l.label}</a>)}</div>}
          {project >= 0 && <div className={s.pager}><button onClick={() => show(deck[(project + deck.length - 1) % deck.length].id)}>Previous</button><span>{project + 1} of {deck.length}</span><button onClick={() => show(deck[(project + 1) % deck.length].id)}>Next</button></div>}
        </aside>
      )}

      {ready && opened && !credits && !detail && !telling && !travel && <button className={s.read} onClick={() => setTold(true)}>Read about this place</button>}
      {ready && opened && !credits && !detail && (film ? <button className={s.skip} data-film onClick={() => setFilm(false)}>Stop here</button> : <button className={s.skip} onClick={() => roll(true)}>{chapter === 6 && night ? "Roll the credits" : "Skip to credits"}</button>)}
      {credits && <Credits reduced={reduced} onClose={() => roll(false)} onReplay={() => roll(false, () => { town.current?.setTime("evening"); town.current?.replay(); setChapter(0); setTold(true); setOpened(reduced) })} onContact={() => roll(false, () => { town.current?.jump(town.current.stops[6]); setChapter(6); show("contact") })} />}

      <div className={s.loader} data-done={ready || undefined} role="status" aria-label={ready ? undefined : `Loading, ${Math.round(progress * 100)} percent`}>
        <div style={{ ["--p" as string]: progress }}><Lamp lit /><p className={s.loadName}>Sameer Baiju</p><p>{LINES[Math.min(3, Math.floor(progress * 4))]}</p><i /></div>
      </div>
    </main>
  )
}
