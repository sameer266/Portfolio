"use client"
// What lies over the picture while the visitor plays: who is calling, what they say, how far the story has come, the map, the thumb stick.
import { useCallback, useEffect, useRef, useState, type PointerEvent as Touch } from "react"
import Caption, { type Choice } from "./Caption"
import { CARDS, FOLK, GAME, GUIDE_SAYS, JOURNEY, SKILLS, TASKS, type Folk, type Step } from "./content"
import type { Town } from "./engine"
import s from "./town.module.css"

type Errand = keyof typeof TASKS
const who = (id: string | null) => FOLK.find((f) => f.id === id) ?? null, TELLERS = FOLK.filter((f) => f.skill !== undefined)
const SEATS = Array.from({ length: 5 }, (_, r) => ["A", "B", "C", "D"].map((c) => `${r + 1}${c}`)).flat(), GONE = ["1A", "1B", "2C", "3D", "4A", "5B"], OFFER = ["1C", "3A", "4C"]

export default function PlayScreen({ town, coarse, card, done, onDone, onCard }: { town: Town; coarse: boolean; /** a card is open */ card: boolean; /** the parts of the story that have been told */ done: Step[]; onDone: (s: Step) => void; onCard: (id: string, place: boolean) => void }) {
  const [near, setNear] = useState<{ id: string; came: boolean } | null>(null), [spot, setSpot] = useState<string | null>(null), [top, setTop] = useState(false), [talk, setTalk] = useState<{ who: Folk; at: string } | null>(null), [met, setMet] = useState<string[]>(() => [...town.play.met]), [errand, setErrand] = useState<{ id: Errand; got: number } | null>(null), [remark, setRemark] = useState(""), [help, setHelp] = useState(true), [taken, setTaken] = useState<string[]>(GONE)
  const bubble = useRef<HTMLDivElement>(null), map = useRef<HTMLCanvasElement>(null), knob = useRef<HTMLElement>(null), now = useRef({ near, spot, top, talk, card, errand }); now.current = { near, spot, top, talk, card, errand }

  const reach = useCallback((f: Folk, at: string) => { setTalk({ who: f, at }); if (f.talk[at].tells) onDone(f.talk[at].tells!); town.play.paper(f.talk[at].paper ? f.skill! : null) }, [town, onDone])
  const begin = useCallback((id: string) => { const f = who(id), e = now.current.errand; if (!f || !town.play.talk(id)) return; setHelp(false); setRemark(""); const back = e && e.got === 3 && TASKS[e.id].who === id; if (back) { setErrand(null); town.play.hunt(null) } reach(f, back ? "done" : "start") }, [town, reach])
  const bye = useCallback(() => { const t = now.current.talk; if (t) { town.play.hear(t.who.id); setMet([...town.play.met]) } town.play.paper(null); town.play.bye(); setTalk(null) }, [town])
  const answer = useCallback((to: string) => {
    const t = now.current.talk; if (!t) return; if (to === "bye") return bye(); const [kind, id] = to.split(":")
    if (kind === "lead") { bye(); town.play.lead(); return } if (kind === "card" || kind === "board") { bye(); onCard(id, kind === "board"); return }
    if (kind === "task") { bye(); town.play.hunt(id as Errand); setErrand({ id: id as Errand, got: 0 }); return }
    if (t.who.talk[to].seats) setTaken(GONE); reach(t.who, to)
  }, [town, bye, onCard, reach])
  const act = useCallback(() => { const n = now.current; if (n.card || n.talk) return; if (n.near) begin(n.near.id); else if (n.top) { town.play.gaze(); onCard("view", false) } else if (n.spot) onCard(n.spot, true) }, [town, begin, onCard])

  useEffect(() => { town.play.listen({ onNear: (id, came) => setNear(id ? { id, came } : null), onSpot: setSpot, onTop: setTop, onLeave: bye, onAct: act, onRemark: (i) => setRemark(GUIDE_SAYS[i]), onBundle: (n) => setErrand((e) => e && { ...e, got: n }) }); return () => town.play.listen({}) }, [town, bye, act])
  useEffect(() => { town.play.map(map.current); return () => town.play.map(null) }, [town])
  useEffect(() => { town.bubble(bubble.current, remark ? "guide" : near?.id ?? ""); return () => town.bubble(null) }, [town, near, remark])
  useEffect(() => { town.setCard(card || !!talk) }, [town, card, talk])
  useEffect(() => { if (!remark) return; const t = setTimeout(() => setRemark(""), 7000); return () => clearTimeout(t) }, [remark])
  useEffect(() => { if (!help) return; const t = setTimeout(() => setHelp(false), 13000); return () => clearTimeout(t) }, [help])
  const heard = TELLERS.filter((f) => met.includes(f.id)).length; useEffect(() => { if (heard === TELLERS.length) onDone("skills") }, [heard, onDone])
  // the next thing to do; the map shows where
  const step = JOURNEY.steps.find((k) => !done.includes(k.id)), aim = errand ? (errand.got === 3 ? TASKS[errand.id].who : null) : step?.id ?? null; useEffect(() => { town.play.aim(aim); return () => town.play.aim(null) }, [town, aim])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { const n = now.current; if (n.card || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.code === "KeyE" && !n.talk) { e.preventDefault(); act() } else if (n.talk && (e.key === "Escape" || /^(Key[WASD]|Arrow)/.test(e.code))) bye() }
    addEventListener("keydown", key); return () => removeEventListener("keydown", key)
  }, [act, bye])

  // seats go while the visitor chooses, as they do on the real site; the plan hangs beside Laxmi
  const say = talk?.who.talk[talk.at], booking = !!say?.seats
  useEffect(() => { if (!booking) return; const a = setTimeout(() => setTaken((q) => [...q, OFFER[1]]), 2600), t = setInterval(() => setTaken((q) => { const free = SEATS.filter((x) => !q.includes(x) && !OFFER.includes(x)); return free.length < 4 ? q : [...q, free[Math.floor(Math.random() * free.length)]] }), 1300); return () => { clearTimeout(a); clearInterval(t) } }, [booking])
  useEffect(() => { if (booking) town.play.seats(SEATS, taken) }, [town, booking, taken])

  // the thumb stick: it starts wherever the thumb lands on the left
  const from = useRef<[number, number] | null>(null)
  const thumb = (e: Touch<HTMLDivElement>, end = false) => { if (end || !from.current) { if (end) { from.current = null; town.play.stick(0, 0); knob.current!.style.transform = "" } return } const R = 52, dx = e.clientX - from.current[0], dy = e.clientY - from.current[1], l = Math.hypot(dx, dy), k = l > R ? R / l : 1; town.play.stick((dx * k) / R, (-dy * k) / R); knob.current!.style.transform = `translate(${dx * k}px, ${dy * k}px)` }

  const caller = who(near?.id ?? null), quiet = !card && !talk, goal = errand ? (errand.got === 3 ? TASKS[errand.id].back : `${TASKS[errand.id].find}, ${errand.got} of 3`) : step ? step.goal + (step.id === "skills" && heard ? `, ${heard} of ${TELLERS.length}` : "") : JOURNEY.end
  const choices: Choice[] = !say ? [] : booking ? OFFER.map((x) => ({ label: taken.includes(x) ? `${x} ${GAME.gone}` : `${GAME.seat} ${x}`, gone: taken.includes(x), on: () => answer("yours") })) : say.ask.map(([label, to]) => ({ label, on: () => answer(to) }))
  return (
    <div className={s.play} data-coarse={coarse || undefined} data-quiet={quiet || undefined}>
      <div className={s.chart} hidden={!quiet}><canvas ref={map} width={300} height={300} role="img" aria-label={GAME.map} /></div>
      {quiet && <div className={s.quest}><ol aria-label={JOURNEY.label}>{JOURNEY.steps.map((k) => <li key={k.id} data-done={done.includes(k.id) || undefined} aria-current={k === step ? "step" : undefined}><span>{k.label}{done.includes(k.id) ? `, ${JOURNEY.told}` : ""}</span></li>)}</ol><p role="status">{goal}</p></div>}

      <div className={s.bubble} ref={bubble} style={{ visibility: "hidden" }} aria-live="polite">{!quiet ? null : remark ? <p>{remark}</p> : caller && <><p>{near!.came && !met.includes(caller.id) ? caller.hello : met.includes(caller.id) ? caller.again : `${caller.name}, ${caller.role.toLowerCase()}`}</p><button onClick={() => begin(caller.id)}>{!coarse && <kbd>E</kbd>}{GAME.talk}</button></>}</div>
      {quiet && !near && (top || spot) && <button className={s.prompt} onClick={act}>{!coarse && <kbd>E</kbd>}{top ? GAME.top : spot === "temple" ? GAME.around : `${GAME.look} ${CARDS[spot!]?.title ?? (spot === "lamp" ? "the oil lamp" : "this")}`}</button>}
      {quiet && help && <dl className={s.keys}>{(coarse ? GAME.touch : GAME.keys).map(([k, t]) => <div key={k}><dt>{k}</dt><dd>{t}</dd></div>)}</dl>}

      {talk && say && <Caption key={talk.who.id + talk.at} name={talk.who.name} role={talk.who.role} keys={!coarse} onClose={bye} choices={choices} pages={[<><p>{say.say}</p>{say.paper && <p className={`${s.small} ${s.onPaper}`}>{SKILLS[talk.who.skill!][1]}</p>}</>]} />}

      {coarse && quiet && <><div className={s.stick} onPointerDown={(e) => { from.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); setHelp(false) }} onPointerMove={(e) => thumb(e)} onPointerUp={(e) => thumb(e, true)} onPointerCancel={(e) => thumb(e, true)}><i ref={knob} /></div><button className={s.jump} onClick={() => town.play.jump()}>{GAME.jump}</button></>}
    </div>
  )
}
