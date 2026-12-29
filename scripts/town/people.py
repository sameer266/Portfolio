"""The townspeople. Run: python people.py <makehuman dir> <out dir> [names...]
Bodies and skins: MakeHuman (CC0). Clothes are simulated here; every pattern is painted here."""
import sys, os, io, json, struct, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from body import *
from cloth import *

ARM = ["shoulder01", "upperarm", "lowerarm", "wrist", "finger", "metacarpal"]; HAND = ["wrist", "finger", "metacarpal"]; lin = lambda x, a, b: np.interp(x, a, b); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, k: a * (1 - k) + b * k
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def tile(h, w, fy, fx, seed, o=3):
    s = 0; q = 0
    for i in range(o): s = s + smooth_noise(h, w, (max(1, int(fy * 2 ** i)), max(1, int(fx * 2 ** i))), seed + i) * 0.55 ** i; q += 0.55 ** i
    return s / q

class Figure:
    def __init__(s, root, sex, age, asian, skin, weight="averageweight", size=1.0, smile=0.6):
        A = f"{sex}-{age}"; s.b = Body(root, {f"universal-{A}-averagemuscle-{weight}": 1, f"asian-{A}": asian, f"caucasian-{A}": 1 - asian, **{f"expression/units/{r}/{e}": w * k for r, w in (("asian", asian), ("caucasian", 1 - asian)) for e, k in (("mouth-corner-puller", smile), ("eye-left-slit", smile * 0.35), ("eye-right-slit", smile * 0.35), ("eyebrows-left-inner-up", smile * 0.4), ("eyebrows-right-inner-up", smile * 0.4))}}); s.root, s.sex, s.size, s.parts = root, sex, size, []; b = s.b; s.bf = b.F[b.G == "body"]; s.bt = b.FT[b.G == "body"]; s.skin = skin; s.arm = b.part(ARM)
        s.eye = b.head("eye.L")[1]; s.used = np.unique(s.bf)
    def pose(s, drop=True, **k):
        b = s.b; b.pose(**k); s.off = 0.0
        if drop: s.off = b.V[s.used][:, 1].min(); 
        b.V[:, 1] -= s.off; s.N = normals(b.V, s.bf); s.solid = Solid(b.V[s.used], s.N[s.used]); return s
    def at(s, j, end="head"): return s.b.at(j, end) - [0, s.off, 0]
    def pts(s, mask): return s.b.V[s.used[mask[s.used]]]
    def only(s, mask): i = s.used[mask[s.used]]; return Solid(s.b.V[i], s.N[i])
    def add(s, V, UV, F, img, px, ao=1.0, rough=None): s.parts.append(dict(V=np.asarray(V, float), UV=np.asarray(UV, float), F=np.asarray(F), img=img, px=px, ao=ao))
    def cloth(s, X, img, px, closed=True, hem=(0, 0)): s.add(*weave(X, closed, hem), img, px); N = grid_normals(X, closed).reshape(-1, 3); s.layer = (X.reshape(-1, 3), N); return s.layer
    def flesh(s, keep, tint=(1, 1, 1)):
        """the parts of the body that show; the rest is never drawn"""
        f = keep[s.bf].all(1); im = np.asarray(Image.open(f"{s.root}/p/skins/{s.skin}.png").convert("RGB")) / 255.0; im = np.clip(im * tint, 0, 1); T = s.b.T; F, FT = s.bf[f], s.bt[f]; key = np.unique(np.stack([F.ravel(), FT.ravel()], 1), axis=0, return_inverse=True); k = key[0]
        g = coo_matrix((np.ones(FT.size), (FT.ravel(), np.roll(FT, 1, 1).ravel())), shape=(len(T),) * 2); _, lab = connected_components(g, False); idx = key[1].reshape(-1, 3); fl = lab[FT[:, 0]]
        for l in np.unique(fl):
            sel = fl == l; u, inv = np.unique(idx[sel], return_inverse=True); uv = T[k[u, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]; face = s.b.part(["head", "neck", "oculi", "oris", "levator", "special", "jaw", "temporalis", "risorius", "orbicularis"])[k[u, 0]].mean() > 0.5
            lo, hi = uv.min(0) - 0.004, uv.max(0) + 0.004; H, W = im.shape[:2]; x0, y0, x1, y1 = int(max(lo[0], 0) * W), int(max(lo[1], 0) * H), int(min(hi[0], 1) * W), int(min(hi[1], 1) * H); s.add(s.b.V[k[u, 0]], (uv * [W, H] - [x0, y0]) / [x1 - x0, y1 - y0], inv.reshape(-1, 3), im[y0:y1, x0:x1], (0.8 if face else 0.34) * max(x1 - x0, y1 - y0), 0.35 if face else 0.7)
    def fitted(s, path, img, px, bone="head", tint=None):
        V, T, F, FT, own = s.b.fit(f"{s.root}/{path}"); W = s.b.W[own]; V = s.b.move(V, W) - [0, s.off, 0]; key, inv = np.unique(np.stack([F.ravel(), FT.ravel()], 1), axis=0, return_inverse=True); im = np.asarray(Image.open(f"{s.root}/{img}").convert("RGBA")) / 255.0
        if tint is not None: im[..., :3] = im[..., :3].mean(-1, keepdims=True) * tint
        uv = T[key[:, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]; s.add(V[key[:, 0]], uv, inv.reshape(-1, 3), im, px, 0.3)
    def hair(s, color, grey, woman=False):
        """hair combed close to the skull: strands are painted, the hairline fades out strand by strand"""
        b = s.b; hd = b.rest[s.used[b.part(["head"])[s.used] > 0.9]]; c = np.array([0, s.eye + 0.02, (hd[:, 2].min() + b.head("eye.L")[2]) / 2 + 0.004]); R = b.rest - c; phi = np.degrees(np.arctan2(np.abs(R[:, 0]), R[:, 2])); line = lambda p: lin(p, [0, 30, 52, 64, 78, 92, 112, 128, 150, 180], [0.066, 0.063, 0.045, 0.012, -0.012, 0.02, 0.012, -0.035, -0.06, -0.066]) if not woman else lin(p, [0, 25, 50, 66, 80, 95, 112, 128, 150, 180], [0.047, 0.04, 0.022, 0.002, -0.004, 0.016, 0.008, -0.03, -0.052, -0.058])
        y = R[:, 1]; keep = (y > line(phi) - 0.02) & (b.part(["head", "neck", "temporalis", "oculi", "special", "levator"]) > 0.8); N0 = normals(b.rest, s.bf); f = keep[s.bf].all(1) & (np.abs(b.rest[s.bf][..., 0]).max(1) < 0.0815); F = s.bf[f]; u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3)
        thick = (0.004 if not woman else 0.0085) * sm(-0.012, 0.02, y[u] - line(phi[u])) + 0.0006; V = b.rest[u] + N0[u] * thick[:, None]; g = np.degrees(np.arctan2(R[u, 0], R[u, 2])); seam = (g[F].max(1) - g[F].min(1)) > 180
        uv = np.stack([g / 360 + 0.5, (y[u] + 0.09) / 0.21], 1); hi, H = u, 0
        # triangles behind the head cross the seam: give them their own corners
        A = F[seam]; ex, i2 = np.unique(A, return_inverse=True); uv2 = uv[ex].copy(); uv2[:, 0] = np.where(uv2[:, 0] < 0.5, uv2[:, 0] + 1, uv2[:, 0]); n = len(u); VV = np.concatenate([V, V[ex]]); own = np.concatenate([u, u[ex]]); uv = np.concatenate([uv, uv2]); F = np.concatenate([F[~seam], i2.reshape(-1, 3) + n]); uv[:, 0] /= 1.08; uv[:, 1] = 1 - uv[:, 1]
        h, w = 340, 760; Y, X = np.mgrid[0:h, 0:w]; ang = (X / w * 1.08 - 0.5) * 360; ang = np.where(ang > 180, ang - 360, ang); yy = (1 - Y / h) * 0.21 - 0.09; st = tile(h, w, 4, 190, 5, 3) if not woman else tile(h, w, 60, 26, 5, 3); st2 = tile(h, w, 3, 60, 9, 2); gr = np.clip((grey - tile(h, w, 5, 240, 21, 2)) * 5 + 0.5, 0, 1)[..., None] * (grey > 0); col = mix(hx(color), hx("#8f8983"), gr * 0.85) * (0.62 + 0.7 * st * (0.6 + 0.8 * st2))[..., None]
        if woman: col = mix(col, col * 0 + hx("#7a4d38"), (sm(2.2, 0.4, np.abs(ang)) * sm(0.05, 0.06, yy))[..., None])
        al = sm(-0.004, 0.006, yy - line(np.abs(ang)) + (tile(h, w, 6, 210, 31, 2) - 0.5) * (0.022 if not woman else 0.007)); s.add(b.move(VV, b.W[own]) - [0, s.off, 0], uv, F, np.concatenate([col, al[..., None]], -1), 330, 0.6)
    def blob(s, c, r, color, seg=(10, 8), img=None, px=8, R=np.eye(3)):
        a, e = np.meshgrid(np.linspace(0, 2 * np.pi, seg[0] + 1), np.linspace(0, np.pi, seg[1])); P = np.stack([np.sin(e) * np.sin(a), np.cos(e), np.sin(e) * np.cos(a)], -1); X = P * r @ R.T + c; k = seg[0] + 1; i = np.arange((seg[1] - 1) * k).reshape(-1, k)[:, :-1].ravel(); s.add(X.reshape(-1, 3), np.stack([a.ravel() / 2 / np.pi, e.ravel() / np.pi], 1), np.concatenate([np.stack([i, i + k, i + 1], 1), np.stack([i + 1, i + k, i + k + 1], 1)]), np.ones((8, 8, 3)) * hx(color) if img is None else img, px, 0.5)
    def ring(s, c, R, r, color, axis=(0, 1, 0), n=22, m=7, px=8, img=None):
        a, e = np.meshgrid(np.linspace(0, 2 * np.pi, n + 1), np.linspace(0, 2 * np.pi, m + 1), indexing="ij"); R = np.broadcast_to(R, 2); P = np.stack([np.cos(a) * (R[0] + r * np.cos(e)), r * np.sin(e), np.sin(a) * (R[1] + r * np.cos(e))], -1) @ turn(np.array([0, 1.0, 0]), np.array(axis, float)).T + c; k = m + 1; i = np.arange(n * k).reshape(n, k)[:, :-1].ravel(); s.add(P.reshape(-1, 3), np.stack([a.ravel() / 2 / np.pi, e.ravel() / 2 / np.pi], 1), np.concatenate([np.stack([i, i + 1, i + k], 1), np.stack([i + 1, i + k + 1, i + k], 1)]), np.ones((8, 8, 3)) * hx(color) if img is None else img, px, 0.5)
    def lathe(s, prof, c, img, px, n=36, tilt=None):
        p = np.array(prof, float); a = np.linspace(0, 2 * np.pi, n + 1); X = np.stack([p[:, :1] * np.sin(a), np.repeat(p[:, 1:], n + 1, 1), p[:, :1] * np.cos(a)], -1); X = X if tilt is None else X @ tilt.T; L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))]); L /= L[-1]; k = n + 1; i = np.arange((len(p) - 1) * k).reshape(-1, k)[:, :-1].ravel(); s.add((X + c).reshape(-1, 3), np.stack([np.tile(np.linspace(0, 1, k), len(p)), np.repeat(L, k)], 1), np.concatenate([np.stack([i, i + k, i + 1], 1), np.stack([i + 1, i + k, i + k + 1], 1)]), img, px)
    def save(s, path, size=1024):
        """packs every picture into one, works out how open each point is to the sky, and writes a glb"""
        P = s.parts; m = size // 170  # margin, so that far off no piece takes on the colour of its neighbour or of nothing
        order = sorted(range(len(P)), key=lambda i: -P[i]["px"] * P[i]["img"].shape[0] / max(P[i]["img"].shape[:2])); k = 1.0
        while True:
            x = y = row = 0; place = {}; ok = True
            for i in order:
                h, w = P[i]["img"].shape[:2]; q = P[i]["px"] * k / max(h, w); w, h = max(4, round(w * q)) + 2 * m, max(4, round(h * q)) + 2 * m
                if x + w > size: x, y, row = 0, y + row, 0
                if y + h > size: ok = False; break
                place[i] = (x, y, w - 2 * m, h - 2 * m); x += w; row = max(row, h)
            if ok: break
            k *= 0.965
        A = np.zeros((size, size, 4)); used = np.zeros((size, size), bool); VV, UV, FF, AO, n = [], [], [], [], 0
        for i, p in enumerate(P):
            x, y, w, h = place[i]; im = p["img"]; im = im if im.shape[2] == 4 else np.concatenate([im, np.ones(im.shape[:2] + (1,))], -1); im = np.asarray(Image.fromarray((np.clip(im, 0, 1) * 255).astype("uint8")).resize((w, h), Image.LANCZOS)) / 255.0; A[y:y + h + 2 * m, x:x + w + 2 * m] = np.pad(im, ((m, m), (m, m), (0, 0)), "edge"); used[y:y + h + 2 * m, x:x + w + 2 * m] = True; VV.append(p["V"]); UV.append((p["UV"] * [w, h] + [x + m, y + m]) / size); FF.append(p["F"] + n); n += len(p["V"])
        A = A[tuple(distance_transform_edt(~used, return_distances=False, return_indices=True))]  # empty places continue the nearest piece: clear ones would eat into the hems
        V, UV, F = np.concatenate(VV), np.concatenate(UV), np.concatenate(FF); own = np.concatenate([np.full(len(p["V"]), i) for i, p in enumerate(P)]); amt = np.array([p["ao"] for p in P])[own]; _, same = np.unique(V.round(5), axis=0, return_inverse=True); same = same.ravel(); G = np.zeros((same.max() + 1, 3)); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        for i in range(3): np.add.at(G, same[F[:, i]], fn)
        # pieces are smoothed only within themselves
        N = np.zeros_like(V); key = own * (same.max() + 1) + same; _, kk = np.unique(key, return_inverse=True); G = np.zeros((kk.max() + 1, 3)); [np.add.at(G, kk[F[:, i]], fn) for i in range(3)]; N = G[kk]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        tr = cKDTree(V); d, j = tr.query(V + N * 0.004, k=40, distance_upper_bound=0.075); bad = j >= len(V); j = np.where(bad, 0, j); q = V[j] - V[:, None]; l = np.linalg.norm(q, axis=2) + 1e-6; up = np.clip((q * N[:, None]).sum(2) / l - 0.12, 0, 1) * np.clip(1 - l / 0.075, 0, 1) * ~bad; ao = np.clip(1.06 - 0.24 * up.sum(1) * amt, 0.34, 1); C = np.repeat(ao[:, None], 3, 1)
        V = V * s.size; al = A[..., 3:]; buf = io.BytesIO(); Image.fromarray((np.clip(A, 0, 1) * 255).astype("uint8")).save(buf, "PNG"); png = buf.getvalue(); blob, views, acc = b"", [], []
        def put(a, typ, ct, norm=False, target=34962):
            nonlocal blob; by = a.tobytes(); blob += b"\0" * (-len(blob) % 4); views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(by), target=target)); blob += by; e = dict(bufferView=len(views) - 1, componentType=ct, count=len(a), type=typ); e.update(dict(normalized=True) if norm else {}); e.update(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if typ == "VEC3" and ct == 5126 and target == 34962 else {}); acc.append(e); return len(acc) - 1
        at = dict(POSITION=put(V.astype("<f4"), "VEC3", 5126), NORMAL=put(N.astype("<f4"), "VEC3", 5126), TEXCOORD_0=put(UV.astype("<f4"), "VEC2", 5126), COLOR_0=put((np.concatenate([C, np.ones((len(C), 1))], 1) * 65535).astype("<u2"), "VEC4", 5123, True)); ix = put(F.astype("<u4").ravel(), "SCALAR", 5125, target=34963); blob += b"\0" * (-len(blob) % 4); views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(png))); blob += png; blob += b"\0" * (-len(blob) % 4)
        j = dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0)], meshes=[dict(primitives=[dict(attributes=at, indices=ix, material=0)])], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))], images=[dict(bufferView=len(views) - 1, mimeType="image/png")], textures=[dict(source=0)], materials=[dict(name="person", alphaMode="MASK", alphaCutoff=0.45, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.82))]); js = json.dumps(j).encode(); js += b" " * (-len(js) % 4); os.makedirs(os.path.dirname(path), exist_ok=True); open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + blob); print(os.path.basename(path), len(V), "points", len(F), "triangles; texture scale", round(k, 2))

