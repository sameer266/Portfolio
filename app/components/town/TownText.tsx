// The whole portfolio as plain text: for search engines, screen readers and browsers without WebGL.
import { CARDS, CHAPTERS, CONTACT, PROJECTS, RESUME, SKILLS, type Card, type Link } from "./content"

const Links = ({ links }: { links?: Link[] }) => (links ? <ul>{links.map((l) => <li key={l.href + l.label}><a href={l.href} download={l.download}>{l.label}</a></li>)}</ul> : null)
const Entry = ({ c }: { c: Card }) => (
  <article>
    <h3>{c.title}</h3>
    <p>{c.kicker}</p>
    <p>{c.text}</p>
    {c.list && <dl>{c.list.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
    {c.tags && <p>{c.tags.join(", ")}</p>}
    {c.note && <p>{c.note}</p>}
    <Links links={c.links} />
  </article>
)

export default function TownText() {
  const [arrival, , chaitya, courtyard, workshop, temple, lantern] = CHAPTERS
  return (
    <>
      <header><h1>{arrival.title}</h1><p>{arrival.text}</p></header>
      <section><h2>{chaitya.title}: what drives me</h2><p>{chaitya.text}</p><Entry c={CARDS.drive} /></section>
      <section><h2>{courtyard.title}: about me</h2><p>{courtyard.text}</p>{["peacock", "lakhey", "tulsi"].map((id) => <Entry key={id} c={CARDS[id]} />)}<h3>Skills</h3><dl>{SKILLS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>
      <section><h2>{workshop.title}: projects</h2><p>{workshop.text}</p>{PROJECTS.map((p) => <Entry key={p.id} c={p} />)}</section>
      <section><h2>{temple.title}: experience and education</h2><p>{temple.text}</p><Entry c={CARDS.work} /><Entry c={CARDS.study} /></section>
      <section><h2>{lantern.title}: contact</h2><p>{lantern.text}</p><address><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>, <a href={CONTACT.tel}>{CONTACT.phone}</a>, {CONTACT.place}</address><Links links={[...CONTACT.links, RESUME]} /></section>
      <p><a href="/classic">See the earlier version of this portfolio</a></p>
    </>
  )
}
