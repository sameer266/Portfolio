"""Carved wood: tiling relief textures, plus the gilt torana and roof struts (the peacock window is in panels.py). Run: python carvings.py <dark wood jpg> <texture out> <mesh out>"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from sdf import relief, save, srgb, noise, fbm
wood_src, TO, MO = sys.argv[1:4]
clip = lambda v: np.clip(v, 0, 1)
dome = lambda d: np.sqrt(clip(1 - d * d))                       # d = distance / radius
def grid(w, h): x = (np.arange(w) + 0.5) / w; y = (np.arange(h) + 0.5) / h; return np.meshgrid(x, y)
def disc(X, Y, cx, cy, rx, ry=None, a=0): c, s = np.cos(a), np.sin(a); dx, dy = X - cx, Y - cy; return np.hypot((dx * c + dy * s) / rx, (-dx * s + dy * c) / (ry or rx))
def tube(X, Y, pts, r):
    d = np.full(X.shape, 9.0); r = r if hasattr(r, "__len__") else [r] * len(pts)
    for i in range(len(pts) - 1):
        (ax, ay), (bx, by) = pts[i], pts[i + 1]; vx, vy = bx - ax, by - ay; t = clip(((X - ax) * vx + (Y - ay) * vy) / max(vx * vx + vy * vy, 1e-9)); d = np.minimum(d, np.hypot(X - ax - t * vx, Y - ay - t * vy) / (r[i] + (r[i + 1] - r[i]) * t))
    return dome(d)
def spiral(cx, cy, r, turns=1.6, a0=0, flip=1, n=26): t = np.linspace(0, 1, n); a = a0 + flip * t * turns * 2 * np.pi; return [(cx + np.cos(q) * r * (1 - k * 0.92), cy + np.sin(q) * r * (1 - k * 0.92)) for q, k in zip(a, t)]
def normal(H, s): g = lambda ax: (np.roll(H, -1, ax) - np.roll(H, 1, ax)) * s; n = np.stack([-g(1), g(0), np.ones_like(H)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def png(a, p, q=88): Image.fromarray((clip(a) * 255 + 0.5).astype(np.uint8)).save(p, quality=q, method=6)

def frieze():
    """2048 square, four rows: lotus petals, vine scroll, beads and rope, niches with figures. All tile sideways."""
    W = 2048; Q = W // 4; H = np.zeros((W, W))
    X, Y = grid(W, Q); n = 8; x = (X * n) % 1 - 0.5                                       # lotus row
    a = np.maximum(dome(np.hypot(x / 0.47, (Y - 0.32) / 0.6)) * (Y > 0.3), dome(np.abs(x) / 0.47) * (Y <= 0.32) * (Y > 0.08)) * 0.75; a = np.maximum(a, tube(x + 0, Y, [(0, 0.12), (0, 0.8)], [0.13, 0.05]) * 0.95); x2 = (X * n + 0.5) % 1 - 0.5; a = np.maximum(a, dome(np.hypot(x2 / 0.3, (Y - 0.35) / 0.6)) * (Y > .35) * 0.38); a[Y < 0.08] = 0.9; a[Y > 0.94] = 0.7; H[0:Q] = a
    n = 4; x = (X * n) % 1; b = tube(x, Y, [(q, 0.5 + 0.2 * np.sin(q * 2 * np.pi)) for q in np.linspace(-0.05, 1.05, 30)], 0.045) * 0.6    # vine
    for cx, cy, f, a0 in ((0.25, 0.4, 1, np.pi / 2), (0.75, 0.6, -1, -np.pi / 2)):
        b = np.maximum(b, tube(x, Y, spiral(cx, cy, 0.2, 1.4, a0, f), np.linspace(0.04, 0.022, 26)) * 0.85); b = np.maximum(b, dome(disc(x, Y, cx, cy, 0.05, 0.06)))
        for k in range(7): q = a0 + k * 0.95; b = np.maximum(b, dome(disc(x, Y, cx + np.cos(q) * 0.225, cy + np.sin(q) * 0.27, 0.03, 0.075, q)) * 0.6)
    b[(Y < 0.07) | (Y > 0.93)] = 0.85; H[Q:2 * Q] = b
    n = 24; x = (X * n) % 1 - 0.5; c = dome(np.hypot(x / 0.44, (Y - 0.2) / 0.13)); 
    for s in (1, -1):                                                                       # two strands plaited over and under
        y0 = 0.545 + s * 0.085 * np.sin(X * 14 * np.pi); e = np.abs(Y - y0) / 0.056; c = np.maximum(c, dome(e) * (0.68 + s * 0.27 * np.cos(X * 14 * np.pi)) - 0.12 * (np.abs(e) < 0.2)); c = np.maximum(c, dome(np.hypot(((X * 14 + 0.5 * 0) % 1 - 0.5) / 0.16, (Y - 0.545) / 0.032)) * 0.5)
    r = 0; x = (X * 12) % 1 - 0.5; c = np.maximum(c, clip(1 - np.abs(x) / 0.36 - np.abs(Y - 0.86) / 0.13) ** 0.6 * 0.9); c[np.abs(Y - 0.37) < 0.025] = 0.8; c[np.abs(Y - 0.71) < 0.02] = 0.8; H[2 * Q:3 * Q] = c
    n = 6; x = (X * n) % 1 - 0.5; d = tube(np.abs(x), Y, [(0.5, 0.1), (0.5, 0.95)], 0.075) * 0.9; d = np.maximum(d, tube(np.abs(x), Y, [(0.43, 0.42), (0.36, 0.26), (0.2, 0.15), (0, 0.1)], 0.045) * 0.8)
    for cx, cy, rx, ry, h in ((0, 0.3, 0.075, 0.1, 1), (0, 0.27, 0.15, 0.17, 0.3), (0, 0.52, 0.13, 0.17, 0.85), (0.15, 0.74, 0.17, 0.08, 0.8), (0.19, 0.5, 0.045, 0.15, 0.75), (0.13, 0.62, 0.06, 0.05, 0.9)): d = np.maximum(d, dome(disc(np.abs(x), Y, cx, cy, rx, ry)) * h)
    d[Y > 0.9] = 0.9; H[3 * Q:] = d; return H

def finish(H, name, strength, alpha=None):
    k = H.shape[0] / 1024; H = gaussian_filter(H, 1.0 * max(k, 0.8), mode="wrap"); w = np.asarray(Image.open(wood_src).convert("RGB").resize(H.shape[::-1]), float) / 255; g = w.mean(-1); g = g / g.mean()
    ao = clip(1 - 2.2 * (gaussian_filter(H, 9 * k, mode="wrap") - H).clip(0) - 0.9 * (gaussian_filter(H, 26 * k, mode="wrap") - H).clip(0)); edge = clip((H - gaussian_filter(H, 5 * k, mode="wrap")) * 5)
    base = np.array([0.36, 0.215, 0.145]); C = base * (0.55 + 0.45 * g)[..., None] * (0.18 + 0.82 * ao)[..., None]; C += edge[..., None] * np.array([0.16, 0.11, 0.075]); C += (clip(0.55 - ao) * 0.25)[..., None] * np.array([0.3, 0.22, 0.15])
    n = normal(H + 0.012 * g / k, strength * k) * 0.5 + 0.5
    if alpha is not None: C = np.dstack([C, alpha])
    png(C, f"{TO}/{name}_d.webp"); png(n, f"{TO}/{name}_n.webp", 90)

finish(frieze(), "carve", 9)
X, Y = grid(1024, 1024); L = np.zeros_like(X); mask = L.copy()                                 # tiki jhya lattice: over-and-under laths with bosses
for s in (1, -1):
    u = ((X + s * Y) * 6) % 1 - 0.5; v = ((X - s * Y) * 6) % 1; b = clip(1 - (np.abs(u) / 0.2) ** 4); L = np.maximum(L, b * (0.55 + 0.25 * np.cos((v + (0 if s > 0 else 0.5)) * 2 * np.pi))); mask = np.maximum(mask, b > 0.02)
p, q = (X * 6 + 0.5) % 1 - 0.5, (Y * 6 + 0.5) % 1 - 0.5
for ox in (0, 0.5): bx, by = (X * 6 + ox) % 1 - 0.5, (Y * 6 + ox) % 1 - 0.5; r = np.hypot(bx, by); L = np.maximum(L, dome(r / 0.19) * (0.75 + 0.25 * np.cos(np.arctan2(by, bx) * 6))); mask = np.maximum(mask, r < 0.19)
finish(np.roll(L, 0), "lattice", 7, mask.astype(float))

def woodcol(H, X, Y): P = np.stack([X * 3, Y * 14, H], -1); g = noise(P * 2, 1, 1); return srgb("#5a3421") * (0.8 + 0.45 * g)[..., None] + clip(H - 0.55)[..., None] * 0.05
def gold(H, X, Y): P = np.stack([X, Y, H], -1); t = clip(fbm(P, 9) + 0.1 + (0.35 - H)); return srgb("#d39a35") * (1 - t)[..., None] + srgb("#4a2c12") * t[..., None]

def torana(w=560, h=300):
    X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(1.07, 0, h)); r = np.hypot(X, Y); a = np.arctan2(Y, X); H = np.where(r < 0.985, 0.18, 0.0)
    for i in range(33): t = np.pi * i / 32; H = np.maximum(H, dome(disc(X, Y, np.cos(t) * 0.93, np.sin(t) * 0.93, 0.085, 0.04, t)) * 0.7)
    H = np.maximum(H, dome((r - 0.82) / 0.03) * (0.5 + 0.2 * np.cos(a * 70))); H = np.maximum(H, dome((r - 0.47) / 0.03) * 0.7)
    for s in (-1, 1):                                                                       # makaras and cloud scrolls
        for t, R, q in ((0.25, 0.64, 0.12), (0.62, 0.65, 0.115), (1.0, 0.65, 0.11)): cx, cy = s * np.cos(t) * R, np.sin(t) * R; H = np.maximum(H, tube(X, Y, spiral(cx, cy, q, 1.6, t, s), np.linspace(0.034, 0.016, 26)) * 0.75); H = np.maximum(H, dome(disc(X, Y, cx, cy, 0.03)) * 0.9)
        H = np.maximum(H, tube(X, Y, [(s * 0.9, 0.04), (s * 0.7, 0.08), (s * 0.58, 0.05)], [0.06, 0.07, 0.03]) * 0.95)
    f = lambda cx, cy, rx, ry, h=1, q=0: dome(disc(X, Y, cx, cy, rx, ry, q)) * h             # chhepu face at the top, seated figure below
    for args in ((0, 0.72, 0.16, 0.14, 0.95), (-0.06, 0.75, 0.035, 0.03, 1.1), (0.06, 0.75, 0.035, 0.03, 1.1), (0, 0.7, 0.03, 0.045, 1.15), (-0.15, 0.82, 0.05, 0.08, .9, .5), (0.15, 0.82, 0.05, 0.08, .9, -.5), (0, 0.86, 0.06, 0.09, .95), (0, 0.32, 0.055, 0.065, 1.0), (0, 0.4, 0.045, 0.05, .9), (0, 0.19, 0.085, 0.1, .9), (-0.1, 0.07, 0.11, 0.045, .9), (0.1, 0.07, 0.11, 0.045, .9), (-0.11, 0.18, 0.03, 0.09, .85, .4), (0.11, 0.18, 0.03, 0.09, .85, -.4)): H = np.maximum(H, f(*args))
    H = np.maximum(H, dome((np.hypot(X, Y - 0.3) - 0.14) / 0.02) * 0.6); return H, (r < 1.02) & (H > 0.01)
H, k = torana(); save(f"{MO}/torana.glb", dict(torana=relief(H, 2.0, 1.07, gold, 0.17, k)))

def strut(w=120, h=720):
    """Tunala: a many-armed figure under foliage, standing on a small animal."""
    X, Y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(6, -6, h)); H = np.full_like(X, 0.12); A = np.abs(X); f = lambda cx, cy, rx, ry, hh=1, q=0: dome(disc(A, Y, cx, cy, rx, ry, q)) * hh
    for cy in (5.2, 4.5, 3.8, 3.1): H = np.maximum(H, f(0.45, cy, 0.42, 0.3, 0.6, 0.6)); H = np.maximum(H, f(0, cy + 0.3, 0.2, 0.32, 0.7))
    for args in ((0, 2.05, 0.3, 0.42, 1), (0, 2.65, 0.2, 0.34, .9), (0.36, 2.0, 0.1, 0.24, .7), (0, 0.9, 0.46, 0.85, .9), (0, -0.2, 0.46, 0.45, .95), (0.22, -1.6, 0.24, 1.35, .85), (0.25, -3.0, 0.3, 0.2, .9), (0.2, 1.15, .17, .2, 1.05)): H = np.maximum(H, f(*args))
    for ey, ex in ((2.3, 0.9), (1.3, 0.92), (0.2, 0.86)): H = np.maximum(H, tube(A, Y, [(0.42, 1.45), (0.78, (1.45 + ey) / 2 - 0.2), (ex, ey)], 0.12) * 0.8)
    H = np.maximum(H, f(0, -3.7, 0.75, 0.42, .9)); H = np.maximum(H, f(0.5, -3.5, 0.24, 0.3, 1)); H = np.maximum(H, (np.abs(Y + 4.5) < 0.18) * 0.9); H = np.maximum(H, f(0.4, -5.2, 0.4, 0.45, .6)); H = np.where(A > 0.95, 0.3, H); return H
save(f"{MO}/strut.glb", dict(strut=relief(strut(), 0.2, 1.2, lambda H, X, Y: woodcol(H, X * 3, Y) * np.where((np.sin(Y * 38) > 0.86) & (H > 0.4), 1.6, 1)[..., None], 0.1)))
