"""Painted and carved close-up pieces. Run: python panels.py <texture out> <mesh out> [mask|road|window|gate ...]
mask: hand painting for the Lakhey, projected from the front. road: herringbone brick. window: the peacock window. gate: the Golden Gate."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, zoom
from scipy.interpolate import PchipInterpolator, CubicSpline
from sdf import save, srgb
TO, MO = sys.argv[1:3]; only = sys.argv[3:] or ["mask", "road", "window", "gate"]
clip = lambda v, a=0, b=1: np.clip(v, a, b); dome = lambda d: np.sqrt(clip(1 - d * d))
def out(a, name, q=90): Image.fromarray((clip(a) * 255 + 0.5).astype(np.uint8)).save(f"{TO}/{name}.webp", quality=q, method=6)
def normals(Z, px, wrap=False):
    """Z in metres, px = metres per pixel"""
    g = (lambda ax: (np.roll(Z, -1, ax) - np.roll(Z, 1, ax)) / (2 * px)) if wrap else (lambda ax: np.gradient(Z, px, axis=ax)); n = np.stack([-g(1), g(0), np.ones_like(Z)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * 0.5 + 0.5
def smoothnoise(h, w, cells, seed, oct=4):
    r = np.random.default_rng(seed); a = np.zeros((h, w)); k = 1.0; t = 0
    for o in range(oct): cy, cx = cells[0] << o, cells[1] << o; g = r.random((cy, cx)); g = np.pad(g, 2, mode="wrap"); z = zoom(g, (h / cy, w / cx), order=1, grid_mode=True, mode="nearest"); oy, ox = int(2 * h / cy), int(2 * w / cx); a += z[oy:oy + h, ox:ox + w] * k; t += k; k *= 0.55
    return a / t

def mask():
    N = 4096; K = N / 0.8; im = Image.new("RGB", (N, N), "#a5070e"); d = ImageDraw.Draw(im); P = lambda p: ((p[0] + 0.4) * K, (0.4 - p[1]) * K)
    def curve(pts, n=16):                                                                   # Catmull-Rom through the points
        p = [np.array(q, float) for q in pts]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; o = []
        for i in range(1, len(p) - 2):
            for t in np.linspace(0, 1, n, endpoint=False): a, b, c, e = p[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3))
        return o + [p[-2]]
    def line(pts, w, col, taper=False, raw=False):
        q = pts if raw else curve(pts); n = len(q)
        for i in range(n * 6): t = i / (n * 6 - 1) * (n - 1); j = min(int(t), n - 2); c = P(q[j] + (q[j + 1] - q[j]) * (t - j)); r = w * K / 2 * (np.sin(np.pi * (0.08 + 0.92 * i / (n * 6 - 1))) ** 0.7 if taper else 1); d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=col)
    def area(pts, col): d.polygon([P(q) for q in pts], fill=col)
    def disc(x, y, r, col, ry=None): c = P((x, y)); a, b = r * K, (ry or r) * K; d.ellipse((c[0] - a, c[1] - b, c[0] + a, c[1] + b), fill=col)
    Y, O, DO, INK, WH = "#f2b00e", "#e2620a", "#a83a0c", "#101a33", "#f3efe4"
    def tongue(b, t, w, bend=0.0):
        """one lick of flame: orange outline, yellow body, fine orange strokes"""
        b, t = np.array(b, float), np.array(t, float); v = t - b; L = np.hypot(*v); n = np.array([-v[1], v[0]]) / L; mid = lambda k: b + v * k + n * bend * np.sin(k * np.pi) * L
        for s, c in ((1.0, DO), (0.86, Y)):
            prof = lambda k: w * s * (np.sin(np.pi * min(1, 0.32 + 0.68 * k)) ** 0.8 if k < 1 else 0); ks = np.linspace(0, 1 if s == 1 else 0.95, 24); area([mid(k) + n * prof(k) for k in ks] + [mid(k) - n * prof(k) for k in ks[::-1]], c)
        for q in (-0.5, 0, 0.5): line([mid(k) + n * q * w * (1 - k * 0.75) for k in (0.0, 0.3, 0.55, 0.8 - abs(q) * 0.2)], 0.0022, O, True)
    # thin white drawing on the forehead, cheeks and chin
    for pts in ([(0.02, 0.33), (0.1, 0.325), (0.155, 0.27), (0.15, 0.215), (0.11, 0.2)], [(0.24, 0.2), (0.215, 0.235), (0.18, 0.235)], [(0.075, -0.002), (0.13, -0.012), (0.2, 0.0), (0.245, -0.05), (0.235, -0.12)], [(0.07, -0.29), (0.13, -0.262), (0.19, -0.27), (0.22, -0.215)], [(0.262, 0.1), (0.262, 0.02), (0.255, -0.05)]): line(pts, 0.0021, "#f0c9bd")
    # cheeks: flames spreading out from the mouth
    for b, t, w, q in (((0.1, -0.075), (0.088, 0.0), 0.014, 0.1), ((0.125, -0.08), (0.135, 0.008), 0.017, 0.1), ((0.15, -0.09), (0.182, -0.002), 0.018, 0.1), ((0.165, -0.105), (0.222, -0.03), 0.019, 0.1), ((0.17, -0.13), (0.238, -0.078), 0.018, 0.08), ((0.17, -0.155), (0.238, -0.13), 0.017, -0.05), ((0.165, -0.175), (0.222, -0.19), 0.016, -0.1), ((0.15, -0.195), (0.192, -0.235), 0.014, -0.1)): tongue(b, t, w, q)
    area(curve([(0.06, -0.07), (0.12, -0.05), (0.175, -0.085), (0.19, -0.14), (0.18, -0.19), (0.13, -0.215)]), Y)
    for i in range(11): a = np.radians(98 - i * 15.5); c, r0, r1 = np.array((0.12, -0.14)), 0.05, 0.078 + 0.006 * (i % 2); line([c + np.array((np.cos(a), np.sin(a))) * r for r in (r0, (r0 + r1) / 2, r1)], 0.0022, O, True)
    # eyebrows
    for i in range(9): k = i / 8; b = (0.052 + 0.145 * k, 0.122 + 0.034 * np.sin(k * 2.2)); tongue(b, (b[0] + 0.03 + 0.03 * k, b[1] + 0.052 - 0.02 * k + 0.012 * np.sin(k * 3)), 0.0145, 0.16)
    area(curve([(0.036, 0.113), (0.06, 0.146), (0.11, 0.176), (0.17, 0.182), (0.222, 0.166)]) + curve([(0.222, 0.156), (0.16, 0.146), (0.1, 0.128), (0.06, 0.106), (0.036, 0.107)]), Y)
    for i in range(26): k = i / 25; x = 0.05 + 0.165 * k; y = 0.112 + 0.045 * k ** 0.7; line([(x, y), (x + 0.008, y + 0.014), (x + 0.021, y + 0.026 + 0.006 * np.sin(k * 3))], 0.0021, O if i % 2 else DO, True)
    line([(0.034, 0.12), (0.042, 0.103), (0.066, 0.105), (0.11, 0.125), (0.165, 0.142), (0.225, 0.152)], 0.009, INK); line([(0.044, 0.108), (0.068, 0.11), (0.11, 0.13), (0.165, 0.147), (0.222, 0.156)], 0.0022, "#4f8fc0")
    # eyes
    top, bot = [(0.05, 0.045), (0.085, 0.098), (0.145, 0.108), (0.215, 0.062)], [(0.215, 0.062), (0.15, 0.018), (0.09, 0.018), (0.05, 0.045)]
    area(curve(top) + curve(bot), WH); disc(0.128, 0.061, 0.0335, "#6d4a2c"); disc(0.128, 0.061, 0.0305, "#0a0807"); disc(0.118, 0.073, 0.0065, "#ffffff"); line(bot, 0.0085, INK); line(top, 0.0125, INK); line([(0.06, 0.028), (0.095, 0.008), (0.15, 0.007), (0.205, 0.042)], 0.0022, "#5c9ccb")
    for t in ((0.268, 0.085), (0.274, 0.06), (0.262, 0.036)): tongue((0.229, 0.061), t, 0.0085, 0.05)
    # brow jewel, nose, nostrils
    for i in range(4): a = np.radians(90 - i * 21); tongue((0.05 * np.cos(a), 0.2 + 0.05 * np.sin(a)), (0.098 * np.cos(a), 0.2 + 0.098 * np.sin(a)), 0.0125)
    disc(0, 0.2, 0.0565, "#26351c"); disc(0, 0.2, 0.0495, "#d9a91b"); disc(0, 0.2, 0.0425, "#efc933")
    disc(0, 0.103, 0.0165, INK, 0.0205); disc(0, 0.103, 0.0125, Y, 0.0165); disc(0, 0.103, 0.0065, "#8f1016", 0.0095)
    for s, c in ((1.16, DO), (1, "#f7cf3a")): area(curve([(0, 0.083 if s > 1 else 0.079), (0.009 * s, 0.045), (0.0235 * s, 0.002), (0.018 * s, -0.022), (0, -0.031 * (1.06 if s > 1 else 1))]) + [np.array((0, 0.08))], c)
    disc(0.03, -0.066, 0.0125, "#3a0507", 0.0085); line([(0.014, -0.052), (0.045, -0.072), (0.068, -0.055), (0.068, -0.034)], 0.0022, "#6e0a0e")
    # mouth
    lip = curve([(0, -0.073), (0.07, -0.064), (0.145, -0.08), (0.19, -0.15), (0.15, -0.212), (0.07, -0.24), (0, -0.246)]); area(lip + [np.array((0, -0.16))], "#d2306b"); line(lip, 0.0052, "#5b0a1c", raw=True); area(curve([(0, -0.119), (0.07, -0.113), (0.128, -0.128), (0.146, -0.155), (0.12, -0.19), (0.06, -0.2), (0, -0.203)]) + [np.array((0, -0.16))], "#2a0508"); line([(0, -0.092), (0.07, -0.085), (0.135, -0.1)], 0.005, "#f59bbd"); line([(0, -0.224), (0.07, -0.218), (0.13, -0.196)], 0.005, "#f59bbd")
    for x in (0.015, 0.045, 0.075, 0.105):
        for y0, y1 in ((-0.122, -0.1625), (-0.1655, -0.2)): a, b = P((x - 0.0135, y0)), P((x + 0.0135, y1)); d.rounded_rectangle((*a, *b), 0.005 * K, fill=WH)
    T = [(0.052, -0.112), (0.1, -0.147), (0.15, -0.192), (0.211, -0.23)]; W_ = [0.027, 0.026, 0.0215, 0.006]
    for g, c in ((0.004, "#4a2414"), (0, "#f1eadb")): q = curve(T, 40); [disc(*q[i], np.interp(i / (len(q) - 1) * 3, range(4), W_) + g, c) for i in range(len(q))]
    line([(0.07, -0.135), (0.105, -0.163), (0.15, -0.2), (0.196, -0.227)], 0.0045, "#d9c9a6", True)
    # chin flame
    for t, w in (((0.075, -0.262), 0.0125), ((0.062, -0.29), 0.0125), ((0.032, -0.312), 0.0125), ((0.0, -0.322), 0.0125)): tongue((0.004, -0.262), t, w)
    disc(0, -0.262, 0.0165, DO); disc(0, -0.262, 0.0135, Y)
    # ears: dark slot, white rim, green and pink disc
    s = P((0.297, 0.01)); d.rounded_rectangle((s[0] - 0.0185 * K, s[1] - 0.079 * K, s[0] + 0.0185 * K, s[1] + 0.079 * K), 0.017 * K, fill="#160608"); line([(0.27, 0.07), (0.297, 0.099), (0.324, 0.07), (0.325, -0.05), (0.3, -0.081), (0.271, -0.05), (0.27, 0.07)], 0.0022, "#f0c9bd")
    a, b = P((0.291, -0.09)), P((0.309, -0.135)); d.rectangle((*a, *b), fill="#ded8c8"); disc(0.3, -0.175, 0.0475, "#0d3b20"); disc(0.3, -0.175, 0.0435, "#2f9a47"); disc(0.3, -0.175, 0.0285, "#0d3b20"); disc(0.3, -0.175, 0.0255, "#e0407c")
    for i in range(8): a = i * np.pi / 4; disc(0.3 + np.cos(a) * 0.017, -0.175 + np.sin(a) * 0.017, 0.0045, "#f8c3d6")
    disc(0.3, -0.175, 0.0065, Y)
    A = np.asarray(im.resize((N // 2, N // 2), Image.LANCZOS), float) / 255; h = N // 4; A = np.concatenate([A[:, h:][:, ::-1], A[:, h:]], 1); M = N // 2
    # by hand, not by machine: brush drag, pooled pigment, a few worn chips showing wood
    g = smoothnoise(M, M, (8, 160), 3, 3); b = smoothnoise(M, M, (7, 7), 5, 5); f = smoothnoise(M, M, (90, 90), 8, 3); A = A * (0.8 + 0.24 * b + 0.13 * g)[..., None]; chip = clip((f * 0.55 + b * 0.45 - 0.71) * 40); A = A * (1 - chip[..., None]) + srgb_v("#8a5a38") * chip[..., None]; out(A, "lakhey_d", 92)
srgb_v = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255

def road():
    n, c = 24, 64; W = n * c; j, i = np.mgrid[0:W, 0:W]; wob = (smoothnoise(W, W, (48, 48), 1, 3) - 0.5) * 9; wob2 = (smoothnoise(W, W, (48, 48), 2, 3) - 0.5) * 9
    ci, cj = i // c, j // c; k = (ci - cj) % 6; hz = k < 3; bi = np.where(hz, ci - k, ci) % n; bj = np.where(hz, cj, cj - (5 - k)) % n; fx, fy = i % c + 0.5, j % c + 0.5
    along = np.where(hz, k * c + fx, (5 - k) * c + fy); across = np.where(hz, fy, fx); r = np.random.default_rng(4); rnd = lambda: r.random((n, n, 2))[bj, bi, hz.astype(int)]
    joint = 4.2 + 2.5 * rnd(); dx = np.abs(along + wob - 1.5 * c) - (1.5 * c - joint - 7); dy = np.abs(across + wob2 - c / 2) - (c / 2 - joint - 7); sd = np.hypot(dx.clip(0), dy.clip(0)) + np.minimum(np.maximum(dx, dy), 0) - 7       # rounded, worn corners
    top = clip(-sd / 9); top = top * top * (3 - 2 * top); fine = smoothnoise(W, W, (96, 96), 9, 4); mid = smoothnoise(W, W, (24, 24), 10, 4); hollow = 1 - 0.32 * (dome((along - 1.5 * c) / (1.6 * c)) * dome((across - c / 2) / (0.6 * c))) * rnd()
    tilt = (rnd() - 0.5) * (across / c - 0.5) + (rnd() - 0.5) * (along / c / 3 - 0.5); pits = clip((fine - 0.63) * 7) * (rnd() > 0.35); Z = top * (0.0105 * hollow + 0.0045 * tilt + 0.003 * rnd()) + 0.0022 * mid * top - 0.0028 * pits * top + 0.0022 * fine
    v = rnd(); pal = np.array([srgb_v(q) for q in ("#84281c", "#8f3022", "#742219", "#983a28", "#651f1a", "#8a2c1e")]); C = pal[(v * 5.999).astype(int)] * (0.8 + 0.34 * mid + 0.26 * (fine - 0.5))[..., None] * (0.86 + 0.28 * rnd())[..., None]
    dust = clip((mid - 0.52) * 3) * 0.3; C = C * (1 - dust[..., None]) + srgb_v("#9a7560") * dust[..., None]; C *= (1 - 0.45 * pits)[..., None]
    mossy = clip((smoothnoise(W, W, (6, 6), 12, 4) - 0.47) * 6); J = srgb_v("#241a16")[None, None] * (0.7 + 0.7 * fine)[..., None]; J = J * (1 - 0.75 * mossy[..., None]) + srgb_v("#3d4420") * (0.6 + 0.8 * fine)[..., None] * 0.75 * mossy[..., None]
    a = clip(-sd / 3.5 + 0.25)[..., None]; C = J * (1 - a) + C * a; ao = clip(1 - 26 * (gaussian_filter(Z, 7, mode="wrap") - Z).clip(0)); C *= ao[..., None]
    out(C, "paving_d", 88); out(normals(gaussian_filter(Z, 0.8, mode="wrap"), 0.07 / c, True), "paving_n", 90); R = 0.86 - 0.36 * a[..., 0] * clip(1.25 - mid) + 0.18 * pits + 0.1 * (fine - 0.5); out(np.repeat(clip(R, 0.3)[..., None], 3, 2), "paving_r", 86)

def window():
    """Drawn in the pixel frame of a 570-wide elevation: x from the centre, y downwards. One unit is 4.56 mm; heights in metres."""
    U_, q = 0.00456, 3.5; X0, X1, Y0, Y1 = -292, 292, 72, 412; W, H = int((X1 - X0) * q), int((Y1 - Y0) * q); xs = X0 + (np.arange(W) + 0.5) / q; ys = Y0 + (np.arange(H) + 0.5) / q; Z = np.full((H, W), -1.0)
    def put(x0, x1, y0, y1, f, sym=True, add=False):
        """f(x, y) -> height, or -1 where nothing is there"""
        for s in ((1, -1) if sym else (1,)):
            a, b = (x0, x1) if s > 0 else (-x1, -x0); i0, i1 = max(0, int((a - X0) * q)), min(W, int((b - X0) * q) + 1); j0, j1 = max(0, int((y0 - Y0) * q)), min(H, int((y1 - Y0) * q) + 1); x, y = np.meshgrid(xs[i0:i1] * s, ys[j0:j1]); v = f(x, y); R = Z[j0:j1, i0:i1]; Z[j0:j1, i0:i1] = np.where((v > -0.5) & (R > -0.5), R + v, R) if add else np.maximum(R, v)
    where = lambda c, v: np.where(c, v, -1.0)
    def ball(cx, cy, rx, ry, z, h, a=0, sym=True, add=False): m = max(rx, ry) + 1; c, s = np.cos(a), np.sin(a); put(cx - m, cx + m, cy - m, cy + m, lambda x, y: (lambda e: where(e < 1, z + h * dome(e)))(np.hypot(((x - cx) * c + (y - cy) * s) / rx, (-(x - cx) * s + (y - cy) * c) / ry)), sym, add)
    def rope(pts, r, z, h, sym=True, scale=0):
        p = np.array(pts, float); r = np.broadcast_to(np.array(r, float), (len(p),)); t = np.linspace(0, len(p) - 1, len(p) * 9); f = [np.interp(t, range(len(p)), v) for v in (p[:, 0], p[:, 1], r)]; f = [np.concatenate([[v[0]], np.convolve(v, np.ones(7) / 7, "valid"), [v[-1]]]) for v in f]; m = max(r) + 1
        def g(x, y):
            best = np.full(x.shape, 9.0); at = np.zeros(x.shape); L = 0.0
            for a in range(len(f[0]) - 1):
                ax, ay, bx, by = f[0][a], f[1][a], f[0][a + 1], f[1][a + 1]; vx, vy = bx - ax, by - ay; l = np.hypot(vx, vy) + 1e-6; k = clip(((x - ax) * vx + (y - ay) * vy) / l ** 2); e = np.hypot(x - ax - k * vx, y - ay - k * vy) / (f[2][a] + (f[2][a + 1] - f[2][a]) * k); at = np.where(e < best, L + k * l, at); best = np.minimum(best, e); L += l
            return where(best < 1, z + h * dome(best) - (scale * (0.5 + 0.5 * np.cos(at * 1.35 + best * 2.2)) if scale else 0))
        put(min(f[0]) - m, max(f[0]) + m, min(f[1]) - m, max(f[1]) + m, g, sym)
    def leaf(cx, cy, L, w, a, z, h, sym=True, add=False):
        """a carved leaf from its root: midrib, side cuts and a lobed edge"""
        c, s = np.cos(a), np.sin(a); m = L + w
        def g(x, y): u = ((x - cx) * c + (y - cy) * s) / L; v = (-(x - cx) * s + (y - cy) * c) / w; e = np.abs(v) / (np.sin(np.pi * clip(u, 0, 1) ** 0.75) ** 0.8 * (0.86 + 0.14 * np.abs(np.cos(u * 14))) + 1e-3); return where((u > 0) & (u < 1) & (e < 1), z + h * (dome(e) * 0.75 + 0.25 - 0.3 * np.exp(-(v * 9) ** 2) - 0.2 * (np.abs(np.sin(u * 14 - np.abs(v) * 4)) < 0.28)))
        put(cx - m, cx + m, cy - m, cy + m, g, sym, add)
    P = lambda x, n: (x / n) % 1 - 0.5
    # lintel: lotus petals, twisted leaves, dentils, each row stepping back
    hw = lambda y: 288 - (y - 77) * 0.86
    put(-292, 292, 76, 99, lambda x, y: where((np.abs(x) < hw(y)), 0.262 + 0.036 * dome(np.hypot(P(x, 22) / 0.47, (y - 93) / 15)) - 0.022 * (np.hypot(P(x, 22) / 0.26, (y - 92) / 9) < 1) - 0.0016 * (y - 77) + 0.012 * (y < 80)), False)
    put(-292, 292, 99, 117, lambda x, y: where(np.abs(x) < hw(y) - 2, 0.204 + 0.034 * dome(P(np.abs(x) + (y - 108) * 0.9, 13) / 0.46) * dome((y - 108) / 10) + 0.012 * (y > 115)), False)
    put(-292, 292, 117, 133, lambda x, y: where(np.abs(x) < hw(y) - 8, 0.158 + 0.034 * clip(1.3 - np.abs(P(x, 11)) * 3 - np.abs(y - 125) / 9) + 0.014 * (y > 130)), False)
    # wings: top panel of leaves, plate with an eye, open serpent curls
    put(115, 240, 132, 152, lambda x, y: where(x < 238 - (y - 132) * 0.55, 0.075 + 0.0)); [leaf(228 - i * 19, 150, 21, 7, np.pi * 1.22, 0.075, 0.024) for i in range(6)]
    sp = CubicSpline([150, 165, 180, 196, 212, 230, 250, 268, 285, 300, 318], [212, 190, 173, 170, 178, 184, 178, 161, 147, 143, 156]); edge = lambda y: sp(clip(y, 150, 318))
    put(115, 226, 150, 318, lambda x, y: where(x < edge(y), 0.055 + 0.024 * (np.abs(edge(y) - 6 - x) < 5) - 0.012 * (np.abs(edge(y) - 14 - x) < 1.6) + 0.006 * np.abs(np.sin(y * 0.55)) * (np.abs(edge(y) - 6 - x) < 4)))
    for i in range(7): leaf(196 - i * 11, 156 + i * 1.6, 25, 6.5, np.pi * 0.72, 0.056, 0.02)
    for x, y, a in ((130, 200, -0.5), (138, 212, -0.2), (132, 282, 0.6), (128, 296, 0.9), (140, 268, 0.35), (152, 200, -0.9)): leaf(x, y, 24, 6.5, a, 0.056, 0.02)
    put(118, 176, 218, 258, lambda x, y: (lambda e: where(e < 1, 0.074 + 0.012 * (e > 0.8) - 0.008 * ((np.abs(np.sin(x * 0.9)) * np.abs(np.sin(y * 0.9)) > 0.72) & (e < 0.76))))(np.hypot((x - 146) / 28, (y - 238) / 18))); ball(147, 238, 17, 8, 0.075, 0.018); ball(147, 238, 6.5, 6, 0.09, 0.02); ball(147, 238, 2.6, 2.6, 0.1, 0.018); rope([(128, 236), (140, 226), (156, 226), (168, 238)], 2.4, 0.078, 0.014); rope([(128, 241), (140, 250), (156, 250), (168, 240)], 2, 0.078, 0.012)
    rope([(234, 138), (240, 150), (230, 168), (212, 184), (200, 202), (200, 222), (212, 238), (214, 252)], [6, 8, 9, 10, 10, 9, 8, 6], 0.055, 0.05, scale=0.008); rope([(214, 252), (196, 262), (184, 276), (188, 292), (204, 297), (216, 288), (210, 278), (201, 281)], [7, 8, 8, 8, 7, 6, 5, 3], 0.055, 0.046, scale=0.008)
    ball(212, 270, 15, 11, 0.07, 0.05, -0.2); ball(224, 274, 11, 5.5, 0.07, 0.045, 0.35); ball(222, 264, 10, 4.5, 0.07, 0.05, -0.35); ball(213, 266, 3.4, 3.2, 0.115, 0.016); [leaf(206, 262, 20 - i * 2, 4.5, -1.9 - i * 0.42, 0.065, 0.04) for i in range(4)]; [leaf(206, 206 + i * 3, 17, 5, 0.2 - i * 0.7, 0.06, 0.03) for i in range(3)]; rope([(170, 178), (186, 190), (198, 204)], [5, 6, 5], 0.05, 0.036); rope([(176, 262), (188, 268)], 6, 0.05, 0.036); rope([(196, 298), (190, 312)], 6, 0.05, 0.036)
    # panel: leaf wreath around a pierced wheel
    R = lambda x, y: np.hypot(x, y - 246)
    put(-90, 90, 156, 333, lambda x, y: where(R(x, y) > 62, 0.045 + 0.018 * (np.maximum(np.abs(x) / 88, np.abs(y - 245) / 87) > 0.955)), False)
    for sx, sy, a in ((74, 172, 2.2), (74, 318, -2.2)): [leaf(sx + 8 * np.cos(a), sy + 8 * np.sin(a) * 0.4, 25, 7, a + t, 0.047, 0.02) for t in (-0.75, 0, 0.75)]; ball(sx + 5, sy + (-4 if sy < 200 else 4), 6, 6, 0.05, 0.018)
    for i in range(26): t = i * np.pi / 13; leaf(np.cos(t) * 62, 246 + np.sin(t) * 62, 25, 9.5, t + 0.32, 0.054, 0.03, False)
    put(-68, 68, 178, 314, lambda x, y: where(np.abs(R(x, y) - 62.5) < 4, 0.066 + 0.018 * dome((R(x, y) - 62.5) / 4) - 0.006 * (np.sin(np.arctan2(y - 246, x) * 70) > 0.5)), False)
    # fan of feathers: open between the stems above, layered plumes below
    for i in range(9):
        t = -np.pi / 2 + (i - 4) * 0.36; d = np.array([np.cos(t), np.sin(t)]); o = np.array([0, 262.0]); L = -d[1] * 16 + np.sqrt(max(0, (d[1] * 16) ** 2 - 256 + 62 ** 2)); e = o + d * (L - 1); rope([o + d * 10, o + d * L * 0.6, e], [2.6, 2.8, 3.2], 0.03, 0.022, False, 0.003); m = o + d * (L - 23)
        for k in (-0.95, -0.48, 0, 0.48, 0.95): leaf(*(m - d * 3), 23 - 7 * abs(k), 4.8, t + k, 0.034, 0.028, False)
        for k in (-0.6, 0.6): leaf(*(o + d * L * 0.36), 13, 3.6, t + k, 0.032, 0.02, False)
        ball(*(m + d * 9), 3.4, 3.4, 0.05, 0.016, 0, False)
    for i in range(5):
        for s in (-1, 1): leaf(s * 4, 268 + i * 2.5, 56 - i * 6, 8.5, np.pi / 2 - s * (1.42 - i * 0.29), 0.034 + i * 0.003, 0.03, False)
    ball(0, 270, 14.5, 30, 0.05, 0.155, 0, False); rope([(0, 256), (0, 236), (0, 222), (0, 214)], [11, 7.5, 6.5, 6.5], 0.075, 0.115, False); ball(0, 213, 7, 7.5, 0.08, 0.12, 0, False); rope([(0, 215), (0, 221)], [2.8, 1.3], 0.19, 0.022, False); [ball(s * 3.6, 211, 1.5, 1.5, 0.183, 0.012, 0, False) for s in (-1, 1)]; [rope([(0, 207), (k * 5, 197), (k * 8, 192)], [1.4, 1.4, 2.6], 0.07, 0.04, False) for k in (-1, 0, 1)]
    for s in (-1, 1): leaf(s * 5, 250, 42, 8.5, np.pi / 2 + s * -0.17, 0.12, 0.05, False)
    for y in range(248, 296, 7): put(-12, 12, y - 1, y + 7, lambda x, yy, y=y: where(np.hypot(x / 14.5, (yy - 270) / 30) < 0.85, -0.006 * (np.abs(yy - y - 3 * np.abs(np.sin(x * 0.7))) < 1.1)), False, True)
    rope([(-5, 296), (-7, 306)], 2.4, 0.06, 0.03, False); rope([(5, 296), (7, 306)], 2.4, 0.06, 0.03, False)
    # pillars of stacked, faceted blocks
    prof = [(158, 16), (166, 16), (168, 11), (176, 11), (178, 15), (188, 13), (190, 11), (200, 15), (203, 15), (205, 11), (216, 11), (218, 14), (226, 14), (229, 17), (234, 17), (237, 12), (252, 12), (255, 17), (260, 17), (263, 13), (272, 15), (275, 11), (286, 11), (288, 16), (298, 16), (300, 12), (308, 12), (311, 17), (333, 17)]
    pw = lambda y: np.interp(y, [a for a, _ in prof], [b for _, b in prof]); put(84, 124, 157, 333, lambda x, y: (lambda w, u: where(u < w, 0.075 + 0.0042 * w + 0.02 * clip(1.6 - 1.6 * u / w, 0, 1) - 0.006 * ((np.abs(P(x, 4.6)) < 0.13) & (np.abs(w - 11) < 1.5))))(pw(y), np.abs(x - 104)))
    # beam above and its flower block
    put(-138, 138, 132, 158, lambda x, y: where(np.abs(x) < 138 - np.where(np.abs(x) > 85, (y - 132) * 0.5, 0), 0.152 + 0.012 * dome(P(y, 5.2) / 0.5) + 0.018 * (np.abs(x) > 86)), False); put(-15, 15, 131, 159, lambda x, y: where(np.maximum(np.abs(x), np.abs(y - 145)) < 13.5, 0.176), False); [leaf(0, 145, 16, 4.6, np.pi / 4 + k * np.pi / 2, 0.176, 0.02, False) for k in range(4)]; ball(0, 145, 3.6, 3.6, 0.185, 0.016, 0, False)
    # sill and its skirts
    put(112, 224, 308, 362, lambda x, y: where(x < 196 + (y - 312) * 0.46, 0.082 + 0.016 * ((np.abs(y - 358) < 3) | (np.abs(y - 315) < 3)) + 0.008 * dome(P(x - y * 0.3, 9) / 0.4) * (np.abs(y - 315) < 5))); [leaf(134 + i * 15, 352 - (i % 2) * 2, 27, 7.5, -0.75, 0.083, 0.022) for i in range(5)]
    put(-133, 133, 331, 361, lambda x, y: where(np.abs(x) < 133, 0.135 + 0.012 * ((y < 334.5) | (y > 357.5))), False); put(-76, 76, 330, 362, lambda x, y: where(np.abs(x) < 75, 0.172 + 0.022 * dome(np.hypot(P(x, 18.75) / 0.46, (y - 335) / 22)) * (y > 335) - 0.014 * (np.hypot(P(x, 18.75) / 0.2, (y - 336) / 15) < 1) + 0.022 * (y < 335)), False); [leaf(130 - 0, 346, 48, 8, np.pi, 0.14, 0.024) for _ in (0,)]
    # winged bracket
    put(-122, 122, 361, 368, lambda x, y: where(np.abs(x) < 120, 0.1), False); lq = CubicSpline([0, 14, 34, 62, 92, 122], [407, 405, 397, 393, 385, 366]); lo = lambda x: lq(np.abs(x)); put(-122, 122, 366, 408, lambda x, y: where(y < lo(x), 0.045 + 0.018 * dome(P(np.abs(x) * 0.75 + (y - 366) * 1.1, 11) / 0.5) + 0.016 * (lo(x) - y < 4)), False)
    ball(0, 384, 14, 20, 0.05, 0.09, 0, False); ball(0, 374, 8, 8, 0.09, 0.085, 0, False); rope([(0, 374), (0, 382)], [3.4, 1.4], 0.165, 0.025, False); ball(4, 371, 1.8, 1.8, 0.165, 0.012); [leaf(8, 370 + i * 5, 44 - i * 7, 6, 0.1 + i * 0.22, 0.062, 0.028) for i in range(4)]; [ball(s * 11, 366, 5, 4, 0.06, 0.05, 0, False) for s in (-1, 1)]
    keep = Z > -0.5; keep = keep & (gaussian_filter(keep.astype(float), 1.5) > 0.45); Z = np.where(keep, Z, 0.0); soft = gaussian_filter(Z, 0.9); grain = smoothnoise(H, W, (6, 320), 6, 3) * 0.5 + smoothnoise(H, W, (120, 6), 7, 3) * 0.5; chisel = smoothnoise(H, W, (150, 150), 8, 2)
    near, wide, room = (gaussian_filter(Z, s) for s in (4, 14, 40)); ao = clip(1 - 42 * (near - Z).clip(0) - 13 * (wide - Z).clip(0) - 3.2 * (room - Z).clip(0), 0.1, 1); lit = clip((Z - gaussian_filter(Z, 2.4)) * 90)
    base = srgb_v("#6f3219") * (0.55 + 0.7 * grain)[..., None] * (0.9 + 0.2 * smoothnoise(H, W, (4, 6), 9, 3))[..., None]; C = base * (0.14 + 0.86 * ao ** 1.15)[..., None] + lit[..., None] * srgb_v("#6a3a20") * 0.5; full = gaussian_filter(np.where(keep, soft, 0), 0.6) + 0.0007 * grain + 0.0005 * chisel; px = U_ / q; out(C, "peacock_d", 92); out(normals(full, px), "peacock_n", 92)
    step = 2; z = soft[::step, ::step]; k = keep[::step, ::step]; h, w = z.shape; x = (np.arange(w) * step + 0.5) / q + X0; y = (np.arange(h) * step + 0.5) / q; XX, YY = np.meshgrid(x * U_, ((Y1 - Y0) / 2 - y) * U_); V = np.stack([XX, YY, z], -1).reshape(-1, 3).astype(np.float32); I = np.arange(h * w).reshape(h, w); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, :-1], I[1:, 1:]; F = np.concatenate([np.stack([a, c, b], -1).reshape(-1, 3), np.stack([b, c, d], -1).reshape(-1, 3)]); F = F[k.reshape(-1)[F].all(1)]
    u, inv = np.unique(F, return_inverse=True); V = V[u]; F = inv.reshape(F.shape); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); key = e[:, 0].astype(np.int64) * len(V) + e[:, 1]; rev = e[:, 1].astype(np.int64) * len(V) + e[:, 0]; B = e[~np.isin(key, rev)]                                   # give open edges a side wall back to the brick
    back = V.copy(); back[:, 2] = -0.02; n0 = len(V); F = np.concatenate([F, np.stack([B[:, 0], B[:, 0] + n0, B[:, 1]], -1), np.stack([B[:, 1], B[:, 0] + n0, B[:, 1] + n0], -1)]); V = np.concatenate([V, back]); u, inv = np.unique(F, return_inverse=True); V = V[u]; F = inv.reshape(F.shape)
    save(f"{MO}/peacock.glb", dict(peacock=(V, np.tile(np.array([0, 0, 1], np.float32), (len(V), 1)), np.ones((len(V), 3)), F))); print("size", W * px, H * px)
def gate():
    """Sun Dhoka, the Golden Gate of Bhaktapur, as one sheet of hammered gilt copper. Metres; x from the centre, y up from the sill."""
    q = 560; X, Yt = 1.82, 4.02; W, H = int(2 * X * q), int(Yt * q); xs = (np.arange(W) + 0.5) / q - X; ys = Yt - (np.arange(H) + 0.5) / q; Z = np.full((H, W), -1.0)
    where = lambda c, v: np.where(c, v, -1.0)
    def put(x0, x1, y0, y1, f, sym=True, add=False):
        for s in ((1, -1) if sym else (1,)):
            a, b = (x0, x1) if s > 0 else (-x1, -x0); i0, i1 = max(0, int((a + X) * q)), min(W, int((b + X) * q) + 1); j0, j1 = max(0, int((Yt - y1) * q)), min(H, int((Yt - y0) * q) + 1)
            if i1 <= i0 or j1 <= j0: continue
            x, y = np.meshgrid(xs[i0:i1] * s, ys[j0:j1]); v = f(x, y); R = Z[j0:j1, i0:i1]; Z[j0:j1, i0:i1] = np.where((v > -0.5) & (R > -0.5), R + v, R) if add else np.maximum(R, v)
    def ball(cx, cy, rx, ry, z, h, a=0, sym=True): m = max(rx, ry) * 1.05; c, s = np.cos(a), np.sin(a); put(cx - m, cx + m, cy - m, cy + m, lambda x, y: (lambda e: where(e < 1, z + h * dome(e)))(np.hypot(((x - cx) * c + (y - cy) * s) / rx, (-(x - cx) * s + (y - cy) * c) / ry)), sym)
    def rope(pts, r, z, h, sym=True, scale=0, z1=None):
        p = np.array(pts, float); r = np.broadcast_to(np.array(r, float), (len(p),)); t = np.linspace(0, len(p) - 1, max(24, len(p) * 7)); cs = CubicSpline(np.arange(len(p)), p) if len(p) > 2 else (lambda t: p[0] + (p[1] - p[0]) * t[:, None]); f = cs(t); rr = np.interp(t, range(len(p)), r); m = max(r)
        def g(x, y):
            best = np.full(x.shape, 9.0); at = np.zeros(x.shape); L = 0.0
            for a in range(len(f) - 1): (ax, ay), (bx, by) = f[a], f[a + 1]; vx, vy = bx - ax, by - ay; l = np.hypot(vx, vy) + 1e-9; k = clip(((x - ax) * vx + (y - ay) * vy) / l ** 2); e = np.hypot(x - ax - k * vx, y - ay - k * vy) / (rr[a] + (rr[a + 1] - rr[a]) * k); at = np.where(e < best, L + k * l, at); best = np.minimum(best, e); L += l
            zz = z if z1 is None else z + (z1 - z) * at / L; return where(best < 1, zz + h * dome(best) - (scale * (0.5 + 0.5 * np.cos(at * 420 + best * 2.2)) if scale else 0))
        put(f[:, 0].min() - m, f[:, 0].max() + m, f[:, 1].min() - m, f[:, 1].max() + m, g, sym)
    def leaf(cx, cy, L, w, a, z, h, sym=True):
        c, s = np.cos(a), np.sin(a); m = L + w
        def g(x, y): u = ((x - cx) * c + (y - cy) * s) / L; v = (-(x - cx) * s + (y - cy) * c) / w; e = np.abs(v) / (np.sin(np.pi * clip(u, 0, 1) ** 0.75) ** 0.8 * (0.86 + 0.14 * np.abs(np.cos(u * 14))) + 1e-3); return where((u > 0) & (u < 1) & (e < 1), z + h * (dome(e) * 0.75 + 0.25 - 0.3 * np.exp(-(v * 9) ** 2) - 0.2 * (np.abs(np.sin(u * 14 - np.abs(v) * 4)) < 0.28)))
        put(cx - m, cx + m, cy - m, cy + m, g, sym)
    P = lambda x, n: (x / n) % 1 - 0.5
    def curl(cx, cy, r, a, z, h, sym=True): put(cx - r, cx + r, cy - r, cy + r, lambda x, y: (lambda d, t: where(d < 1, z + h * dome(d * 0.96) * (0.55 + 0.45 * np.cos(d * 13 - t))))(np.hypot(x - cx, y - cy) / r, np.arctan2(y - cy, x - cx) + a), sym)
    def deity(cx, cy, k, z, arms=2, heads=1, sit=True, sym=True, sway=0.0, glow=True):
        """k = height in metres, cy = the seat"""
        o = lambda u, v: (cx + u * k, cy + v * k); d = 0.16 * k
        if glow: put(cx - 0.42 * k, cx + 0.42 * k, cy - 0.02, cy + 1.12 * k, lambda x, y: (lambda e: where((e < 1) & (y > cy), z - 0.35 * d + 0.12 * d * (e > 0.86) + 0.1 * d * (np.abs(np.sin(np.arctan2(y - cy - 0.6 * k, x - cx) * 19)) > 0.5) * (e > 0.7)))(np.hypot((x - cx) / (0.4 * k), (y - cy - 0.5 * k) / (0.58 * k))), sym)
        if sit: rope([o(-0.3, 0.13), o(-0.05, 0.1), o(0.12, 0.06)], [0.1 * k, 0.09 * k, 0.05 * k], z + 0.1 * d, d, sym); rope([o(0.3, 0.13), o(0.05, 0.1), o(-0.12, 0.06)], [0.1 * k, 0.09 * k, 0.05 * k], z + 0.1 * d, d, sym); y0 = 0.14
        else: rope([o(-0.07 + sway, 0.36), o(-0.11, 0.18), o(-0.08, 0.02)], [0.085 * k, 0.06 * k, 0.04 * k], z, d, sym); rope([o(0.07 + sway, 0.36), o(0.13, 0.18), o(0.11, 0.02)], [0.085 * k, 0.06 * k, 0.04 * k], z, d, sym); y0 = 0.36
        if not sit:                                                                          # long pleated skirt and a hanging sash
            put(cx - 0.3 * k, cx + 0.3 * k, cy, cy + 0.42 * k, lambda x, y: (lambda u, v: where((v > 0.05) & (v < 0.41) & (np.abs(u) < 0.1 + (0.41 - v) * 0.42), z + 0.35 * d + 0.75 * d * dome(np.abs(u) / (0.1 + (0.41 - v) * 0.42)) + 0.1 * d * np.cos(u / (0.1 + (0.41 - v) * 0.42) * 15) + 0.25 * d * (v < 0.085)))((x - cx) / k, (y - cy) / k), sym); rope([o(0, 0.4), o(0.02, 0.24), o(-0.01, 0.1)], [0.03 * k, 0.034 * k, 0.045 * k], z + 1.0 * d, 0.35 * d, sym, 0.1 * d)
        rope([o(sway, y0), o(sway * 0.4, y0 + 0.16), o(0, 0.62)], [0.115 * k, 0.08 * k, 0.12 * k], z + 0.15 * d, d, sym); ball(*o(0, 0.6), 0.1 * k, 0.05 * k, z + 0.75 * d, 0.45 * d, 0, sym)
        for i in range(arms):
            for s in (-1, 1): a = np.pi * (0.02 + 0.46 * (i / max(arms - 1, 1))) - 0.62; e = (s * (0.2 + 0.08 * np.cos(a)), 0.6 + 0.16 * np.sin(a)); h = (s * (0.24 + 0.17 * np.cos(a)), 0.63 + 0.33 * np.sin(a)); rope([o(s * 0.11, 0.66), o(*e), o(*h)], [0.042 * k, 0.034 * k, 0.026 * k], z + (0.2 - 0.03 * i) * d, 0.75 * d, sym); ball(*o(*h), 0.034 * k, 0.034 * k, z + 0.3 * d, 0.8 * d, 0, sym); rope([o(h[0], h[1]), o(h[0] * 1.14, h[1] + 0.1)], [0.014 * k, 0.022 * k], z + 0.2 * d, 0.6 * d, sym)
        for j in range(heads):
            u = 0 if j == 0 else (-1) ** j * 0.085 * ((j + 1) // 2); r = 0.075 if j == 0 else 0.06; w = z + (0.8 if j == 0 else 0.45) * d; ball(*o(u, 0.8), r * k, r * 1.22 * k, w, 0.9 * d, 0, sym); ball(*o(u, 0.795), 0.013 * k, 0.03 * k, w + 0.88 * d, 0.2 * d, 0, sym); [ball(*o(u + s * 0.03, 0.818), 0.017 * k, 0.009 * k, w + 0.76 * d, 0.16 * d, 0, sym) for s in (-1, 1)]; ball(*o(u, 0.757), 0.022 * k, 0.008 * k, w + 0.72 * d, 0.16 * d, 0, sym)
            for t in (-1, -0.5, 0, 0.5, 1): leaf(*o(u + t * 0.05, 0.87), (0.13 - 0.05 * abs(t)) * k, 0.028 * k, np.pi / 2 - t * 0.5, w * 0.5 + 0.5 * (z + 0.6 * d), 0.7 * d, sym)
        for t in np.linspace(-1, 1, 9): ball(*o(t * 0.09, 0.655 - 0.05 * (1 - t * t)), 0.012 * k, 0.012 * k, z + 1.05 * d, 0.3 * d, 0, sym)
    # ---- door frame: plain bevelled bands, a beaded edge, and a jamb of eight small deities
    fr = lambda x, y: np.maximum(x - 0.54, y - 2.15)
    put(0, 0.75, 0, 2.38, lambda x, y: (lambda d: where(((x > 0.54) | (y > 2.15)) & (d < 0.205), 0.05 + 0.045 * clip(d / 0.03) * (d < 0.1) + 0.055 * (d >= 0.1) * (d < 0.17) - 0.0 + 0.075 * dome((d - 0.187) / 0.017) * (d >= 0.17) - 0.012 * (np.abs(d - 0.06) < 0.004)))(fr(x, y)))
    put(0, 0.75, 0, 2.38, lambda x, y: (lambda d, t: where(((x > 0.54) | (y > 2.15)) & (np.hypot(d - 0.135, P(t, 0.05) * 0.05) < 0.018), 0.105 + 0.016 * dome(np.hypot(d - 0.135, P(t, 0.05) * 0.05) / 0.018)))(fr(x, y), np.where(x - 0.54 > y - 2.15, y, x)))
    put(0.755, 1.06, 0, 2.38, lambda x, y: where((x > 0.758) & (x < 1.055), 0.045 + 0.03 * (np.abs(x - 0.907) > 0.128) + 0.008 * dome(P(y, 0.02) / 0.5) * (np.abs(x - 0.907) > 0.128)))
    for i in range(8):
        y = 0.36 + i * 0.25; put(0.775, 1.04, y - 0.035, y + 0.005, lambda x, yy, y=y: where(np.abs(x - 0.907) < 0.125, 0.1 + 0.028 * dome(P(x, 0.031) / 0.5) * (yy < y - 0.01) + 0.02 * (yy > y - 0.01))); deity(0.907, y + 0.004, 0.2, 0.07, 2 + i % 2, 1, i % 3 != 1)
    # makara guardians at the foot of each jamb
    put(0.745, 1.09, 0, 0.1, lambda x, y: where((x > 0.75) & (x < 1.085), 0.15 + 0.02 * (y > 0.08))); ball(0.91, 0.21, 0.12, 0.1, 0.07, 0.13); ball(0.99, 0.185, 0.07, 0.05, 0.13, 0.1); rope([(0.99, 0.2), (1.06, 0.225), (1.07, 0.28), (1.03, 0.3)], [0.038, 0.03, 0.02, 0.01], 0.14, 0.06); ball(0.9, 0.245, 0.023, 0.021, 0.2, 0.03); [leaf(0.82, 0.2 + i * 0.03, 0.1, 0.022, 2.6 - i * 0.35, 0.09, 0.06) for i in range(4)]
    # lintel cornice with its row of beads, stepping out at the sides
    L = lambda y: 1.10 + (y - 2.36) * 0.9
    put(0, 1.3, 2.36, 2.555, lambda x, y: where(x < L(y), 0.11 + (y - 2.36) * 0.72 + 0.014 * dome(P(y, 0.048) / 0.5) + 0.02 * (y > 2.535))); put(0, 1.22, 2.42, 2.475, lambda x, y: where((x < 1.13) & (np.hypot(P(x, 0.052) * 0.052, y - 2.447) < 0.0245), 0.168 + 0.045 * dome(np.hypot(P(x, 0.052) * 0.052, y - 2.447) / 0.0245)))
    # ---- torana
    y0, top = 2.555, 3.97; half = lambda y: 1.06 * clip(1 - ((y - y0) / (top - y0)) ** 2.05) ** 0.56; inn = lambda x, y, k=1.0: np.hypot(x / (0.76 * k), (y - y0) / (0.8 * k)); put(0, 1.1, y0, top, lambda x, y: where(x < half(y), 0.06 + 0.03 * (half(y) - x < 0.02)))
    r = np.random.default_rng(8)
    for ring in range(9):                                                                   # dense scrollwork following the arch
        k = 1.10 + ring * 0.068; n = 13 + ring * 2
        for i in range(n):
            t = (i + 0.5 * (ring % 2) + 0.2) / n * np.pi / 2; x, y = 0.76 * k * np.sin(t), y0 + 0.8 * k * np.cos(t)
            if y > top - 0.02 or x > half(y) - 0.012 or y < y0 + 0.02: continue
            curl(x, y, 0.042 + 0.008 * r.random(), r.random() * 6.3, 0.068, 0.036); leaf(x, y, 0.075, 0.019, np.pi / 2 - t + r.uniform(-0.9, 0.9), 0.07, 0.04)
    for t in np.linspace(0, 1, 34): y = y0 + 0.03 + (top - y0 - 0.12) * t; x = half(y); dx = half(y + 0.01) - x; leaf(x - 0.028, y, 0.062, 0.022, np.arctan2(0.01, dx) - 0.55, 0.075, 0.035)
    # inner arch: trefoil moulding round a smooth field
    lob = lambda x, y: np.minimum(np.hypot(x / 0.4, (y - y0 - 0.32) / 0.4), np.hypot((x - 0.4) / 0.3, (y - y0 - 0.12) / 0.3))
    put(0, 0.86, y0, y0 + 0.92, lambda x, y: (lambda e: where(e < 1.09, np.where(e > 0.94, 0.135 + 0.03 * dome((e - 1.015) / 0.075), 0.055)))(inn(x, y))); put(0, 0.8, y0, y0 + 0.86, lambda x, y: where((inn(x, y) < 0.95) & (lob(x, y) > 1), 0.1 + 0.022 * (lob(x, y) < 1.075)))
    for t in np.linspace(0.06, 1.52, 24): ball(0.76 * 1.015 * np.sin(t), y0 + 0.8 * 1.015 * np.cos(t), 0.012, 0.012, 0.16, 0.014)
    put(0, 0.42, y0, y0 + 0.075, lambda x, y: where(x < 0.4, 0.15 + 0.03 * dome(P(x, 0.05) / 0.5) * (y < y0 + 0.055) + 0.02 * (y > y0 + 0.055)), True)
    deity(0, y0 + 0.08, 0.66, 0.085, 6, 4, False, False, 0.02); deity(0.52, y0 + 0.05, 0.34, 0.06, 2, 1, False); deity(0.215, y0 + 0.07, 0.17, 0.1, 2, 1, True, glow=False)
    # side guardians: makaras with raised trunks, then water spirits riding jewels and coiled serpents
    ball(0.93, y0 + 0.12, 0.12, 0.082, 0.09, 0.11, -0.2); rope([(0.95, y0 + 0.13), (1.01, y0 + 0.21), (0.97, y0 + 0.31), (0.9, y0 + 0.33), (0.885, y0 + 0.27)], [0.055, 0.044, 0.036, 0.026, 0.014], 0.11, 0.075, scale=0.008); ball(0.915, y0 + 0.155, 0.02, 0.02, 0.19, 0.03); rope([(1.0, y0 + 0.08), (1.05, y0 + 0.11), (1.075, y0 + 0.17)], [0.02, 0.014, 0.006], 0.14, 0.05); [leaf(0.84, y0 + 0.09 + i * 0.025, 0.1, 0.024, 2.5 - i * 0.3, 0.1, 0.06) for i in range(4)]
    for x, y, k in ((0.855, y0 + 0.41, 0.075), (0.61, y0 + 0.745, 0.07)): ball(x, y, k, k, 0.09, 0.085); [curl(x + np.sin(a) * k * 0.55, y + np.cos(a) * k * 0.55, k * 0.36, a, 0.15, 0.035) for a in np.linspace(0, 6.28, 6, endpoint=False)]; ball(x, y, k * 0.3, k * 0.3, 0.165, 0.03)
    deity(0.755, y0 + 0.56, 0.24, 0.115, 2, 1, True, glow=False)
    rope([(0.42 + 0.075 * np.cos(a), y0 + 0.94 + 0.075 * np.sin(a)) for a in np.linspace(-2.2, 3.4, 9)] + [(0.45, y0 + 0.8), (0.5, y0 + 0.74)], [0.026] * 7 + [0.034, 0.036, 0.03, 0.02], 0.1, 0.075, scale=0.01)
    rope([(0.2, y0 + 0.86), (0.24, y0 + 0.98), (0.19, y0 + 1.09)], [0.035, 0.045, 0.04], 0.11, 0.075); ball(0.2, y0 + 1.15, 0.036, 0.045, 0.14, 0.07); [leaf(0.2, y0 + 1.17, 0.09, 0.02, np.pi / 2 + t, 0.11, 0.05) for t in (-0.9, -0.45, 0, 0.45, 0.9)]; rope([(0.2, y0 + 1.07), (0.29, y0 + 1.03), (0.33, y0 + 1.1)], [0.022, 0.019, 0.014], 0.13, 0.05); rope([(0.22, y0 + 0.88), (0.31, y0 + 0.86), (0.36, y0 + 0.8)], [0.04, 0.03, 0.012], 0.1, 0.065, scale=0.008)
    # Garuda at the crown, wings spread, serpents in his grip
    g = y0 + 0.93
    for i in range(7): a = 0.22 + i * 0.15; leaf(0.05, g + 0.17, 0.37 - i * 0.025, 0.036, a, 0.14 + i * 0.004, 0.06); 
    for i in range(6): leaf(0.055, g + 0.165, 0.2, 0.03, 0.22 + i * 0.19, 0.185, 0.045)
    ball(0, g + 0.1, 0.098, 0.15, 0.12, 0.17, 0, False); [ball(s * 0.05, g + 0.17, 0.05, 0.048, 0.24, 0.06, 0, False) for s in (-1, 1)]; ball(0, g + 0.305, 0.086, 0.1, 0.17, 0.16, 0, False); [ball(s * 0.034, g + 0.325, 0.021, 0.013, 0.3, 0.025, 0, False) for s in (-1, 1)]; rope([(0, g + 0.33), (0, g + 0.275)], [0.013, 0.02], 0.315, 0.05, False); ball(0, g + 0.25, 0.028, 0.01, 0.29, 0.03, 0, False); [leaf(0, g + 0.36, 0.13 - 0.05 * abs(t), 0.027, np.pi / 2 + t * 0.7, 0.2, 0.09, False) for t in (-1.2, -0.6, 0, 0.6, 1.2)]
    for t in np.linspace(-1, 1, 11): ball(t * 0.075, g + 0.225 - 0.035 * (1 - t * t), 0.009, 0.009, 0.285, 0.02, 0, False)
    rope([(0.06, g + 0.02), (0.15, g - 0.02), (0.2, g + 0.02)], [0.036, 0.028, 0.02], 0.13, 0.08); [leaf(0, g + 0.02, 0.11, 0.022, -np.pi / 2 + t, 0.14, 0.06, False) for t in (-0.7, -0.35, 0, 0.35, 0.7)]
    # ---- on the brick walls: inscription plates and small shrines
    pl = lambda x, y: np.maximum(np.abs(x - 1.5) / 0.215, np.where(y > 2.05, np.hypot((x - 1.5) / 0.215, (y - 2.05) / 0.17), 0)); lines = lambda x, y: 0.005 * (np.abs(P(y, 0.034)) < 0.27) * (np.sin(x * 310 + np.floor(y / 0.034) * 2.3) + np.sin(x * 187 + np.floor(y / 0.034) * 5.1) > -0.35)
    put(1.26, 1.74, 1.56, 2.24, lambda x, y: (lambda e: where((e < 1) & (y > 1.6), 0.022 + 0.018 * (e > 0.9) + lines(x, y) * (e < 0.85) * (y > 1.65)))(pl(x, y))); put(1.24, 1.76, 1.555, 1.605, lambda x, y: where(np.abs(x - 1.5) < 0.245, 0.05 + 0.012 * dome(P(x, 0.04) / 0.5)))
    put(1.3, 1.7, 0.62, 0.86, lambda x, y: where(np.abs(x - 1.5) < 0.12 + 0.05 * np.abs(P(y - 0.62, 0.24)) * 2, 0.07 + 0.03 * (np.abs(P(y - 0.62, 0.06)) > 0.3))); deity(1.5, 0.86, 0.4, 0.06, 3, 1, True); [leaf(1.5, 1.2, 0.17 - 0.05 * abs(t), 0.03, np.pi / 2 + t * 0.8, 0.05, 0.05) for t in (-1.4, -0.7, 0, 0.7, 1.4)]
    keep = Z > -0.5; keep = gaussian_filter(keep.astype(float), 1.2) > 0.5; keep &= Z > -0.5; Z = np.where(keep, Z, 0.0); soft = gaussian_filter(Z, 1.0); ham = smoothnoise(H, W, (170, 150), 4, 3); big = smoothnoise(H, W, (9, 8), 6, 4)
    a1, a2, a3 = (gaussian_filter(Z, s) for s in (3, 9, 26)); occ = clip(1 - 34 * (a1 - Z).clip(0) - 13 * (a2 - Z).clip(0) - 5 * (a3 - Z).clip(0), 0.0, 1); edge = clip((Z - a1) * 60)
    hi, mid, low = srgb_v("#f6cd72"), srgb_v("#c98a32"), srgb_v("#2a170b"); t = clip(occ ** 1.5 * (0.6 + 0.5 * big))[..., None]; Cc = np.where(t < 0.55, low + (mid - low) * (t / 0.55) ** 1.3, mid + (hi - mid) * ((t - 0.55) / 0.45) ** 1.5); Cc = Cc + edge[..., None] * (hi - Cc) * 0.6; pat = clip((big - 0.58) * 4) * (1 - occ) * 0.8; Cc = Cc * (1 - pat[..., None]) + srgb_v("#4c5a3c") * pat[..., None]
    out(Cc, "gate_d", 86); full = soft + 0.0016 * ham; out(normals(full, 1 / q), "gate_n", 86)
    step = 3; z = gaussian_filter(Z, 1.3)[::step, ::step]; k = keep[::step, ::step]; h, w = z.shape; XX, YY = np.meshgrid(xs[::step], ys[::step]); lean = np.where((YY > y0) & (np.abs(XX) < 1.2), (YY - y0) * 0.1, 0); V = np.stack([XX, YY, z + lean], -1).reshape(-1, 3).astype(np.float32); I = np.arange(h * w).reshape(h, w); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, :-1], I[1:, 1:]; F = np.concatenate([np.stack([a, c, b], -1).reshape(-1, 3), np.stack([b, c, d], -1).reshape(-1, 3)]); F = F[k.reshape(-1)[F].all(1)]
    u, inv = np.unique(F, return_inverse=True); V = V[u]; F = inv.reshape(F.shape); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); key = e[:, 0].astype(np.int64) * len(V) + e[:, 1]; rev = e[:, 1].astype(np.int64) * len(V) + e[:, 0]; B = e[~np.isin(key, rev)]; back = V.copy(); back[:, 2] = -0.02; n0 = len(V); F = np.concatenate([F, np.stack([B[:, 0], B[:, 0] + n0, B[:, 1]], -1), np.stack([B[:, 1], B[:, 0] + n0, B[:, 1] + n0], -1)]); V = np.concatenate([V, back]); u, inv = np.unique(F, return_inverse=True); V = V[u]; F = inv.reshape(F.shape)
    save(f"{MO}/gate.glb", dict(gate=(V, np.tile(np.array([0, 0, 1], np.float32), (len(V), 1)), np.ones((len(V), 3)), F))); print("gate size", W / q, H / q)
for n in only: globals()[n]()