# ---- fabric
def fabric(h, w, color, seed=3, slub=0.10, wear=0.12): c = np.ones((h, w, 1)) * hx(color); return np.clip(c * (1 - slub / 2 + slub * tile(h, w, h / 2.2, w / 40, seed, 1) + slub * (tile(h, w, h / 40, w / 2.2, seed + 7, 1) - 0.5) - wear * tile(h, w, 5, 6, seed + 13, 3) + wear / 2)[..., None], 0, 1)
def dhaka(h, w):
    """hand-woven dhaka cloth: rows of stepped diamonds and hooks in red, orange, green and black on white"""
    y, x = np.mgrid[0:h, 0:w]; c = np.ones((h, w, 3)) * hx("#e9dfd0"); P = [hx(q) for q in ("#a3201c", "#1d1a1c", "#d2701f", "#7a1530", "#1f4a3a")]; bh = h // 5
    for b in range(6):
        Y = (y - b * bh + bh / 2 * 0) ; m = (Y >= 0) & (Y < bh); v = np.floor((Y - bh / 2) / 3) * 3; per = [w / 12, w / 18, w / 9][b % 3]; u = np.floor((np.mod(x + (b % 2) * per / 2, per) - per / 2) / 3) * 3; d = np.abs(u) / (per / 2) + np.abs(v) / (bh / 2)
        for lim, q in ((0.95, P[b % 5]), (0.68, hx("#e9dfd0")), (0.5, P[(b + 1) % 5]), (0.24, P[(b + 2) % 5])): c[m & (d < lim)] = q
        c[(np.abs(y - b * bh) < 2)] = P[(b + 3) % 5]
    return c * (0.86 + 0.2 * tile(h, w, h / 2, w / 2, 3, 1))[..., None]

