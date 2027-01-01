"""Turns the map of Bhaktapur (OpenStreetMap, ODbL) into app/components/town/plan.ts: every house as an oriented box.
Streets, squares and monuments are where they really are. They cut the town into blocks, and the houses are set into these the
way the Newar towns grew: rows without a gap along every street, wall to wall, each house with its face to the street; behind
them a second row round small courtyards. Where the map knows a house at the street, its width and its party walls are used;
where it knows none, the row goes on with houses of the usual width. Blocks too wide for two rows get small lanes (galli),
laid where the map has the fewest houses in the way: the main streets are the map's, these small lanes are not.

  python plan.py <folder>      the folder keeps the download (osm.json) and gets a picture to check by eye (plan.png)

Needs Pillow, NumPy and Shapely. The map is turned by 18.8 degrees so that Nyatapola stands square to the axes; x is right, z towards
the viewer, in metres."""
import base64, json, math, os, random, struct, sys, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from shapely import contains_xy, prepare
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../app/components/town/plan.ts"); DIR = sys.argv[1]
SRC = os.path.join(DIR, "osm.json")
if not os.path.exists(SRC):
    q = "[out:json][timeout:60];(way[building](27.6660,85.4205,27.6775,85.4385);relation[building](27.6660,85.4205,27.6775,85.4385);way[highway](27.6660,85.4205,27.6775,85.4385););out geom;"
    ask = urllib.request.Request("https://overpass-api.de/api/interpreter?" + urllib.parse.urlencode({"data": q}), headers={"User-Agent": "town-map-script"})  # it turns away clients without a name
    with urllib.request.urlopen(ask, timeout=70) as got: open(SRC, "wb").write(got.read())
LON, LAT, TURN = 85.4293725, 27.6714097, math.radians(18.8)  # the middle of Nyatapola
KX, C, S = 111320 * math.cos(math.radians(LAT)), math.cos(TURN), math.sin(TURN)
def world(p):
    e, n = (p["lon"] - LON) * KX, (p["lat"] - LAT) * 110800
    return -7 + e * C - n * S, -15.9 - (e * S + n * C)
DRAFT = "--draft" in sys.argv  # only the middle of the town, to try something out; nothing is written
REACH = 140 if DRAFT else 284  # the hills begin here, measured from the middle of the town
def off(x, z): return math.hypot(x + 78, z + 40)
def out(x, z): return math.hypot((x + 78) * .55, (z + 30) * .72)  # 80 = as far as houses are built with windows and doors, see places.ts
def corners(x, z, w, d, ry, m=0): c, n = math.cos(ry), math.sin(ry); return [(x + c * a + n * b, z - n * a + c * b) for a, b in ((-w / 2 - m, m), (w / 2 + m, m), (w / 2 + m, -d - m), (-w / 2 - m, -d - m))]

# ---- the map
polys, roads = [], []
for e in json.load(open(SRC, encoding="utf-8"))["elements"]:
    t = e.get("tags", {}); ways = [(e.get("geometry"), [])] if e["type"] == "way" else [(m["geometry"], [n["geometry"] for n in e["members"] if n.get("geometry") and n["role"] == "inner"]) for m in e.get("members", []) if m.get("geometry") and m["role"] == "outer"]
    for g, holes in ways:
        if not g: continue
        p = [world(q) for q in g]
        if "building" in t and len(p) > 3:
            q = Polygon(p, [[world(v) for v in h] for h in holes if len(h) > 3]).buffer(0)
            if q.area > 3 and off(*q.centroid.coords[0]) < REACH + 12: polys.append(max(q.geoms, key=lambda a: a.area) if q.geom_type != "Polygon" else q)
        elif "highway" in t and any(off(*q) < REACH + 40 for q in p): roads.append((LineString(p), t["highway"]))

