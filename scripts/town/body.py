"""People: posed MakeHuman bodies (CC0). Morphs, rig, fitted eyes, brows and lashes. Metres, feet on y = 0, facing +z."""
import json, os, numpy as np

def obj(path):
    V, T, F, FT, G, g = [], [], [], [], [], ""
    for l in open(path):
        q = l.split()
        if not q: continue
        if q[0] == "v": V.append([float(x) for x in q[1:4]])
        elif q[0] == "vt": T.append([float(x) for x in q[1:3]])
        elif q[0] == "g": g = q[1] if len(q) > 1 else ""
        elif q[0] == "f":
            a = [x.split("/") for x in q[1:]]; v = [int(x[0]) - 1 for x in a]; t = [int(x[1]) - 1 if len(x) > 1 and x[1] else 0 for x in a]
            for i in range(1, len(v) - 1): F.append([v[0], v[i], v[i + 1]]); FT.append([t[0], t[i], t[i + 1]]); G.append(g)
    return np.array(V), np.array(T or [[0, 0]]), np.array(F), np.array(FT), np.array(G)

def turn(a, b):
    """rotation that carries direction a to direction b"""
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c + 1e-9)
def spin(ax, deg):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax); a = np.radians(deg); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K

class Body:
    def __init__(s, root, morphs):
        """root holds base.obj, x/makehuman/data and p (skins, brows, lashes); morphs: {target: weight}"""
        s.root, s.data = root, root + "/x/makehuman/data"; s.V, s.T, s.F, s.FT, s.G = obj(root + "/base.obj")
        for n, w in morphs.items():
            for l in open(f"{s.data}/targets/{n if '/' in n else 'macrodetails/' + n}.target"):
                q = l.split()
                if len(q) == 4 and q[0][0] != "#": s.V[int(q[0])] += w * np.array([float(x) for x in q[1:]])
        s.V /= 10; s.V[:, 1] -= s.V[:13380][:, 1].min(); k = json.load(open(s.data + "/rigs/default.mhskel")); s.bones, s.J = k["bones"], {n: s.V[i].mean(0) for n, i in k["joints"].items()}
        W = json.load(open(s.data + "/rigs/default_weights.mhw"))["weights"]; s.names = list(s.bones); s.W = np.zeros((len(s.V), len(s.names)))
        for n, l in W.items():
            for i, w in l: s.W[i, s.names.index(n)] = w
        t = s.W.sum(1, keepdims=True); s.W /= np.where(t > 0, t, 1); s.loose = t[:, 0] == 0; s.rest = s.V.copy(); s.R = {}
    def head(s, b): return s.J[s.bones[b]["head"]]
    def tail(s, b): return s.J[s.bones[b]["tail"]]
    def fit(s, path):
        """a fitted piece (eyes, brows, lashes, hair) as (V, T, F, FT) on the unposed body, plus the vertex it follows"""
        m, scale, rows, on = path, [1, 1, 1], [], False; o = None
        for l in open(m):
            q = l.split()
            if not q or q[0][0] == "#": continue
            if q[0] in ("x_scale", "y_scale", "z_scale"): a = "xyz".index(q[0][0]); scale[a] = abs(s.rest[int(q[1])][a] - s.rest[int(q[2])][a]) / float(q[3])
            elif q[0] == "obj_file": o = q[1]
            elif q[0] == "verts": on = True
            elif on and q[0].lstrip("-").isdigit(): rows.append([float(x) for x in q])
            elif on: break
        V = np.array([s.rest[int(r[0])] if len(r) == 1 else sum(s.rest[int(r[i])] * r[3 + i] for i in range(3)) + np.array(r[6:9]) * scale for r in rows]); own = np.array([int(r[0]) for r in rows]); _, T, F, FT, _ = obj(os.path.join(os.path.dirname(m), o)); return V, T, F, FT, own
    def pose(s, aims=(), spins=(), curl=0):
        """aims: {bone: world direction}; spins: {bone: (axis, degrees)} in world axes, applied after the parent has moved"""
        aims, spins = dict(aims), dict(spins); M = {}
        def go(b):
            if b in M: return M[b]
            p = s.bones[b]["parent"]; A = go(p) if p else (np.eye(3), np.zeros(3)); h = s.head(b); R = A[0]
            if b in aims: R = turn(R @ (s.tail(b) - h), np.array(aims[b], float)) @ R
            for ax, d in (spins.get(b) or []): R = spin(R @ (s.tail(b) - h) if ax == "self" else ax, d) @ R
            if curl and b.startswith("finger"): R = A[0] @ s.relax(b, curl) if b not in aims else R
            at = A[0] @ h + A[1]; M[b] = (R, at - R @ h); return M[b]
        for b in s.names: go(b)
        s.M = M; RR, TT = np.array([M[b][0] for b in s.names]), np.array([M[b][1] for b in s.names]); s.move = lambda V, W: np.einsum("vb,bij,vj->vi", W, RR, V) + W @ TT; s.V = s.move(s.rest, s.W); return s
    def relax(s, b, curl):
        """an easy hand: fingers together and a little bent"""
        q = b[-1]; f, k = int(b[6]), int(b[8]); w = s.head("wrist." + q); d = lambda n: (lambda v: v / np.linalg.norm(v))(s.tail(f"finger{n}.{q}") - s.head(f"finger{n}.{q}")); n = np.cross(s.head("finger2-1." + q) - w, s.head("finger5-1." + q) - w); n /= np.linalg.norm(n); n *= np.sign(n @ (d("3-3") - d("3-1"))); o = d(f"{f}-{k}"); R = np.eye(3)
        if f == 1: return spin(np.cross(o, n), curl * 0.35)
        if k == 1: a, c = o - n * (o @ n), d("3-1"); c = c - n * (c @ n); a /= np.linalg.norm(a); c /= np.linalg.norm(c); R = spin(n, np.degrees(np.arcsin(np.clip(np.cross(a, c) @ n, -1, 1))) * 0.85)
        return spin(np.cross(R @ o, n), curl * (0.7 + 0.12 * (f - 2))) @ R
    def at(s, j, end="head"): b = s.bones[j]; R, t = s.M[j]; return R @ s.J[b[end]] + t
    def part(s, names):
        """how much each vertex belongs to these bones"""
        return s.W[:, [i for i, n in enumerate(s.names) if any(n.startswith(q) for q in names)]].sum(1)

def normals(V, F):
    N = np.zeros_like(V); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(N, F[:, i], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
