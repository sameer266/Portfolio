// The sound of the town: recorded music (bansuri, sitar and tabla, then sarod and dilruba; a slow flute at night), with rests in
// which only the square is heard: birds by day, crickets by night, water, steps, bells. The music is made ready by
// scripts/town/music.py, the birds by birdsong.py. Nothing plays or loads until the visitor asks for it.

/** a piece of music: its file in s/ and its key, in semitones from D, so that the small notes of the town agree with it */
type Piece = { file: string; key: number }
const LIGHT: Piece[] = [{ file: "bombay", key: -2 }, { file: "dhaka", key: 0 }], DARK: Piece[] = [{ file: "river", key: 5 }]
/** seconds without music between two pieces */
const REST = 14

/** where each recording sits in birds.mp3: start and length in seconds */
const CLIPS = {
  wings: [[0, 2.05], [2.3, 1.73], [4.28, 1.73]], coo: [[6.26, 4.3], [10.81, 4.3]], robin: [[15.36, 2.3], [17.91, 2.2], [20.36, 2.15]],
  kite: [[22.76, 2], [25.01, 1.85]], sparrow: [[27.11, 0.32], [27.68, 0.32], [28.25, 0.32], [28.82, 0.32], [29.39, 0.32]],
}
/** a pigeon close by: which side it is on now and in a moment (-1 left, 1 right), how far off, and whether it is taking off */
export type Wing = { from: number; to: number; far: number; up: boolean }

/** a pentatonic scale counted in steps; 0 = the D above middle C, moved to the key of the piece that plays */
let key = 0
const STEPS = [0, 2, 4, 7, 9], hz = (step: number) => 293.66 * Math.pow(2, Math.floor(step / 5) + (STEPS[((step % 5) + 5) % 5] + key) / 12)
/** the birds and crickets are thought up in stretches of about two seconds */
const BAR = 2.16

type Kit = ReturnType<typeof instruments>
function instruments(c: BaseAudioContext, dest: AudioNode) {
  const rate = c.sampleRate, buffer = (sec: number, f: (i: number, t: number) => number, ch = 1) => { const b = c.createBuffer(ch, Math.ceil(sec * rate), rate); for (let k = 0; k < ch; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = f(i, i / rate) } return b }
  // one warm room for everything
  const mix = c.createGain(), soft = c.createBiquadFilter(), level = c.createDynamicsCompressor(), room = c.createConvolver(), wet = c.createGain(); soft.type = "lowpass"; soft.frequency.value = 7200; soft.Q.value = 0.3; level.threshold.value = -16; level.ratio.value = 3; level.attack.value = 0.02; level.release.value = 0.35
  let l = 0; room.buffer = buffer(2.8, (_, t) => { l += (Math.random() * 2 - 1 - l) * (0.5 * Math.exp(-t * 1.1) + 0.06); return l * Math.exp(-t * 2.1) * Math.min(1, t * 60) }, 2); wet.gain.value = 0.55; mix.connect(soft); mix.connect(room); room.connect(wet).connect(soft); const loud = c.createGain(); loud.gain.value = 1.8; soft.connect(level).connect(loud).connect(dest)
  const bus = (v: number, pan = 0) => { const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = v; p.pan.value = pan; g.connect(p).connect(mix); return g }, strings = bus(0.95, 0.22), bowls = bus(0.5), wild = bus(0.5), aviary = bus(0.9)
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
    /** singing bowl or small bell, tuned to the scale so it always agrees with the music */
    bowl(step: number, at: number, v = 0.12, dur = 6) { const f = hz(step); for (const [m, a, d] of [[1, 1, 1], [1.003, 0.6, 0.95], [2, 0.34, 0.6], [3, 0.12, 0.4], [4.02, 0.05, 0.25]]) sine(f * m, f * m, at, dur * d, v * a, bowls, 0.012) },
    bird(at: number) { const f = 2100 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3), v = 0.018 + Math.random() * 0.014, up = Math.random() < 0.6; for (let i = 0; i < n; i++) sine(f * (1 + i * 0.06), f * (up ? 1.22 : 0.86) * (1 + i * 0.06), at + i * 0.17, 0.13, v, wild, 0.03) },
    cricket(at: number) { for (let i = 0; i < 5; i++) sine(3900, 3880, at + i * 0.07, 0.05, 0.006, wild, 0.012) },
  }
}

/** the living things of one stretch of time */
function nature(k: Kit, at: number, night: number) { if (night > 0.5) { if (Math.random() < 0.6) k.cricket(at + Math.random() * BAR) } else if (k.real) k.chorus(at); else if (Math.random() < 0.45) k.bird(at + Math.random() * BAR) }

