#!/usr/bin/env python3
"""Pobiera kandydatow (gorace zrodla, baseny, laguny) z OpenStreetMap do data/osm_candidates.json.
Wynik NIE trafia sam do aplikacji: miejsca zatwierdza sie w tools/make_places.py.
Dane: (c) OpenStreetMap contributors, ODbL."""
import json, os, sys, time, urllib.parse, urllib.request
Q = '''[out:json][timeout:120];area["ISO3166-1"="IS"][admin_level=2]->.a;(
nwr["natural"="hot_spring"](area.a);
nwr["amenity"="public_bath"](area.a);
nwr["bathing"="yes"](area.a);
nwr["leisure"~"^(water_park|swimming_area|hot_tub)$"](area.a);
nwr["leisure"~"^(swimming_pool|sports_centre)$"]["name"](area.a);
nwr["sport"="swimming"]["name"](area.a);
nwr["name"~"(laug|laugin|pottur|potturinn|hot pot|hot tub|hot spring|lagoon)$",i][!"highway"][!"waterway"][!"boundary"](area.a);
);out center tags;'''
HOSTS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter",
         "https://maps.mail.ru/osm/tools/overpass/api/interpreter"]
data = None
for attempt in range(4):
    for h in HOSTS:
        try:
            r = urllib.request.Request(h, urllib.parse.urlencode({"data": Q}).encode(),
                {"User-Agent": "IcelandHotSpringsApp/0.1 (github.com/wolominiak/hotsprings)"})
            data = json.load(urllib.request.urlopen(r, timeout=180))
            if data.get("elements"): print("ok", h); break
        except Exception as e:
            print(h, e)
    if data and data.get("elements"): break
    time.sleep(30)
if not data or not data.get("elements"): sys.exit("brak danych")
KEEP = ("name", "name:en", "alt_name", "natural", "amenity", "leisure", "tourism", "place", "bathing", "access", "fee", "website",
        "contact:website", "opening_hours", "temperature", "sport", "description", "note", "historic")
out = []
for e in data["elements"]:
    c = e if "lat" in e else e.get("center", {})
    t = e.get("tags", {})
    if "lat" not in c: continue
    out.append({"id": f'{e["type"]}/{e["id"]}', "lat": round(c["lat"], 6), "lon": round(c["lon"], 6),
                **{k: t[k] for k in KEEP if k in t}})
out.sort(key=lambda x: x["id"])
os.makedirs("data", exist_ok=True)
with open("data/osm_candidates.json", "w", encoding="utf-8") as f:
    f.write("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in out) + "\n]\n")
print(len(out))
