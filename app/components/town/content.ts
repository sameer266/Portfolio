// Every word shown in the town. Facts come from the existing portfolio.
export type Link = { label: string; href: string; download?: boolean }
export type Card = { id: string; kicker: string; title: string; text: string; list?: [string, string][]; tags?: string[]; links?: Link[]; note?: string }
export type Chapter = { id: string; nav: string; title: string; nepali: string; text: string; hint?: string }

export const CHAPTERS: Chapter[] = [
  { id: "arrival", nav: "Arrival", title: "Sameer Baiju", nepali: "नमस्ते", text: "I’m a software developer in the Kathmandu Valley. This is an autumn morning in a town like the ones around me. Walk in, and I’ll show you what I build.", hint: "Scroll, swipe or use the arrow keys to walk" },
  { id: "courtyard", nav: "Courtyard", title: "The Courtyard", nepali: "चोक", text: "In a Newar house, the street gets the front door and friends get the courtyard. So here is the part a résumé leaves out: how I think, and what I care about.", hint: "Touch the brass marks to look closer" },
  { id: "workshop", nav: "Workshop", title: "The Workshop", nepali: "कारखाना", text: "Twelve things I have built, each cut into its own board. Bus seats, ward records, a school, a scanner. Take one down and turn it over.", hint: "Choose a board" },
  { id: "temple", nav: "Temple Steps", title: "The Temple Steps", nepali: "देवल", text: "Nobody reaches the top in one stride. One step is my degree, one is the work I do every day, and I’m still climbing.", hint: "Read the two stones" },
  { id: "lantern", nav: "Lantern", title: "The Lantern", nepali: "बत्ती", text: "Someone always leaves a light on in the square. If you have something worth building, or a system you’re worried about, come and tell me.", hint: "Touch the lamp to turn day into night" },
]

const LIVE = "Visit the site", CODE = "See the code on GitHub"
export const PROJECTS: Card[] = [
  { id: "gosewa", kicker: "Bus ticketing, 2024", title: "GoSewa", text: "Bus tickets for Nepal, booked online. When one person picks a seat, everyone else sees it go, so the same seat is never sold twice.", tags: ["Django", "React", "WebSockets", "PostgreSQL", "Celery"], links: [{ label: LIVE, href: "https://gosewa.com.np/" }] },
  { id: "hellobajar", kicker: "Marketplace, 2024", title: "Hello Bajar", text: "One market with many shopkeepers. Each vendor runs their own products and stock, and the customer pays once.", tags: ["Django", "React", "PostgreSQL", "Redis", "Payment API"], links: [{ label: LIVE, href: "https://hellobajar.com/" }] },
  { id: "nepneed", kicker: "Services app, 2023", title: "NepNeed", text: "Rides, freelance help and shopping in one place. It checks who people are, then matches them while they wait.", tags: ["Django", "React", "WebSockets", "Geolocation", "KYC"], links: [{ label: LIVE, href: "https://ineed.alsamainternational.com/" }] },
  { id: "recycle", kicker: "Recycling, 2024", title: "Nepal Recycle Bank", text: "Book a pickup, hand over what you would have thrown away, and collect points for it.", tags: ["Django", "React", "Geolocation", "Rewards"], links: [{ label: LIVE, href: "https://nepalrecyclebank.com/" }] },
  { id: "cdn", kicker: "NGO website, 2024", title: "CDN Nepal", text: "A home on the web for an NGO that works in health, nutrition, education and social empowerment.", tags: ["React", "Django REST Framework", "Tailwind CSS"], links: [{ label: LIVE, href: "https://cdnepal.org.np" }] },
  { id: "rides", kicker: "Ride sharing, in progress", title: "GoSewa Rides", text: "Find the nearest driver, the best route and the next passenger while everyone is moving. This board is still on the bench.", tags: ["Django", "WebSockets", "Celery", "Redis", "Geolocation"], note: "Not public yet, so there is no link." },
  { id: "gaupalika", kicker: "Local government, 2024", title: "Gaupalika System", text: "The municipal ledger, rebuilt. Each ward enters its own households and health records, and planners see the totals as they change.", tags: ["Django", "PostgreSQL", "Chart.js", "Excel export"], links: [{ label: LIVE, href: "https://gaupalika.alsamainternational.com/" }] },
  { id: "legend", kicker: "Community site, 2023", title: "Legend Nepal", text: "Programs, news and events for a community group, with an easy way for volunteers to join.", tags: ["Django", "JavaScript", "PostgreSQL"], links: [{ label: LIVE, href: "https://legendnepal.alsamainternational.com" }] },
  { id: "school", kicker: "School system, 2023", title: "School Management", text: "Attendance, fees, staff and exam results in one system instead of a stack of registers.", tags: ["React", "Django REST Framework", "PostgreSQL"], links: [{ label: CODE, href: "https://github.com/sameer266/school-management" }] },
  { id: "scanner", kicker: "Security tool", title: "WordPress Security Scanner", text: "Looks at a WordPress site the way an attacker would, checks its plugins and settings, and writes down the weak spots.", tags: ["Python", "WordPress API", "Threat detection"], links: [{ label: CODE, href: "https://github.com/sameer266/advance-wordpress-security-scanner" }] },
  { id: "autopost", kicker: "Automation", title: "Facebook Auto Post", text: "Set the post, set the time, walk away. It publishes on schedule across several accounts.", tags: ["Python", "Facebook API", "Selenium"], links: [{ label: CODE, href: "https://github.com/sameer266/bots_news_post_fb" }] },
  { id: "bhaktapur", kicker: "City portal, 2023", title: "Bhaktapur City Portal", text: "News, festivals and food from Bhaktapur, posted by the wards themselves. Streets like these are where it began.", tags: ["Django", "Bootstrap", "SQLite"], links: [{ label: LIVE, href: "https://bhaktapur-sameer.vercel.app/" }] },
]

