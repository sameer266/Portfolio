// Every word shown in the town. Facts come from the existing portfolio.
export type Link = { label: string; href: string; download?: boolean }
export type Card = { id: string; kicker: string; title: string; text: string; list?: [string, string][]; tags?: string[]; links?: Link[]; note?: string; /** picture of the site's first page */ shot?: string; /** can be turned to see every side */ turn?: boolean }
export type Chapter = { id: string; nav: string; title: string; nepali: string; text: string; /** told once the lamps are lit */ night?: string; /** told in the middle of the day */ day?: string; hint?: string }

export const CHAPTERS: Chapter[] = [
  { id: "arrival", nav: "Arrival", title: "Sameer Baiju", nepali: "नमस्ते", text: "I’m a software developer in the Kathmandu Valley. The sun is going down, and the lamp in the square isn’t lit yet. Walk there with me. I’ll show you what I build on the way.", day: "I’m a software developer in the Kathmandu Valley. It’s a clear day, the square is busy and the mountains are out. Walk in with me. I’ll show you what I build on the way.", night: "I’m a software developer in the Kathmandu Valley. The lamps are lit and the square is quiet, which is a good time for a walk. Come in, and I’ll show you what I build.", hint: "Scroll to walk. Drag to look around, or up at the sky." },
  { id: "gate", nav: "Golden Gate", title: "The Golden Gate", nepali: "लुं ध्वाखा", text: "We go in by the good door. Bhaktapur’s king gave it to his palace in 1753, and people have judged the palace by it ever since. Websites get the same treatment, so this is where I keep mine: the sites, apps and shops people walk into.", hint: "Touch the gate, then drag to turn it" },
  { id: "chaitya", nav: "Chaitya", title: "The Chaitya", nepali: "चैत्य", text: "Slow down here; everyone does. Four Buddhas face the four directions, and people walk round them clockwise to clear their heads. When I have to choose, I walk round the same three questions.", hint: "Touch the chaitya, then drag to walk round it" },
  { id: "courtyard", nav: "Courtyard", title: "The Courtyard", nepali: "चोक", text: "In a Newar house, the street gets the front door and friends get the courtyard. You’ve come this far, so here is the part a résumé leaves out: how I think, and what I care about.", hint: "Touch the marks to look closer" },
  { id: "workshop", nav: "Workshop", title: "The Workshop", nepali: "कारखाना", text: "The potters are packing up, but the boards stay out. Twelve things I have built: bus seats, ward records, a school, a scanner. Take one down and have a look.", day: "The potters are at work, and the boards are out. Twelve things I have built: bus seats, ward records, a school, a scanner. Take one down and have a look.", hint: "Choose a board" },
  { id: "temple", nav: "Temple Steps", title: "The Temple Steps", nepali: "देवल", text: "Nobody reaches the top in one stride. Each terrace holds one part of what I know, with its own pair of guardians. The two stones below are my job and my degree. Climb up; the light won’t last.", day: "Nobody reaches the top in one stride. Each terrace holds one part of what I know, with its own pair of guardians. The two stones below are my job and my degree. Climb up; you can see a long way today.", hint: "Touch a guardian, then drag to turn it" },
  { id: "lantern", nav: "Lantern", title: "The Lantern", nepali: "बत्ती", text: "Here it is, and the light is going. Somebody lights this lamp every evening so that whoever comes next can find the way. Tonight it can be you.", day: "Here it is, still waiting for the evening. Somebody lights this lamp every day so that whoever comes next can find the way. Light it early, if you like.", night: "Now the whole square can see. That’s the part of building things I like best. If you have something worth building, or a system you’re worried about, come and tell me.", hint: "Touch the lamp to light it" },
]

