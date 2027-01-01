// Every word shown in the town. Facts come from the existing portfolio.
export type Link = { label: string; href: string; download?: boolean }
export type Card = { id: string; kicker: string; title: string; text: string; list?: [string, string][]; tags?: string[]; links?: Link[]; note?: string; /** picture of the site's first page */ shot?: string; /** can be turned to see every side */ turn?: boolean; /** what may be asked next: words and the card they open */ ask?: [string, string] }
export type Chapter = { id: string; nav: string; title: string; nepali: string; text: string; /** told once the lamps are lit */ night?: string; /** told in the middle of the day */ day?: string; hint?: string }

export const CHAPTERS: Chapter[] = [
  { id: "arrival", nav: "Arrival", title: "Sameer Baiju", nepali: "नमस्ते", text: "I’m a software developer in the Kathmandu Valley. This is Durbar Square in Bhaktapur. The sun is going down, and the lamp beside Nyatapola isn’t lit yet. Walk there with me. I’ll show you what I build on the way.", day: "I’m a software developer in the Kathmandu Valley. This is Durbar Square in Bhaktapur, on a clear day with the mountains out. Walk in with me. I’ll show you what I build on the way.", night: "I’m a software developer in the Kathmandu Valley. The lamps are lit and the square is quiet, which is a good time for a walk. Come in, and I’ll show you what I build.", hint: "Or scroll to follow the path. Drag to look around, or up at the sky." },
  { id: "gate", nav: "Golden Gate", title: "The Golden Gate", nepali: "लुं ध्वाखा", text: "We go in by the good door. Bhaktapur’s king gave it to his palace in 1753, and people have judged the palace by it ever since. Websites get the same treatment, so this is where I keep mine: the sites, apps and shops people walk into.", hint: "Touch the gate, then drag to turn it" },
  { id: "chaitya", nav: "Chaitya", title: "The Chaitya", nepali: "चैत्य", text: "Slow down here; everyone does. Four Buddhas face the four directions, and people walk round them clockwise to clear their heads. When I have to choose, I walk round the same three questions.", hint: "Touch the chaitya, then drag to walk round it" },
  { id: "courtyard", nav: "Courtyard", title: "The Courtyard", nepali: "चोक", text: "In a Newar house, the street gets the front door and friends get the courtyard. You’ve come this far, so here is the part a résumé leaves out: how I think, and what I care about.", hint: "Touch the marks to look closer" },
  { id: "workshop", nav: "Workshop", title: "The Workshop", nepali: "कारखाना", text: "The lane from the palace ends here, beside Nyatapola. The potters are packing up, but the boards stay out. Twelve things I have built: bus seats, ward records, a school, a scanner. Take one down and have a look.", day: "The lane from the palace ends here, beside Nyatapola. The potters are at work, and the boards are out. Twelve things I have built: bus seats, ward records, a school, a scanner. Take one down and have a look.", hint: "Choose a board" },
  { id: "temple", nav: "Temple Steps", title: "The Temple Steps", nepali: "देवल", text: "Nobody reaches the top in one stride. Five terraces, five pairs of guardians, each stronger than the pair below. The two stones at the foot are my job and my degree. Climb up; the light won’t last.", day: "Nobody reaches the top in one stride. Five terraces, five pairs of guardians, each stronger than the pair below. The two stones at the foot are my job and my degree. Climb up; you can see a long way today.", hint: "Touch a guardian, then drag to turn it" },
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
export const TRYHACKME: Link = { label: "My TryHackMe profile", href: "https://tryhackme.com/p/samir.10" }
export const CONTACT = {
  email: "sameerbaiju792@gmail.com", phone: "+977 9843019129", tel: "tel:+9779843019129", place: "Kathmandu, Nepal",
  links: [{ label: "GitHub", href: "https://github.com/sameer266" }, { label: "LinkedIn", href: "https://np.linkedin.com/in/sameer-baiju-7a3054240" }, { label: "TryHackMe", href: TRYHACKME.href }, { label: "sameerbaiju.com.np", href: "https://sameerbaiju.com.np" }] as Link[],
}

export const SKILLS: [string, string][] = [
  ["Backend and APIs", "Python, Django, Django REST Framework, Node.js, REST APIs, WebSockets, Celery, JWT, OAuth"],
  ["Frontend, mobile and Shopify", "React, Next.js, React Native, Flutter, TypeScript, Tailwind CSS, Remix, Shopify"],
  ["Architecture and DevOps", "System design, Google Cloud, Docker, PostgreSQL, Redis, Linux, Nginx, CI/CD"],
  ["AI and machine learning", "AI agents, RAG, LangChain, LangGraph, MCP, ChromaDB, Ollama, Hugging Face, Scikit-learn, Pandas, NumPy"],
  ["Security and networks", "Penetration testing, Nmap, Burp Suite, Metasploit, Wireshark, SQLMap, OWASP ZAP"],
]

/** the guardians on the five terraces of Nyatapola, bottom to top. The skills are not here any more: the people in FOLK tell them */
export const GUARDS: { id: string; pair: string; text: string }[] = [
  { id: "wrestlers", pair: "The wrestlers", text: "Jayamel and Phattu, two famous strong men. Each is said to have had the strength of ten, and they only guard the first terrace." },
  { id: "elephants", pair: "The elephants", text: "Stronger than the wrestlers below them. That is the rule of these stairs: every pair outdoes the one before." },
  { id: "lions", pair: "The lions", text: "Stone lions guard many doors in the valley. Here they are only halfway up." },
  { id: "griffins", pair: "The griffins", text: "Part lion, part bird. From here on, the guardians are no longer animals you could meet." },
  { id: "goddesses", pair: "Baghini and Singhini", text: "The tiger goddess and the lion goddess, the strongest of the five pairs. Behind them is the door, and only priests go through it." },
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
  { id: "temple", kicker: "Built in 1702", title: "Nyatapola", text: "Five roofs on five terraces, about thirty metres to the tip. Each pair of guardians is said to be stronger than the pair below. The stairs are open to everybody; the room at the top is not.", list: GUARDS.map((g, i): [string, string] => [`Terrace ${i + 1}`, g.pair]).reverse(), turn: true },
  ...GUARDS.map((g, i): Card => ({ id: g.id, kicker: `Nyatapola, terrace ${["one", "two", "three", "four", "five"][i]}`, title: g.pair, text: g.text, turn: true })),
  { id: "work", kicker: "Stone one, 2025 to now", title: "Full-Stack and AI Developer, Gyrovi", text: "At Gyrovi I look after the online shop of Ella Baché Australia, a skincare brand: the Shopify features, the AI behind them, and the support that keeps it running.", list: [["AI skin quiz", "Suggests a skincare routine and products in the Shopify shop."], ["AI agents", "Several agents that work together and answer from the shop’s live data."], ["Back in stock", "Tells customers when a product they wanted is there again."], ["Before that", "Full-Stack Developer at Kitwosd, 2024 to 2025."]], tags: ["Shopify", "Remix", "LangGraph", "MCP", "ChromaDB", "Google Cloud"], links: [{ label: "Ella Baché Australia", href: "https://ellabache.com.au" }, RESUME], ask: ["And his degree?", "study"] },
  { id: "study", kicker: "Stone two, 2022 to 2026", title: "BCA, Tribhuvan University", text: "Bachelor in Computer Application. I studied and worked at the same time, so what I learned in class was often in use the same week.", links: [RESUME], ask: ["And his work?", "work"] },
  { id: "view", kicker: "The top of Nyatapola", title: "You climbed it", text: "The square lies below, the hills stand all round, and the snow is at your back. Durbar Square, where you began, is behind the roofs on the right. If you have something worth building, tell me about it. My résumé is here too.", links: [{ label: "Email me", href: "mailto:sameerbaiju792@gmail.com" }, RESUME, ...CONTACT.links] },
  { id: "contact", kicker: "The lantern", title: "Come and talk", text: "Email is the surest way to reach me. Tell me what you’re building, or what keeps breaking.", links: [{ label: "Email me", href: "mailto:sameerbaiju792@gmail.com" }, { label: "Call me", href: "tel:+9779843019129" }, ...CONTACT.links, RESUME] },
  ...PROJECTS,
].map((c) => [c.id, c as Card]))

