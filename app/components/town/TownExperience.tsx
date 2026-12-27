"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { CARDS, CHAPTERS, CONTACT, PROJECTS, RESUME } from "./content"
import Credits from "./Credits"
import type { Town } from "./engine"
import s from "./town.module.css"

type Phase = "loading" | "ready" | "failed"
const SPOTS: [string, number, string][] = [["drive", 1, "The chaitya"], ["spout", 1, "The water spout"], ["peacock", 1, "The peacock window"], ["lakhey", 1, "The Lakhey mask"], ["tulsi", 1, "The tulsi plant"], ["dog", 1, "The dog"], ...PROJECTS.map((p) => [p.id, 2, p.title] as [string, number, string]), ["work", 3, "Work"], ["study", 3, "Study"], ["lamp", 4, "The oil lamp"], ["contact", 4, "Come and talk"]]
const LINES = ["Opening the shutters", "Sweeping the square", "Stringing the marigolds", "Filling the lamps"]

const Lamp = ({ lit }: { lit: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={lit ? s.lit : undefined}><path className={s.flame} d="M16 3c3.4 4.2 4.6 6.6 4.6 9a4.6 4.6 0 0 1-9.2 0c0-2.4 1.2-4.8 4.6-9z" /><path d="M4 18h24c-.6 4.6-4 7.2-8.4 7.8L21 29H11l1.4-3.2C8 25.2 4.600 22.600 4 18z" fill="currentColor" /></svg>
)
const Sound = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500v7h5l6.500 5.500V7L10 12.500z" fill="currentColor" />{on ? <path d="M21 11.500c2.400 2.400 2.400 6.600 0 9M24.500 8c4.400 4.400 4.400 11.600 0 16" /> : <path d="M22 12.500l7 7M29 12.500l-7 7" />}</svg>
)

