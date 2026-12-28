"use client"

import { useEffect, useRef } from "react"
import { ATTRIBUTION, CREDITS } from "./content"
import s from "./town.module.css"

type Props = { reduced: boolean; onReplay: () => void; onContact: () => void; onClose: () => void }

/** Credits that roll by themselves; scrolling, touching or tabbing takes over. */
export default function Credits({ reduced, onReplay, onContact, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null), end = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const el = box.current!; el.focus({ preventScroll: true }); if (reduced) return
    let raf = 0, last = performance.now(), hold = last + 2600, y = 0
    const pause = () => { hold = performance.now() + 2500 }
    const roll = (now: number) => { const dt = Math.min(now - last, 60); last = now; if (Math.abs(el.scrollTop - y) > 3) pause(); if (now > hold) { y += dt * 0.052; el.scrollTop = y } else y = el.scrollTop; raf = requestAnimationFrame(roll) }
    raf = requestAnimationFrame(roll); const ev = ["wheel", "touchstart", "touchmove", "keydown", "pointerdown", "focusin"]; ev.forEach((e) => el.addEventListener(e, pause, { passive: true }))
    return () => { cancelAnimationFrame(raf); ev.forEach((e) => el.removeEventListener(e, pause)) }
  }, [reduced])

  return (
    <div className={s.credits} role="dialog" aria-modal="true" aria-label="Credits" onKeyDown={(e) => { if (e.key === "Escape") onClose(); e.stopPropagation() }}>
      <div className={s.creditsBar}><button className={s.plain} onClick={onClose}>Back to the town</button></div>
      <div className={s.roll} ref={box} tabIndex={0} data-scroll>
        <div className={s.rollPad} />
        <p className={s.rollTitle}>An Evening in the Valley</p>
        <p className={s.rollSub}>and the people, tools and work behind it</p>
        {CREDITS.map((g) => (
          <section key={g.title}><h2>{g.title}</h2><dl>{g.lines.map(([a, b]) => <div key={a}><dt>{a}</dt>{b && <dd>{b}</dd>}</div>)}</dl></section>
        ))}
        <section><h2>The town was made with</h2><dl><div><dt>Next.js, React and three.js</dt><dd>The buildings, lions, struts and masks were modelled in code for this site</dd></div></dl></section>
        <section className={s.thanks}><h2>With thanks to those who share their work</h2><ul>{ATTRIBUTION.map((a) => <li key={a.href}><a href={a.href} target="_blank" rel="noreferrer">{a.what}</a> by {a.who}, {a.licence}</li>)}</ul></section>
        <section className={s.finale}>
          <h2 ref={end}>The lamp stays on.</h2>
          <p>Thank you for walking this far.</p>
          <div className={s.actions}><button className={s.brass} onClick={onContact}>Contact me</button><button className={s.ghost} onClick={onReplay}>Walk again</button></div>
        </section>
      </div>
    </div>
  )
}
