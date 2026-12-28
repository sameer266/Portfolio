"""Cuts real bird recordings into one small file for the town: python birdsong.py <folder of recordings> <out.mp3>
Needs numpy, scipy, soundfile, lameenc. Prints the table that sound.ts uses. Recordings (names are what the script expects):
  wings.ogg    Flight of a pigeon, Joseph Sardin, BigSoundBank 0476, CC0
  coo.mp3      Pigeons and squabs, BeeProductive, Freesound 389409, CC0
  robin.ogg    TRSR OMRobin.ogg, T. R. Shankar Raman, Wikimedia Commons, CC BY-SA 4.0
  sparrow.ogg  Passer domesticus XC124181, Jonathon Jongsma, Wikimedia Commons, CC BY-SA 3.0
  kite.mp3     Milvus migrans XC543161, Yann Geshors, Wikimedia Commons, CC BY-SA 4.0"""
import sys, numpy as np, soundfile as sf, lameenc
from scipy.signal import butter, sosfiltfilt, stft, istft, resample_poly
SRC, OUT = sys.argv[1:3]; RATE = 44100; GAP = .25
# file, from, to, lowest and highest pitch kept, how much of the hiss to take away, finished loudness
CUTS = [("wings.ogg", .10, 2.15, 120, 9000, 0, .9), ("wings.ogg", 3.22, 4.95, 120, 9000, 0, .9), ("wings.ogg", 5.92, 7.65, 120, 9000, 0, .9),
        ("coo.mp3", .95, 5.25, 190, 800, .97, .8), ("coo.mp3", 27.15, 31.45, 190, 800, .97, .8),
        ("robin.ogg", .05, 2.35, 1500, 9500, .95, .8), ("robin.ogg", 13.6, 15.8, 1500, 9500, .95, .8), ("robin.ogg", 21.85, 24.0, 1500, 9500, .95, .8),
        ("kite.mp3", .12, 2.12, 1900, 7000, .97, .8), ("kite.mp3", 2.93, 4.78, 1900, 7000, .97, .8)]
def load(n):
    x, r = sf.read(f"{SRC}/{n}"); x = x.mean(1) if x.ndim > 1 else x; g = np.gcd(r, RATE); return resample_poly(x, RATE // g, r // g)
def clean(x, k):  # turn down whatever is no louder than the steady background, pitch by pitch
    if not k: return x
    _, _, z = stft(x, RATE, nperseg=1024, noverlap=768); m = abs(z); n = np.percentile(m, 35, axis=1, keepdims=True); g = np.clip((m / (n * 2.6 + 1e-9)) ** 2 - .6, 0, 1); g = np.apply_along_axis(lambda q: np.convolve(q, np.ones(5) / 5, "same"), 1, g)
    return istft(z * (1 - k + k * g), RATE, nperseg=1024, noverlap=768)[1][:len(x)]
raw = {n: load(n) for n in {c[0] for c in CUTS} | {"sparrow.ogg"}}
sp = raw["sparrow.ogg"]; hp = sosfiltfilt(butter(4, 1500, "high", fs=RATE, output="sos"), sp); env = np.convolve(abs(hp), np.ones(441) / 441, "same"); peaks = []
for i in np.argsort(env)[::-1]:  # the clearest single chirps, kept apart from each other
    if all(abs(i - p) > .7 * RATE for p in peaks) and RATE < i < len(sp) - RATE: peaks.append(i)
    if len(peaks) == 5: break
CUTS += [("sparrow.ogg", p / RATE - .10, p / RATE + .22, 1500, 9500, .9, .8) for p in sorted(peaks)]
out, at, table = [], 0., []
for n, a, b, lo, hi, k, peak in CUTS:
    x = sosfiltfilt(butter(4, [lo, hi], "band", fs=RATE, output="sos"), raw[n]); x = clean(x, k)[int(a * RATE):int(b * RATE)].copy(); f = int(.025 * RATE); x[:f] *= np.linspace(0, 1, f); t = int(min(.2, (b - a) * .3) * RATE); x[-t:] *= np.linspace(1, 0, t) ** 2
    x *= peak / np.percentile(abs(x), 99.95); x = np.tanh(x * .9) ; out += [x, np.zeros(int(GAP * RATE))]; table.append((n.split(".")[0], round(at, 3), round(len(x) / RATE, 3))); at += (len(x) + int(GAP * RATE)) / RATE
y = np.clip(np.concatenate(out), -1, 1); e = lameenc.Encoder(); e.set_bit_rate(64); e.set_in_sample_rate(RATE); e.set_channels(1); e.set_quality(2); d = e.encode((y * 32000).astype("<i2").tobytes()) + e.flush(); open(OUT, "wb").write(d)
names = {}
for n, s, l in table: names.setdefault(n, []).append([s, l])
print(names, len(d) // 1024, "KB", round(at, 1), "s")