export default function TownExperience({ children, displayFont }: { children: ReactNode; displayFont: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), town = useRef<Town | null>(null), card = useRef<HTMLElement>(null), opener = useRef<HTMLElement | null>(null)
  const [phase, setPhase] = useState<Phase>("loading"), [progress, setProgress] = useState(0), [chapter, setChapter] = useState(0), [night, setNight] = useState(false), [sound, setSound] = useState(false), [reduced, setReduced] = useState(false), [menu, setMenu] = useState(false), [open, setOpen] = useState<string | null>(null), [credits, setCredits] = useState(false)
  const nightRef = useRef(false), openRef = useRef<string | null>(null); nightRef.current = night; openRef.current = open

  const close = useCallback(() => { setOpen(null); town.current?.focus(null); opener.current?.focus({ preventScroll: true }); opener.current = null }, [])
  const show = useCallback((id: string) => {
    if (!id) return close()
    if (id === "lamp") return town.current?.setNight(!nightRef.current)
    if (!CARDS[id]) return
    if (!openRef.current) opener.current = document.activeElement as HTMLElement
    const small = innerWidth < 760; town.current?.focus(id, small ? 0 : Math.min(230, innerWidth * 0.17), small ? innerHeight * 0.25 : 0); setMenu(false); setOpen(id)
  }, [close])
  const go = useCallback((i: number) => { setOpen(null); setMenu(false); opener.current = null; town.current?.goTo(i) }, [])

  useEffect(() => {
    let gone = false; const still = matchMedia("(prefers-reduced-motion: reduce)").matches; setReduced(still)
    import("./engine").then(({ createTown }) => gone ? null : createTown(canvas.current!, { font: `${displayFont}, Georgia, serif`, reduced: still, coarse: matchMedia("(pointer: coarse)").matches, onProgress: (p) => !gone && setProgress(p), onChapter: setChapter, onPick: (id) => show(id), onNight: setNight }))
      .then((t) => { if (!t) return; if (gone) return t.dispose(); town.current = t; document.querySelectorAll<HTMLElement>("[data-spot]").forEach((el) => t.marker(el.dataset.spot!, el)); setPhase("ready"); if (process.env.NODE_ENV !== "production" || location.hash === "#debug") Object.assign(window, { T: t }) })
      .catch((e) => { console.error(e); if (!gone) setPhase("failed") })
    return () => { gone = true; town.current?.dispose(); town.current = null }
  }, [displayFont, show])

  useEffect(() => {
    if (phase !== "ready" || credits) return
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const on = openRef.current, step = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) ? -1 : 0
      if (e.key === "Escape") { if (menu) setMenu(false); else if (on) close(); return }
      if (!step) return; if (on) { const i = PROJECTS.findIndex((p) => p.id === on); if (i >= 0 && /Left|Right/.test(e.key)) { e.preventDefault(); show(PROJECTS[(i + step + 12) % 12].id) } return }
      e.preventDefault(); go(Math.max(0, Math.min(CHAPTERS.length - 1, chapter + step)))
    }
    addEventListener("keydown", key); return () => removeEventListener("keydown", key)
  }, [phase, credits, chapter, menu, close, go, show])
  useEffect(() => { if (open) card.current?.focus({ preventScroll: true }) }, [open])

  const roll = (on: boolean, then?: () => void) => { setOpen(null); setMenu(false); town.current?.credits(on); setTimeout(() => { setCredits(on); then?.() }, 480) }
  const c = CHAPTERS[chapter], detail = open ? CARDS[open] : null, project = open ? PROJECTS.findIndex((p) => p.id === open) : -1, ready = phase === "ready"
  const lampLabel = night ? "Bring back the morning" : "Light the lamps"

  if (phase === "failed") return <main className={s.fallback}><p>The 3D town needs WebGL, which this browser couldn’t start. Here is everything in it, as a page.</p>{children}</main>
  return (
    <main className={s.town} data-night={night || undefined} data-still={reduced || undefined}>
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <div className={s.text}>{children}</div>

      {!credits && (
        <header className={s.nav} inert={!ready}>
          <button className={s.brand} onClick={() => go(0)}>Sameer Baiju</button>
          <nav id="chapters" aria-label="Chapters" className={menu ? s.menuOpen : undefined}>
            <ul>{CHAPTERS.map((k, i) => <li key={k.id}><button aria-current={i === chapter ? "step" : undefined} onClick={() => go(i)}>{k.nav}</button></li>)}
              <li className={s.extra}><button aria-pressed={reduced} onClick={() => { setReduced(!reduced); town.current?.setReduced(!reduced) }}>{reduced ? "Motion is reduced" : "Reduce motion"}</button></li>
              <li className={s.extra}><a href="/classic">Earlier version</a></li></ul>
          </nav>
          <div className={s.tools}>
            <button aria-pressed={sound} aria-label={sound ? "Turn sound off" : "Turn sound on"} title={sound ? "Turn sound off" : "Turn sound on"} onClick={() => { town.current?.sound(!sound); setSound(!sound) }}><Sound on={sound} /></button>
            <button className={s.lampBtn} aria-pressed={night} aria-label={lampLabel} title={lampLabel} onClick={() => town.current?.setNight(!night)}><Lamp lit={night} /></button>
            <button className={s.burger} aria-expanded={menu} aria-controls="chapters" aria-label="Menu" onClick={() => setMenu(!menu)}><i /><i /><i /></button>
          </div>
        </header>
      )}

      {/* brass marks on things that can be touched; the engine moves them */}
      <div className={s.marks} hidden={credits}>{SPOTS.map(([id, ch, label]) => <button key={id} data-spot={id} data-flip={ch === 2 || undefined} style={{ visibility: "hidden" }} onClick={() => show(id)} aria-label={id === "lamp" ? lampLabel : label}><b /><span>{id === "lamp" ? lampLabel : label}</span></button>)}</div>

      {ready && !credits && !detail && (
        <section className={s.story} key={c.id} aria-live="polite">
          <p className={s.nepali} lang="ne">{c.nepali}</p>
          {chapter === 0 ? <h1>{c.title}</h1> : <h2>{c.title}</h2>}
          <p>{c.text}</p>
          <div className={s.actions}>
            {chapter === 0 && <><button className={s.brass} onClick={() => go(1)}>Walk in</button><a className={s.ghost} href={RESUME.href} download>Résumé</a></>}
            {chapter === 4 && <><a className={s.brass} href={`mailto:${CONTACT.email}`}>Email me</a><button className={s.ghost} onClick={() => show("contact")}>Other ways</button></>}
            {chapter === 2 && <button className={s.ghost} onClick={() => show(PROJECTS[0].id)}>Take down a board</button>}
            {chapter > 0 && chapter < 4 && <button className={s.brass} onClick={() => go(chapter + 1)}>{["", "On to the workshop", "To the temple steps", "Down to the lantern"][chapter]}</button>}
          </div>
          {c.hint && <p className={s.hint}>{c.hint}</p>}
        </section>
      )}

      {detail && (
        <aside className={s.card} ref={card} tabIndex={-1} role="dialog" aria-label={detail.title} data-scroll key={detail.id}>
          <button className={s.close} onClick={close} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          <p className={s.kicker}>{detail.kicker}</p>
          <h2>{detail.title}</h2>
          <p>{detail.text}</p>
          {detail.id === "contact" && <address><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><a href={CONTACT.tel}>{CONTACT.phone}</a><span>{CONTACT.place}</span></address>}
          {detail.list && <dl>{detail.list.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
          {detail.tags && <ul className={s.tags}>{detail.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
          {detail.id === "lakhey" && <div className={s.badge}><iframe src="https://tryhackme.com/api/v2/badges/public-profile?userPublicId=1257602" title="Sameer’s TryHackMe badge" loading="lazy" scrolling="no" /></div>}
          {detail.note && <p className={s.note}>{detail.note}</p>}
          {detail.links && <div className={s.links}>{detail.links.map((l, i) => <a key={l.href} className={i ? s.link : s.brass} href={l.href} download={l.download} {...(/^http/.test(l.href) ? { target: "_blank", rel: "noreferrer" } : {})}>{l.label}</a>)}</div>}
          {project >= 0 && <div className={s.pager}><button onClick={() => show(PROJECTS[(project + 11) % 12].id)}>Previous</button><span>{project + 1} of 12</span><button onClick={() => show(PROJECTS[(project + 1) % 12].id)}>Next</button></div>}
        </aside>
      )}

      {ready && !credits && <button className={s.skip} onClick={() => roll(true)}>Skip to credits</button>}
      {credits && <Credits reduced={reduced} onClose={() => roll(false)} onReplay={() => roll(false, () => { town.current?.setNight(false); town.current?.jump(0); setChapter(0) })} onContact={() => roll(false, () => { town.current?.jump(town.current.stops[4]); setChapter(4); show("contact") })} />}

      <div className={s.loader} data-done={ready || undefined} role="status" aria-label={ready ? undefined : `Loading, ${Math.round(progress * 100)} percent`}>
        <div style={{ ["--p" as string]: progress }}><Lamp lit /><p className={s.loadName}>Sameer Baiju</p><p>{LINES[Math.min(3, Math.floor(progress * 4))]}</p><i /></div>
      </div>
    </main>
  )
}
