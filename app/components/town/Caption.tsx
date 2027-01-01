"use client"
// Everything the town tells comes as subtitles at the foot of the picture: what people say, what a thing stands for, a project.
// No panel: the town stays in view behind the words.
import { useEffect, useRef, useState, type ReactNode } from "react"
import { CONTACT, GAME, type Card } from "./content"
import s from "./town.module.css"

export type Choice = { label: string; on?: () => void; href?: string; download?: boolean; /** can no longer be chosen */ gone?: boolean }
const Cross = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>

export default function Caption({ name, role, pages, choices, onClose, picture, aside, dialog, keys }: { name: string; role?: string; pages: ReactNode[]; choices: Choice[]; onClose: () => void; picture?: ReactNode; /** small controls on the right */ aside?: ReactNode; dialog?: boolean; /** show the numbers to press */ keys?: boolean }) {
  const [page, setPage] = useState(0), box = useRef<HTMLElement>(null), more = page < pages.length - 1
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.code === "KeyE" && more) { e.preventDefault(); e.stopImmediatePropagation(); setPage((p) => p + 1) } else if (/^[1-9]$/.test(e.key)) box.current?.querySelectorAll<HTMLElement>("[data-choice]")[+e.key - 1]?.click() }
    addEventListener("keydown", key, true); return () => removeEventListener("keydown", key, true)
  }, [more])
  return (
    <section className={s.say} ref={box} tabIndex={-1} role={dialog ? "dialog" : undefined} aria-label={role ? `${name}, ${role}` : name} data-scroll>
      <div className={s.lines} data-picture={picture ? true : undefined}>
        {picture}
        <div>
          <h2>{name}{role && <span>{role}</span>}</h2>
          <div className={s.words} aria-live="polite" key={page}>{pages[page]}</div>
          <ul className={s.choices}>
            {more && <li><button onClick={() => setPage(page + 1)}>{keys && <kbd>E</kbd>}{GAME.more}</button></li>}
            {choices.map((c, i) => <li key={c.label}>{c.href ? <a data-choice href={c.href} download={c.download} {...(/^http/.test(c.href) ? { target: "_blank", rel: "noreferrer" } : {})}>{keys && i < 9 && <kbd>{i + 1}</kbd>}{c.label}</a> : <button data-choice disabled={c.gone} onClick={c.on}>{keys && i < 9 && <kbd>{i + 1}</kbd>}{c.label}</button>}</li>)}
          </ul>
        </div>
        <div className={s.side}><button className={s.close} onClick={onClose} aria-label="Close"><Cross /></button>{aside}</div>
      </div>
    </section>
  )
}

/** a card cut into short pages, so that no more than a few lines stand on the picture at a time */
export function pagesOf(c: Card): ReactNode[] {
  const tags = c.tags && <p className={s.small}>{c.tags.join(", ")}</p>, rows = c.list ?? [], out: ReactNode[] = []
  const whole = rows.length > 0 && rows.length <= 5 && rows.every(([, b]) => b.length < 34)
  out.push(<><p>{c.text}</p>{c.id === "contact" || c.id === "view" ? <address className={s.small}><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>, <a href={CONTACT.tel}>{CONTACT.phone}</a>, {CONTACT.place}</address> : null}{!rows.length && tags}{c.note && <p className={s.small}>{c.note}</p>}</>)
  const step = whole ? rows.length : 3; for (let i = 0; i < rows.length; i += step) out.push(<><dl>{rows.slice(i, i + step).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>{i + step >= rows.length && tags}</>)
  return out
}