// ---------- the game: people who come up to the visitor and talk ----------
/** where an answer leads: another thing they say, "bye", "lead" (the guide walks ahead), "card:<id>" (tells what is on a card), "board:<id>" (goes to a board in the workshop) or "task:<id>" (an errand; when it is done, the talk goes on at "done") */
export type Reply = [string, string]
/** the parts of the story: who Sameer is, where he lives, and so on */
export type Step = "name" | "home" | "skills" | "work" | "projects" | "contact"
export type Say = { say: string; /** this part of the story has been told */ tells?: Step; /** hangs up the seats of a bus and lets the visitor take one */ seats?: boolean; /** hangs up the paper with this person's skills */ paper?: boolean; ask: Reply[] }
/** skill = row in SKILLS. The people are made up; what they say about the work comes from the résumé */
export type Folk = { id: string; name: string; role: string; skill?: number; hello: string; again: string; talk: Record<string, Say> & { start: Say } }
export const FOLK: Folk[] = [
  { id: "guide", name: "Krishna", role: "Guide", hello: "Namaste! First time in Bhaktapur?", again: "Still here? Good. So is the sun.", talk: {
    start: { say: "Namaste, and welcome. I’m Krishna. This whole town is about one person, Sameer Baiju. You don’t read his portfolio here. You walk through it and ask people.", ask: [["Who is Sameer?", "who"], ["Where does he live?", "home"], ["I’ll look around", "bye"]] },
    who: { tells: "name", say: "A full-stack and AI developer. He builds online shops, booking sites and AI tools, and he checks how safe they are. These days he works at Gyrovi, on the shop of Ella Baché Australia.", ask: [["Where does he live?", "home"], ["Where should I go?", "way"], ["Thank you", "bye"]] },
    home: { tells: "home", say: "In Kathmandu, Nepal. That’s the big city west of here, in the same valley. If you want to write to him, climb Nyatapola: you’ll find how to reach him at the top.", ask: [["Who is Sameer?", "who"], ["Where should I go?", "way"], ["Thank you", "bye"]] },
    way: { say: "Five people here know his work, and they like to talk. No need to look for them, they’ll find you. Then take the lane down to Nyatapola, the temple with five roofs. Shall I walk with you as far as the lane?", ask: [["Yes, lead the way", "lead"], ["I’ll find it", "bye"]] } } },
  { id: "maya", name: "Maya", role: "Shopkeeper", skill: 1, hello: "You’re looking at the gate. Everybody does.", again: "Come in, look around. Looking is free.", talk: {
    start: { say: "That gate shines so that you look, and it stands open so that you come in. A website has the same two jobs. Sameer builds that side too: shops, apps, everything you see and touch.", ask: [["What does he build it with?", "skills"], ["Show me something real", "story"], ["I have to go", "bye"]] },
    skills: { paper: true, say: "I had it written down for people who ask. React and Next.js for websites, React Native and Flutter for phones, and Shopify for shops.", ask: [["Show me something real", "story"], ["Thank you, Maya", "bye"]] },
    story: { say: "Hello Bajar. One market with many shopkeepers, and you pay only once. Want to try? There are three baskets on this square: bowls, caps and spice. Take something from each, then come back and pay me.", ask: [["I’ll get them", "task:bajar"], ["Just tell me about it", "card:hellobajar"], ["Maybe later", "bye"]] },
    done: { say: "A bowl, a cap and some spice. You pay once, here, and three shopkeepers each get their part. That is Hello Bajar.", ask: [["Tell me about the real one", "card:hellobajar"], ["Thank you, Maya", "bye"]] } } },
  { id: "laxmi", name: "Laxmi", role: "Fetching water", skill: 0, hello: "Careful, the pot is full! Do you have a minute?", again: "The tap is still running. So is the server, I hear.", talk: {
    start: { say: "You see my pot. Nobody asks about the spring and the channels behind the wall. Most of Sameer’s work is there, behind the wall, where the water comes from.", ask: [["What is behind the wall?", "skills"], ["Show me something real", "story"], ["I have to go", "bye"]] },
    skills: { paper: true, say: "Python and Django first of all, and Node.js. Celery does the jobs that can wait. WebSockets carry the news that can’t.", ask: [["Show me something real", "story"], ["Thank you, Laxmi", "bye"]] },
    story: { say: "GoSewa sells bus tickets. The moment somebody takes a seat, everyone else sees it go, so no seat is sold twice. Go on, try to get one. People are quick.", ask: [["Get me a seat", "seats"], ["Just tell me about it", "card:gosewa"], ["Maybe later", "bye"]] },
    seats: { seats: true, say: "The bus to Pokhara. Look at the plan: every seat that turns dark has just been taken by somebody else. Which one do you want?", ask: [] },
    yours: { say: "It’s yours, and everybody else already sees it as taken. That is GoSewa: every seat, live, for everybody at once.", ask: [["Tell me about the real one", "card:gosewa"], ["Thank you, Laxmi", "bye"]] } } },
  { id: "bishnu", name: "Bishnu", role: "Tea maker", skill: 2, hello: "Tea? Sit, sit! Well, stand then.", again: "The pot is on. It’s always on.", talk: {
    start: { say: "One cup is easy. Forty cups at once need a plan: who boils, who pours, who waits outside. Sameer plans software that way, so it still stands when the crowd comes.", ask: [["What does he use?", "skills"], ["Can I help you?", "story"], ["I have to go", "bye"]] },
    skills: { paper: true, say: "Docker and Google Cloud to run it. PostgreSQL to remember things. Redis for what people ask again and again, and a queue, so that nobody blocks the door.", ask: [["Can I help you?", "story"], ["Thank you, Bishnu", "bye"]] },
    story: { say: "You can! Three bundles of old paper and bottles are lying about at this end of the lane. Sameer built a site for that, Nepal Recycle Bank: book a pickup, hand it over, collect points. Would you bring them to me?", ask: [["I’ll get them", "task:recycle"], ["Just tell me about it", "card:recycle"], ["Maybe later", "bye"]] },
    done: { say: "All three! Booked, handed over, points collected. That is Nepal Recycle Bank. The tea is on me.", ask: [["Tell me about the real one", "card:recycle"], ["Thank you, Bishnu", "bye"]] } } },
  { id: "sunita", name: "Sunita", role: "Thangka painter", skill: 3, hello: "Do you have good eyes? I need a second pair.", again: "Don’t touch the blue, it’s still wet.", talk: {
    start: { say: "I paint thangkas. A helper who guesses can ruin a month of work, so mine must open the book first. Sameer builds AI like that. It looks things up before it answers.", ask: [["How does it do that?", "skills"], ["Test me", "story"], ["I have to go", "bye"]] },
    skills: { paper: true, say: "Odd names, I know. LangGraph lets several agents work together. RAG makes them read before they speak. MCP hands them their tools.", ask: [["Test me", "story"], ["Thank you, Sunita", "bye"]] },
    story: { say: "A customer writes to an online shop: is my cream back in stock? You are the agent. What do you do?", ask: [["Answer from memory", "memory"], ["Look in the live shop", "right"], ["Say yes, to be kind", "kind"]] },
    memory: { say: "That’s how a hand gets six fingers. Yesterday’s memory says nothing about today’s shelf. Once more?", ask: [["Look in the live shop", "right"], ["Say yes, to be kind", "kind"]] },
    kind: { say: "Very kind, and then she waits for a cream that never comes. Once more?", ask: [["Look in the live shop", "right"], ["Answer from memory", "memory"]] },
    right: { say: "Good eyes! The agents he built for Ella Baché Australia answer from the shop’s live data. There’s a skin quiz as well, and a message when a product is back.", ask: [["Show me that job", "card:work"], ["Thank you, Sunita", "bye"]] } } },
  { id: "gopal", name: "Gopal", role: "Night watchman", skill: 4, hello: "Halt! Only joking. Namaste.", again: "All doors shut. I checked them twice.", talk: {
    start: { say: "At night I try every door in this square, the way a thief would. Sameer looks at a website like that. And what he finds open, he closes.", ask: [["What does he check with?", "skills"], ["Test me", "story"], ["I have to go", "bye"]] },
    skills: { paper: true, say: "Nmap finds the doors, Burp Suite listens at them, Metasploit shows which ones give way. He keeps in practice on TryHackMe.", ask: [["Test me", "story"], ["Thank you, Gopal", "bye"]] },
    story: { say: "All right. A message says your bank account is locked, with a link to log in. What do you look at first?", ask: [["The logo", "logo"], ["The address of the page", "right"], ["How little time is left", "hurry"]] },
    logo: { say: "A logo is copied in a minute. I’ve seen better uniforms on thieves than on me. What else?", ask: [["The address of the page", "right"], ["How little time is left", "hurry"]] },
    hurry: { say: "That’s just what he wants. Whoever hurries you doesn’t want you to look. What else?", ask: [["The address of the page", "right"], ["The logo", "logo"]] },
    right: { say: "You could have my job. Sameer also wrote a scanner that looks over WordPress sites and writes down the weak spots.", ask: [["Show me the scanner", "card:scanner"], ["Thank you, Gopal", "bye"]] } } },
  // sits at his work and does not get up: see CARVER in places.ts
  { id: "carver", name: "Ratna", role: "Wood carver", hello: "Mind the chips!", again: "Twelve boards, and he’ll bring me another.", talk: {
    start: { tells: "projects", say: "Every board on this wall is something Sameer built. He writes the software, I cut the picture. Twelve so far, and one of them isn’t finished yet.", ask: [["Show me the boards", "board:gosewa"], ["Can I use any of them?", "open"], ["I have to go", "bye"]] },
    open: { say: "Most of them. Bus tickets, a market, a recycling bank, a city portal: every board has the way to the real site. The tools have their code on GitHub instead.", ask: [["Show me the boards", "board:gosewa"], ["Thank you, Ratna", "bye"]] } } },
]
/** the story in six parts, told by people and things. `goal` is the one quiet line at the top of the picture */
export const JOURNEY: { label: string; told: string; end: string; steps: { id: Step; label: string; goal: string }[] } = {
  label: "The story so far", told: "told", end: "Now you know Sameer. Write to him, or just enjoy the evening.",
  steps: [
    { id: "name", label: "Name", goal: "Somebody wants to welcome you" },
    { id: "home", label: "Address", goal: "Ask Krishna where Sameer lives" },
    { id: "skills", label: "Skills", goal: "Let people tell you what he can do" },
    { id: "work", label: "Experience", goal: "Find the stone about his work, at the foot of Nyatapola" },
    { id: "projects", label: "Projects", goal: "Talk to the wood carver about the projects" },
    { id: "contact", label: "Contact", goal: "Climb Nyatapola to find out how to reach him" },
  ],
}
/** what the guide says at the two places he leads to */
export const GUIDE_SAYS = ["The Golden Gate, 1753. Go through if you like, there’s a courtyard behind it.", "Here I leave you. Keep going this way, past the tea house and down the lane. Nyatapola is at the end."]
/** short words on screen while playing */
export const GAME = {
  play: "Walk by yourself", tour: "Quick tour", resume: "Résumé", more: "Go on", seat: "Seat", gone: "is gone", back: "Back", top: "Look out over the valley", look: "Look at", around: "See all of Bhaktapur", talk: "Talk", leave: "Leave", jump: "Jump", map: "Map of the town around you",
  keys: [["W A S D", "Walk"], ["Shift", "Run"], ["Mouse", "Look round"], ["E", "Talk, look closer"], ["Space", "Jump"], ["V", "Own eyes"]] as [string, string][], touch: [["Left thumb", "Walk; push further to run"], ["Right thumb", "Look round"]] as [string, string][],
}
/** the two errands that send the visitor about; the third, the seats of a bus, is part of the talk with Laxmi */
export const TASKS = {
  bajar: { who: "maya", find: "Baskets for Maya", back: "Go back to Maya and pay once" },
  recycle: { who: "bishnu", find: "Bundles for Bishnu", back: "Bring the bundles to Bishnu" },
}
/** the name over the opening flight */
export const OPENING = { name: "Sameer Baiju", line: "Software developer, Kathmandu, Nepal", skip: "Skip the opening" }

