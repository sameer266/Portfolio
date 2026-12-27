// Quiet, fully synthesised town ambience. Nothing plays until the visitor asks for it.
export function createSound() {
  let ctx: AudioContext | null = null, out: GainNode, wind: GainNode, windF: BiquadFilterNode, water: GainNode, timer = 0, on = false, night = 0
  const noise = (c: AudioContext) => { const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = l * 6 } const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s }
  const start = () => {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination)
    windF = ctx.createBiquadFilter(); windF.type = "bandpass"; windF.frequency.value = 380; windF.Q.value = 0.5; wind = ctx.createGain(); wind.gain.value = 0.18; noise(ctx).connect(windF).connect(wind).connect(out)
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900; water = ctx.createGain(); water.gain.value = 0; noise(ctx).connect(hp).connect(water).connect(out)
    timer = window.setInterval(() => { if (!ctx || !on) return; const t = ctx.currentTime; wind.gain.linearRampToValueAtTime(0.1 + Math.random() * (0.14 + night * 0.22), t + 2.2); windF.frequency.linearRampToValueAtTime(260 + Math.random() * 380, t + 2.2); if (night < 0.4 && Math.random() < 0.6) bird(); if (night > 0.6) cricket() }, 2300)
  }
  const tone = (f0: number, f1: number, at: number, dur: number, vol: number, type: OscillatorType = "sine") => { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.05) }
  const bird = () => { const t = ctx!.currentTime + Math.random(), f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(f * (1 + Math.random() * 0.12), f * (0.8 + Math.random() * 0.5), t + i * 0.13, 0.08, 0.018) }
  const cricket = () => { const t = ctx!.currentTime; for (let i = 0; i < 9; i++) tone(4300, 4250, t + i * 0.11 + (i > 4 ? 0.5 : 0), 0.05, 0.007, "triangle") }
  return {
    async toggle(v: boolean) { on = v; if (v && !ctx) start(); if (!ctx) return; if (v) await ctx.resume(); out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, 0.4) },
    /** a small temple bell: inharmonic partials, long tail */
    bell(k = 1) { if (!ctx || !on) return; const t = ctx.currentTime; [[1, 0.1, 4.5], [2.01, 0.06, 3.2], [2.74, 0.05, 2.4], [4.1, 0.025, 1.4], [5.4, 0.012, 0.8]].forEach(([m, v, d]) => tone(620 * k * m, 618 * k * m, t, d, v)) },
    knock() { if (!ctx || !on) return; tone(210, 90, ctx.currentTime, 0.12, 0.12, "triangle") },
    set(n: number, nearWater: number) { night = n; if (ctx) water.gain.setTargetAtTime(nearWater * 0.1, ctx.currentTime, 0.3) },
    dispose() { clearInterval(timer); void ctx?.close(); ctx = null },
  }
}
