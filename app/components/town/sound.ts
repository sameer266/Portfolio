// The sound of the town: a slow, bright tune on bamboo flute, plucked strings, soft hand drum and singing bowls, made in the
// browser, with water by day, crickets by night, and real recordings of the birds that live round a Bhaktapur square
// (cut by scripts/town/birdsong.py). Nothing plays or loads until the visitor asks for it.

/** where each recording sits in birds.mp3: start and length in seconds */
const CLIPS = {
  wings: [[0, 2.05], [2.3, 1.73], [4.28, 1.73]], coo: [[6.26, 4.3], [10.81, 4.3]], robin: [[15.36, 2.3], [17.91, 2.2], [20.36, 2.15]],
  kite: [[22.76, 2], [25.01, 1.85]], sparrow: [[27.11, 0.32], [27.68, 0.32], [28.25, 0.32], [28.82, 0.32], [29.39, 0.32]],
}
/** a pigeon close by: which side it is on now and in a moment (-1 left, 1 right), how far off, and whether it is taking off */
export type Wing = { from: number; to: number; far: number; up: boolean }

/** D major pentatonic (D E F# A B), counted in steps; 0 = the D above middle C */
const STEPS = [0, 2, 4, 7, 9], hz = (step: number) => 293.66 * Math.pow(2, Math.floor(step / 5) + STEPS[((step % 5) + 5) % 5] / 12)
const BEAT = 0.36, BAR = BEAT * 6 // a gentle six
/** the tune: [step, beats] with null for a breath; each line lasts two bars */
type Line = [number | null, number][]
const TUNE: Line[] = [
  [[3, 2], [4, 1], [5, 3], [4, 1], [3, 1], [2, 1], [3, 3]],
  [[2, 2], [3, 1], [4, 2], [3, 1], [2, 1], [1, 1], [0, 1], [1, 3]],
  [[3, 2], [4, 1], [5, 2], [7, 1], [6, 1], [5, 1], [4, 1], [5, 3]],
  [[4, 1], [3, 1], [2, 1], [1, 2], [2, 1], [0, 4], [null, 2]],
  [[5, 3], [7, 2], [6, 1], [5, 2], [4, 1], [5, 3]],
  [[4, 2], [5, 1], [4, 1], [3, 1], [2, 1], [3, 4], [null, 2]],
]
/** which lines follow each other; -1 leaves the flute silent so the strings and birds can be heard */
const FORM = [0, 1, 2, 3, -1, -1, 4, 5, 2, 3, -1, -1], NIGHT_FORM = [5, -1, -1, 3, -1, -1]
/** chords under it, one a bar: root and two more notes of the scale */
const CHORDS = [[0, 2, 3], [4, 0, 2], [0, 3, 5], [3, 1, 5]]