export const RESUME: Link = { label: "Download my résumé", href: "/SameerBaijuResume.pdf", download: true }
export const TRYHACKME: Link = { label: "My TryHackMe profile", href: "https://tryhackme.com/p/sameer266" }
export const CONTACT = {
  email: "sameerbaiju792@gmail.com", phone: "+977 9843019129", tel: "tel:+9779843019129", place: "Kathmandu, Nepal",
  links: [{ label: "GitHub", href: "https://github.com/sameer266" }, { label: "LinkedIn", href: "https://np.linkedin.com/in/sameer-baiju-7a3054240" }, { label: "TryHackMe", href: "https://tryhackme.com/p/sameer266" }, { label: "sameerbaiju.com.np", href: "https://sameerbaiju.com.np" }] as Link[],
}

export const SKILLS: [string, string][] = [
  ["Backend and APIs", "Python, Django, FastAPI, Flask, Django REST Framework, REST APIs, GraphQL, WebSockets, Celery"],
  ["Frontend and mobile", "React, Next.js, React Native, Flutter, TypeScript, Tailwind CSS, PWA"],
  ["Architecture and DevOps", "System design, microservices, Docker, PostgreSQL, Redis, Linux, Nginx, AWS"],
  ["AI and machine learning", "LLMs, Hugging Face, LangChain, Scikit-Learn, Pandas, NumPy, TensorFlow"],
  ["Security and networks", "Penetration testing, Nmap, Burp Suite, Metasploit, Wireshark, network architecture"],
]