def legs_shoes(s, color):
    for q in "LR":
        heel, toe = s.at("foot." + q), s.at("toe3-3." + q, "tail"); f = s.b.part(["foot", "toe"]) * (s.b.rest[:, 0] > 0 if q == "L" else s.b.rest[:, 0] < 0) > 0.6; P = s.pts(f); d = toe - heel; d[1] *= 0.6; d /= np.linalg.norm(d); a, b = (P @ d).min(), (P @ d).max(); c = P.mean(0); X, t = rings([c + d * (a - c @ d + 0.004), c + d * (b - c @ d - 0.003)], 16, 26, P, 0.0045); X = np.concatenate([X[:1].mean(1, keepdims=True) * 0.7 + X[:1] * 0.3 - d * 0.006, X, X[-1:].mean(1, keepdims=True) * 0.55 + X[-1:] * 0.45 + d * 0.009, X[-1:].mean(1, keepdims=True) * 0.98 + X[-1:] * 0.02 + d * 0.011])
        im = fabric(96, 96, color, 4, 0.05, 0.4); s.cloth(X, im, 40, hem=(0, 0))

def sleeve(s, q, img, px, end=0.94, full=1.25, long=1.22, ease=0.012, seed=1):
    sg = 1 if q == "L" else -1; side = s.b.rest[:, 0] * sg > 0; m = (s.b.part(ARM + ["clavicle"]) > 0.5) & side; a, e, w = s.at("upperarm01." + q), s.at("lowerarm01." + q), s.at("wrist." + q); a0 = a + (a - e) * 0.34; hand = s.b.part(HAND) > 0.5; P = s.pts(m & ~hand); X, t = rings([a0, a, a + (e - a) * 0.85, e + (w - e) * 0.12, w + (w - e) * (end - 1)], 46, 40, P, lambda t: ease * lin(t, [0, 0.3, 0.8, 1], [0.6, 1.3, 1, 0.3]))
    Y = drape(X, t, s.only(m), full, lambda t: lin(t, [0, 0.35, 0.5, 1], [1.02, 1.06, long, long * 1.06]), hold=(0, 1, -1), steps=70, gap=0.005, seed=seed); c = Y[:1].mean(1, keepdims=True); return s.cloth(np.concatenate([c + (Y[:1] - c) * 0.02, c + (Y[:1] - c) * 0.6, Y]), img, px)