type Kit = ReturnType<typeof instruments>
function instruments(c: BaseAudioContext, dest: AudioNode) {
  const rate = c.sampleRate, buffer = (sec: number, f: (i: number, t: number) => number, ch = 1) => { const b = c.createBuffer(ch, Math.ceil(sec * rate), rate); for (let k = 0; k < ch; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = f(i, i / rate) } return b }
  // one warm room for everything
  const mix = c.createGain(), soft = c.createBiquadFilter(), level = c.createDynamicsCompressor(), room = c.createConvolver(), wet = c.createGain(); soft.type = "lowpass"; soft.frequency.value = 7200; soft.Q.value = 0.3; level.threshold.value = -16; level.ratio.value = 3; level.attack.value = 0.02; level.release.value = 0.35
  let l = 0; room.buffer = buffer(2.8, (_, t) => { l += (Math.random() * 2 - 1 - l) * (0.5 * Math.exp(-t * 1.1) + 0.06); return l * Math.exp(-t * 2.1) * Math.min(1, t * 60) }, 2); wet.gain.value = 0.55; mix.connect(soft); mix.connect(room); room.connect(wet).connect(soft); const loud = c.createGain(); loud.gain.value = 1.8; soft.connect(level).connect(loud).connect(dest)
  const bus = (v: number, pan = 0) => { const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = v; p.pan.value = pan; g.connect(p).connect(mix); return g }, flutes = bus(0.6, -0.12), strings = bus(0.95, 0.22), bowls = bus(0.5), drums = bus(0.6, 0.08), pads = bus(0.5), wild = bus(0.5), aviary = bus(0.9)
  const hiss = buffer(3, () => Math.random() * 2 - 1), plucks = new Map<number, AudioBuffer>()
  /** a plucked string that really rings: a burst of noise going round and round, losing its edge */
  const string = (f: number) => { const k = Math.round(f * 10); let b = plucks.get(k); if (!b) { const N = rate / f, n = Math.floor(N - 0.5), fr = N - 0.5 - n, ring = new Float32Array(n + 2); let s = 0; for (let i = 0; i < ring.length; i++) { s += (Math.random() * 2 - 1 - s) * 0.42; ring[i] = s } let p = 0, last = 0; const L = ring.length; b = buffer(2.2, (_, t) => { const a = ring[p], e = ring[(p + 1) % L], v = a + (e - a) * (1 - fr), o = (v + last) * 0.5 * 0.9972; last = v; ring[(p + n) % L] = o; p = (p + 1) % L; return a * Math.min(1, t * 900) * Math.min(1, (2.2 - t) * 4) }); plucks.set(k, b) } return b }
  const play = (b: AudioBuffer, at: number, v: number, to: AudioNode, speed = 1) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = speed; g.gain.value = v; s.connect(g).connect(to); s.start(at) }
  const sine = (f0: number, f1: number, at: number, dur: number, v: number, to: AudioNode, rise = 0.01) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + dur * 0.6); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + rise); g.gain.setTargetAtTime(0, at + rise, dur / 4.5); o.connect(g).connect(to); o.start(at); o.stop(at + dur + 0.1) }
  let clips: AudioBuffer | null = null
  /** plays one recording; far = 0 beside you, 1 at the other end of town: quieter, duller and more in the echo */
  const call = (kind: keyof typeof CLIPS, at: number, v: number, pan: number, far: number, speed = 1, to = pan) => { if (!clips) return 0; const list = CLIPS[kind], [s, len] = list[Math.floor(Math.random() * list.length)], src = c.createBufferSource(), g = c.createGain(), dull = c.createBiquadFilter(), p = c.createStereoPanner(), dur = len / speed; src.buffer = clips; src.playbackRate.value = speed; dull.type = "lowpass"; dull.frequency.value = 11000 - 7500 * far; dull.Q.value = 0.2; g.gain.value = v * (1 - 0.7 * far); p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), at); if (to !== pan) p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, to)), at + Math.min(1.2, dur)); src.connect(dull).connect(g).connect(p).connect(aviary); src.start(at, s, len); return dur }
  const side = () => (Math.random() * 2 - 1) * 0.85
  return {
    wild, hiss, sine, call, get real() { return !!clips }, set recordings(b: AudioBuffer) { clips = b },
    /** the birds of one bar by day: sparrows on the eaves all the time, now and then a magpie-robin singing, pigeons cooing, a kite high up */
    chorus(at: number) {
      const q = () => at + Math.random() * BAR
      if (Math.random() < 0.5) { const p = side(), f = 0.2 + Math.random() * 0.6, sp = 0.94 + Math.random() * 0.12; let t = q(); for (let i = 2 + Math.floor(Math.random() * 4); i > 0; i--) { call("sparrow", t, 0.11 + Math.random() * 0.06, p, f, sp); t += 0.24 + Math.random() * 0.5 } }
      if (Math.random() < 0.17) call("robin", q(), 0.2, side(), 0.15 + Math.random() * 0.5, 0.97 + Math.random() * 0.06)
      if (Math.random() < 0.14) call("coo", q(), 0.48, side(), Math.random() * 0.4, 0.95 + Math.random() * 0.1)
      if (Math.random() < 0.055) call("kite", q(), 0.17, side(), 0.5 + Math.random() * 0.4)
    },
    pluck: (step: number, at: number, v = 0.3) => play(string(hz(step)), at, v, strings),
    /** a whole line in one breath: one voice that slides from note to note, with vibrato that opens on long notes */
    flute(line: Line, at: number, v = 0.2) {
      const total = line.reduce((s, [, n]) => s + n, 0) * BEAT, o = c.createOscillator(), o2 = c.createOscillator(), h = c.createGain(), env = c.createGain(), vib = c.createOscillator(), depth = c.createGain(), air = c.createBufferSource(), band = c.createBiquadFilter(), breath = c.createGain(); o.type = "sine"; o2.type = "triangle"; h.gain.value = 0.16; vib.frequency.value = 5; depth.gain.value = 0; air.buffer = hiss; air.loop = true; band.type = "bandpass"; band.Q.value = 5; breath.gain.value = 0.10
      vib.connect(depth); for (const q of [o, o2]) { depth.connect(q.detune); q.start(at); q.stop(at + total + 0.6) } vib.start(at); vib.stop(at + total + 0.6); air.start(at); air.stop(at + total + 0.6); o.connect(env); o2.connect(h).connect(env); air.connect(band).connect(breath).connect(env); env.gain.setValueAtTime(0, at); env.connect(flutes)
      let t = at, first = true; for (const [step, beats] of line) { const len = beats * BEAT; if (step === null) { env.gain.setTargetAtTime(0, t, 0.12); t += len; first = true; continue } const f = hz(step), slide = first ? 0.001 : 0.022; for (const q of [o, o2]) { if (first) q.frequency.setValueAtTime(f * 0.965, t); q.frequency.setTargetAtTime(f, t, first ? 0.03 : slide) } band.frequency.setTargetAtTime(f * 2, t, 0.03)
        const top = v * (0.86 + 0.14 * Math.min(1, beats / 3)); env.gain.setTargetAtTime(top * 0.72, t, 0.02); env.gain.setTargetAtTime(top, t + 0.06, first ? 0.09 : 0.06); if (beats >= 3) env.gain.setTargetAtTime(top * 0.7, t + len * 0.6, 0.25); depth.gain.setTargetAtTime(beats >= 2 ? 13 : 3, t + 0.18, 0.2); depth.gain.setTargetAtTime(2, t + len - 0.05, 0.05); t += len; first = false } env.gain.setTargetAtTime(0, t - 0.06, 0.13)
    },
    /** singing bowl or small bell, tuned to the scale so it always agrees with the tune */
    bowl(step: number, at: number, v = 0.12, dur = 6) { const f = hz(step); for (const [m, a, d] of [[1, 1, 1], [1.003, 0.6, 0.95], [2, 0.34, 0.6], [3, 0.12, 0.4], [4.02, 0.05, 0.25]]) sine(f * m, f * m, at, dur * d, v * a, bowls, 0.012) },
    /** madal: a round low stroke and a light high one, played with the fingers */
    madal(low: boolean, at: number, v: number) { if (low) { sine(128, 84, at, 0.5, v, drums, 0.006); sine(230, 180, at, 0.12, v * 0.25, drums, 0.003) } else { sine(392, 370, at, 0.2, v * 0.5, drums, 0.003); sine(790, 740, at, 0.07, v * 0.16, drums, 0.002) } },
    /** a soft bed of long notes */
    pad(steps: number[], at: number, dur: number, v: number) { for (const s of steps) for (const cents of [-5, 5]) { const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = "triangle"; o.frequency.value = hz(s - 5); o.detune.value = cents; f.type = "lowpass"; f.frequency.value = 760; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + dur * 0.45); g.gain.linearRampToValueAtTime(0, at + dur * 1.35); o.connect(f).connect(g).connect(pads); o.start(at); o.stop(at + dur * 1.4) } },
    bird(at: number) { const f = 2100 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3), v = 0.018 + Math.random() * 0.014, up = Math.random() < 0.6; for (let i = 0; i < n; i++) sine(f * (1 + i * 0.06), f * (up ? 1.22 : 0.86) * (1 + i * 0.06), at + i * 0.17, 0.13, v, wild, 0.03) },
    cricket(at: number) { for (let i = 0; i < 5; i++) sine(3900, 3880, at + i * 0.07, 0.05, 0.006, wild, 0.012) },
  }
}

