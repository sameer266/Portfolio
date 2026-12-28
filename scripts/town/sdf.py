"""Small sculpting kit: signed-distance shapes -> smooth painted meshes (.glb)."""
import json, os, struct, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

def V(*a): return np.array(a, np.float32)
def srgb(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2
def rot(P, axis, deg, c=(0, 0, 0)):
    c = V(*c); Q = P - c; a = np.radians(deg); s, k = np.sin(a), np.cos(a); i, j = {"x": (1, 2), "y": (2, 0), "z": (0, 1)}[axis]
    R = Q.copy(); R[..., i] = k * Q[..., i] + s * Q[..., j]; R[..., j] = -s * Q[..., i] + k * Q[..., j]; return R + c
def ell(P, c, r): r = V(*r); q = (P - V(*c)) / r; k = np.linalg.norm(q, axis=-1); return (k - 1) * k / np.maximum(np.linalg.norm(q / r, axis=-1), 1e-6)
def cap(P, a, b, r0, r1=None):
    a, b = V(*a), V(*b); r1 = r0 if r1 is None else r1; d = b - a; t = np.clip(((P - a) @ d) / max(d @ d, 1e-9), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)
def path(P, pts, r):
    r = r if hasattr(r, "__len__") else [r] * len(pts); o = None
    for i in range(len(pts) - 1): d = cap(P, pts[i], pts[i + 1], r[i], r[i + 1]); o = d if o is None else np.minimum(o, d)
    return o
def box(P, c, h, r=0.0): q = np.abs(P - V(*c)) - (V(*h) - r); return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def torus(P, c, R, r, axis=2): Q = P - V(*c); o = [i for i in range(3) if i != axis]; return np.hypot(np.hypot(Q[..., o[0]], Q[..., o[1]]) - R, Q[..., axis]) - r
def smin(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)

_rng = np.random.default_rng(7); _N = gaussian_filter(_rng.standard_normal((48,) * 3).astype(np.float32), 0.7, mode="wrap"); _N /= np.abs(_N).max()
def noise(P, f, seed=0): q = np.mod(np.moveaxis(P * f + seed * 5.3, -1, 0), 47.999); return map_coordinates(_N, q, order=1, mode="grid-wrap")
def fbm(P, f, n=4): return sum(noise(P, f * 2 ** i, i) / 2 ** i for i in range(n))

class Sculpt:
    """Parts are blended into one surface; each vertex takes the colour of the part nearest to it."""
    def __init__(self): self.parts = []
    def add(self, f, color, k=0.012, wear=0.0): self.parts.append((f, None if color is None else srgb(color), k, wear)); return self
    def cut(self, f, color=None, k=0.008): self.parts.append((f, None if color is None else srgb(color), -k, 0)); return self
    def field(self, P):
        d = None
        for f, _, k, _ in self.parts: v = f(P); d = v if d is None else smin(d, v, k) if k > 0 else smax(d, -v, -k)
        return d
    def mesh(self, lo, hi, step, paint=None, ao=0.03, bump=None):
        step *= float(os.environ.get("DRAFT", 1)); lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / step).astype(int) + 1
        D = np.empty(n, np.float32); ys, zs = [lo[i] + np.arange(n[i]) * step for i in (1, 2)]
        B = 12; xs = lo[0] + np.arange(n[0]) * step; ax = (xs, ys, zs); bn = [int(np.ceil(k / B)) for k in n]; mid = [np.array([q[i * B:(i + 1) * B].mean() for i in range(m)]) for q, m in zip(ax, bn)]
        M = np.stack(np.meshgrid(*mid, indexing="ij"), -1).astype(np.float32); c = self.field(M); reach = step * B * 0.87 * 1.7 + 0.012; D[:] = np.repeat(np.repeat(np.repeat(c, B, 0), B, 1), B, 2)[:n[0], :n[1], :n[2]]          # empty and solid blocks keep one coarse value
        todo = np.argwhere(np.abs(c) < reach)
        for k in range(0, len(todo), 160):
            t = todo[k:k + 160]; sl = [tuple(slice(i * B, min((i + 1) * B, m)) for i, m in zip(q, n)) for q in t]; pts = [np.stack(np.meshgrid(*[u[w] for u, w in zip(ax, q)], indexing="ij"), -1).astype(np.float32) for q in sl]; P = np.concatenate([q.reshape(-1, 3) for q in pts])
            v = self.field(P); v = v + bump(P) if bump else v; o = 0
            for q, w in zip(pts, sl): m = q[..., 0].size; D[w] = v[o:o + m].reshape(q.shape[:3]); o += m
        D[0] = D[-1] = np.maximum(D[0], step); D[:, 0] = np.maximum(D[:, 0], step); D[:, -1] = np.maximum(D[:, -1], step); D[:, :, 0] = np.maximum(D[:, :, 0], step); D[:, :, -1] = np.maximum(D[:, :, -1], step)
        v, f, _, _ = marching_cubes(D, 0.0, spacing=(step,) * 3); g = np.stack(np.gradient(gaussian_filter(D, 0.6), step), -1)
        at = lambda A, q: np.stack([map_coordinates(A[..., c], q, order=1, mode="nearest") for c in range(A.shape[-1])], -1) if A.ndim == 4 else map_coordinates(A, q, order=1, mode="nearest")
        N = at(g, (v / step).T); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); P = (v + lo).astype(np.float32)
        C = np.tile(np.array([0.5, 0.5, 0.5]), (len(P), 1)); best = np.full(len(P), 1e9)
        for fn, c, k, w in self.parts:
            d = fn(P)
            if c is None: continue
            if k < 0: m = np.abs(d) < step * 1.2
            else: m = d < best - step * 0.1; best = np.where(m, d, best)
            C[m] = c
        occ = sum(np.clip(at(D, ((v + N * ao * s) / step).T) / (ao * s), 0, 1) for s in (0.4, 1.0, 2.0)) / 3
        if paint is not None: C = paint(P, N, C, occ)
        C = C * (0.28 + 0.72 * np.clip(occ, 0, 1) ** 1.3)[:, None]
        return P, N.astype(np.float32), np.clip(C, 0, 1), f

    def figure(self, lo, hi, step, neck, paint=None, ao=0.03, bump=None):
        """A standing or seated person: the head is meshed about twice as finely as the clothes."""
        calm = lambda P: bump(P) * np.clip((neck - P[..., 1]) * 20, 0, 1); a = self.mesh(lo, (hi[0], neck + 0.004, hi[2]), step, paint, ao, calm); b = self.mesh((-0.15, neck - 0.004, -0.2), (0.15, hi[1], 0.18), 0.0036, paint, 0.022); return tuple(np.concatenate(q) for q in zip(a[:3], b[:3])) + (np.concatenate([a[3], b[3] + len(a[0])]),)

