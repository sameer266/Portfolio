"""Prepares the music of the town: python music.py <folder of recordings> <out folder>
Cuts, fades and brings the pieces to the same loudness (ITU BS.1770, one number for the whole piece). Needs numpy, scipy, soundfile, lameenc.
  bombay.mp3  Bombay Summer, Shane Ivers, https://www.silvermansound.com/free-music/bombay-summer, CC BY 4.0
  dhaka.mp3   Dhaka, Kevin MacLeod, https://incompetech.com, CC BY 4.0
  river.mp3   River Flute (four minutes, from 0:12), Kevin MacLeod, https://incompetech.com, CC BY 4.0"""
import sys, numpy as np, soundfile as sf, lameenc
from scipy.signal import lfilter, resample_poly
SRC, OUT = sys.argv[1:3]; RATE = 48000
# file, from, to (seconds, None = to the end), fade in, fade out, loudness in LUFS, kbit/s
PIECES = [("bombay", 0, None, .05, 3, -18, 160), ("dhaka", 0, None, 1.5, 5, -19.5, 128), ("river", 12, 252, 1.5, 12, -19, 128)]
def loudness(x):
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0)
    n, h = int(.4 * RATE), int(.1 * RATE); p = np.array([(y[i:i + n] ** 2).mean(0).sum() for i in range(0, len(y) - n, h)]) + 1e-12; l = -.691 + 10 * np.log10(p); q = p[l > -70]; g = -.691 + 10 * np.log10(q.mean()) - 10; return -.691 + 10 * np.log10(p[l > g].mean())
def limit(x, top=.89):  # turns loud moments down smoothly instead of cutting them off
    n = int(.005 * RATE); p = abs(x).max(1); k = len(p) // n + 1; b = np.array([p[i * n:(i + 1) * n].max(initial=0) for i in range(k)]); g = np.minimum(1, top / np.maximum(b, 1e-6)); g = np.array([g[max(0, i - 2):i + 3].min() for i in range(k)]); r = g.copy()
    for i in range(1, k): r[i] = min(g[i], r[i - 1] + .012)
    return np.clip(x * np.interp(np.arange(len(p)), np.arange(k) * n, r)[:, None], -top, top)
for name, a, b, up, down, want, kbit in PIECES:
    x, r = sf.read(f"{SRC}/{name}.mp3"); g = np.gcd(r, RATE); x = resample_poly(x, RATE // g, r // g, axis=0)[int(a * RATE):int(b * RATE) if b else None]
    loud = np.where(abs(x).max(1) > .002)[0]; x = x[loud[0]:loud[-1] + 1].copy(); f = int(up * RATE); x[:f] *= np.linspace(0, 1, f)[:, None] ** 1.5; f = int(down * RATE); x[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    x = limit(x * 10 ** ((want - loudness(x)) / 20)); e = lameenc.Encoder(); e.set_bit_rate(kbit); e.set_in_sample_rate(RATE); e.set_channels(2); e.set_quality(2); d = e.encode((x * 32767).astype("<i2").tobytes()) + e.flush(); open(f"{OUT}/{name}.mp3", "wb").write(d)
    print(f"{name}: {len(x) / RATE:.0f} s, {loudness(x):.1f} LUFS, peak {abs(x).max():.2f}, {len(d) / 1e6:.1f} MB")