def trousers(s, img, px, end=0.95, ease=0.03, seed=3, seated=False):
    for q in "LR":
        sg = 1 if q == "L" else -1; m = (s.b.part(["upperleg", "lowerleg", "pelvis", "foot"]) > 0.5) & (s.b.rest[:, 0] * sg > -0.004); h, k, a = s.at("upperleg01." + q), s.at("lowerleg01." + q), s.at("foot." + q); top = h + (h - k) * (0.12 if not seated else 0.3); X, t = rings([top, h, h + (k - h) * 0.9, k + (a - k) * 0.1, k + (a - k) * end], 70, 52, s.pts(m), lambda t: ease * lin(t, [0, 0.3, 0.55, 0.85, 1], [0.5, 1, 0.9, 0.35, 0.1]))
        s.cloth(drape(X, t, s.only(m), lambda t: lin(t, [0, 0.5, 1], [1.12, 1.22, 1.1]), lambda t: lin(t, [0, 0.45, 0.6, 1], [1.02, 1.04, 1.16, 1.26]), hold=(0, 1, -1), steps=90, gap=0.006, seed=seed + sg), img, px)

def torso(s, lo, ease, full, img, px, rows=56, hold=(0, 1, 2), steps=100, gap=0.007, long=1.03, n=100, neck=0.0, hem=0, seed=5):
    """a garment over the shoulders: from the neck down to height lo"""
    m = s.arm < 0.42; c = s.at("neck01"); hip = s.at("root"); sh = s.at("upperarm01.L")[1]; top = c[1] + 0.022 + neck; tv = np.concatenate([np.linspace(0, 0.34, 14), np.linspace(0.36, 1, rows - 14)]); ys = np.where(tv < 0.34, top - (top - sh + 0.03) * (tv / 0.34) ** 1.6, 0); ys = np.where(tv >= 0.34, sh - 0.03 - (sh - 0.03 - lo) * (tv - 0.34) / 0.66, ys)
    u = (top - ys) / (top - lo); line = [(lin(y, [hip[1], c[1]], [hip[0], c[0]]), y, lin(y, [hip[1], c[1]], [hip[2] + 0.03, c[2]])) for y in np.linspace(top, lo, 24)]; X, t = rings(line, u, n, s.pts(m), lambda q: lin(q, [0, 0.2, 0.6, 1], [0.004, ease * 0.5, ease, ease * 1.6])); return s.cloth(drape(X, u, s.solid_now if hasattr(s, "solid_now") else s.only(m), full, long, hold=hold, steps=steps, gap=gap, seed=seed), img, px, hem=(0, hem)), (lambda y: (top - y) / (top - lo))