const LIVE = "Visit the site", CODE = "See the code on GitHub"
export const PROJECTS: Card[] = [
  { id: "gosewa", kicker: "Bus ticketing, 2024", title: "GoSewa", text: "Bus tickets for Nepal, booked online. When one person picks a seat, everyone else sees it go, so the same seat is never sold twice.", tags: ["Django", "React", "WebSockets", "PostgreSQL", "Celery"], links: [{ label: LIVE, href: "https://gosewa.com.np/" }] },
  { id: "hellobajar", kicker: "Marketplace, 2024", title: "Hello Bajar", text: "One market with many shopkeepers. Each vendor runs their own products and stock, and the customer pays once.", tags: ["Django", "React", "PostgreSQL", "Redis", "Payment API"], links: [{ label: LIVE, href: "https://hellobajar.com/" }] },
  { id: "nepneed", shot: "/town/w/nepneed.webp", kicker: "Services app, 2023", title: "NepNeed", text: "Rides, freelance help and shopping in one place. It checks who people are, then matches them while they wait.", tags: ["Django", "React", "WebSockets", "Geolocation", "KYC"], links: [{ label: LIVE, href: "https://ineed.alsamainternational.com/" }] },
  { id: "recycle", kicker: "Recycling, 2024", title: "Nepal Recycle Bank", text: "Book a pickup, hand over what you would have thrown away, and collect points for it.", tags: ["Django", "React", "Geolocation", "Rewards"], links: [{ label: LIVE, href: "https://nepalrecyclebank.com/" }] },
  { id: "cdn", shot: "/town/w/cdn.webp", kicker: "NGO website, 2024", title: "CDN Nepal", text: "A home on the web for an NGO that works in health, nutrition, education and social empowerment.", tags: ["React", "Django REST Framework", "Tailwind CSS"], links: [{ label: LIVE, href: "https://cdnepal.org.np" }] },
  { id: "rides", kicker: "Ride sharing, in progress", title: "GoSewa Rides", text: "Find the nearest driver, the best route and the next passenger while everyone is moving. This board is still on the bench.", tags: ["Django", "WebSockets", "Celery", "Redis", "Geolocation"], note: "Not public yet, so there is no link." },
  { id: "gaupalika", kicker: "Local government, 2024", title: "Gaupalika System", text: "The municipal ledger, rebuilt. Each ward enters its own households and health records, and planners see the totals as they change.", tags: ["Django", "PostgreSQL", "Chart.js", "Excel export"], links: [{ label: LIVE, href: "https://gaupalika.alsamainternational.com/" }] },
  { id: "legend", shot: "/town/w/legend.webp", kicker: "Community site, 2023", title: "Legend Nepal", text: "Programs, news and events for a community group, with an easy way for volunteers to join.", tags: ["Django", "JavaScript", "PostgreSQL"], links: [{ label: LIVE, href: "https://legendnepal.alsamainternational.com" }] },
  { id: "school", kicker: "School system, 2023", title: "School Management", text: "Attendance, fees, staff and exam results in one system instead of a stack of registers.", tags: ["React", "Django REST Framework", "PostgreSQL"], links: [{ label: CODE, href: "https://github.com/sameer266/school-management" }] },
  { id: "scanner", kicker: "Security tool", title: "WordPress Security Scanner", text: "Looks at a WordPress site the way an attacker would, checks its plugins and settings, and writes down the weak spots.", tags: ["Python", "WordPress API", "Threat detection"], links: [{ label: CODE, href: "https://github.com/sameer266/advance-wordpress-security-scanner" }] },
  { id: "autopost", kicker: "Automation", title: "Facebook Auto Post", text: "Set the post, set the time, walk away. It publishes on schedule across several accounts.", tags: ["Python", "Facebook API", "Selenium"], links: [{ label: CODE, href: "https://github.com/sameer266/bots_news_post_fb" }] },
  { id: "bhaktapur", shot: "/town/w/bhaktapur.webp", kicker: "City portal, 2023", title: "Bhaktapur City Portal", text: "News, festivals and food from Bhaktapur, posted by the wards themselves. Streets like these are where it began.", tags: ["Django", "Bootstrap", "SQLite"], links: [{ label: LIVE, href: "https://bhaktapur-sameer.vercel.app/" }] },
]

/** shown above the plain page when there is no 3D: none = the browser gives none, lost = it was taken away during the visit */
export const NO3D = {
  none: "Your browser has 3D switched off, so here is everything in the town as a page. If 3D usually works for you, close the browser completely and open it again.",
  lost: "The 3D town stopped, most likely because the computer ran low on memory. Here is everything in it as a page. You can also try again with lighter models.",
  again: "Try the 3D town again",
}

export const RESUME: Link = { label: "Download my résumé", href: "/SameerBaijuResume.pdf", download: true }
export const TRYHACKME: Link = { label: "My TryHackMe profile", href: "https://tryhackme.com/p/sameer266" }
export const CONTACT = {
  email: "sameerbaiju792@gmail.com", phone: "+977 9843019129", tel: "tel:+9779843019129", place: "Kathmandu, Nepal",
  links: [{ label: "GitHub", href: "https://github.com/sameer266" }, { label: "LinkedIn", href: "https://np.linkedin.com/in/sameer-baiju-7a3054240" }, { label: "TryHackMe", href: "https://tryhackme.com/p/sameer266" }, { label: "sameerbaiju.com.np", href: "https://sameerbaiju.com.np" }] as Link[],
}