# ---- what is open: streets and squares
WALK = [(-172, -47), (-140, -50), (-128, -57), (-127, -57), (-119.5, -17), (-106, -18), (-105, -6.6), (-92, -5.7), (-78, -5.0), (-64, -4.9), (-50, -3.6), (-28, -1), (-12, 9), (-7, 12), (0, 12)]
walk = LineString(WALK); LANE = LineString(WALK[4:12])  # 4.5 m between the walls of the lane, wider than the map: the owner wants it so
TAUMADHI = Polygon([(-30.6, -23.4), (-28.5, -30), (7.3, -30), (7.3, -17.2), (9.0, -13), (9.4, -9), (15.2, -10.6), (24.6, -13.4), (29.5, -15.4), (33, -13.6), (26.6, -8.4), (20.4, 1.2), (25.0, 6), (24.8, 22.8), (20.4, 27.2), (12.8, 31.5), (6.2, 36.8), (-21.2, 42.2), (-26, 45), (-32, 45), (-33.8, 36), (-34.4, 13), (-34.4, 0), (-30.6, -2)])
DURBAR = Polygon([(-232, -56), (-232, -34), (-226, -19.5), (-205, -27), (-190, -31), (-181.5, -33), (-179, -26.6), (-166, -25.6), (-161.4, -30.6), (-126, -38.2), (-122, -18.4), (-122, -14.4), (-104, -14.4), (-103.2, -26), (-99.2, -29), (-98.8, -54.2), (-101.3, -54.2), (-101.1, -58.5), (-53.9, -59.6), (-54.4, -81.7), (-52, -84), (-52.6, -88.4), (-52.9, -94), (-62.2, -96.6), (-63, -104.6), (-61.5, -108), (-61.5, -122), (-61.5, -136), (-66.6, -136), (-67, -115), (-74.6, -117), (-79, -119.6), (-99.8, -113), (-99.4, -118.5), (-102, -123.4), (-105.9, -117), (-101.5, -97), (-100.6, -91), (-104, -78), (-170, -62), (-196, -52)])
COURT2 = unary_union([Polygon([(-4.6, 47.5), (10.4, 45.4), (15.4, 64.5), (0, 67)]), LineString([(7.4, 34), (9, 48)]).buffer(1.3)])  # Til Mahadev Narayan and the passage to it
PALACE = Polygon([(-232, -56), (-196, -52), (-170, -62), (-104, -76), (-106, -92), (-108, -124), (-122, -140), (-190, -131), (-250, -124)])  # its halls and gardens stay as the map has them
# round Fasidega nothing is made up (the owner's wish): gardens behind walls with the few houses the map has, and on the east what yalachhen.ts and tadhi.ts build after Street View
GROUNDS = Polygon([(-99.8, -113), (-99.4, -118.5), (-102, -123.4), (-105.6, -137), (-108.5, -143), (-118, -170), (-70, -174), (-61.5, -153), (-61, -142), (-66.6, -136), (-67, -115), (-74.6, -117), (-79, -119.6)])
BYHAND = unary_union([Polygon([(-53, -87), (-43.1, -86.4), (-42.2, -94), (-36.5, -98), (-36.5, -104), (-42.6, -107), (-41.3, -121.2), (-43.7, -125), (-42.2, -138.7), (-60.4, -136.2), (-62, -122), (-61.3, -108), (-63, -104.6), (-62.2, -96.6), (-52.9, -94)]),
    Polygon([(-43.1, -86), (-13.6, -81), (-12.9, -89), (-20.4, -92), (-20.6, -115.5), (-30.5, -115.5), (-30.3, -99), (-36.5, -98), (-42.2, -94)]),  # the low row after the coffee house and the school behind it (tadhi.ts)
    Polygon([(-48.7, -84.5), (-43.6, -84.5), (-22.3, -80.8), (-22.6, -60.9), (-44.4, -61.1), (-44.2, -72.3), (-48.4, -72.3)]),  # Tadhi Chhen and the platform with the domed shrine
    Polygon([(-260.7, -60.9), (-244.6, -67.3), (-236.0, -69.4), (-238.9, -81.5), (-208.8, -88.7), (-204.4, -70.2), (-198.5, -71.6), (-194.7, -55.6), (-230.7, -47.0), (-227.2, -32.3), (-261.7, -24.1), (-265.4, -39.3), (-256.1, -41.6)])])  # the west entrance (khauma.ts)
WIDE = {"secondary": 2.5, "tertiary": 2.5, "primary": 3.6, "trunk": 5, "residential": 2, "living_street": 1.9, "unclassified": 2}
streets = unary_union([r.buffer(WIDE.get(k, 1.5)) for r, k in roads if not (LANE.buffer(3).contains(r))] + [LANE.buffer(2.25, join_style=2)])
near_lane = LANE.buffer(6, cap_style=2).difference(DURBAR.buffer(4)).difference(TAUMADHI.buffer(4)); streets = streets.difference(near_lane.difference(LANE.buffer(2.25, join_style=2)).difference(unary_union([r.buffer(2) for r, k in roads if r.intersection(near_lane).length < 9])))
BEND = Polygon([(-110.4, -14.6), (-104, -14.6), (-104, -7.6), (-107.6, -8.4)])  # the corner by the tea house is cut off: the camera of the quick tour takes it
squares = unary_union([TAUMADHI, DURBAR, COURT2, BEND]); land = unary_union([streets, squares]).buffer(.7).buffer(-.7)

