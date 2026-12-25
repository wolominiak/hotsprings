"""Buduje app/assets/routes.bin: siec drog, sciezek i promow Islandii do wyznaczania trasy w aplikacji.
Dane © OpenStreetMap (ODbL). Uruchamiane w GitHub Actions: python3 tools/build_routes.py iceland.osm.pbf
Format opisuje funkcja zapisu na dole oraz app/assets/route.js."""
import json, math, pathlib, re, sys
from collections import Counter, defaultdict
import osmium
ROOT = pathlib.Path(__file__).parent.parent
ONEWAY, ROUGH, CAR, FOOT, FERRY, FORD, TRACK = 1, 2, 4, 8, 16, 32, 64
SPEED = dict(motorway=85, trunk=82, primary=76, secondary=66, tertiary=58, unclassified=45, residential=32, living_street=15, service=22, road=35, track=20)
PATHS = {"path", "footway", "bridleway", "steps", "cycleway", "pedestrian"}
UNPAVED = {"unpaved", "gravel", "dirt", "ground", "compacted", "fine_gravel", "sand", "earth", "rock", "pebblestone", "mud"}
places = [(p["lat"], p["lon"]) for p in json.loads((ROOT / "app/assets/places.js").read_text("utf-8")[12:-1])["places"]]
cells = {(round(a / .1) + i, round(b / .2) + j) for a, b in places for i in (-1, 0, 1) for j in (-1, 0, 1)}
def near(la, lo): return (round(la / .1), round(lo / .2)) in cells
def km(a, b): return math.hypot((a[0] - b[0]) * 111.3, (a[1] - b[1]) * 111.3 * math.cos(math.radians(a[0])))

def classify(t):
    """-> (predkosc km/h, flagi, numer drogi) albo None"""
    no = {"no", "private", "forestry", "agricultural", "military"}
    if t.get("route") == "ferry":
        car = t.get("motor_vehicle", t.get("motorcar", "no")) not in no
        return 25, FERRY | FOOT | (CAR if car else 0), ""
    h = t.get("highway", "").replace("_link", "")
    acc = t.get("access", "yes")
    foot = t.get("foot", acc) not in {"no", "private", "military"}
    if h in PATHS:
        return (4, FOOT, "") if foot and t.get("footway") not in {"sidewalk", "crossing"} else None
    if h not in SPEED: return None
    if h == "service" and t.get("service") in {"parking_aisle", "driveway", "drive-through", "emergency_access"}: return None
    if t.get("area") == "yes" or t.get("winter_road") == "yes" or t.get("ice_road") == "yes": return None
    car = t.get("motorcar", t.get("motor_vehicle", t.get("vehicle", acc))) not in no
    ref = t.get("ref", "").split(";")[0].strip()
    rough = bool(re.match(r"F\s?\d", ref)) or t.get("4wd_only") in {"yes", "recommended"} or (h == "track" and t.get("tracktype") not in {"grade1", "grade2"}) or t.get("smoothness") in {"very_bad", "horrible", "very_horrible", "impassable"}
    v = SPEED[h]
    if t.get("surface") in UNPAVED: v = min(v, 62) * .88
    m = re.match(r"\d+", t.get("maxspeed", ""))
    if m: v = min(v, int(m[0]) * .95) if int(m[0]) < 80 else v
    if rough: v = min(v, 28)
    f = (CAR if car else 0) | (FOOT if foot and h not in {"motorway", "trunk"} else 0) | (ROUGH if rough else 0)
    if t.get("oneway") in {"yes", "1", "true"} or t.get("junction") == "roundabout" or h == "motorway": f |= ONEWAY
    if h == "track" and not ref: f |= TRACK
    if t.get("ford") in {"yes", "stepping_stones"}: f |= FORD
    return (max(5, round(v)), f, ref[:8]) if f & (CAR | FOOT) else None

ways, fords, use = [], set(), Counter()
class H(osmium.SimpleHandler):
    def node(self, n):
        if n.tags.get("ford", "no") not in {"no"}: fords.add(n.id)
    def way(self, w):
        t = {k.k: k.v for k in w.tags}
        c = classify(t)
        if not c: return
        ns = [(n.ref, n.lat, n.lon) for n in w.nodes if n.location.valid()]
        if t.get("oneway") == "-1": ns.reverse(); c = (c[0], c[1] | ONEWAY, c[2])
        if len(ns) < 2: return
        if not c[1] & CAR and not c[1] & FERRY and not any(near(a, b) for _, a, b in ns[::5] + ns[-1:]): return
        if c[1] & FERRY: print('prom:', t.get('name'), {k: v for k, v in t.items() if k in ('motor_vehicle', 'motorcar', 'foot', 'duration', 'access', 'seasonal')}, ns[0], ns[-1])
        ways.append((ns, c)); use.update({n[0] for n in ns}); use.update((ns[0][0], ns[-1][0]))