export const SKILLS: [string, string][] = [
  ["Backend and APIs", "Python, Django, FastAPI, Flask, Django REST Framework, REST APIs, GraphQL, WebSockets, Celery"],
  ["Frontend, mobile and Shopify", "React, Next.js, React Native, Flutter, TypeScript, Tailwind CSS, PWA, Shopify"],
  ["Architecture and DevOps", "System design, microservices, Docker, PostgreSQL, Redis, Linux, Nginx, AWS"],
  ["AI and machine learning", "LLMs, Hugging Face, LangChain, Scikit-Learn, Pandas, NumPy, TensorFlow"],
  ["Security and networks", "Penetration testing, Nmap, Burp Suite, Metasploit, Wireshark, network architecture"],
]

/** the five levels of Nyatapola, bottom to top; skill = row in SKILLS, show = the four cut into the terrace */
export const GUARDS: { id: string; pair: string; skill: number; show: string[]; text: string }[] = [
  { id: "wrestlers", pair: "The wrestlers", skill: 0, show: ["Python", "Django", "FastAPI", "GraphQL"], text: "Jayamel and Phattu sit at the bottom and hold up everything above them. That is the server side of my work: nobody sees it, and everything rests on it." },
  { id: "elephants", pair: "The elephants", skill: 2, show: ["System design", "Docker", "PostgreSQL", "AWS"], text: "Elephants carry weight without hurrying. This is how I plan a system, ship it and keep it standing." },
  { id: "lions", pair: "The lions", skill: 1, show: ["React", "Next.js", "Flutter", "Shopify"], text: "The lions face the crowd. These are my tools for whatever people see and touch, from phone apps to online shops." },
  { id: "griffins", pair: "The griffins", skill: 3, show: ["LLMs", "LangChain", "TensorFlow", "Pandas"], text: "Part lion, part bird, and still a surprise to meet. I use models where they make a real product better." },
  { id: "goddesses", pair: "Baghini and Singhini", skill: 4, show: ["Penetration testing", "Burp Suite", "Nmap", "Wireshark"], text: "The tiger and lion goddesses are the last guard before the door, and the strongest. I test a system the way an attacker would, then close what I find." },
]