# ---- what is modelled one by one stands in the way (see places.ts); large mapped buildings keep their outline
TAHA = (-53.9, -59.6, math.pi + .0232)  # the inner corner of Taha Falcha and the way its south wing faces
def at(x, z): c, n = math.cos(TAHA[2]), math.sin(TAHA[2]); return TAHA[0] + x * c + z * n, TAHA[1] - x * n + z * c
FIXED = [corners(-115.5, -14.3, 6.6, 6, math.pi - .02), corners(12.2, -9.7, 5.9, 6, .248), corners(-34.4, 6.4, 12.4, 6, math.pi / 2), corners(*at(23.6, 0), 47.2, 4.4, TAHA[2]), corners(*at(0, 8.85), 26.5, 5.4, TAHA[2] + math.pi / 2), corners(-143.65, -33.15, 36, 3.5, -2.945), corners(-73, -109.8, 4.4, 4.4, .27), corners(*at(-5.6, 22.9), 2.7, 2.8, TAHA[2] + math.pi / 2)]
OWN = [(-7, -16), (13, 14), (-112, -60.5), (-95.3, -67.2), (-90.5, -79), (-86, -106), (-110.7, -34.8), (-150, -61), (-112, -47), (-202, -40), (-174, -32.5), (-222, -43), (-215.5, -45), (-218.5, -28), (6, 56), (-23.9, 32.1), (-75, -57.8), (-157.6, -28.7), (-150.4, -30.1), (-143.2, -31.5), (-136.1, -32.9), (-128.9, -34.4), (11.5, -12.6), (-104.2, -107), (-103.6, -88.4), (-97.3, -132.2), (-100.5, -146), (-70.3, -134), (-73.7, -127)]
polys = [q for q in polys if not any(q.contains(Point(o)) for o in OWN) and not BYHAND.contains(q.representative_point())]
def local(x, z, ox, oz, ry): x -= ox; z -= oz; return x * math.cos(ry) - z * math.sin(ry), x * math.sin(ry) + z * math.cos(ry)
def free(x, z):
    """the courtyard and the palace behind the Golden Gate"""
    a, b = local(x, z, -129, -67, 0.234); return (-11 < a < 33 and -29 < b < 6) or (-48 < a < 0 and -10 < b < 6)
def built(q): c = q.centroid; return q.area > 330 or PALACE.contains(c) or GROUNDS.contains(c)
big = [q for q in polys if built(q)]; small = [q for q in polys if not built(q)]; tree = STRtree(small)
fixed = unary_union([Polygon(q) for q in FIXED]); rigid = unary_union([fixed] + [q.difference(land) for q in big]).buffer(0)

halls = unary_union([Polygon(q) for q in FIXED[3:6]]); ends = unary_union([halls.buffer(3), Polygon(FIXED[0]), Polygon(FIXED[2])])  # no lane opens beside these
rnd = random.Random(29); houses = []; gardens = []; yards = []; galli = []
def pieces(g): return [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon"]
def density(p): return sum(small[i].intersection(p).area for i in tree.query(p)) / p.area

def grain(p):
    """the direction most of the map's walls have in this block"""
    acc = {}
    for i in tree.query(p):
        c = list(small[i].exterior.coords)
        for a, b in zip(c, c[1:]): k = round(math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 90 / 5) % 18; acc[k] = acc.get(k, 0) + math.dist(a, b)
    if not acc: c = list(p.minimum_rotated_rectangle.exterior.coords); return math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]) % (math.pi / 2)
    return math.radians(5 * max(acc, key=lambda k: acc[k] + .5 * (acc.get((k + 1) % 18, 0) + acc.get((k - 1) % 18, 0))))

def split(p, depth=0):
    """cuts a block that is too wide for rows and courtyards by small lanes, where the fewest houses of the map are in the way"""
    t = -grain(p); q = [(x * math.cos(t) - z * math.sin(t), x * math.sin(t) + z * math.cos(t)) for x, z in p.exterior.coords]; x0, x1, z0, z1 = min(x for x, _ in q), max(x for x, _ in q), min(z for _, z in q), max(z for _, z in q)
    r = [(x * math.cos(t) + z * math.sin(t), -x * math.sin(t) + z * math.cos(t)) for x, z in ((x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0))]; a, b = x1 - x0, z1 - z0
    if a < b: r = r[1:5]; a, b = b, a
    if depth > 7 or a < 54 or p.area < 1900: return [p]
    dense, best = density(p) > .16 or out(*p.centroid.coords[0]) < 72, None; u, v = ((r[1][0] - r[0][0]) / a, (r[1][1] - r[0][1]) / a), ((r[2][0] - r[1][0]) / b, (r[2][1] - r[1][1]) / b)
    for t in [.5 + .02 * k for k in range(-9, 10) if min(.5 + .02 * k, .5 - .02 * k) * a > 25]:
        for lean in (-3, 0, 3):
            for bow in (-1.6, 1.6):
                at = lambda s, h: (r[0][0] + u[0] * (a * t + s) + v[0] * h, r[0][1] + u[1] * (a * t + s) + v[1] * h); line = LineString([at(-lean, -9), at(bow, b * .5), at(lean, b + 9)]); way = line.buffer(1.15 if dense else .05, join_style=2)
                cost = sum(small[i].intersection(way).area for i in tree.query(way)) + 40 * abs(t - .5) + 60 * bool(way.intersection(p).intersects(rigid)) + 90 * bool(ends.intersects(way.buffer(5))) + (0 if line.intersection(p).geom_type == "LineString" else 25)
                if best is None or cost < best[0]: best = (cost, way)
    if dense: galli.append(best[1].intersection(p))
    return [q for s in pieces(p.difference(best[1])) if s.area > 12 for q in split(s, depth + 1)]

