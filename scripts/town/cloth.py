"""Cloth: tubes and sheets of fabric dropped on a posed body (position based dynamics), so the folds are real."""
import numpy as np
from scipy.spatial import cKDTree, ConvexHull

def smooth_noise(n, m, cells, seed):
    r = np.random.default_rng(seed); g = r.random((cells[0] + 1, cells[1])); y, x = np.mgrid[0:n, 0:m]; fy, fx = y / n * cells[0], x / m * cells[1]; i, j = fy.astype(int), fx.astype(int) % cells[1]; u, v = fy - i, fx - np.floor(fx); u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); k = (j + 1) % cells[1]
    return (g[i, j] * (1 - v) + g[i, k] * v) * (1 - u) + (g[i + 1, j] * (1 - v) + g[i + 1, k] * v) * u

class Solid:
    """what the cloth rests on: points with outward normals"""
    def __init__(s, P, N): s.P, s.N, s.tree = P, N, cKDTree(P)
    def plus(s, P, N): return Solid(np.concatenate([s.P, P]), np.concatenate([s.N, N]))
    def push(s, X, gap):
        d, i = s.tree.query(X, distance_upper_bound=0.07); ok = i < len(s.P); i = np.where(ok, i, 0); h = ((X - s.P[i]) * s.N[i]).sum(1); hit = ok & (h < gap); X[hit] += ((gap - h[hit])[:, None] * s.N[i][hit]); X[:, 1] = np.maximum(X[:, 1], 0.012); return hit

def rings(path, rows, n, points, ease, share=None):
    """rings of n points round `points`, along a line: each ring is the convex outline of the body there, plus some ease"""
    path = np.array(path, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]); t = np.asarray(rows) if hasattr(rows, "__len__") else np.linspace(0, 1, rows); at = lambda q: np.stack([np.interp(np.clip(q, 0, 1) * L[-1], L, path[:, k]) for k in range(3)], -1)
    C = at(t); w = 0.06; D = at(t + w) - at(t - w); D /= np.linalg.norm(D, axis=1, keepdims=True); a = 2 * np.pi * (np.arange(n) / n - 0.5); X = np.zeros((len(t), n, 3)); last = None; Rs = np.full((len(t), n), np.nan)
    E1s, E2s = [], []
    for r, (c, d) in enumerate(zip(C, D)):
        e1 = np.array([1.0, 0, 0]); e1 = e1 - d * (e1 @ d); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); E1s.append(e1); E2s.append(e2); q = points - c; near = np.abs(q @ d) < 0.016; q = q[near]
        if len(q) < 6: continue
        p = np.stack([q @ e1, q @ e2], 1); p = p[np.hypot(*p.T) < 0.42]
        try: h = p[ConvexHull(p).vertices]
        except Exception: continue
        s = np.stack([np.sin(a), np.cos(a)], 1); g = np.roll(h, -1, 0) - h; nx = np.stack([g[:, 1], -g[:, 0]], 1); nx /= np.linalg.norm(nx, axis=1, keepdims=True) + 1e-12; k = (nx * h).sum(1); k = np.maximum(k, 1e-3); Rs[r] = 1 / np.max((s @ nx.T) / k, axis=1)
    for j in range(n): v = np.isfinite(Rs[:, j]); Rs[:, j] = np.interp(t, t[v], Rs[v, j])
    e = np.array([ease(q) for q in t])[:, None] if callable(ease) else ease
    return C[:, None] + ((Rs + e) * np.sin(a))[..., None] * np.array(E1s)[:, None] + ((Rs + e) * np.cos(a))[..., None] * np.array(E2s)[:, None], t