export const CARDS: Record<string, Card> = Object.fromEntries([
  { id: "drive", kicker: "The chaitya", title: "What drives me", text: "The stone below is square, the dome is round, and the rings narrow until only one point is left. A good decision narrows the same way. These are the three things I check.", list: [["Code quality", "Code the next person can read without asking me."], ["Problem solving", "Find the real problem before writing the answer."], ["Security first", "Think about the break-in while drawing the door."]], turn: true },
  { id: "spout", kicker: "The water spout", title: "What I work with", text: "You see the water, not the channels behind the wall. Most of my work is the channels.", list: SKILLS.slice(0, 3) },
  { id: "peacock", kicker: "The peacock window", title: "AI and machine learning", text: "Up close it’s hundreds of small cuts. Step back and it’s a peacock. Models work a little like that, and I like putting them to use in real products.", tags: SKILLS[3][1].split(", ") },
  { id: "lakhey", kicker: "The Lakhey mask", title: "Security", text: "Lakhey is a demon, and he guards the town. I like the logic: to protect a system, learn to think like whoever would attack it.", tags: SKILLS[4][1].split(", ").map((s) => s[0].toUpperCase() + s.slice(1)), links: [TRYHACKME] },
  { id: "tulsi", kicker: "The tulsi plant", title: "How I work", text: "It gets a little water every morning, whether or not anyone is watching. Good systems need the same.", tags: ["Clean code", "Design patterns", "TDD", "Agile", "API design", "Performance optimization"] },
  { id: "dog", kicker: "The dog", title: "Asleep on duty", text: "He belongs to the whole square. Please don’t wake him before lunch." },
  { id: "gate", kicker: "The Golden Gate", title: "Sites, apps and shops", text: "Hammered gilt copper, with the goddess Taleju over the door and Garuda above her. It has to look right from the square and still open every morning. So does a website.", tags: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Shopify"], turn: true },
  { id: "palace", kicker: "Beside the gate", title: "The Palace of Fifty-five Windows", text: "Bhupatindra Malla, the king who built Nyatapola, gave Bhaktapur this palace front as well. The long row under the roof holds fifty-five carved windows, and here too you can count them. I like work that still holds up when somebody counts." },
  { id: "temple", kicker: "Built in 1702", title: "Nyatapola", text: "Five roofs on five terraces, about thirty metres to the tip. Each pair of guardians is said to be stronger than the pair below. My skills are stacked on it the same way.", list: GUARDS.map((g, i): [string, string] => [`${i + 1}. ${SKILLS[g.skill][0]}`, g.pair]).reverse(), turn: true },
  ...GUARDS.map((g, i): Card => ({ id: g.id, kicker: `Level ${["one", "two", "three", "four", "five"][i]}: ${g.pair[0].toLowerCase() === "t" ? "the" + g.pair.slice(3) : g.pair}`, title: SKILLS[g.skill][0], text: g.text, tags: SKILLS[g.skill][1].split(", ").map((s) => s[0].toUpperCase() + s.slice(1)), turn: true })),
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
  { what: "Nepali Door", who: "Angelina", licence: "CC BY", href: "https://sketchfab.com/3d-models/fd4f937f1ad545519685fb9e59ddf5ea" },
  { what: "My dog Sookie sleeping (floor removed)", who: "Austin Beaulier", licence: "CC BY", href: "https://sketchfab.com/3d-models/5a017eb0f41e4da68ed77446fa62bd6f" },
  { what: "Rusty Oil Lantern", who: "Edward Moss", licence: "CC BY", href: "https://sketchfab.com/3d-models/a1de8398597a4575a9c9a9f0a6e4dd2b" },
  { what: "Bodies, faces and skin of the townspeople (clothes made for this site)", who: "MakeHuman", licence: "CC0", href: "https://static.makehumancommunity.org" },
  { what: "Pigeon 3", who: "tomkranis", licence: "CC BY", href: "https://sketchfab.com/3d-models/4383b3f88d9646c7b2f336266eaad947" },
  { what: "karuwa", who: "sshrestha3", licence: "CC BY", href: "https://sketchfab.com/3d-models/34633db6f86b43f4b76820c0018538d8" },
  { what: "Incense", who: "edouard.angebault", licence: "CC BY", href: "https://sketchfab.com/3d-models/b45673fde9b74522963ca5a4148126b6" },
  { what: "Clay Pot", who: "lord_hypersonic", licence: "CC BY", href: "https://sketchfab.com/3d-models/a8a4b6f1c851491ba79c84706ed745fa" },
  { what: "Himalchuli and Manaslu from Suryachaur (sky removed, colours changed)", who: "Shadow Ayush", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:View_of_Himalchuli_and_Manaslu_from_Suryachaur,_Nuwakot1.jpg" },
  { what: "Ganesh Himal from Suryachaur (sky removed, colours changed)", who: "Shadow Ayush", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:View_of_Ganesh_Himal_from_Suryachaur,_Nuwakot2.jpg" },
  { what: "Flight of a pigeon (wingbeats)", who: "Joseph Sardin, BigSoundBank", licence: "CC0", href: "https://bigsoundbank.com/flight-of-a-pigeon-s0476.html" },
  { what: "Pigeons and squabs (cooing, cleaned)", who: "BeeProductive", licence: "CC0", href: "https://freesound.org/s/389409" },
  { what: "Oriental magpie-robin song (cut and cleaned)", who: "T. R. Shankar Raman", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:TRSR_OMRobin.ogg" },
  { what: "House sparrow, XC124181 (cut and cleaned)", who: "Jonathon Jongsma", licence: "CC BY-SA 3.0", href: "https://commons.wikimedia.org/wiki/File:Passer_domesticus_-_House_Sparrow_XC124181.ogg" },
  { what: "Black kite, XC543161 (cut and cleaned)", who: "Yann Geshors", licence: "CC BY-SA 4.0", href: "https://commons.wikimedia.org/wiki/File:Milvus_migrans_-_Black_Kite_XC543161.mp3" },
  { what: "The moon, from Lunar Reconnaissance Orbiter pictures", who: "NASA", licence: "Public domain", href: "https://svs.gsfc.nasa.gov/4720" },
  { what: "How the townspeople walk: joint angles averaged from measured walks (A public dataset of overground and treadmill walking kinematics and kinetics in healthy individuals, PeerJ 2018)", who: "C. A. Fukuchi, R. K. Fukuchi, M. Duarte", licence: "CC BY 4.0", href: "https://doi.org/10.7717/peerj.4640" },
  { what: "How the townspeople talk (retargeted and looped). The data was obtained from mocap.cs.cmu.edu; the database was created with funding from NSF EIA-0196217", who: "CMU Graphics Lab Motion Capture Database, BVH conversion by Bruce Hahne", licence: "Free for research and commercial use", href: "http://mocap.cs.cmu.edu" },
  { what: "Brick, tile, stone, wood, sky, trees and other props", who: "Poly Haven", licence: "CC0", href: "https://polyhaven.com" },
]
