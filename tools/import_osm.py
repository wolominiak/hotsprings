#!/usr/bin/env python3
"""Pobiera kandydatow (gorace zrodla, baseny, laguny) z OpenStreetMap do data/osm_candidates.json.
Zrodlo: dzienny wycinek Islandii z Geofabrik, wymaga programu osmium.
Wynik NIE trafia sam do aplikacji: miejsca zatwierdza sie w tools/make_places.py.
Dane: (c) OpenStreetMap contributors, ODbL."""
import json, os, re, subprocess, tempfile, time, urllib.request
URL = "https://download.geofabrik.de/europe/iceland-latest.osm.pbf"
KEEP = ("name", "name:en", "alt_name", "natural", "amenity", "leisure", "tourism", "place", "bathing", "access", "fee", "website",
        "contact:website", "opening_hours", "temperature", "sport", "description", "note", "historic")
NAMED = re.compile(r"(laug|laugin|laugar|pottur|potturinn|pottar|hot ?pots?|hot tubs?|hot springs?|lagoon|böð|baths)$", re.I)
def wanted(t):
    n = t.get("name", "")
    if t.get("natural") == "hot_spring" or t.get("amenity") == "public_bath" or t.get("bathing") == "yes": return True
    if t.get("leisure") in ("water_park", "swimming_area", "hot_tub"): return True
    if n and (t.get("leisure") in ("swimming_pool", "sports_centre") or "swimming" in t.get("sport", "")): return True
    return bool(NAMED.search(n)) and not any(k in t for k in ("highway", "waterway", "boundary", "public_transport"))
def points(c):
    if isinstance(c[0], (int, float)): yield c
    else:
        for x in c: yield from points(x)
with tempfile.TemporaryDirectory() as d:
    pbf, small, seq = (os.path.join(d, x) for x in ("is.pbf", "small.pbf", "o.geojsonseq"))
    req = urllib.request.Request(URL, headers={"User-Agent": "IcelandHotSpringsApp/0.1 (github.com/wolominiak/hotsprings)"})
    for n in range(5):
        try:
            with urllib.request.urlopen(req, timeout=300) as r, open(pbf, "wb") as f:
                while b := r.read(1 << 20): f.write(b)
            break
        except OSError as e:
            print(f"::warning::Pobieranie nieudane ({n + 1}/5): {e}", flush=True)
            if n == 4: raise
            time.sleep(45)
    subprocess.run(["osmium", "tags-filter", pbf, "nwr/natural=hot_spring", "nwr/amenity=public_bath", "nwr/bathing", "nwr/leisure",
                    "nwr/sport=swimming", "nwr/name", "-o", small], check=True)
    subprocess.run(["osmium", "export", small, "-f", "geojsonseq", "-x", "print_record_separator=false", "-u", "type_id", "-o", seq], check=True)
    out, names = {}, []
    for line in open(seq, encoding="utf-8"):
        o = json.loads(line); t = o["properties"]
        kind = next((q + "=" + t[q] for q in ("place", "natural", "waterway") if q in t), None)
        if kind and t.get("name") and o["geometry"]["type"] == "Point":
            x, y = o["geometry"]["coordinates"]; names.append([t["name"], kind, round(y, 5), round(x, 5)])
        if not wanted(t): continue
        ps = list(points(o["geometry"]["coordinates"])); xs = [p[0] for p in ps]; ys = [p[1] for p in ps]
        k = o["id"]
        if k[0] == "a": k = ("w" if int(k[1:]) % 2 == 0 else "r") + str(int(k[1:]) // 2)
        out[k] = {"id": k, "lat": round((min(ys) + max(ys)) / 2, 6), "lon": round((min(xs) + max(xs)) / 2, 6), **{q: t[q] for q in KEEP if q in t}}
rows = [out[k] for k in sorted(out)]
assert len(rows) > 50, len(rows)
os.makedirs("data", exist_ok=True)
with open("data/osm_candidates.json", "w", encoding="utf-8") as f:
    f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in rows) + "\n]\n")
print(len(rows))
# Nazwy gospodarstw i miejsc: do laczenia raportu Orkustofnun OS-2024-19 z mapa
with open("data/osm_names.json", "w", encoding="utf-8") as f:
    f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in sorted(names)) + "\n]\n")
print(len(names), "nazw")