def tidy(p, short=3.0):
    """the outline of a block with straight sides, none too short for a house, and sharp corners cut off"""
    q = p.buffer(-1.2, join_style=2).buffer(1.2, join_style=2).intersection(p); q = max(pieces(q) or [p], key=lambda a: a.area).simplify(.45); pts = list(orient(Polygon(q.exterior), 1).exterior.coords)[:-1]
    for _ in range(60):
        n = len(pts); k = min(range(n), key=lambda i: math.dist(pts[i], pts[(i + 1) % n]))
        if n < 5 or math.dist(pts[k], pts[(k + 1) % n]) >= short: break
        a, b = pts[k], pts[(k + 1) % n]; tries = []
        for m in (a, b, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)):
            new = pts[:k] + [m] + pts[k + 1:] if k + 1 < n else [m] + pts[1:-1]
            if k + 1 < n: new = pts[:k] + [m] + pts[k + 2:]
            g = Polygon(new)
            if g.is_valid and g.area > 5: tries.append((g.difference(p).area * 3 + p.difference(g).area, new))
        if not tries: break
        pts = min(tries)[1]
    done = []; n = len(pts)
    for i in range(n):
        a, b, c = pts[i - 1], pts[i], pts[(i + 1) % n]; la, lc = math.dist(a, b), math.dist(c, b); ang = inner(a, b, c)
        if ang < 72 and min(la, lc) > 7: t = min(3.6 / (2 * math.sin(math.radians(ang) / 2)), la * .4, lc * .4); done += [(b[0] + (a[0] - b[0]) * t / la, b[1] + (a[1] - b[1]) * t / la), (b[0] + (c[0] - b[0]) * t / lc, b[1] + (c[1] - b[1]) * t / lc)]
        else: done.append(b)
    return done
def inner(a, b, c):
    """angle inside the block at b, in degrees; the outline runs so that the block is on the left"""
    return math.degrees((math.atan2(a[1] - b[1], a[0] - b[0]) - math.atan2(c[1] - b[1], c[0] - b[0])) % (2 * math.pi))

def widths(a, u, L, n):
    """the party walls along a street front: the map's houses where it has some, the usual width between them"""
    strip = Polygon([a, (a[0] + u[0] * L, a[1] + u[1] * L), (a[0] + u[0] * L + n[0] * 7, a[1] + u[1] * L + n[1] * 7), (a[0] + n[0] * 7, a[1] + n[1] * 7)]); got = []
    for i in tree.query(strip):
        q = small[i]; c = q.centroid; side = (c.x - a[0]) * n[0] + (c.y - a[1]) * n[1]
        if not 0 < side < 8 or q.area > 150: continue
        s = [(x - a[0]) * u[0] + (z - a[1]) * u[1] for x, z in q.exterior.coords]; s0, s1 = max(0, min(s)), min(L, max(s))
        if 3.6 <= s1 - s0 <= 13: got.append((side, s0, s1))
    use = []
    for _, s0, s1 in sorted(got):
        if all(s1 <= b0 + .6 or s0 >= b1 - .6 for b0, b1 in use): use.append((s0, s1))
    cuts = [0.0]
    for s0, s1 in sorted(use): cuts += [s0, s1]
    cuts.append(L); marks = [0.0]
    for c in sorted(cuts)[1:]:
        g = c - marks[-1]
        if g < 3.4: # too narrow for a house: the wall moves
            if len(marks) > 1 and c == L: marks[-1] = L
            elif c == L: marks.append(L)
            continue
        k = max(1, round(g / rnd.uniform(4.9, 6.1))) if g > 7.6 else 1; b0 = marks[-1]; marks += [b0 + g * (j + (rnd.uniform(-.09, .09) if j < k else 0)) / k for j in range(1, k + 1)]
    if marks[-1] < L: marks[-1] = L
    done = []
    for b0, b1 in zip(marks, marks[1:]): k = 2 if b1 - b0 > 8.4 else 1; done += [(b0 + (b1 - b0) * j / k, b0 + (b1 - b0) * (j + 1) / k) for j in range(k)]
    return done