/** writes one bar of music */
function bar(k: Kit, n: number, at: number, night: number) {
  const dark = night > 0.5, chord = CHORDS[n % 4], form = dark ? NIGHT_FORM : FORM, line = form[Math.floor(n / 2) % form.length], lift = (n % 24) / 24
  if (n % 2 === 0) k.pad([chord[0], chord[1], chord[2] - 5], at, BAR * 2, 0.022)
  if (n % 2 === 0 && line >= 0 && n > 1) k.flute(dark ? TUNE[line].map(([s, b]) => [s === null ? null : s - 2, b] as [number | null, number]) : TUNE[line], at, dark ? 0.12 : 0.17)
  const arp = dark ? [chord[0], null, null, chord[2], null, null] : [chord[0], null, chord[1], chord[2], chord[1] + 5, chord[1]]; arp.forEach((s, i) => { if (s !== null && (line < 0 || i % 2 === 0 || i === 3)) k.pluck(i ? s : s - 5, at + i * BEAT + Math.random() * 0.012, (i ? 0.16 : 0.24) * (dark ? 0.7 : 1) * (0.85 + Math.random() * 0.3)) })
  if (!dark && lift > 0.16) ([[1, 0], [0, 2], [0, 3], [1, 4.5], [0, 5]] as const).forEach(([low, b]) => k.madal(!!low, at + b * BEAT, (low ? 0.15 : 0.07) * (0.85 + Math.random() * 0.3)))
  if (n % 8 === 0) k.bowl(dark ? 0 : 5, at, dark ? 0.09 : 0.06, 8); if (dark && n % 8 === 5) k.bowl(3, at, 0.05, 7)
  if (!dark && k.real) k.chorus(at); else if (!dark && Math.random() < 0.45) k.bird(at + Math.random() * BAR); if (dark && Math.random() < 0.6) k.cricket(at + Math.random() * BAR)
}
/** plays a stretch of music into any audio context; also used to check loudness without listening */
export function perform(c: BaseAudioContext, seconds: number, night: number, birds?: AudioBuffer) { const k = instruments(c, c.destination); if (birds) k.recordings = birds; for (let n = 0; n * BAR < seconds; n++) bar(k, n, 0.1 + n * BAR, night) }