def drape(X, t, solid, full=1.0, long=1.0, hold=(), closed=True, steps=150, iters=14, gap=0.006, bend=0.25, seed=1, rough=0.004, pleats=None, g=9.8):
    """X: rows x n x 3. full / long: extra cloth round / along (numbers or functions of t). hold: rows that stay put."""
    m, n = X.shape[:2]; f = lambda q: np.array([q(x) for x in t]) if callable(q) else np.full(m, float(q)); fu, lo = f(full), f(long); roll = lambda A, k: np.roll(A, -k, 1)
    U = np.linalg.norm(roll(X, 1) - X, axis=2) * fu[:, None]; Lv = np.linalg.norm(X[1:] - X[:-1], axis=2) * ((lo[1:] + lo[:-1]) / 2)[:, None]; Lv = np.maximum(Lv, 0.0015)
    if not closed: U = U[:, :-1]
    c = X.mean(1, keepdims=True); out = X - c; out /= np.linalg.norm(out, axis=2, keepdims=True) + 1e-9; free = np.ones(m, bool); free[[h % m for h in hold]] = False; ramp = np.minimum(1, np.minimum(np.arange(m), 6) / 6)[:, None, None]
    X = X + out * ((smooth_noise(m, n, (max(3, m // 5), max(6, n // 7)), seed) - 0.35)[..., None] * rough * 3) * free[:, None, None]
    if pleats: k, amp = pleats; a = np.arange(n) / n * 2 * np.pi; X = X + out * ((np.cos(a * k + 1.5 * np.sin(a * 3)) + 1)[None, :] * np.array([amp(q) for q in t])[:, None])[..., None]
    P0 = X[~free].copy(); V = np.zeros_like(X); dt = 1 / 90; w = free.astype(float)[:, None, None]
    def link(a, b, L, k, ia, ib, wa, wb):
        d = b - a; q = np.linalg.norm(d, axis=-1, keepdims=True) + 1e-9; s = wa + wb; c = np.where(s > 0, (q - L[..., None]) / np.maximum(s, 1e-9), 0) * d / q * k; return c * wa, -c * wb
    held = np.where(~free)[0]; run = np.concatenate([np.zeros((1, n)), np.cumsum(Lv, 0)]); reach = [(h, np.abs(run - run[h])) for h in held]   # no thread is longer than itself
    W = np.broadcast_to(w, X.shape[:2] + (1,)); even = np.arange(n if closed else n - 1); B2 = np.linalg.norm(roll(X, 2) - X, axis=2); D1 = np.sqrt(U[:-1] ** 2 + Lv[:, :U.shape[1]] ** 2)
    for st in range(steps):
        V[..., 1] -= g * dt * w[..., 0]; V *= 0.985; Y = X + V * dt * w; Y[~free] = P0
        for it in range(iters):
            for par in (0, 1):
                r = np.arange(par, m - 1, 2); a, b = link(Y[r], Y[r + 1], Lv[r], 1.0, 0, 0, W[r], W[r + 1]); Y[r] += a; Y[r + 1] += b
            for par in (0, 1):
                j = even[par::2]; j2 = (j + 1) % n; a, b = link(Y[:, j], Y[:, j2], U[:, j], 0.95, 0, 0, W[:, j], W[:, j2]); Y[:, j] += a; Y[:, j2] += b
            if it % 3 == 0:
                for s in (1, -1):                                                                     # shear, both diagonals
                    j = even if s > 0 else even + 1; j2 = j + s; a, b = link(Y[:-1, j % n], Y[1:, j2 % n], D1, 0.12, 0, 0, W[:-1, j % n], W[1:, j2 % n]); np.add.at(Y, (slice(0, m - 1), j % n), a * 0.5); np.add.at(Y, (slice(1, m), j2 % n), b * 0.5)
                if m > 3:                                                                                      # stiffness: every other point keeps its distance
                    d = Y[2:] + Y[:-2] - 2 * Y[1:-1]; Y[1:-1] += d * bend * 0.12 * w[1:-1]
                d = roll(Y, 1) + roll(Y, -1) - 2 * Y
                if not closed: d[:, [0, -1]] = 0
                Y += d * bend * 0.12 * w
            if it % 4 == 3:
                for h, q in reach: d = Y - Y[h][None]; k = np.linalg.norm(d, axis=2); Y = np.where((k > q * 1.01)[..., None], Y[h][None] + d * (q * 1.01 / (k + 1e-9))[..., None], Y)
            if it % 5 == 4 or it == iters - 1:
                F = Y.reshape(-1, 3); hit = solid.push(F, gap).reshape(m, n); Y = F.reshape(m, n, 3); Y[~free] = P0
        V = (Y - X) / dt; V[hit] *= 0.35; sp = np.linalg.norm(V, axis=2, keepdims=True); V *= np.minimum(1, 1.6 / (sp + 1e-9)); X = Y
    for _ in range(2): d = (roll(X, 1) + roll(X, -1) - 2 * X) * 0.12; d[1:-1] += (X[2:] + X[:-2] - 2 * X[1:-1]) * 0.12; d *= w; d = d if closed else np.where(np.isin(np.arange(n), [0, n - 1])[None, :, None], 0, d); X = X + d
    return X

def wound(X, t, solid, folds, amp=0.007, gap=0.008, seed=1):
    """long cloth wound or bunched into ridges that run round the body, wandering a little"""
    m, n = X.shape[:2]; c = X.mean(1, keepdims=True); o = X - c; o /= np.linalg.norm(o, axis=2, keepdims=True) + 1e-9; F = X.reshape(-1, 3).copy(); solid.push(F, gap); X = F.reshape(m, n, 3); X = X + ((np.roll(X, 1, 1) + np.roll(X, -1, 1)) / 2 - X) * 0.5
    ph = np.asarray(t)[:, None] * folds + 1.9 * (smooth_noise(m, n, (2, 5), seed) - 0.5) + 0.8 * (smooth_noise(m, n, (4, 11), seed + 1) - 0.5); r = np.abs(np.sin(ph * np.pi)) ** 0.7; edge = np.minimum(1, np.minimum(np.arange(m), np.arange(m)[::-1]) / 2.0)[:, None]; return X + o * ((r * (0.55 + 0.9 * smooth_noise(m, n, (3, 7), seed + 2)) * amp * edge - 0.006 * (1 - edge)))[..., None]

def weave(X, closed=True, hem=(0, 0)):
    """grid -> (V, UV, F), with the seam doubled so the pattern does not wrap; hem: how far the first and last edge turn in"""
    m, n = X.shape[:2]; N = grid_normals(X, closed)
    if hem[1]: X = np.concatenate([X, X[-1:] - N[-1:] * hem[1], X[-4:-3] - N[-4:-3] * hem[1]]); 
    if hem[0]: X = np.concatenate([X[3:4] - N[3:4] * hem[0], X[:1] - N[:1] * hem[0], X])
    tv = np.linspace(0, 1, m); tv = np.concatenate([[tv[3], 0] if hem[0] else [], tv, [1, tv[-4]] if hem[1] else []]); k = n + 1 if closed else n; Y = np.concatenate([X, X[:, :1]], 1) if closed else X; M = len(Y); u, v = np.meshgrid(np.linspace(0, 1, k), tv); i = np.arange((M - 1) * k).reshape(M - 1, k)[:, :-1].ravel()
    return Y.reshape(-1, 3), np.stack([u.ravel(), v.ravel()], 1), np.concatenate([np.stack([i, i + k, i + 1], 1), np.stack([i + 1, i + k, i + k + 1], 1)])
def grid_normals(X, closed=True):
    du = np.roll(X, -1, 1) - np.roll(X, 1, 1)
    if not closed: du[:, 0] = X[:, 1] - X[:, 0]; du[:, -1] = X[:, -1] - X[:, -2]
    N = np.cross(np.gradient(X, axis=0), du); return N / (np.linalg.norm(N, axis=2, keepdims=True) + 1e-12)