class Row:
    """the houses of one block"""
    def __init__(self, block): self.block, self.put = block.intersection(room), []
    def deep(self, x, z, n, most):
        """how much ground there is behind a point of the front"""
        d = np.arange(.3, most + .3, .3); ok = contains_xy(self.free, x + n[0] * d, z + n[1] * d); return most if ok.all() else .3 * (int(np.argmin(ok)) + 1)
    def edge(self, a, b, tag, skip, street, most):
        """a row from a to b; the ground is on the left, the street on the right"""
        L = math.dist(a, b); u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = (-u[1], u[0]); step = .25; k = int(L / step)
        self.free = self.block.difference(unary_union([q[1] for q in self.put if q[2] not in skip])).buffer(0) if self.put else self.block; prepare(self.free)
        t = (np.arange(k) + .5) * step; at = lambda deep: (a[0] + u[0] * t + n[0] * deep, a[1] + u[1] * t + n[1] * deep); ok = contains_xy(self.free, *at(.8)) & contains_xy(self.free, *at(2.4))
        if street: ok &= contains_xy(open_, *at(-.8))
        i = 0
        while i < k:
            if not ok[i]: i += 1; continue
            j = i
            while j < k and ok[j]: j += 1
            s0, s1 = i * step if i else 0, j * step if j < k else L; i = j
            if s1 - s0 < 2.2: continue
            A = (a[0] + u[0] * s0, a[1] + u[1] * s0); back = rnd.uniform(0, .2)
            for w0, w1 in widths(A, u, s1 - s0, n):
                w = w1 - w0; m = (w0 + w1) / 2; x, z = A[0] + u[0] * m, A[1] + u[1] * m
                far = min(self.deep(x + u[0] * q * w, z + u[1] * q * w, n, 15) for q in (-.42, 0, .42)); want = rnd.uniform(5.6, 7.4) if street else rnd.uniform(4.6, 5.8)
                d = far if far < 9 else min(want, far / 2 if far < 13 else want); d = min(d, most)
                if d < 2: continue
                back = max(0, min(.24, back + rnd.uniform(-.14, .14))) if street and d > 4 else 0; x, z = x + n[0] * back, z + n[1] * back; d -= back
                ry = math.atan2(-n[0], -n[1]); self.put.append(((x, z, w, d, ry), Polygon(corners(x, z, w - .02, d, ry)), tag, street))

    def close(self, p):
        """walks along the street once more and closes what is still open between the houses, above all where it bends"""
        ring = orient(p, 1).exterior; L = ring.length; k = int(L / .4); pts = [ring.interpolate(i * L / k) for i in range(k)]; bare = []
        for i in range(k):
            a, b = pts[i - 1], pts[(i + 1) % k]; l = a.distance(b) or 1; u = ((b.x - a.x) / l, (b.y - a.y) / l); q = pts[i]; inside, outside = Point(q.x - u[1] * 1.3, q.y + u[0] * 1.3), Point(q.x + u[1] * .8, q.y - u[0] * .8)
            bare.append(contains_xy(open_, outside.x, outside.y) and rigid.distance(inside) > 1.7 and not any(h[1].distance(inside) < .15 for h in self.put))
        if all(bare): return
        i = bare.index(False); order = [(i + j) % k for j in range(k)]; run = []
        for j in order + [order[0]]:
            if bare[j] and len(run) * L / k < 7: run.append(j); continue
            if len(run) * L / k > .9:
                a, b = pts[run[0] - 1], pts[(run[-1] + 1) % k]; w = a.distance(b); u = ((b.x - a.x) / (w or 1), (b.y - a.y) / (w or 1)); n = (-u[1], u[0])
                back = max(0, max((pts[q].x - a.x) * n[0] + (pts[q].y - a.y) * n[1] for q in run)); x, z = (a.x + b.x) / 2 + n[0] * back, (a.y + b.y) / 2 + n[1] * back; self.free = self.block; d = min(5.5, max(2.4, self.deep(x, z, n, 6)))
                w += .5; ry = math.atan2(-n[0], -n[1]); q = Polygon(corners(x, z, w, d, ry))
                if w > 1.6 and q.intersection(open_).area < .9: self.put.append(((x, z, w, d, ry), q, -1, True))
            run = [j] if bare[j] else []

def rank(a, b):
    m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return math.dist(a, b) + (60 if m.distance(walk) < 9 else 0) + (40 if m.distance(squares) < 1 else 0) + (20 if m.distance(main) < 4 else 0)
main = unary_union([r for r, k in roads if k in ("secondary", "tertiary", "primary", "trunk")])

town = Point(-78, -40).buffer(REACH, 64).difference(land).difference(GROUNDS).difference(BYHAND); parts = []
for p in pieces(town):
    if p.area > 14: parts += split(p) if not PALACE.contains(p.centroid) or p.area > 12000 else [p]
open_ = unary_union([land] + galli).buffer(.02); room = town.difference(unary_union(galli)).difference(rigid.buffer(.08)); prepare(open_)
loose = []
for p in parts:
    if p.area < 14: continue
    if PALACE.contains(p.representative_point()): continue
    if density(p) < .16 and out(*p.centroid.coords[0]) > 72: loose.append(p); continue
    row, pts = Row(p), tidy(p); n = len(pts); ed = [(pts[i], pts[(i + 1) % n], i) for i in range(n)]; ang = [inner(pts[i - 1], pts[i], pts[(i + 1) % n]) for i in range(n)]
    for a, b, i in sorted(ed, key=lambda e: -rank(e[0], e[1])): # where the street only bends, the rows run into each other; at a real corner the more important street has the corner house
        row.edge(a, b, i, {q for q, v in (((i - 1) % n, i), ((i + 1) % n, (i + 1) % n)) if 104 < ang[v]}, True, 9)
    row.close(p)
    left = p.difference(unary_union([q[1].buffer(.12, join_style=2) for q in row.put] or [Point(0, 0)])).difference(rigid.buffer(.2))
    for g in pieces(left): # the second row, round a courtyard
        for y in pieces(g.buffer(-5, join_style=2)):
            if y.area < 12 or y.buffer(-1.7).is_empty: continue
            if not y.buffer(-6).is_empty: y = max(pieces(y.buffer(-.01)), key=lambda q: q.area)
            c = tidy(y); m = len(c); base = 1000 + len(yards) * 100; yards.append(Polygon(c)); turn = c[::-1]
            for i in sorted(range(m), key=lambda i: -math.dist(turn[i], turn[(i + 1) % m])): row.edge(turn[i], turn[(i + 1) % m], base + i, set(), False, 6)
            q = y.centroid
            if not y.buffer(-3.2).is_empty and y.contains(q) and (rnd.random() < .45 or out(q.x, q.y) > 90): gardens.append((round(q.x, 1), round(q.y, 1)))
    houses += [(*q[0], q[3]) for q in row.put]