export function createSound(base = "/town") {
  let ctx: AudioContext | null = null, out: GainNode, kit: Kit, water: GainNode, breeze: GainNode, timer = 0, last = -9, on = false, night = 0, next = 0, count = 0, nap = 0
  const start = () => {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); kit = instruments(ctx, out)
    const c = ctx, k = kit; void fetch(`${base}/s/birds.mp3`).then((q) => (q.ok ? q.arrayBuffer() : Promise.reject(new Error(String(q.status))))).then((b) => c.decodeAudioData(b)).then((b) => { k.recordings = b }).catch(() => { /* the small made-up chirps stay */ })
    // a small stream and a light breeze, both rounded off so they never hiss
    const loop = (f: number, q: number, type: BiquadFilterType) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = kit.hiss; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(kit.wild); s.start(); return g }; water = loop(1150, 0.7, "bandpass"); breeze = loop(300, 0.2, "lowpass"); breeze.gain.value = 0.02
    next = ctx.currentTime + 0.25; timer = window.setInterval(tick, 400)
  }
  const tick = () => { if (!ctx || !on || ctx.state !== "running") return; if (next < ctx.currentTime) next = ctx.currentTime + 0.1; while (next < ctx.currentTime + 1.6) { bar(kit, count++, next, night); next += BAR }; if (Math.random() < 0.2) breeze.gain.setTargetAtTime(0.012 + Math.random() * 0.03, ctx.currentTime, 1.5) }
  const hush = () => { if (!ctx || !on) return; if (document.hidden) void ctx.suspend(); else void ctx.resume() }; document.addEventListener("visibilitychange", hush)
  return {
    async toggle(v: boolean) { on = v; clearTimeout(nap); if (v && !ctx) start(); if (!ctx) return; if (v) { await ctx.resume(); if (ctx && on) tick() } if (!ctx) return; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, on ? 0.7 : 0.25); if (!on) nap = window.setTimeout(() => { if (!on) void ctx?.suspend() }, 1500) },
    /** the bowl that is struck when day turns to night and back */
    bell(k = 1) { if (!ctx || !on) return; const t = ctx.currentTime; kit.bowl(k < 1 ? 0 : 5, t, 0.16, 7); kit.bowl(k < 1 ? 3 : 8, t + 0.28, 0.08, 6) },
    /** touching something plays two notes of the scale */
    knock() { if (!ctx || !on) return; const s = 5 + Math.floor(Math.random() * 4); kit.pluck(s, ctx.currentTime, 0.26); kit.pluck(s + 2, ctx.currentTime + 0.09, 0.2) },
    /** wings: the real wingbeats of a pigeon, passing from one side to the other as the bird does */
    wings(w: Wing) { if (!ctx || !on) return; const t = ctx.currentTime + 0.01, near = Math.max(0, 1 - w.far / 17); if (kit.real) { kit.call("wings", t, (w.up ? 0.95 : 0.8) * near * near + 0.035, w.from, 1 - near, (w.up ? 0.98 : 0.8) + Math.random() * 0.12, w.to); return } if (t - last < 0.5) return; last = t
      const c = ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), v = 0.14 * near; s.buffer = kit.hiss; f.type = "bandpass"; f.frequency.value = 900 + Math.random() * 500; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); for (let i = 0; i < 14; i++) { const q = t + i * (0.085 + Math.random() * 0.02), k = v * Math.exp(-i * 0.2); g.gain.setTargetAtTime(k, q, 0.012); g.gain.setTargetAtTime(k * 0.12, q + 0.035, 0.018) } g.gain.setTargetAtTime(0, t + 1.5, 0.1); s.connect(f).connect(g).connect(kit.wild); s.start(t, Math.random()); s.stop(t + 2.2) },
    set(n: number, nearWater: number) { night = n; if (ctx && on) water.gain.setTargetAtTime(nearWater * 0.11, ctx.currentTime, 0.4) },
    dispose() { clearInterval(timer); clearTimeout(nap); document.removeEventListener("visibilitychange", hush); void ctx?.close(); ctx = null },
  }
}