def save(path_, parts):
    """parts: {name: (P, N, C, F)}; colours are linear, 16 bit."""
    blob, views, acc, meshes, nodes = b"", [], [], [], []
    def put(a, target, typ, comp, norm=False):
        nonlocal blob
        b = a.tobytes(); blob += b"\0" * (-len(blob) % 4); views.append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b), target=target)); blob += b
        e = dict(bufferView=len(views) - 1, componentType=comp, count=a.shape[0], type=typ)
        if norm: e["normalized"] = True
        if typ == "VEC3" and comp == 5126: e["min"], e["max"] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(e); return len(acc) - 1
    for name, (P, N, C, F) in parts.items():
        c4 = np.concatenate([C, np.ones((len(C), 1))], 1); at = dict(POSITION=put(P.astype("<f4"), 34962, "VEC3", 5126), NORMAL=put(N.astype("<f4"), 34962, "VEC3", 5126), COLOR_0=put((c4 * 65535).astype("<u2"), 34962, "VEC4", 5123, True))
        meshes.append(dict(name=name, primitives=[dict(attributes=at, indices=put(F.astype("<u4").reshape(-1), 34963, "SCALAR", 5125), material=0)])); nodes.append(dict(name=name, mesh=len(meshes) - 1))
    blob += b"\0" * (-len(blob) % 4)
    j = dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob))], materials=[dict(name="painted", pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=0.75))])
    js = json.dumps(j).encode(); js += b" " * (-len(js) % 4)
    open(path_, "wb").write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(blob)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(blob), 0x004E4942) + blob); print(path_, {k: len(v[3]) for k, v in parts.items()})

def relief(H, w, h, color, depth, keep=None):
    """Height map (rows top to bottom, 0..1) -> sculpted panel mesh facing +z."""
    ny, nx = H.shape; x = np.linspace(-w / 2, w / 2, nx); y = np.linspace(h / 2, -h / 2, ny); X, Y = np.meshgrid(x, y); Z = gaussian_filter(H, 0.7) * depth
    P = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32); gy, gx = np.gradient(Z, -h / (ny - 1), w / (nx - 1)); N = np.stack([-gx, -gy, np.ones_like(Z)], -1).reshape(-1, 3); N /= np.linalg.norm(N, axis=1, keepdims=True)
    I = np.arange(nx * ny).reshape(ny, nx); a, b, c, d = I[:-1, :-1], I[:-1, 1:], I[1:, :-1], I[1:, 1:]; F = np.concatenate([np.stack([a, c, b], -1).reshape(-1, 3), np.stack([b, c, d], -1).reshape(-1, 3)])
    if keep is not None: k = keep.reshape(-1); F = F[k[F].all(1)]
    ao = np.clip(1 - 2.6 * (gaussian_filter(H, 5) - H).clip(0) - 1.2 * (gaussian_filter(H, 14) - H).clip(0), 0.1, 1.15); C = color(H, X, Y) * ao[..., None]
    u, inv = np.unique(F, return_inverse=True); return P[u], N[u].astype(np.float32), np.clip(C.reshape(-1, 3)[u], 0, 1), inv.reshape(F.shape)
