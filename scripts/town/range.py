"""The mountains and hills on the horizon, cut out of two photographs taken side by side, and the moon.
python range.py <manaslu.jpg> <ganesh.jpg> <lroc moon map.jpg> <out folder>
photos: "View of Himalchuli and Manaslu from Suryachaur, Nuwakot1" and "View of Ganesh Himal from Suryachaur, Nuwakot2" by Shadow Ayush, CC BY-SA 4.0. moon: NASA LRO."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, gaussian_filter1d, median_filter
Image.MAX_IMAGE_PIXELS = None; MP, GP, LP, OUT = sys.argv[1:5]; W = 4096; T, B, OV = 1480, 3960, 520
sm = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def path(score, guide, reach):
    """the smoothest line through the strongest edge, kept near a hand-drawn guide"""
    n = score.shape[1]; k = 2 * reach + 1; y0 = guide.astype(int) - reach; cost = np.full((n, k), 1e9); back = np.zeros((n, k), int); get = lambda x: -score[np.clip(y0[x] + np.arange(k), 0, score.shape[0] - 1), x]; cost[0] = get(0)
    for x in range(1, n):
        d = y0[x] - y0[x - 1]; best = np.full(k, 1e9); arg = np.zeros(k, int)
        for s in range(-3, 4):
            i = np.arange(k) + d + s; ok = (i >= 0) & (i < k); c = np.where(ok, cost[x - 1][np.clip(i, 0, k - 1)] + abs(s) * .25, 1e9); b = c < best; best[b] = c[b]; arg[b] = i[b]
        cost[x] = best + get(x); back[x] = arg
    j = int(cost[-1].argmin()); out = np.zeros(n)
    for x in range(n - 1, -1, -1): out[x] = y0[x] + j; j = back[x, j]
    return out
def cut(f, sky_guide, hill_guide, f_plume=False):
    im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32); h, w, _ = im.shape; L = im @ np.array([.3, .5, .2], np.float32); R = im[..., 0]
    q = 3; g = gaussian_filter(R, 3)[::q, ::q]; up = lambda a, k: np.roll(a, k, 0); xs = np.arange(0, w, q)
    pts = lambda G: np.interp(xs, *np.array([(x * 4.12, (y * 1.0989 + 507) * 3.75) for x, y in G]).T) / q
    e = np.abs(up(g, -2) - up(g, 2)); lo = gaussian_filter(R, 14)[::q, ::q]
    top = pts(sky_guide) * q - 210; gg = gaussian_filter(im, (1.3, 1.3, 0)); st = np.zeros((h, w), np.float32); st[3:-3] = np.abs(gg[6:] - gg[:-6]).sum(-1); t0 = np.interp(np.arange(w), xs, top).clip(20, h - 700).astype(int)  # sky is smooth: the first hard step is the ridge
    sky = np.array([t0[x] + int(np.argmax(st[t0[x]:t0[x] + 620, x] > 30)) for x in range(w)], np.float32); sky = median_filter(sky, 9); hand = np.interp(np.arange(w), xs, pts(sky_guide) * q); plume = gaussian_filter1d(((np.arange(w) > 3820) & (np.arange(w) < 4420) & (f_plume)).astype(np.float32), 12); sky = sky * (1 - plume) + hand * plume; hill = path((up(lo, 9) - up(lo, -9)) / 9 + e / 60, pts(hill_guide), 42)
    full = lambda p: gaussian_filter1d(np.interp(np.arange(w), xs, p * q), 1.5)
    return im, sky - 1.5, gaussian_filter1d(full(hill), 1.5 if f_plume else 14)
M = cut(MP, [(0, 185), (150, 145), (250, 128), (330, 115), (390, 90), (450, 65), (520, 18), (580, 2), (625, 10), (650, 0), (700, -45), (760, 8), (800, 35), (880, 65), (945, 12), (1000, 48), (1045, 85), (1090, 88), (1140, 60), (1210, 48), (1250, 70), (1370, 90), (1420, 75), (1456, 88)],
        [(0, 268), (60, 262), (150, 242), (210, 256), (290, 254), (440, 230), (560, 242), (700, 235), (800, 250), (830, 250), (900, 219), (1050, 195), (1150, 175), (1250, 135), (1330, 123), (1456, 116)], True)
G = cut(GP, [(0, 78), (70, 58), (140, 32), (190, -8), (240, -20), (310, -2), (370, 14), (430, -5), (500, -35), (540, -42), (600, -20), (650, 5), (720, -20), (800, -10), (870, -30), (930, -20), (990, 5), (1090, 8), (1150, 18), (1210, 2), (1270, 38), (1330, 28), (1400, 72), (1456, 76)],
        [(0, 100), (90, 100), (180, 124), (350, 122), (430, 120), (600, 104), (760, 128), (830, 150), (900, 130), (990, 114), (1130, 105), (1230, 112), (1320, 92), (1400, 76), (1456, 76)])
grade = lambda c, lo, hi, a, b, gm: np.stack([a[i] + (b[i] - a[i]) * np.clip((c[..., i] - lo[i]) / (hi[i] - lo[i]), 0, 1.15) ** gm for i in range(3)], -1)
def layers(im, sky, hill):
    h, w, _ = im.shape; yy = np.arange(h, dtype=np.float32)[:, None]; m = yy > hill[None] + 4; s = (yy > sky[None] + 6) & ~m; pc = lambda k, p: np.percentile(im[k][::97], p, axis=0)
    snow = grade(im, pc(s, 1.5), pc(s, 99.3), (36, 54, 80), (255, 248, 234), 1.0); hills = grade(im, pc(m, .7), pc(m, 99.6), (10, 17, 13), (166, 172, 118), .95) * .8 + im * np.array([.13, .17, .16]); far = sm(118, 150, gaussian_filter(im[..., 2], 25))[..., None] * .75; hills = hills * (1 - far) + (im * .62 + (im @ np.array([.3, .5, .2]))[..., None] * .38) * np.array([1.0, .95, .84]) * far
    a = sm(-1.5, 1.5, yy - sky[None] - 1); b = sm(-1.8, 1.8, yy - hill[None] - 1)
    for c, l in ((snow, sky), (hills, hill)):   # carry the ridge colour up past the edge, so no blue rim is left
        k = np.clip(l + 7, 0, h - 1).astype(int); up = np.arange(h)[:, None] < k[None]; c[:] = np.where(up[..., None], c[k, np.arange(w)][None], c)
    return np.dstack([snow, a * 255]), np.dstack([hills, b * 255])
Ms, Mh = layers(*M); Gs, Gh = layers(*G); f = sm(0, 1, np.linspace(0, 1, OV))[None, :, None]
def join(a, b):
    p, q = a[:, -OV:], b[:, :OV]; u, v = p[..., 3:] / 255 * np.minimum(1, 2 - 2 * f), q[..., 3:] / 255 * np.minimum(1, 2 * f); al = 1 - (1 - u) * (1 - v); wu, wv = u * (1 - f) + 1e-6, v * f + 1e-6
    return np.concatenate([a[:, :-OV], np.dstack([(p[..., :3] * wu + q[..., :3] * wv) / (wu + wv), al * 255]), b[:, OV:]], 1)
def save(a, name, y0, y1):
    a = a[y0:y1]; al = a[..., 3:] / 255; h = int((y1 - y0) * W / a.shape[1]); o = Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA').resize((W, h), Image.LANCZOS); rgb = o.convert('RGB').filter(ImageFilter.UnsharpMask(1.2, 80, 2)); rgb.putalpha(o.getchannel('A'))
    rgb.save(f'{OUT}/{name}.webp', quality=82, method=5, exact=True); print(name, rgb.size, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
save(join(Ms, Gs), 'peaks', T, 3080); save(join(Mh, Gh), 'hills', 2060, B)
# the near side of the moon, seen straight on
m = np.asarray(Image.open(LP).convert('RGB')).astype(np.float32); n = 320; y, x = np.mgrid[1:-1:n * 1j, -1:1:n * 1j]; r2 = x * x + y * y; z = np.sqrt(np.clip(1 - r2, 0, 1)); u = (np.arctan2(x, z) / (2 * np.pi) + .5) * (m.shape[1] - 1); v = (.5 - np.arcsin(np.clip(y, -1, 1)) / np.pi) * (m.shape[0] - 1)
from scipy.ndimage import map_coordinates
c = np.stack([map_coordinates(m[..., i], [v, u], order=1) for i in range(3)], -1); c = (c - 30) * 1.25; Image.fromarray(np.dstack([c, sm(1.0, .985, np.sqrt(r2)) * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(f'{OUT}/moon.webp', quality=88, exact=True); print('moon', os.path.getsize(f'{OUT}/moon.webp') // 1024, 'KB')