# ---- which walls look on to a street: 1 right, 2 left, 4 the back
shape = [Polygon(corners(*h[:5])) for h in houses]; index = STRtree(shape); busy = prep(rigid)
def seen(i, u, v, du, dv):
    x, z, w, d, ry = houses[i][:5]; c, n = math.cos(ry), math.sin(ry); good = 0
    for k in (-.32, 0, .32):
        q = [Point(x + c * a + n * b, z - n * a + c * b) for a, b in (((u + du * o, v + k * d) if du else (u + k * w, v + dv * o)) for o in (.5, 1.2, 1.9))]
        good += any(contains_xy(open_, p.x, p.y) for p in q[1:]) and not any(busy.contains(p) or any(shape[j].contains(p) for j in index.query(p) if j != i) for p in q[:2])
    return good >= 2
flags = [0] * len(houses)
for i, (x, z, w, d, ry, street) in enumerate(houses):
    if off(x, z) < 200: flags[i] = seen(i, w / 2, -d / 2, 1, 0) * 1 | seen(i, -w / 2, -d / 2, -1, 0) * 2 | seen(i, 0, -d, 0, -1) * 4

# ---- small houses in what is still empty behind the rows
G0, H0, STEP = -364, -326, .5; NX, NZ = 1144, 1144; full = bytearray(NX * NZ)
def block(p, v=1):
    for q in pieces(p):
        for ring, val in [(q.exterior, v)] + [(h, 0) for h in q.interiors]:
            pts = list(ring.coords); zs = [b for _, b in pts]
            for j in range(max(0, int((min(zs) - H0) / STEP)), min(NZ, int((max(zs) - H0) / STEP) + 1)):
                y = H0 + (j + .5) * STEP; cut = sorted((c - a) * (y - b) / (d - b) + a for (a, b), (c, d) in zip(pts, pts[1:]) if (b > y) != (d > y))
                for a, c in zip(cut[::2], cut[1::2]):
                    i0, i1 = max(0, round((a - G0) / STEP)), min(NX, round((c - G0) / STEP))
                    if i1 > i0: full[j * NX + i0:j * NX + i1] = bytes([val]) * (i1 - i0)
def fits(x, z, w, d, ry):
    c, n = math.cos(ry), math.sin(ry); nu, nv = max(2, round(w / .7)), max(2, round(d / .7))
    for b in range(nv + 1):
        for a in range(nu + 1):
            u, v = (a / nu - .5) * w, -d * b / nv; i, j = int((x + c * u + n * v - G0) / STEP), int((z - n * u + c * v - H0) / STEP)
            if not (0 <= i < NX and 0 <= j < NZ) or full[j * NX + i]: return False
    return True
for q in pieces(open_): block(q)
for q in pieces(open_):
    for h in q.interiors:
        for r in pieces(Polygon(h).intersection(open_)):
            if r.area < q.area: block(r)