export function createSound(base = "/town") {
  let ctx: AudioContext | null = null, out: GainNode, kit: Kit, water: GainNode, breeze: GainNode, timer = 0, last = -9, on = false, night = 0, next = 0, nap = 0, tune: HTMLAudioElement | null = null, music: GainNode, soft = false, dark = false, due = false, turn = 0, wait = 0, swap = 0
  const start = () => {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination); kit = instruments(ctx, out)
    // one player for all pieces: phones only let a player start that was once started by a touch
    tune = new Audio(); tune.preload = "auto"; music = ctx.createGain(); music.gain.value = 0; ctx.createMediaElementSource(tune).connect(music).connect(out); tune.onended = () => rest(REST); tune.onerror = () => rest(REST * 2); dark = night > 0.5; begin()
    const c = ctx, k = kit; void fetch(`${base}/s/birds.mp3`).then((q) => (q.ok ? q.arrayBuffer() : Promise.reject(new Error(String(q.status))))).then((b) => c.decodeAudioData(b)).then((b) => { k.recordings = b }).catch(() => { /* the small made-up chirps stay */ })
    // a small stream and a light breeze, both rounded off so they never hiss
    const loop = (f: number, q: number, type: BiquadFilterType) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = kit.hiss; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(kit.wild); s.start(); return g }; water = loop(1150, 0.7, "bandpass"); breeze = loop(300, 0.2, "lowpass"); breeze.gain.value = 0.02
    next = ctx.currentTime + 0.25; timer = window.setInterval(tick, 400)
  }
  const list = () => (dark ? DARK : LIGHT), level = () => (soft ? 0.34 : 0.85)
  /** music down, or up again */
  const fade = (to: number, sec: number) => { if (!ctx) return; const t = ctx.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(to, t, sec / 3) }
  const begin = () => { if (!tune) return; if (!on || document.hidden) { due = true /* as soon as somebody listens again */; return } due = false; const p = list()[turn % list().length]; key = p.key; tune.src = `${base}/s/${p.file}.mp3`; fade(level(), 0.6); tune.play().catch(() => { /* the visitor has left or switched off; the next touch of the button starts it */ }) }
  const rest = (sec: number) => { clearTimeout(wait); turn++; wait = window.setTimeout(begin, sec * 1000) }
  const tick = () => { if (!ctx || !on || ctx.state !== "running") return; if (next < ctx.currentTime) next = ctx.currentTime + 0.1; while (next < ctx.currentTime + 1.6) { nature(kit, next, night); next += BAR }; if (night > 0.5 !== dark) { dark = night > 0.5; turn = 0; clearTimeout(wait); clearTimeout(swap); fade(0, 2.4); swap = window.setTimeout(begin, 2600) }; if (Math.random() < 0.2) breeze.gain.setTargetAtTime(0.012 + Math.random() * 0.03, ctx.currentTime, 1.5) }
  const hush = () => { if (!ctx || !on) return; if (document.hidden) { tune?.pause(); void ctx.suspend() } else { void ctx.resume(); resume() } }, resume = () => { if (due) begin(); else if (tune?.src && tune.paused && !tune.ended) void tune.play().catch(() => {}) }; document.addEventListener("visibilitychange", hush)
  return {
    async toggle(v: boolean) { on = v; clearTimeout(nap); if (v && !ctx) start(); else if (v) resume(); if (!ctx) return; if (v) { await ctx.resume(); if (ctx && on) tick() } if (!ctx) return; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, on ? 0.7 : 0.25); if (!on) nap = window.setTimeout(() => { if (!on) { tune?.pause(); void ctx?.suspend() } }, 1500) },
    /** the bowl that is struck when day turns to night and back */
    bell(k = 1) { if (!ctx || !on) return; const t = ctx.currentTime; kit.bowl(k < 1 ? 0 : 5, t, 0.16, 7); kit.bowl(k < 1 ? 3 : 8, t + 0.28, 0.08, 6) },
    /** touching something plays two notes of the scale */
    knock() { if (!ctx || !on) return; const s = 5 + Math.floor(Math.random() * 4); kit.pluck(s, ctx.currentTime, 0.26); kit.pluck(s + 2, ctx.currentTime + 0.09, 0.2) },
    /** a shoe on brick, softer or harder */
    step(k: number) { if (!ctx || !on) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = kit.hiss; f.type = "lowpass"; f.frequency.value = 520 + Math.random() * 260 + 300 * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.085 * k, t + 0.006); g.gain.setTargetAtTime(0, t + 0.012, 0.028); s.connect(f).connect(g).connect(kit.wild); s.start(t, Math.random() * 2); s.stop(t + 0.25) },
    /** wings: the real wingbeats of a pigeon, passing from one side to the other as the bird does */
    wings(w: Wing) { if (!ctx || !on) return; const t = ctx.currentTime + 0.01, near = Math.max(0, 1 - w.far / 17); if (kit.real) { kit.call("wings", t, (w.up ? 0.95 : 0.8) * near * near + 0.035, w.from, 1 - near, (w.up ? 0.98 : 0.8) + Math.random() * 0.12, w.to); return } if (t - last < 0.5) return; last = t
      const c = ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), v = 0.14 * near; s.buffer = kit.hiss; f.type = "bandpass"; f.frequency.value = 900 + Math.random() * 500; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); for (let i = 0; i < 14; i++) { const q = t + i * (0.085 + Math.random() * 0.02), k = v * Math.exp(-i * 0.2); g.gain.setTargetAtTime(k, q, 0.012); g.gain.setTargetAtTime(k * 0.12, q + 0.035, 0.018) } g.gain.setTargetAtTime(0, t + 1.5, 0.1); s.connect(f).connect(g).connect(kit.wild); s.start(t, Math.random()); s.stop(t + 2.2) },
    /** n: how dark it is; talk: somebody is speaking, so the music steps back */
    set(n: number, nearWater: number, talk = false) { night = n; if (talk !== soft) { soft = talk; if (on && music && !tune?.paused) fade(level(), 1.2) } if (ctx && on) water.gain.setTargetAtTime(nearWater * 0.11, ctx.currentTime, 0.4) },
    dispose() { clearInterval(timer); for (const t of [nap, wait, swap]) clearTimeout(t); if (tune) { tune.onended = tune.onerror = null; tune.pause(); tune.removeAttribute("src"); tune = null } document.removeEventListener("visibilitychange", hush); void ctx?.close(); ctx = null },
  }
}