/** the boards over the shops. General names, not those of real shops; only the restaurant beside Nyatapola carries its own */
export const SIGNS = [
  { id: "museum", title: "NATIONAL ART MUSEUM", nepali: "राष्ट्रिय कला संग्रहालय", look: "museum" }, { id: "tea", title: "Tea & Coffee", nepali: "चिया र कफी", look: "wood" }, { id: "juju", title: "Juju Dhau", nepali: "जुजु धौ", look: "white" }, { id: "thangka", title: "Thangka Paintings", nepali: "थाङ्का चित्रकला", look: "blue" }, { id: "masks", title: "Masks & Handicraft", nepali: "मुकुण्डो र हस्तकला", look: "black" },
  { id: "wood", title: "Wood Carving", nepali: "काष्ठकला", look: "wood" }, { id: "statues", title: "Statues & Bronze", nepali: "मूर्तिकला", look: "red" }, { id: "pashmina", title: "Pashmina & Cashmere", nepali: "पश्मिना", look: "black" }, { id: "dhaka", title: "Dhaka Topi & Clothes", nepali: "ढाका टोपी र लुगा", look: "red" },
  { id: "silver", title: "Silver Jewellery", nepali: "चाँदीका गहना", look: "black" }, { id: "bowls", title: "Singing Bowls", nepali: "सिङ्गिङ बाउल", look: "wood" }, { id: "clay", title: "Pottery", nepali: "माटाका भाँडा", look: "white" }, { id: "paper", title: "Nepali Paper", nepali: "नेपाली कागज", look: "white" },
  { id: "haku", title: "Haku Patasi", nepali: "हाकु पटासी", look: "red" }, { id: "spice", title: "Spices & Tea", nepali: "मसला र चिया", look: "green" }, { id: "khaja", title: "Newari Khaja", nepali: "नेवारी खाजा घर", look: "green" }, { id: "beads", title: "Beads & Malas", nepali: "माला र पोते", look: "blue" },
  { id: "namaste", title: "NAMASTE Restaurant", nepali: "नमस्ते रेस्टुरेन्ट, टौमढी", look: "blue" }, { id: "rooftop", title: "Rooftop Restaurant", nepali: "छत रेस्टुरेन्ट", look: "red" }, { id: "guest", title: "Guest House", nepali: "पाहुना घर", look: "green" }, { id: "art", title: "Art Gallery", nepali: "कला दीर्घा", look: "white" },
  { id: "coffee", title: "Fresh Coffee", nepali: "ताजा कफी", look: "black" }, { id: "puppets", title: "Puppets & Gifts", nepali: "कठपुतली र उपहार", look: "blue" }, { id: "brass", title: "Brass & Copper", nepali: "तामा र पित्तल", look: "wood" }, { id: "open", title: "Open", nepali: "खुला छ", look: "red" }, { id: "welcome", title: "Welcome to Bhaktapur", nepali: "भक्तपुरमा स्वागत छ", look: "blue" }, { id: "exchange", title: "Money Exchange", nepali: "विदेशी मुद्रा सटही", look: "white" },
] as const
/** the coffee house beside Taha Falcha has its name in steel letters made of bars: only C, O, E and F exist (tadhi.ts) */
export const LETTERS = "COFFEE"
export type SignId = (typeof SIGNS)[number]["id"]