H().apply_file(sys.argv[1], locations=True)
print("drogi:", len(ways), "brody:", len(fords))

def dp(p, tol):
    if len(p) < 3: return p
    k = math.cos(math.radians(p[0][0])); ax, ay = p[0][1] * k, p[0][0]; dx, dy = p[-1][1] * k - ax, p[-1][0] - ay; L = dx * dx + dy * dy
    best, bi = 0, 0
    for i in range(1, len(p) - 1):
        x, y = p[i][1] * k - ax, p[i][0] - ay
        s = max(0, min(1, (x * dx + y * dy) / L)) if L else 0
        d = math.hypot(x - s * dx, y - s * dy)
        if d > best: best, bi = d, i
    return [p[0], p[-1]] if best < tol else dp(p[:bi + 1], tol)[:-1] + dp(p[bi:], tol)
sys.setrecursionlimit(20000)
edges = []
for ns, (v, f, ref) in ways:
    i = 0
    for j in range(1, len(ns)):
        if use[ns[j][0]] > 1 or j == len(ns) - 1:
            seg = ns[i:j + 1]; ff = f | (FORD if f & CAR and any(n[0] in fords for n in seg) else 0)
            if seg[0][0] == seg[-1][0] and len(seg) > 3:  # petla: podziel, zeby nie zniknela
                m = len(seg) // 2; parts = [seg[:m + 1], seg[m:]]
            else: parts = [seg]
            for s in parts: edges.append((s[0][0], s[-1][0], v, ff, ref, dp([(a, b) for _, a, b in s], 8e-5)))
            i = j
# koniec promu samochodowego bez drogi (np. plac portowy): dolacz do najblizszej drogi
road = {}
for e in edges:
    if e[3] & CAR and not e[3] & (FERRY | ONEWAY | TRACK): road[e[0]] = e[5][0]; road[e[1]] = e[5][-1]
for e in [x for x in edges if x[3] & FERRY and x[3] & CAR]:
    for n, c in ((e[0], e[5][0]), (e[1], e[5][-1])):
        if n in road: continue
        m = min(road, key=lambda r: km(c, road[r])); d = km(c, road[m]); print("port:", n, round(d, 2))
        if .001 < d < .6: edges.append((n, m, 10, CAR | FOOT, "", [c, road[m]]))
# tylko najwieksza spojna czesc
par = {}
def find(x):
    while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
    return x
for e in edges: par[find(e[0])] = find(e[1])
big = Counter(find(e[0]) for e in edges).most_common(1)[0][0]
for e in edges:
    if e[3] & FERRY and find(e[0]) != big: print('prom poza siecia:', e[0], e[1])
allk = len(edges); edges = [e for e in edges if find(e[0]) == big]
print("odcinki:", allk, "->", len(edges))
q = lambda c: (round(c[0] * 1e5), round(c[1] * 1e5))
pos = {}
for e in edges: pos[e[0]] = q(e[5][0]); pos[e[1]] = q(e[5][-1])
order = sorted(pos, key=lambda n: (pos[n][0] // 2000, pos[n][1] if pos[n][0] // 2000 % 2 else -pos[n][1])); idx = {n: i for i, n in enumerate(order)}
refs = [""] + [r for r, _ in Counter(e[4] for e in edges if e[4]).most_common()]; ri = {r: i for i, r in enumerate(refs)}
out = bytearray(b"HSR1")
def vi(n):
    while n > 127: out.append(n & 127 | 128); n >>= 7
    out.append(n)
zz = lambda n: vi(n << 1 if n >= 0 else (-n << 1) - 1)
vi(len(refs))
for r in refs: b = r.encode(); vi(len(b)); out.extend(b)
vi(len(order)); la = lo = 0
for n in order: a, b = pos[n]; zz(a - la); zz(b - lo); la, lo = a, b
edges.sort(key=lambda e: idx[e[0]]); vi(len(edges)); pu = 0
for u, w, v, f, ref, g in edges:
    a, b = idx[u], idx[w]; vi(a - pu); zz(b - a); pu = a; out.append(v); out.append(f); vi(ri[ref]); mid = [q(c) for c in g[1:-1]]; vi(len(mid)); la, lo = pos[u]
    for x, y in mid: zz(x - la); zz(y - lo); la, lo = x, y
assert len(edges) > 20000 and len(out) < 9_000_000, (len(edges), len(out))
(ROOT / "app/assets/routes.bin").write_bytes(out)
tot = defaultdict(float)
for e in edges: tot["auto" if e[3] & CAR else "pieszo"] += sum(km(a, b) for a, b in zip(e[5], e[5][1:]))
print("wezly:", len(order), "bajty:", len(out), {k: round(v) for k, v in tot.items()}, "4x4:", sum(1 for e in edges if e[3] & ROUGH), "promy:", sum(1 for e in edges if e[3] & FERRY))