for q in polys + shape + yards + pieces(rigid) + [PALACE, GROUNDS, BYHAND]: block(q)
BY = {}
for h, q in list(zip(houses, shape)) + [(None, q) for q in small if any(p.contains(q.centroid) for p in loose)]:
    c = q.centroid
    if h: a = h[4]
    else: r = list(q.minimum_rotated_rectangle.exterior.coords); s = max(((math.dist(r[i], r[i + 1]), i) for i in range(4)))[1]; a = math.atan2(-(r[s + 1][1] - r[s][1]), r[s + 1][0] - r[s][0])
    BY.setdefault((int(c.x // 14), int(c.y // 14)), []).append((c.x, c.y, a))
def lean(x, z):
    k = (int(x // 14), int(z // 14)); near = [q for u in (-1, 0, 1) for v in (-1, 0, 1) for q in BY.get((k[0] + u, k[1] + v), ())]
    return (min(near, key=lambda q: (q[0] - x) ** 2 + (q[1] - z) ** 2)[2], len(near)) if near else (0, 0)
extra = []; spots = [(rnd.random(), G0 + i + .5, H0 + j + .5) for j in range(572) for i in range(572) if off(G0 + i, H0 + j) < REACH and not full[(j * 2 + 1) * NX + i * 2 + 1]]; spots.sort()
for sizes in ([(6.4, 6.6)], [(5, 5.6), (4.2, 4.6)], [(3.2, 3.6)]):
    for _, x, z in spots:
        if full[int((z - H0) / STEP) * NX + int((x - G0) / STEP)]: continue
        a, many = lean(x, z)
        if many < 5 + max(0, off(x, z) - 235) / 6: continue
        for w, d in sizes:
            for ry in (a, a + math.pi / 2):
                q = (x + math.sin(ry) * d / 2, z + math.cos(ry) * d / 2, w, d, ry)
                if fits(*q): block(Polygon(corners(*q))); extra.append(q); break
            else: continue
            break

# ---- buildings kept as the map has them: the halls of the palace, schools, the loose houses at the edge of the town
def boxes(poly, step=.5):
    """covers a shape with a few boxes that share the direction of its longest wall"""
    r = list(poly.minimum_rotated_rectangle.exterior.coords) if poly.area < 60 else list(poly.exterior.coords); s = max(((math.dist(r[i], r[i + 1]), i) for i in range(len(r) - 1)))[1]; a = math.atan2(r[s + 1][1] - r[s][1], r[s + 1][0] - r[s][0]) % (math.pi / 2)
    if a > math.pi / 4: a -= math.pi / 2
    ca, sa = math.cos(a), math.sin(a); g = lambda u, v: (u * ca - v * sa, u * sa + v * ca); q = [(p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca) for p in poly.exterior.coords]; pp = prep(poly)
    u0, v0 = min(p[0] for p in q), min(p[1] for p in q); U, V = math.ceil((max(p[0] for p in q) - u0) / step), math.ceil((max(p[1] for p in q) - v0) / step); m = []
    for j in range(V): m.append([pp.contains(Point(g(u0 + (i + .5) * step, v0 + (j + .5) * step))) and not free(*g(u0 + (i + .5) * step, v0 + (j + .5) * step)) for i in range(U)])
    res, total = [], sum(map(sum, m)); left = total
    while left > 0.1 * total and left * step * step > 7:
        best, h = (0,), [0] * U  # the largest box still uncovered
        for j in range(V):
            h = [h[i] + 1 if m[j][i] else 0 for i in range(U)]; st = []
            for i in range(U + 1):
                c = h[i] if i < U else 0; s = i
                while st and st[-1][1] >= c:
                    s, hh = st.pop()
                    if hh * (i - s) > best[0]: best = (hh * (i - s), s, i, j - hh + 1, j + 1)
                st.append((s, c))
        if not best[0]: break
        _, i0, i1, j0, j1 = best
        for j in range(j0, j1):
            for i in range(i0, i1): m[j][i] = False
        left -= best[0]
        if min(i1 - i0, j1 - j0) * step >= 3: res.append((u0 + i0 * step, u0 + i1 * step, v0 + j0 * step, v0 + j1 * step))
    return a, g, res
mapped = []
def add(a, g, u0, u1, v0, v1, side):
    """side: 0 = front towards +v, 1 = -v, 2 = +u, 3 = -u"""
    w, d = (u1 - u0, v1 - v0) if side < 2 else (v1 - v0, u1 - u0); n = max(1, round(w / 7.4)) if w > 9.6 else 1
    for i in range(n):
        t = (i + .5) / n; x, z = g(*[(u0 + (u1 - u0) * t, v1), (u0 + (u1 - u0) * t, v0), (u1, v0 + (v1 - v0) * t), (u0, v0 + (v1 - v0) * t)][side]); mapped.append((x, z, w / n, d, -a + [0, math.pi, math.pi / 2, -math.pi / 2][side]))
inloose = [prep(p) for p in loose]
for q in big + [q for q in small if any(p.contains(q.centroid) for p in inloose)]:
    a, g, bx = boxes(q)
    for u0, u1, v0, v1 in bx:
        def score(s): u, v = [((u0 + u1) / 2, v1), ((u0 + u1) / 2, v0), (u1, (v0 + v1) / 2), (u0, (v0 + v1) / 2)][s]; du, dv = [(0, 1), (0, -1), (1, 0), (-1, 0)][s]; return -Point(g(u + du, v + dv)).distance(open_)
        W, D = u1 - u0, v1 - v0
        if min(W, D) > 11:  # deep ones hold two rows, back to back
            if W >= D: m = (v0 + v1) / 2; add(a, g, u0, u1, m, v1, 0); add(a, g, u0, u1, v0, m, 1)
            else: m = (u0 + u1) / 2; add(a, g, m, u1, v0, v1, 2); add(a, g, u0, m, v0, v1, 3)
        else: add(a, g, u0, u1, v0, v1, max((0, 1) if W >= D else (2, 3), key=score) if max(W, D) > 9.6 else max(range(4), key=score))

# ---- what is built with windows and doors, and the town beyond that is only seen over the roofs
keep, city = [], []; norm = lambda a: math.atan2(math.sin(a), math.cos(a)); storeys = lambda: 2 + (rnd.random() < .8) + (rnd.random() < .55) + (rnd.random() < .12)
for k, (group, fl) in enumerate(((houses, flags), (mapped, None), (extra, None))):
    for i, h in enumerate(group):
        x, z, w, d, ry = h[:5]; cx, cz = x - math.sin(ry) * d / 2, z - math.cos(ry) * d / 2
        if off(cx, cz) > REACH: continue
        if out(cx, cz) > 80: city.append((x, z, w, d, ry, storeys())); continue
        p = Point(x, z); away = walk.distance(p); away = 8 if TAUMADHI.distance(p) < 1.2 else max(away, 23 if squares.distance(p) > 1.2 and LANE.distance(p) > 11 else 0); keep.append((x, z, w, d, norm(ry), round(away if k == 0 and h[5] else max(23, away)), fl[i] if fl else 0)) # what stands behind the front row needs no carving
print(len(houses), "in rows,", len(mapped), "as mapped,", len(extra), "small ones behind;", len(yards), "courtyards,", len(galli), "small lanes")
print(len(keep), "built,", sum(k[5] <= 22 for k in keep), "of them in full,", len(gardens), "gardens,", len(city), "in the town beyond")

S6 = 6; im = Image.new("RGB", (330 * S6, 240 * S6), "#fff"); dr = ImageDraw.Draw(im); P = lambda x, z: ((x + 245) * S6, (z + 145) * S6)
for q in pieces(open_): dr.polygon([P(*v) for v in q.exterior.coords], fill="#cfd8e6"); [dr.polygon([P(*v) for v in h.coords], fill="#fff") for h in q.interiors]
for q in galli: [dr.polygon([P(*v) for v in r.exterior.coords], fill="#a8c4e8") for r in pieces(q)]
for q in yards: dr.polygon([P(*v) for v in q.exterior.coords], fill="#dfeccf")
for q in pieces(rigid): dr.polygon([P(*v) for v in q.exterior.coords], fill="#999")
for x, z, w, d, ry, away, f in keep:
    c = corners(x, z, w, d, ry); dr.polygon([P(*v) for v in c], outline="#844", fill="#e8a070" if away <= 22 else "#f0d0b0"); dr.line([P(*c[0]), P(*c[1])], fill="red", width=2)
    for bit, (a, b) in ((1, (1, 2)), (2, (3, 0)), (4, (2, 3))):
        if f & bit: dr.line([P(*c[a]), P(*c[b])], fill="#06c", width=3)
for q in city: dr.polygon([P(*v) for v in corners(*q[:5])], outline="#668", fill="#cdd")
for q in polys: dr.line([P(*v) for v in q.exterior.coords], fill="#777")
for x, z in gardens: dr.ellipse([*P(x - 1.4, z - 1.4), *P(x + 1.4, z + 1.4)], fill="#5a3")
for x in range(-240, 90, 10): dr.line([P(x, -145), P(x, -143.5 if x % 50 else -140)], fill="black"); x % 50 == 0 and dr.text(P(x + .5, -143), str(x), fill="black")
for z in range(-140, 95, 10): dr.line([P(-245, z), P(-243.5 if z % 50 else -240, z)], fill="black"); z % 50 == 0 and dr.text(P(-243, z), str(z), fill="black")
dr.line([P(*q) for q in WALK], fill="blue", width=1); im.save(os.path.join(DIR, "plan.png"))

row = lambda q: "[" + ",".join(("%g" % v) for v in q) + "]"
def rows(a, n): return "\n".join("  " + ", ".join(row(q) for q in a[i:i + n]) + "," for i in range(0, len(a), n))
if not DRAFT:
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("// The houses of Bhaktapur along its real streets. Made by scripts/town/plan.py from OpenStreetMap (© OpenStreetMap contributors, ODbL); do not edit by hand.\n// The map is turned by 18.8 degrees so that Nyatapola stands square to the axes. All distances are real.\n")
        f.write("/** middle of the front, width, depth, the way the front faces, distance from the visitor's walk (over 22: light parts), walls that look on to a street: 1 right, 2 left, 4 the back */\nexport const PLOTS: readonly (readonly [number, number, number, number, number, number, number])[] = [\n" + rows([[round(k[0], 2), round(k[1], 2), round(k[2], 2), round(k[3], 1), round(k[4], 3), k[5], k[6]] for k in keep], 6) + "\n]\n")
        f.write("/** open ground inside the blocks, where trees stand */\nexport const OPEN: readonly (readonly [number, number])[] = [\n" + rows(gardens, 14) + "\n]\n")
        f.write("/** the town beyond, six numbers a house: middle of the front (x, z), width and depth in tenths of a metre, direction in thousandths, storeys. Packed, as there are thousands */\nexport const CITY = \"" + base64.b64encode(b"".join(struct.pack("<6h", *(round(v) for v in (q[0] * 10, q[1] * 10, q[2] * 10, q[3] * 10, norm(q[4]) * 1000, q[5]))) for q in city)).decode() + "\"\n")