export const CREDITS: { title: string; lines: [string, string?][] }[] = [
  { title: "Made by", lines: [["Sameer Baiju", "Full-stack and AI developer, Kathmandu"]] },
  { title: "The boards in the workshop", lines: PROJECTS.map((p) => [p.title, p.kicker] as [string, string]) },
  { title: "The tools on the bench", lines: SKILLS.map(([a, b]) => [a, b] as [string, string]) },
  { title: "The steps so far", lines: [["Gyrovi", "Full-Stack and AI Developer, 2025 to now"], ["Kitwosd", "Full-Stack Developer, 2024 to 2025"], ["Tribhuvan University", "BCA, 2022 to 2026"]] },
]
/** licences ask for these to be shown */
export const ATTRIBUTION: { what: string; who: string; licence: string; href: string }[] = [
  { what: "Map of Bhaktapur: where the houses, temples and lanes stand (turned, simplified)", who: "OpenStreetMap contributors", licence: "ODbL", href: "https://www.openstreetmap.org/copyright" },
  { what: "Music: Bombay Summer (fades and loudness changed)", who: "Shane Ivers, silvermansound.com", licence: "CC BY 4.0", href: "https://www.silvermansound.com/free-music/bombay-summer" },
  { what: "Music: Dhaka (fades and loudness changed)", who: "Kevin MacLeod, incompetech.com", licence: "CC BY 4.0", href: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Dhaka.mp3" },
  { what: "Music: River Flute (shortened, fades and loudness changed)", who: "Kevin MacLeod, incompetech.com", licence: "CC BY 4.0", href: "https://incompetech.com/music/royalty-free/mp3-royaltyfree/River%20Flute.mp3" },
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
  { what: "How you run: joint angles averaged from measured runners (A public dataset of running biomechanics and the effects of running speed on lower extremity kinematics and kinetics, PeerJ 2017)", who: "R. K. Fukuchi, C. A. Fukuchi, M. Duarte", licence: "CC BY 4.0", href: "https://doi.org/10.7717/peerj.3298" },
  { what: "How the townspeople talk (retargeted and looped). The data was obtained from mocap.cs.cmu.edu; the database was created with funding from NSF EIA-0196217", who: "CMU Graphics Lab Motion Capture Database, BVH conversion by Bruce Hahne", licence: "Free for research and commercial use", href: "http://mocap.cs.cmu.edu" },
  { what: "Brick, tile, stone, wood, sky, trees and other props", who: "Poly Haven", licence: "CC0", href: "https://polyhaven.com" },
]
