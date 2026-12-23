"""Zrodla niepotwierdzone na miejscu (typ "spring", status "check"): polozenie z mapy NI (+-500 m), temperatury z raportu OS-2024-19.
Fiordy Zachodnie: westfjords_opisy.py + EN ponizej. Reszta kraju: data/reszta_do_sprawdzenia.json (cert: p/h/u jak wyzej, n = brak w raporcie).
Po sprawdzeniu w terenie przenies miejsce do WILD w places_extra.py i dopisz jego numer do SKIP."""
import json, pathlib
from westfjords_opisy import D
SKIP = {"350", "458", "921"}  # 350 = basen Horgshlidarlaug, 458 = Husarlaug (oba juz sa), 921 = wg raportu brak cieplej wody
PL = {"1030": "Ciepłe oczka w górach nad Hörgshlíð, na południe od jeziora Fremra-Selvatn. Na OpenStreetMap kąpielisko jest zaznaczone około pół kilometra stąd."}
EN = {
"449":"About 200 m west of the Laugar house, next to the old pool.",
"883":"Many outlets at the shoreline and just above it, about 2 km southeast of the Selárdalur ruins.",
"345":"Comes out of the rock by the road, west of the ruined houses.",
"346":"Several outlets on the Skötufjörður side, by an old field and on the shore. The sea covers some of them.",
"347":"From under a rock into the river, where the gorge begins. The temperature was given by the farmer.",
"450":"At the foot of the slope, about 400 m south of the farm. A little further on there are pools of 30-40 °C.",
"512":"Three or four larger springs west of the Laugardalsá river, 1.5 km south of Laugaból.",
"1032":"By a stream, 800 m south of the Þernuvík farm.",
"348":"Two small pools in a wet meadow above the road, 1.5-2 km north of the Skálavík farm.",
"349":"Four small outlets below the road.",
"516":"A very strong spring 300-400 m west of the farm. It heats the house.",
"452":"Five to seven outlets, 700 m northeast of the Hörgshlíð farm.",
"1030":"Warm pools in the hills above Hörgshlíð, south of lake Fremra-Selvatn. OpenStreetMap marks a bathing spot about half a kilometre from here.",
"352":"High on the slope, about 1 km north of the Botn farm. Smaller outlets lower down.",
"453":"From under the edge of the road, with a second small pool 20 m further on.",
"354":"Several springs 70 m above the farm. One of them heats the house.",
"355":"Two places by the stream, above the waterfall and a little lower. Nobody has surveyed them closely.",
"353":"Above the edge of the gorge and in an earth bank 200 m to the west. Weak flow.",
"356":"Several small springs on the south bank of the river, over a kilometre above the bridge.",
"357":"A warm stream in a clay pond, 2 km from the farm.",
"358":"In a hollow 500-600 m above the farm, on the east side.",
"577":"A row of springs on both sides of the Hvannadalsá river, from lukewarm to scalding.",
"515":"North of the river, about 2 km further into the valley than Laugarengi.",
"359":"Three small pools 150 m north of the farm.",
"360":"An old turf pool above the sea, 400 m northwest of the farm (36 °C). People still bathed in a small pool 200 m west of the house (40 °C) in 1979.",
"361":"Two places, 250-400 m west of the farm.",
"456":"A strong spring on the beach, 2 km south of the former Bjarnastaðir farm.",
"362":"On the beach, south of the small rock.",
"514":"On the point below the road. Hottest by the road, 43 °C right by the shore.",
"363":"Just above the road, 1.5 km further into the fjord than the former Eyri farm.",
"448":"Two groups of springs, 200 and 700 m west of the farm.",
"882":"Three trickles from the slope, about 20 m above the road.",
"343":"Warm streams on the slope, east of the river.",
"344":"Two springs above the Laugará stream with a large lime deposit. A bathing tub is cut into the deposit (40 °C).",
"875":"Many weak outlets above the stream and in the bog beside it.",
"876":"In a bog 600-800 m northwest of Stóri-Laugardalur, 200 m from the road.",
"338":"By a small rock, about 250 m north of the Þingmannaá river, near a bend in the path.",
"342":"A row of springs on the east side of the valley, about 80 m above sea level.",
"982":"Deep in the valley. Plenty of water, but the temperature is only an estimate.",
"340":"Two places on either side of the Vaðalsá river, close to the farm.",
"446":"In the sea, 100 m from the shore. Visible only at low tide, so watch for the incoming tide.",
"573":"Five springs. The closest to bathing temperature are Nautalaug (44 °C) and Hesthólalaug (34 °C).",
"445":"Many springs on the beach and by the house, most of them scalding.",
"574":"A grassy bank above the beach and warm rocks in the bay. The sea covers some of them.",
"518":"A group of springs deep in the valley, west of the river.",
"460":"On the slope and in the gorge, with clear mineral deposits.",
"519":"Many hot springs on both sides of the river, by the farm ruins.",
"520":"Between the bridge and the farm ruins.",
"369":"A stone-lined tub in a wet meadow, just under a kilometre north of the former Sunndalur farm (27 °C).",
"461":"Two or three small pools on the slope, about 120 m above sea level.",
"462":"Many springs around the farm. Some of the water goes to the house.",
"887":"On the beach, 500-600 m west of the Kambur farm ruins.",
"364":"A turf pool in the valley, about 3 km from the Kaldbakur farm.",
"366":"In a ditch by the road, about 200 m west of the farm.",
"365":"In the beach ridge, right next to the fish plant. Weak flow.",
"371":"A small pool in a bog 50 m east of the farm.",
"463":"Two springs side by side, 500-600 m west of the farm.",
"370":"Five small springs on a hill. The warmest is the easternmost.",
"459":"Many outlets in the bog and above the Laugalækur stream, close to Húsárlaug.",
"578":"Above the river, below the farm ruins. Scalding. No road.",
"575":"In cracks on the island's shore, only at the lowest tides. By boat.",
"576":"On a small island in Breiðafjörður. By boat.",
}
NAME = {"573":"Höllustaðir / Grund","350":""}
def f(x): return f"{x:.0f}"
def rows():
    G = json.loads((pathlib.Path(__file__).parent.parent / "data/westfjords_do_sprawdzenia.json").read_text("utf-8"))
    assert {g["id"] for g in G} - SKIP == EN.keys()
    for g in G:
        i = g["id"]
        if i in SKIP: continue
        n, _, a, b, year, cert, area, pl = D[i]
        yield dict(id="s" + i, name=NAME.get(i, n), region="westfjords", lat=g["lat"], lon=g["lon"], temp=f(a) if f(a) == f(b) else f"{f(a)}-{f(b)}", year=year, hot=a > 46, hotpart=a <= 46 < b,
            sure=cert != "u", access="boat" if i in {"575", "576", "578", "459"} else "walk", pl=PL.get(i, pl), en=EN[i])
    for o in json.loads((pathlib.Path(__file__).parent.parent / "data/reszta_do_sprawdzenia.json").read_text("utf-8")):
        if o["id"] in SKIP: continue
        a, b, n = o["a"], o["b"], o["cert"] == "n"
        yield dict(id="s" + o["id"], name=o["name"], region=o["reg"], lat=o["lat"], lon=o["lon"], temp="" if n else f(a) if f(a) == f(b) else f"{f(a)}-{f(b)}", year=o["year"], hot=a > 46, hotpart=a <= 46 < b,
            sure=o["cert"] != "u", access=o["acc"],
            pl=o["pl"] or "Oficjalna mapa zaznacza tu ciepłe źródło, ale nie mamy jego opisu ani temperatury." + (" W okolicy są wrzące źródła i kruchy grunt, więc trzymaj się szlaku." if o.get("maybehot") else ""),
            en=o["en"] or "The official map marks a warm spring here, but we have no description or temperature for it." + (" There are boiling springs and fragile ground in the area, so keep to the trail." if o.get("maybehot") else ""))