def brows(s, tint=(0.22, 0.17, 0.15), px=70): s.fitted("p/eyelashes/eyelashes01/eyelashes01.mhclo", "p/eyelashes/eyelashes01/eyelashes01.png", 90, tint=np.array(tint) * 0.5); s.fitted("x/makehuman/data/eyes/high-poly/high-poly.mhclo", "x/makehuman/data/eyes/materials/brown_eye.png", 110)

def brow(s, grey=0.0): s.fitted("p/eyebrows/eyebrow001/eyebrow001.mhclo", "p/eyebrows/eyebrow001/eyebrow001.png", 60, tint=mix(np.array([0.16, 0.12, 0.10]), np.array([0.5, 0.47, 0.44]), grey))
def topi(s, tilt=6):
    b = s.b; hd = s.pts(b.part(["head", "temporalis", "oculi", "special"]) > 0.8); up = s.at("head", "tail") - s.at("head"); up /= np.linalg.norm(up); eye = s.at("eye.L"); c = np.array([0, 0, 0]) + (s.at("eye.L") + s.at("eye.R")) / 2 - [0, 0, 0.085]; c = c + up * 0.05; ax = spin([1, 0, 0], -tilt) @ up; X, t = rings([c, c + ax * 0.03], 4, 64, hd, 0.0085); base = X[0]; cc = base.mean(0); R = []
    for h, k in ((0.0, 1.0), (0.004, 1.012), (0.03, 1.0), (0.055, 0.975), (0.08, 0.94), (0.094, 0.90), (0.099, 0.80), (0.093, 0.5), (0.09, 0.2), (0.09, 0.02)):
        r = (base - cc) * k; w = h + 0.012 * sm(0.03, 0.1, h) * np.sign(k - 0.0) * np.cos(np.arange(64) / 64 * 2 * np.pi - 0.6) * k + (0.006 * np.cos(np.arange(64) / 64 * 4 * np.pi + 1) if h > 0.05 else 0) * k; R.append(cc + r + ax * w[:, None] if hasattr(w, "__len__") else cc + r + ax * w)
    R = np.array(R); R += (smooth_noise(len(R), 64, (3, 9), 4) - 0.5)[..., None] * 0.006 * (R - cc) / 0.09; s.cloth(R, dhaka(240, 700), 300, hem=(0.004, 0))