export const CARDS: Record<string, Card> = Object.fromEntries([
  { id: "drive", kicker: "The chaitya", title: "What drives me", text: "People walk round a chaitya to clear their heads. When I need to decide something, I come back to these three.", list: [["Code quality", "Code the next person can read without asking me."], ["Problem solving", "Find the real problem before writing the answer."], ["Security first", "Think about the break-in while drawing the door."]] },
  { id: "spout", kicker: "The water spout", title: "What I work with", text: "You see the water, not the channels behind the wall. Most of my work is the channels.", list: SKILLS.slice(0, 3) },
  { id: "peacock", kicker: "The peacock window", title: "AI and machine learning", text: "Up close it’s hundreds of small cuts. Step back and it’s a peacock. Models work a little like that, and I like putting them to use in real products.", tags: SKILLS[3][1].split(", ") },
  { id: "lakhey", kicker: "The Lakhey mask", title: "Security", text: "Lakhey is a demon, and he guards the town. I like the logic: to protect a system, learn to think like whoever would attack it.", tags: SKILLS[4][1].split(", ").map((s) => s[0].toUpperCase() + s.slice(1)), links: [TRYHACKME] },
  { id: "tulsi", kicker: "The tulsi plant", title: "How I work", text: "It gets a little water every morning, whether or not anyone is watching. Good systems need the same.", tags: ["Clean code", "Design patterns", "TDD", "Agile", "API design", "Performance optimization"] },
  { id: "dog", kicker: "The dog", title: "Asleep on duty", text: "He belongs to the whole square. Please don’t wake him before lunch." },
  { id: "work", kicker: "Stone one, 2023 to now", title: "Software Developer, Kitwosd", text: "I work at Kitwosd, an IT service company. I build web applications there, from the database up to the screen people touch.", tags: ["Python", "Django", "React", "PostgreSQL", "System design"], links: [RESUME] },
  { id: "study", kicker: "Stone two, 2022 to 2026", title: "BCA, Tribhuvan University", text: "Bachelor in Computer Application. I studied and worked at the same time, so what I learned in class was often in use the same week.", links: [RESUME] },
  { id: "contact", kicker: "The lantern", title: "Come and talk", text: "Email is the surest way to reach me. Tell me what you’re building, or what keeps breaking.", links: [{ label: "Email me", href: "mailto:sameerbaiju792@gmail.com" }, { label: "Call me", href: "tel:+9779843019129" }, ...CONTACT.links, RESUME] },
  ...PROJECTS,
].map((c) => [c.id, c as Card]))

export const CREDITS: { title: string; lines: [string, string?][] }[] = [
  { title: "Made by", lines: [["Sameer Baiju", "Software developer, Kathmandu"]] },
  { title: "The boards in the workshop", lines: PROJECTS.map((p) => [p.title, p.kicker] as [string, string]) },
  { title: "The tools on the bench", lines: SKILLS.map(([a, b]) => [a, b] as [string, string]) },
  { title: "The steps so far", lines: [["Kitwosd", "Software Developer, 2023 to now"], ["Tribhuvan University", "BCA, 2022 to 2026"]] },
]
/** licences ask for these to be shown */
export const ATTRIBUTION: { what: string; who: string; licence: string; href: string }[] = [
  { what: "Dallu Chiva3D (the chaitya)", who: "mybiznepal.com", licence: "CC BY", href: "https://sketchfab.com/3d-models/375b68ac192d4ef68e473bb244ee93e3" },
  { what: "Nepali Door", who: "Angelina", licence: "CC BY", href: "https://sketchfab.com/3d-models/fd4f937f1ad545519685fb9e59ddf5ea" },
  { what: "Sleeping dog 01", who: "thuberchs", licence: "CC BY", href: "https://sketchfab.com/3d-models/91e169740c91489bbd9cec755c4fdcca" },
  { what: "Pigeon 3", who: "tomkranis", licence: "CC BY", href: "https://sketchfab.com/3d-models/4383b3f88d9646c7b2f336266eaad947" },
  { what: "karuwa", who: "sshrestha3", licence: "CC BY", href: "https://sketchfab.com/3d-models/34633db6f86b43f4b76820c0018538d8" },
  { what: "Incense", who: "edouard.angebault", licence: "CC BY", href: "https://sketchfab.com/3d-models/b45673fde9b74522963ca5a4148126b6" },
  { what: "Clay Pot", who: "lord_hypersonic", licence: "CC BY", href: "https://sketchfab.com/3d-models/a8a4b6f1c851491ba79c84706ed745fa" },
  { what: "Beauty at a Distance (the peaks, sky removed)", who: "MITESHSTHA", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:Beauty_at_a_Distance.jpg" },
  { what: "Brick, tile, stone, wood, sky, tree and other props", who: "Poly Haven", licence: "CC0", href: "https://polyhaven.com" },
]