def stool(s, h, r=0.2, c=(0, 0, 0)):
    """mudha: the cane stool people sit on outside their doors"""
    H, W = 200, 512; y, x = np.mgrid[0:H, 0:W]; im = np.ones((H, W, 3)) * hx("#a9824c"); d = np.minimum(np.abs(np.mod(x + y * 1.1, 26) - 13), np.abs(np.mod(x - y * 1.1, 26) - 13)); im *= (0.38 + 0.72 * sm(0, 5, d) * sm(14, 8, d))[..., None]; band = (y < 26) | (y > H - 26) | (np.abs(y - H / 2) < 12); im[band] = (hx("#8d6535") * (0.65 + 0.45 * (np.sin(x * 0.9 + (y // 7) * 1.6) > -0.2))[..., None])[band]; im *= (0.8 + 0.35 * tile(H, W, 30, 60, 2, 2))[..., None]
    s.lathe([(r * 0.96, 0), (r, 0.012), (r * 0.93, h * 0.3), (r * 0.86, h * 0.5), (r * 0.93, h * 0.75), (r, h - 0.02), (r * 0.98, h - 0.004), (r * 0.9, h), (0.001, h - 0.012)], np.array(c), im, 210)

def man(root, name):
    walk = name == "man_walk"; s = Figure(root, "male", "old", 0.55, "old_asian_male/old_lightskinned_male_diffuse2" if not walk else "middleage_asian_male/middleage_lightskinned_male_diffuse2", size=1.0)
    if walk: s.pose(aims={"upperarm01.L": (0.24, -1, -0.24), "upperarm02.L": (0.2, -1, -0.26), "lowerarm01.L": (0.06, -1, 0.02), "lowerarm02.L": (0.04, -1, 0.05), "upperarm01.R": (-0.24, -1, 0.2), "upperarm02.R": (-0.2, -1, 0.22), "lowerarm01.R": (-0.02, -1, 0.5), "lowerarm02.R": (0, -1, 0.52), "upperleg01.L": (0.02, -1, 0.40), "upperleg02.L": (0.0, -1, 0.40), "lowerleg01.L": (0.0, -1, 0.10), "lowerleg02.L": (0, -1, 0.10), "upperleg01.R": (-0.02, -1, -0.14), "upperleg02.R": (0, -1, -0.14), "lowerleg01.R": (0, -1, -0.52), "lowerleg02.R": (0, -1, -0.52)}, spins={"foot.R": [((1, 0, 0), 20)], "foot.L": [((1, 0, 0), -14)], "wrist.L": [("self", 55)], "wrist.R": [("self", -55)], "head": [((0, 1, 0), 8)]}, curl=24)
    else: s.pose(aims={**{f"upperarm0{i}.{q}": (g * 0.3, -1, 0.34) for i in (1, 2) for q, g in (("L", 1), ("R", -1))}, **{f"lowerarm0{i}.{q}": (g * -0.12, -0.42, 1) for i in (1, 2) for q, g in (("L", 1), ("R", -1))}, **{f"upperleg0{i}.{q}": (g * 0.36, -0.1, 1) for i in (1, 2) for q, g in (("L", 1), ("R", -1))}, **{f"lowerleg0{i}.{q}": (g * 0.02, -1, 0.06) for i in (1, 2) for q, g in (("L", 1), ("R", -1))}}, spins={"spine04": [((1, 0, 0), 7)], "head": [((1, 0, 0), -6), ((0, 1, 0), -10)]}, curl=16)
    cream = fabric(512, 512, "#c6baa1", 3); trousers(s, cream, 250, seated=not walk); hip = s.at("upperleg01.L")[1]; legs = s.only(s.arm < 0.42)
    for p in s.parts: legs = legs.plus(p["V"], normals(p["V"], p["F"]))
    s.solid_now = legs; lo = hip - (0.17 if walk else 0.02)
    # daura: the long cotton shirt, open at the neck and tied at the side
    h, w = 620, 620; im = fabric(h, w, "#cbc0a8", 11); y, x = np.mgrid[0:h, 0:w] / h; k = np.abs(x - 0.5 - (y - 0.1) * 0.16) < 0.0035; im[k & (y > 0.05)] *= 0.55; (P, N), at = torso(s, lo, 0.012, lambda q: lin(q, [0, 0.45, 0.62, 1], [1, 1.04, 1.12, 1.32]), im, 330); s.solid_now = legs.plus(P, N)
    for q in "LR": sleeve(s, q, cream, 190, seed=4 if q == "L" else 8)
    # waistcoat: dark wool, V neck, five buttons
    lo2 = hip + (0.07 if walk else 0.10); col = "#23262e" if walk else "#3a2f28"; im = fabric(h, w, col, 17, 0.3, 0.2); y, x = np.mgrid[0:h, 0:w] / h; shirt = fabric(h, w, "#dbd1bb", 11); v = np.abs(x - 0.5) < 0.105 * (1 - y / 0.60) * (y < 0.60); edge = np.abs(np.abs(x - 0.5) - 0.105 * (1 - y / 0.60)) < 0.004; im[v] = shirt[v] * 0.92; im[edge & (y < 0.6)] *= 0.5; im[(np.abs(x - 0.503) < 0.0025) & (y >= 0.6)] *= 0.35
    for i in range(4): im[np.hypot(x - 0.49, (y - 0.655 - i * 0.085)) < 0.0075] = hx("#0f0d0c") if not walk else hx("#6b5a3c")
    im[(np.abs(y - 0.8) < 0.004) & (np.abs(np.abs(x - 0.5) - 0.13) < 0.045)] *= 0.45; torso(s, lo2, 0.018, 1.03, im, 330, gap=0.016, long=1.0, steps=60, seed=9)
    if not walk: im = fabric(200, 500, "#7d2a22", 5, 0.2); y, x = np.mgrid[0:200, 0:500]; im[(np.mod(x, 46) < 5) | (np.mod(y, 46) < 5)] *= 0.45; c = s.at("neck01"); X, t = rings([c + [0, 0.0, 0.0], c + [0, -0.055, 0.012]], 30, 70, s.solid_now.P[(np.abs(s.solid_now.P[:, 1] - c[1]) < 0.12) & (s.solid_now.P[:, 1] < c[1] + 0.02)], lambda q: 0.008 + 0.016 * np.sin(q * 3.14)); s.cloth(wound(X, t, s.solid_now, 3.2, 0.012, 0.010, 6), im, 160)
    hd = s.b.part(["shoulder01", "upperarm", "lowerarm", "spine", "clavicle", "root", "pelvis", "upperleg", "lowerleg", "breast"]) < 0.5; tint = (0.80, 0.68, 0.60) if walk else (0.72, 0.68, 0.62); wr = s.b.part(["lowerarm02"]) > 0.3; s.flesh((hd | wr) & (s.b.part(["foot", "toe"]) < 0.5), tint); legs_shoes(s, "#2a1d16"); brows(s); brow(s, 0.2 if walk else 0.7); s.hair("#1a1513", 0.42 if walk else 0.62); topi(s)
    if not walk: P = s.pts(s.b.part(["pelvis", "upperleg01"]) > 0.6); sy = P[:, 1].min() + 0.012; stool(s, sy, 0.19, (0, 0, s.at("root")[2] + 0.03))
    return s

def lady(root, name):
    pot, sit = name == "woman_pot", name == "seated_woman"; s = Figure(root, "female", "old" if sit else "young", 0.55, "old_asian_female/old_lightskinned_female_diffuse2" if sit else "cutoff3d_indian_female_skin/indian_skin2e", size=0.985); two = (("L", 1), ("R", -1)); A = {}
    if sit: A.update({**{f"upperleg0{i}.{q}": (g * 0.12, -0.12, 1) for i in (1, 2) for q, g in two}, **{f"lowerleg0{i}.{q}": (g * -0.04, -1, 0.05) for i in (1, 2) for q, g in two}, **{f"upperarm0{i}.{q}": (g * 0.26, -1, 0.3) for i in (1, 2) for q, g in two}, "lowerarm01.L": (-0.62, -0.32, 1), "lowerarm02.L": (-0.62, -0.32, 1), "lowerarm01.R": (0.62, -0.26, 1), "lowerarm02.R": (0.62, -0.26, 1)})
    else: A.update({**{f"upperarm0{i}.{q}": (g * 0.34, -1, 0.02) for i in (1, 2) for q, g in two}, "lowerarm01.L": (-0.72, -0.26, 0.78), "lowerarm02.L": (-0.80, -0.24, 0.70), "lowerarm01.R": (0.70, -0.02, 0.86), "lowerarm02.R": (0.78, 0.02, 0.80), **{f"upperleg0{i}.{q}": (g * 0.05, -1, 0.03 * g) for i in (1, 2) for q, g in two}, **{f"lowerleg0{i}.{q}": (g * 0.0, -1, 0.0) for i in (1, 2) for q, g in two}})
    if pot: A.update({"upperarm01.L": (0.52, -1, -0.12), "upperarm02.L": (0.5, -1, -0.12), "lowerarm01.L": (0.42, -0.62, 0.9), "lowerarm02.L": (0.2, -0.5, 0.9), "upperarm01.R": (-0.26, -1, -0.02), "upperarm02.R": (-0.24, -1, -0.04), "lowerarm01.R": (-0.12, -1, 0.26), "lowerarm02.R": (-0.08, -1, 0.3)})
    s.pose(aims=A, spins={"head": [((0, 1, 0), 9 if not pot else -10), ((1, 0, 0), 5 if sit else 0)], "wrist.L": [("self", 40 if pot else 0)], **({"wrist.R": [("self", -50)]} if pot else {})}, curl=20); m = s.arm < 0.42; hip, waist = s.at("upperleg01.L"), s.at("spine04"); foot = 0.0; anti = s.only(m)
    # blouse, then the black skirt cloth with its wide red border
    dot = fabric(620, 620, "#1b1518", 7, 0.25); y, x = np.mgrid[0:620, 0:620]; g = (np.hypot(np.mod(x + (y // 18 % 2) * 9, 18) - 9, np.mod(y, 18) - 9) < 2.4); dot[g] = hx("#8c2a22"); (P, N), _ = torso(s, waist[1] - 0.09, 0.006, 1.05, dot, 230, gap=0.005, long=1.05, steps=50, seed=3); base = anti.plus(P, N); slv = dot[:512, :512].copy(); slv[470:] = hx("#8f1a18")
    for q in "LR": sleeve(s, q, slv, 150, end=0.9, full=1.0, long=1.07, ease=0.004, seed=5)
    h, w = 900, 900; y, x = np.mgrid[0:h, 0:w] / h; im = fabric(h, w, "#17141a", 13, 0.35, 0.3); red = fabric(h, w, "#8e1412", 15, 0.2, 0.2); gold = hx("#b98a3a"); hem = 0.86; b = y > hem; im[b] = red[b]; im[(np.abs(y - hem) < 0.004) | (np.abs(y - hem - 0.018) < 0.002) | (np.abs(y - 0.985) < 0.003)] = gold; d = x - (0.60 - 0.14 * y); b = (np.abs(d) < 0.038) & (y < hem); im[b] = red[b]; im[(np.abs(np.abs(d) - 0.039) < 0.0022) & (y < hem)] = gold; im[(np.abs(np.mod(y * 22, 1) - 0.5) < 0.04) & (y < hem) & (np.abs(d) > 0.042)] *= 1.25
    lm = s.b.part(["upperleg", "lowerleg", "pelvis", "spine05", "spine04", "root", "foot"]) > 0.5; ankle = 0.13
    if sit: k = (s.at("lowerleg01.L") + s.at("lowerleg01.R")) / 2; f = (s.at("foot.L") + s.at("foot.R")) / 2; path = [waist + [0, 0.03, 0.02], [0, hip[1] + 0.05, hip[2] + 0.05], [0, k[1] + 0.015, k[2] - 0.12], [0, k[1] - 0.02, k[2] - 0.02], [0, k[1] - 0.11, k[2] + 0.0], [0, ankle + 0.02, f[2] + 0.03]]
    else: path = [waist + [0, 0.03, 0.02], [0, hip[1], hip[2] + 0.02], [0, ankle, 0.02]]
    X, t = rings(path, 64, 128, s.pts(lm), lambda t: 0.006 + 0.045 * t if not sit else 0.010 + 0.045 * t + 0.03 * np.exp(-((t - 0.6) / 0.12) ** 2)); (P, N) = s.cloth(drape(X, t, base, lambda t: 1.02 + 0.42 * t, 1.0 if not sit else 1.08, hold=(0,), steps=130, gap=0.007, pleats=(17, lambda t: 0.004 + 0.02 * t), bend=0.12, seed=2), im, 400); base = base.plus(P, N)
    # patuka: metres of white cotton wound round the waist
    white = fabric(420, 700, "#cfc5b3", 9, 0.14); X, t = rings([waist + [0, 0.07, 0.02], waist + [0, -0.05, 0.022]], 44, 90, base.P[(np.abs(base.P[:, 1] - waist[1]) < 0.14)], 0.008); (P, N) = s.cloth(wound(X, t, base, 5.5, 0.010, 0.008, 12), white, 210); base = base.plus(P, N)
    # ga: the shawl, under the right arm and over the left shoulder
    sh, un = s.at("upperarm01.L"), s.at("upperarm01.R"); a, b = np.array([sh[0] * 0.70, sh[1] + 0.06, 0]), np.array([un[0] - 0.02, un[1] - 0.20, 0]); d = b - a; n = np.array([d[1], -d[0], 0]); n /= np.linalg.norm(n); n = n if n[1] < 0 else -n; c = (a + b) / 2 + [0, 0, s.at("spine01")[2] + 0.055]; im = white.copy(); yy = np.arange(420)[:, None, None] / 420; im = np.where(yy > 0.86, fabric(420, 700, "#8e1412", 15), im); im = np.where(np.abs(yy - 0.85) < 0.008, hx("#17141a"), im); tb = base.P[(base.P[:, 1] > waist[1] - 0.05) & (base.P[:, 1] < sh[1] + 0.05 - 0.10 * (0.12 - np.minimum(np.abs(base.P[:, 0]), 0.12)))]; X, t = rings([c - n * 0.085, c + n * 0.085], 46, 110, tb, 0.008); (P, N) = s.cloth(wound(X, t, base, 6, 0.012, 0.009, 14), im, 260); base = base.plus(P, N)
    # its loose end hangs down the back from the shoulder
    w0 = np.linspace(-0.06, 0.06, 26); top = np.stack([sh[0] * 0.70 + w0, 0 * w0 + sh[1] + 0.055, 0 * w0 + sh[2] - 0.045], 1); T = np.linspace(0, 1, 40); X = np.stack([top + [0, 0, 0] + np.array([0, -0.46 * q, -0.10 * min(1, q * 5)]) for q in T]); X[..., 2] += 0.010 * np.sin(np.arange(26) * 1.1)[None] * sm(0, 0.2, T)[:, None]; s.cloth(drape(X, T, base, 1.12, 1.0, hold=(0,), closed=False, steps=80, gap=0.010, seed=4), im[:, :300], 200, closed=False)
    s.flesh(((s.b.part(HAND + ["head", "neck", "jaw", "foot", "toe", "special", "oris", "levator", "oculi", "temporalis", "risorius", "orbicularis"]) > 0.4) | (s.b.part(["lowerarm02", "lowerleg02"]) > 0.3) | (s.b.rest[:, 1] > s.b.head("neck01")[1] - 0.06) & (np.abs(s.b.rest[:, 0]) < 0.09)), (0.88, 0.74, 0.66) if not sit else (0.82, 0.69, 0.60)); brows(s); brow(s, 0.0 if not sit else 0.45); s.hair("#15100f", 0.0 if not sit else 0.5, True)
    H = s.b.M["head"][0]; back = s.pts(s.b.part(["head"]) > 0.9); i = back[:, 2].argmin(); c = back[i] + [0, 0.01, -0.012]; st = np.ones((64, 128, 3)) * hx("#15100f" if not sit else "#4a4440") * (0.4 + 1.3 * tile(64, 128, 22, 5, 3, 3))[..., None]
    for r, k, o in ((0.027, 0.017, 0.006), (0.015, 0.014, -0.004)): s.ring(c + H @ np.array([0, 0, -o]), r, k, "#000000", H @ np.array([0, 0.25, -1.0]), 28, 10, 60, st)
    s.blob(c + [0, 0, -0.008], 0.018, "#15100f", img=st, px=30)
    for i in range(7): a = 0.3 + i * 0.42; s.blob(c + H @ np.array([np.cos(a) * 0.045, np.sin(a) * 0.045, 0.004]), (0.012, 0.012, 0.009), "#b0141a" if i % 2 else "#c9621b", (7, 5), px=6)
    e = (s.at("eye.L") + s.at("eye.R")) / 2; f = s.pts(s.b.part(["head", "special", "levator", "temporalis", "oculi"]) > 0.3); q = f[np.argmin(np.abs(f[:, 0]) * 3 + np.abs(f[:, 1] - e[1] - 0.024) - (f[:, 2] - e[2]) * 0.5)]; s.blob(q + [0, 0, 0.0004], (0.0042, 0.0042, 0.0014), "#8f0d10", (10, 6))
    for q in two: P = s.pts((s.b.part(["head"]) > 0.6) & (s.b.rest[:, 0] * q[1] > 0.066) & (s.b.rest[:, 1] < s.eye - 0.02)); p = P[P[:, 1].argmin()] if len(P) else e; s.blob(p + [q[1] * 0.004, -0.004, 0.003], (0.0065, 0.008, 0.0065), "#c8922e", (10, 7))
    nk = s.at("neck01"); nb = np.concatenate([base.P[np.abs(base.P[:, 1] - nk[1] + 0.03) < 0.16], s.pts(s.b.part(["neck"]) > 0.5)])
    for col, drop, r in (("#a81a14", 0.13, 0.0042), ("#c8922e", 0.085, 0.0036)):
        a = np.linspace(-2.35, 2.35, 62 if r > 0.004 else 44); P = np.stack([np.sin(a) * 0.068, nk[1] + 0.028 - drop * (np.cos(a / 2.35 * 1.57)) ** 1.2, nk[2] + 0.01 + np.cos(a) * 0.075 + 0.03 * np.cos(a / 2)], 1); base.plus(s.b.V[s.used], s.N[s.used]).push(P, 0.006)
        for p in P: s.blob(p, r, col, (6, 5), px=5)
    for q in "LR": p, d = s.at("lowerleg02." + q, "tail"), s.at("foot." + q); sit or s.ring(s.at("foot." + q) + [0, 0.045, -0.012], (0.044, 0.05), 0.0055, "#b9b4a8"); w_, e_ = s.at("wrist." + q), s.at("lowerarm02." + q); s.ring(w_ + (e_ - w_) * 0.1, (0.028, 0.032), 0.004, "#a4181a" if q == "L" else "#c8922e", w_ - e_)
    if pot:
        c = s.at("wrist.L") * [0, 0, 0] + np.array([hip[0] + 0.235, waist[1] + 0.0, 0.10]); y, x = np.mgrid[0:200, 0:300]; im = np.ones((200, 300, 3)) * hx("#a5652f") * (0.75 + 0.35 * tile(200, 300, 12, 18, 4, 3))[..., None] * (1 + 0.10 * np.sin(np.hypot(np.mod(x, 14) - 7, np.mod(y, 14) - 7)))[..., None]; im[(np.abs(y - 60) < 2) | (np.abs(y - 72) < 1.5)] *= 0.5; s.lathe([(0.052, 0.205), (0.066, 0.212), (0.07, 0.205), (0.05, 0.185), (0.045, 0.165), (0.075, 0.14), (0.118, 0.095), (0.135, 0.04), (0.128, -0.02), (0.1, -0.07), (0.06, -0.1), (0.001, -0.105)], c, im, 190, tilt=spin([0, 0, 1], 9))
    if sit: P = s.pts(s.b.part(["pelvis", "upperleg01"]) > 0.6); stool(s, P[:, 1].min() + 0.012, 0.19, (0, 0, s.at("root")[2] + 0.03))
    return s

ALL = dict(man_walk=man, seated_man=man, woman=lady, woman_pot=lady, seated_woman=lady)
if __name__ == "__main__":
    import os  # SIZE=2048 keeps skin and cloth at full sharpness, for the detailed set
    for n in sys.argv[3:] or ALL: ALL[n](sys.argv[1], n).save(f"{sys.argv[2]}/{n}.glb", int(os.environ.get("SIZE", 1024)))
