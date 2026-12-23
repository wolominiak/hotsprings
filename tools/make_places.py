#!/usr/bin/env python3
"""Baza miejsc -> app/assets/places.js. Edytuj tutaj, potem uruchom ./build.sh
Pola: id, nazwa, typ(lagoon/wild/pool), region, lat, lon, ok(polozenie sprawdzone),
oplata(free/donation/paid), status(open/permission/closed/look), sezon(miesiace od-do albo None),
temp, przebieralnia(yes/basic/no), dojazd(road/walk/4x4/guided), cena, bilet GYG, opis PL, opis EN, uwaga PL, uwaga EN"""
import json, pathlib, re
G = "https://www.getyourguide.com/"
P = []
def p(id, name, typ, reg, lat, lon, ok, fee, status, season, temp, ch, acc, price, gyg, pl, en, npl="", nen="", q=None):
    P.append(dict(id=id, name=name, type=typ, region=reg, lat=lat, lon=lon, exact=ok, fee=fee, status=status, season=season,
        temp=temp, changing=ch, access=acc, price=price, ticket=(G + gyg) if gyg else None,
        desc=dict(pl=pl, en=en), note=dict(pl=npl, en=nen), nav=q or f"{name}, Iceland"))
S = "Godziny zmieniają się w święta i poza sezonem. Sprawdź je na sundlaugar.is."
SE = "Hours change on holidays and off season. Check them at sundlaugar.is."
# --- laguny i spa ---
p("blue-lagoon","Blue Lagoon","lagoon","sw",63.8804,-22.4495,1,"paid","open",None,"37-40","yes","road","",
  "reykjavik-l30/blue-lagoon-admission-package-with-drink-towel-and-mask-t393203/",
  "Mleczna, błękitna woda pośród pola lawy, około 20 minut od lotniska w Keflavíku. Najbardziej znana i jedna z najdroższych kąpieli na wyspie.",
  "Milky blue water in the middle of a lava field, about 20 minutes from Keflavík airport. The best known soak on the island, and one of the most expensive.",
  "Wejście tylko na wybraną godzinę. Okolica bywa zamykana z powodu aktywności wulkanicznej, więc sprawdź komunikaty w dniu wizyty.",
  "Timed entry only. The area is sometimes closed because of volcanic activity, so check for notices on the day.")
p("sky-lagoon","Sky Lagoon","lagoon","sw",64.1166,-21.9463,1,"paid","open",None,"38-40","yes","road","14 990",
  "reykjavik-l30/reykjavik-sky-lagoon-pure-pass-t400599/",
  "Duża laguna nad oceanem w Kópavogur, tuż obok Reykjavíku. Krawędź basenu zlewa się z horyzontem, a do biletu można dobrać rytuał z sauną i zimną kąpielą.",
  "A large oceanside lagoon in Kópavogur, right next to Reykjavík. The pool edge runs into the horizon, and tickets can include a sauna and cold plunge ritual.",
  "Wejście na wybraną godzinę. Obowiązuje limit wieku dla dzieci.","Timed entry. A minimum age applies for children.")
p("secret-lagoon","Secret Lagoon (Gamla Laugin)","lagoon","south",64.1373,-20.3093,1,"paid","open",None,"38-40","yes","road","",
  "reykjavik-l30/iceland-secret-lagoon-admission-ticket-t165914/",
  "Prosty, stary basen ze żwirowym dnem we Flúðir. Obok bulgocze gorące źródło, a mały gejzer strzela co kilka minut. Dobry postój na trasie Złotego Kręgu.",
  "A simple old pool with a gravel bottom in Flúðir. Hot springs bubble beside it and a small geyser goes off every few minutes. An easy stop on the Golden Circle.",
  q="Secret Lagoon, Fludir, Iceland")
p("fontana","Laugarvatn Fontana","lagoon","south",64.2147,-20.7301,1,"paid","open",None,"32-40","yes","road","7 490",
  "laugarvatn-l141666/entrance-to-reykholt-geothermal-baths-t61146/",
  "Kilka basenów i łaźnie parowe nad jeziorem Laugarvatn. Po parówce można wejść prosto do jeziora. Chleb żytni piecze się tu w gorącym piasku.",
  "Several pools and steam rooms on the shore of lake Laugarvatn. You can go straight from the steam into the lake. Rye bread is baked here in the hot sand.")
p("laugaras","Laugarás Lagoon","lagoon","south",64.1135,-20.5077,1,"paid","open",None,"38-40","yes","road","8 500",
  "laugaras-l244880/laugaras-lagoon-entry-ticket-t989271/",
  "Nowa, dwupoziomowa laguna z wodospadem w Laugarás, około 80 minut od Reykjavíku, po drodze Złotym Kręgiem.",
  "A new two-level lagoon with a waterfall in Laugarás, about 80 minutes from Reykjavík on the Golden Circle.")
p("reykjabod","Reykjaböð","lagoon","south",64.0205,-21.2115,0,"paid","open",None,"37-40","yes","road","7 900",
  "s/?q=Reykjabod%20Hveragerdi",
  "Laguna otwarta jesienią 2026 w Hveragerði, u wylotu doliny Reykjadalur. Wygodna opcja po wędrówce do ciepłej rzeki.",
  "A lagoon opened in autumn 2026 in Hveragerði, at the mouth of Reykjadalur valley. Handy after the hike to the warm river.",
  q="Reykjaböð Hot Springs, Hveragerði, Iceland")
p("hvammsvik","Hvammsvík","lagoon","west",64.3745,-21.5650,0,"paid","open",None,"","yes","road","9 900",
  "s/?q=Hvammsvik%20Hot%20Springs",
  "Osiem naturalnie wyglądających basenów na brzegu Hvalfjörður. Najniższe zalewa przypływ, więc temperatura zmienia się razem z morzem.",
  "Eight natural-looking pools on the shore of Hvalfjörður. The tide washes over the lowest ones, so the temperature changes with the sea.",
  "Najlepiej przyjechać z rezerwacją i sprawdzić godziny przypływu.","Book ahead and check the tide times.", q="Hvammsvik Hot Springs, Iceland")
p("krauma","Krauma","lagoon","west",64.6642,-21.4110,1,"paid","open",None,"","yes","road","7 900",
  "krauma-l146035/krauma-geothermal-baths-entrance-ticket-t398415/",
  "Kąpielisko przy Deildartunguhver, najwydajniejszym gorącym źródle w Europie. Wrzącą wodę źródlaną chłodzi się tu wodą lodowcową.",
  "Baths next to Deildartunguhver, Europe's most powerful hot spring. The boiling spring water is cooled with glacial water.",
  "Samo źródło Deildartunguhver ma prawie 100 °C. Oglądaj je zza barierek.","Deildartunguhver itself is close to 100 °C. Stay behind the barriers.",
  q="Krauma Geothermal Baths, Iceland")
p("husafell","Húsafell Canyon Baths","lagoon","west",64.6959,-20.8742,1,"paid","open",None,"","yes","guided","10 900",None,
  "Małe kamienne baseny w kanionie nad Húsafell. Wchodzi się tylko z przewodnikiem, po krótkim spacerze.",
  "Small stone pools in a canyon above Húsafell. Entry is with a guide only, after a short walk.",
  "Rezerwacja obowiązkowa.","Booking required.", q="Húsafell Activity Center, Iceland")
p("geosea","GeoSea","lagoon","north",66.0522,-17.3642,1,"paid","open",None,"38-39","yes","road","7 490",
  "husavik-l87259/husavik-geosea-geothermal-baths-entrance-ticket-t427042/",
  "Ciepła woda morska na klifie w Húsavíku. Latem z basenu widać czasem wieloryby w zatoce Skjálfandi.",
  "Warm seawater on a cliff in Húsavík. In summer you can sometimes see whales in Skjálfandi bay from the pool.", q="GeoSea Geothermal Sea Baths, Húsavík, Iceland")
p("earth-lagoon","Earth Lagoon Mývatn","lagoon","north",65.6307,-16.8477,1,"paid","open",None,"36-40","yes","road","7 900",
  "myvatn-nature-baths-l164818/myvatn-nature-baths-entrance-ticket-t110131/",
  "Dawne Mývatn Nature Baths. Błękitna, mineralna woda wśród lawy, spokojniej niż w Blue Lagoon.",
  "Formerly Mývatn Nature Baths. Blue mineral water among lava, calmer than the Blue Lagoon.",
  "Zdejmij srebrną biżuterię, bo siarka ją czerni.","Take off silver jewellery, sulphur turns it black.", q="Mývatn Nature Baths, Iceland")
p("forest-lagoon","Forest Lagoon","lagoon","north",65.6679,-18.0444,0,"paid","open",None,"37-40","yes","road","7 490",
  "akureyri-l2028/akureyri-admission-to-forest-lagoon-with-towel-and-drink-t753855/",
  "Dwa baseny w lesie po drugiej stronie fiordu niż Akureyri. Wodę odkryto podczas drążenia tunelu Vaðlaheiðargöng.",
  "Two pools in the woods across the fjord from Akureyri. The water was found while drilling the Vaðlaheiðargöng tunnel.", q="Forest Lagoon, Akureyri, Iceland")
p("vok","Vök Baths","lagoon","east",65.3038,-14.4471,1,"paid","open",None,"37-41","yes","road","7 690",
  "fellabaer-l220503/vok-baths-east-iceland-geothermal-baths-entry-t383709/",
  "Pływające baseny na jeziorze Urriðavatn koło Egilsstaðir. Można od razu wskoczyć do zimnego jeziora.",
  "Floating pools on lake Urriðavatn near Egilsstaðir. You can jump straight into the cold lake.")
# --- male platne i dzikie ---
p("hrunalaug","Hrunalaug","wild","south",64.1340,-20.2571,1,"paid","open",None,"37-38","yes","walk","3 000",None,
  "Trzy małe kamienne baseny na prywatnym pastwisku koło Flúðir, ze starą szopą dla owiec. Od 2026 działa nowa przebieralnia z prysznicami.",
  "Three small stone pools on private farmland near Flúðir, with an old sheep shed. A new changing house with showers opened in 2026.",
  "To już nie jest darmowe miejsce. Wejście tylko w godzinach otwarcia, limit 90 minut, teren jest monitorowany. Ceny i godziny: hrunalaug.is.",
  "No longer free. Entry in opening hours only, 90 minute limit, the site is monitored. Prices and hours: hrunalaug.is.")
p("reykjadalur","Reykjadalur","wild","south",64.0487,-21.2231,1,"free","open",None,"","basic","walk","",None,
  "Ciepła rzeka w dolinie nad Hveragerði. Od parkingu idzie się około 3 km pod górę, 45-60 minut w jedną stronę. Przy kąpielisku są pomosty i parawany.",
  "A warm river in the valley above Hveragerði. It is about 3 km uphill from the car park, 45-60 minutes each way. There are boardwalks and wind screens at the bathing area.",
  "Im wyżej, tym gorętsza woda, a obok ścieżki są wrzące źródła. Nie schodź ze szlaku. Parking jest płatny, zimą przydają się raczki.",
  "The further upstream, the hotter the water, and there are boiling springs by the path. Stay on the trail. Parking is paid; bring microspikes in winter.",
  q="64.0214,-21.2107")
p("seljavallalaug","Seljavallalaug","wild","south",63.5661,-19.6066,1,"free","open",None,"","basic","walk","",None,
  "Basen z 1923 roku wbudowany w zbocze pod Eyjafjallajökull. Dojście z parkingu Seljavellir zajmuje 15-20 minut. Woda jest raczej letnia niż gorąca.",
  "A 1923 pool built into the hillside below Eyjafjallajökull. It is a 15-20 minute walk from the Seljavellir car park. The water is lukewarm rather than hot.",
  "Nikt tu nie sprząta na co dzień i bywa ślisko. Zabierz śmieci ze sobą.","Nobody cleans it daily and it can be slippery. Take your rubbish with you.")
p("landmannalaugar","Landmannalaugar","wild","highlands",63.9919,-19.0620,1,"free","open",[6,9],"","basic","4x4","",None,
  "Ciepły strumień u podnóża kolorowych gór riolitowych. Gorący i zimny nurt mieszają się nierówno, więc szukaj swojego miejsca.",
  "A warm stream at the foot of colourful rhyolite mountains. Hot and cold currents mix unevenly, so look for your spot.",
  "Dojazd tylko latem, autem 4x4 albo autobusem. Za wjazd autem obowiązuje opłata i bywa potrzebna rezerwacja.",
  "Summer only, by 4x4 or bus. Cars pay a fee and may need a booked slot.")
p("hveravellir","Hveravellir","wild","highlands",64.8662,-19.5545,1,"paid","open",[6,9],"38","basic","4x4","500",None,
  "Kamienny basen przy polu geotermalnym na trasie Kjölur (F35), między lodowcami Langjökull i Hofsjökull.",
  "A stone pool by a geothermal field on the Kjölur route (F35), between the Langjökull and Hofsjökull glaciers.",
  "Źródła obok basenu wrzą. Drogę sprawdź na umferdin.is.","The springs next to the pool are boiling. Check the road at umferdin.is.")
p("landbrotalaug","Landbrotalaug","wild","west",64.8322,-22.3186,1,"free","open",None,"36-40","no","walk","",None,
  "Maleńka dziura w ziemi na 2-3 osoby, na początku półwyspu Snæfellsnes. Krótki spacer od miejsca do parkowania.",
  "A tiny hole in the ground for 2-3 people at the start of the Snæfellsnes peninsula. A short walk from the parking spot.",
  "Teren prywatny, w przeszłości zamykany. Jeśli zobaczysz zakaz, zawróć. Gdy ktoś się kąpie, poczekaj z daleka.",
  "Private land that has been closed in the past. If you see a no entry sign, turn back. If it is taken, wait at a distance.", q="64.8322,-22.3186")
p("gudrunarlaug","Guðrúnarlaug","wild","west",65.2464,-21.8053,1,"free","open",None,"38","basic","road","",None,
  "Odtworzony kamienny basen w Laugar w Sælingsdal, znany z Sagi o ludziach z Laxdal. Obok stoi mała chatka do przebrania się.",
  "A rebuilt stone pool at Laugar in Sælingsdalur, known from the Laxdæla saga. A small turf hut next to it works as a changing room.")
p("gudlaug","Guðlaug","wild","west",64.3157,-22.0690,0,"paid","open",None,"","basic","road","",None,
  "Trzypoziomowy basen wbudowany w falochron przy plaży Langisandur w Akranes, z widokiem na zatokę Faxaflói.",
  "A three-level pool built into the sea wall at Langisandur beach in Akranes, looking out over Faxaflói bay.",
  "Godziny są krótkie poza latem. Sprawdź je przed przyjazdem.","Hours are short outside summer. Check before you go.", q="Guðlaug Baths, Akranes, Iceland")
p("hellulaug","Hellulaug","wild","westfjords",65.5772,-23.1596,1,"free","open",None,"37-38","no","road","",None,
  "Kamienny basen tuż nad morzem, kilka kroków od drogi 60 koło Flókalundur. Z wody patrzysz prosto na Vatnsfjörður.",
  "A stone pool right by the sea, a few steps from road 60 near Flókalundur. You look straight out over Vatnsfjörður.",
  "Nie ma przebieralni ani toalety. Na parkingu bywa skrzynka na datki.","No changing room or toilet. There may be a donation box at the car park.")
p("krosslaug","Krosslaug (Birkimelur)","wild","westfjords",65.5197,-23.4056,1,"donation","open",None,"40-42","basic","road","",None,
  "Mały gorący basen z kamieni na brzegu Barðaströnd, a obok większy, chłodniejszy basen do pływania.",
  "A small hot stone pool on the Barðaströnd shore, next to a larger, cooler swimming pool.",
  "Opiekuje się nim miejscowy klub młodzieżowy, więc w sezonie może obowiązywać mała opłata.", "Looked after by a local youth club, so there may be a small fee in season.", q="65.5197,-23.4056")
p("reykjafjardarlaug","Reykjafjarðarlaug","wild","westfjords",65.6230,-23.4689,1,"donation","open",None,"","basic","road","",None,
  "Betonowy basen przy drodze 63 w Arnarfjörður, a kilka metrów wyżej naturalne, gorętsze oczko w trawie.",
  "A concrete pool by road 63 in Arnarfjörður, with a hotter natural pool in the grass a few metres above.",
  "Naturalne oczko bywa bardzo gorące, najpierw sprawdź wodę ręką. Zimą drogi w okolicy bywają nieprzejezdne.",
  "The natural pool can be very hot, test it with your hand first. Roads nearby may be impassable in winter.", q="65.6230,-23.4689")
p("pollurinn","Pollurinn","wild","westfjords",65.6491,-23.8946,1,"donation","open",None,"≤46","basic","road","",None,
  "Trzy betonowe baseny na zboczu, około 4 km od Tálknafjörður. Mieszkańcy przychodzą tu przez cały rok.",
  "Three concrete pots on a hillside about 4 km from Tálknafjörður. Locals come here all year round.",
  "Woda potrafi mieć ponad 45 °C. Do schłodzenia służy wąż z zimną wodą.","The water can be over 45 °C. Use the cold water hose to cool it.", q="65.6491,-23.8946")
p("drangsnes","Drangsnes Hot Pots","wild","westfjords",65.6882,-21.4482,1,"donation","open",None,"","basic","road","",None,
  "Trzy wanny na falochronie w środku wioski Drangsnes, prosto nad morzem. Przebieralnia z prysznicem jest po drugiej stronie drogi.",
  "Three tubs on the sea wall in the middle of Drangsnes village, right over the sea. The changing room with a shower is across the road.",
  "Umyj się przed wejściem. Biwakowanie jest zabronione.","Shower before you get in. Camping is not allowed.")
p("krossneslaug","Krossneslaug","wild","westfjords",66.0556,-21.5081,1,"paid","open",[6,9],"34-38","yes","road","",None,
  "Basen na kamienistej plaży na końcu drogi 643 w Strandir. Dalej jest już tylko ocean.",
  "A pool on a pebble beach at the end of road 643 in Strandir. After this there is only ocean.",
  "Długi dojazd szutrem, zimą droga nie jest odśnieżana.","A long gravel drive; the road is not cleared in winter.")
p("horgshlidarlaug","Hörgshlíðarlaug","wild","westfjords",65.8310,-22.6288,1,"free","permission",None,"37","basic","road","",None,
  "Mały betonowy basen nad samą wodą w Mjóifjörður, w jednym z najcichszych zakątków Fiordów Zachodnich.",
  "A small concrete pool at the water's edge in Mjóifjörður, one of the quietest corners of the Westfjords.",
  "Teren prywatny. Zapytaj o zgodę w gospodarstwie, zanim wejdziesz.","Private land. Ask at the farm before you get in.", q="65.8310,-22.6288")
p("grettislaug","Grettislaug","wild","north",65.8818,-19.7361,1,"paid","open",None,"","basic","road","",None,
  "Dwa kamienne baseny nad brzegiem Skagafjörður, z widokiem na wyspę Drangey. Według sagi grzał się tu Grettir po przepłynięciu fiordu.",
  "Two stone pools on the shore of Skagafjörður, looking towards Drangey island. In the saga, Grettir warmed up here after swimming the fjord.",
  "Końcówka drogi to dziurawy szuter.","The last stretch is a potholed gravel road.")
p("hauganes","Hauganes","wild","north",65.9237,-18.3056,0,"paid","open",None,"35-40","basic","road","1 000",None,
  "Gorące beczki na plaży w wiosce Hauganes, jedna w kształcie łodzi. Między kąpielami można wejść do morza.",
  "Hot tubs on the beach in Hauganes village, one of them shaped like a boat. You can dip in the sea in between.", q="Hauganes hot tubs, Iceland")
p("hoffell","Hoffell","wild","east",64.3965,-15.3418,1,"paid","open",None,"","basic","road","",None,
  "Kilka wanien wśród skał koło Höfn, niedaleko lodowca Hoffellsjökull.",
  "Several tubs among rocks near Höfn, not far from the Hoffellsjökull glacier.",
  "Zimą godziny są niepewne. Zadzwoń przed przyjazdem.","Winter hours are uncertain. Call before you go.", q="Hoffell Hot Tubs, Iceland")
p("laugavallalaug","Laugavallalaug","wild","highlands",65.0057,-15.7598,1,"free","open",[7,9],"","no","4x4","",None,
  "Ciepły wodospad spadający do małego basenu na wschodnim skraju Highlands, niedaleko kanionu Hafrahvammagljúfur.",
  "A warm waterfall dropping into a small pool on the eastern edge of the Highlands, near Hafrahvammagljúfur canyon.",
  "Dojazd tylko latem, autem 4x4. Woda pod wodospadem może być bardzo gorąca, sprawdź ją ręką.",
  "Summer only, 4x4 required. The water under the fall can be very hot, test it with your hand.", q="65.0057,-15.7598")
p("laugarfell","Laugarfell","wild","highlands",64.8858,-15.3520,0,"paid","open",[6,9],"37-44","yes","road","2 700",None,
  "Dwa kamienne baseny przy górskim schronisku, blisko szlaku wodospadów i góry Snæfell.",
  "Two stone pools at a highland hostel, close to a waterfall trail and Mt Snæfell.", q="Laugarfell Highland Hostel, Iceland")
p("laugafell","Laugafell","wild","highlands",65.0273,-18.3318,1,"paid","open",[7,9],"38","basic","4x4","",None,
  "Basen przy chatach turystycznych w środku wyspy, na północny wschód od Hofsjökull. Prawdziwe pustkowie.",
  "A pool by mountain huts in the middle of the island, north-east of Hofsjökull. True wilderness.",
  "Trasy F wymagają brodzenia przez rzeki.","The F-roads involve river crossings.", q="65.0273,-18.3318")
p("nautholsvik","Nauthólsvík","wild","sw",64.1213,-21.9279,1,"paid","open",None,"","yes","road","",None,
  "Miejska plaża w Reykjavíku z długą gorącą wanną. Miejscowi wchodzą najpierw do zimnego morza, a potem się grzeją.",
  "Reykjavík's city beach with a long hot tub. Locals go into the cold sea first, then warm up.",
  "Zimą obowiązuje mała opłata i krótsze godziny.","There is a small fee and shorter hours in winter.", q="Nauthólsvík Geothermal Beach, Reykjavík")
p("kvika","Kvika","wild","sw",64.1622,-22.0090,0,"free","open",None,"39","no","road","",None,
  "Miseczka na stopy wykuta w głazie na brzegu Seltjarnarnes, niedaleko latarni Grótta. Świetna na zachód słońca lub zorzę.",
  "A foot bath carved into a boulder on the shore of Seltjarnarnes, near Grótta lighthouse. Great for a sunset or northern lights.",
  "Tylko do moczenia stóp.","Feet only.", q="Kvika Footbath, Iceland")
# --- zamkniete / tylko do ogladania ---
p("fosslaug","Fosslaug","wild","north",65.4942,-19.3836,1,"free","closed",None,"","no","walk","",None,
  "Naturalny basen nad rzeką Svartá, obok wodospadu Reykjafoss.",
  "A natural pool by the Svartá river, next to Reykjafoss waterfall.",
  "Właściciel terenu zamknął dostęp do źródła i wodospadu w 2026 roku. Nie wchodź.",
  "The landowner closed access to the spring and the waterfall in 2026. Do not enter.")
p("djupavogskorin","Djúpavogskörin","wild","east",64.6533,-14.3421,1,"free","closed",None,"","no","road","",None,
  "Wanna przy drodze numer 1 koło Djúpivogur.","A tub by Route 1 near Djúpivogur.",
  "Zamknięte od 2023 roku. Nie mamy potwierdzenia ponownego otwarcia.","Closed since 2023. We have no confirmation that it has reopened.")
p("grjotagja","Grjótagjá","wild","north",65.6263,-16.8830,1,"free","look",None,"","no","road","",None,
  "Jaskinia lawowa z błękitną wodą koło Mývatn, znana z serialu telewizyjnego.",
  "A lava cave with blue water near Mývatn, known from a TV series.",
  "Kąpiel jest zabroniona, a woda potrafi być niebezpiecznie gorąca. Tylko do oglądania.",
  "Bathing is banned and the water can be dangerously hot. Look only.")
p("snorralaug","Snorralaug","wild","west",64.6637,-21.2911,1,"free","look",None,"","no","road","",None,
  "Średniowieczny basen Snorriego Sturlusona w Reykholt, jeden z najstarszych zabytków w kraju.",
  "The medieval pool of Snorri Sturluson in Reykholt, one of the oldest monuments in the country.",
  "Zabytek. Kąpiel jest zabroniona.","A protected monument. Bathing is not allowed.", q="Snorralaug, Reykholt, Iceland")
# --- baseny miejskie ---
p("laugardalslaug","Laugardalslaug","pool","sw",64.1458,-21.8803,1,"paid","open",None,"38-44","yes","road","1 500",None,
  "Największy basen w Reykjavíku: długi basen zewnętrzny, kilka gorących wanien o różnych temperaturach i parówka.",
  "Reykjavík's biggest pool: a long outdoor pool, hot tubs at different temperatures and a steam bath.",S,SE)
p("vesturbaejarlaug","Vesturbæjarlaug","pool","sw",64.1446,-21.9625,1,"paid","open",None,"38-44","yes","road","1 500",None,
  "Osiedlowy basen w zachodnim Reykjavíku. Tu najlepiej podejrzeć, jak Islandczycy spędzają wieczór w gorącej wannie.",
  "A neighbourhood pool in west Reykjavík. The best place to see how Icelanders spend an evening in the hot tub.",S,SE)
p("sundholl","Sundhöll Reykjavíkur","pool","sw",64.1418,-21.9207,1,"paid","open",None,"","yes","road","1 500",None,
  "Najstarszy basen miejski w Reykjavíku, z lat 30., z nową częścią zewnętrzną. Kilka minut pieszo od Hallgrímskirkja.",
  "Reykjavík's oldest public pool, from the 1930s, with a newer outdoor section. A few minutes' walk from Hallgrímskirkja.",S,SE)
p("borgarnes","Borgarnes","pool","west",64.5417,-21.9190,0,"paid","open",None,"","yes","road","",None,
  "Basen ze zjeżdżalniami nad fiordem, wygodny postój na trasie na północ.",
  "A pool with slides by the fjord, a handy stop on the way north.",S,SE,q="Sundlaugin Borgarnesi, Iceland")
p("stykkisholmur","Stykkishólmur","pool","west",65.0722,-22.7312,0,"paid","open",None,"","yes","road","",None,
  "Basen w porcie nad Breiðafjörður, znany z mineralnej wody w gorących wannach.",
  "A pool in the harbour town on Breiðafjörður, known for the mineral water in its hot tubs.",S,SE,q="Sundlaug Stykkishólms, Iceland")
p("isafjordur","Sundhöll Ísafjarðar","pool","westfjords",66.0745,-23.1268,0,"paid","open",None,"","yes","road","",None,
  "Mały kryty basen z gorącą wanną w centrum Ísafjörður. Dobry na niepogodę.",
  "A small indoor pool with a hot tub in the centre of Ísafjörður. Good for a rainy day.",S,SE,q="Sundhöll Ísafjarðar, Ísafjörður, Iceland")
p("bolungarvik","Bolungarvík","pool","westfjords",66.1554,-23.2532,1,"paid","open",None,"","yes","road","",None,
  "Kryty basen z gorącymi wannami i zjeżdżalnią na zewnątrz, 15 minut od Ísafjörður.",
  "An indoor pool with outdoor hot tubs and a slide, 15 minutes from Ísafjörður.",S,SE,q="Sundlaug Bolungarvíkur, Iceland")
p("sudureyri","Suðureyri","pool","westfjords",66.1300,-23.5250,0,"paid","open",None,"","yes","road","",None,
  "Odkryty basen ogrzewany wodą geotermalną w rybackiej wiosce, 20 minut od Ísafjörður przez tunel.",
  "An outdoor geothermal pool in a fishing village, 20 minutes from Ísafjörður through the tunnel.",S,SE,q="Sundlaug Suðureyrar, Túngata 8, Suðureyri, Iceland")
p("thingeyri","Þingeyri","pool","westfjords",65.8790,-23.4970,0,"paid","open",None,"","yes","road","",None,
  "Kryty basen z gorącą wanną nad Dýrafjörður, po drodze do wodospadu Dynjandi.",
  "An indoor pool with a hot tub on Dýrafjörður, on the way to Dynjandi waterfall.",S,SE,q="Sundlaugin Þingeyri, Iceland")
p("talknafjordur","Tálknafjörður","pool","westfjords",65.6276,-23.8175,0,"paid","open",None,"","yes","road","",None,
  "Odkryty basen 25 metrów z gorącymi wannami, blisko Pollurinn.",
  "A 25 metre outdoor pool with hot tubs, close to Pollurinn.",S,SE,q="Sundlaug Tálknafjarðar, Iceland")
p("patreksfjordur","Patreksfjörður","pool","westfjords",65.5940,-23.9900,0,"paid","open",None,"","yes","road","",None,
  "Basen z widokiem na fiord, dobry po dniu na klifach Látrabjarg i plaży Rauðisandur.",
  "A pool overlooking the fjord, good after a day at Látrabjarg cliffs and Rauðisandur beach.",S,SE,q="Brattahlíð, Patreksfjörður, Iceland")
p("hofsos","Hofsós","pool","north",65.8958,-19.4109,1,"paid","open",None,"","yes","road","",None,
  "Basen, którego krawędź zdaje się wpadać do Skagafjörður. Naprzeciwko widać wyspę Drangey.",
  "A pool whose edge seems to drop into Skagafjörður, with Drangey island across the water.",S,SE,q="Sundlaugin á Hofsósi, Iceland")
p("akureyri","Sundlaug Akureyrar","pool","north",65.6795,-18.0985,0,"paid","open",None,"","yes","road","",None,
  "Duży kompleks w centrum Akureyri: baseny, gorące wanny, parówka i długie zjeżdżalnie.",
  "A big complex in central Akureyri: pools, hot tubs, a steam bath and long slides.",S,SE,q="Sundlaug Akureyrar, Iceland")
p("egilsstadir","Egilsstaðir","pool","east",65.2600,-14.4040,0,"paid","open",None,"","yes","road","",None,
  "Basen z gorącymi wannami w największym mieście wschodniej Islandii.",
  "A pool with hot tubs in the largest town in East Iceland.",S,SE,q="Sundlaug Egilsstaða, Iceland")
p("vik","Vík í Mýrdal","pool","south",63.4190,-19.0110,0,"paid","open",None,"","yes","road","",None,
  "Mały basen z gorącą wanną, dobry na rozgrzewkę po czarnej plaży Reynisfjara.",
  "A small pool with a hot tub, good for warming up after the black beach at Reynisfjara.",S,SE,q="Sundlaug Vík í Mýrdal, Iceland")
# --- miejsca z OpenStreetMap ---
from places_extra import FIX, WILD, POOLS, POOLS_APPROX, TEMP, HOT
for i, name, reg, lat, lon, ok, fee, status, season, temp, ch, acc, price, pl, en, *n in WILD:
    p(i, name, "wild", reg, lat, lon, ok, fee, status, season, temp, ch, acc, price, None, pl, en, *n, q=f"{lat},{lon}" if ok else f"{name}, Iceland")
for i, name, reg, lat, lon, pl, en, *season in POOLS:
    p(i, name, "pool", reg, lat, lon, 1, "paid", "open", season[0] if season else None, "", "yes", "road", "", None, pl, en, S, SE, q=f"{lat},{lon}")
for i, name, reg, lat, lon, pl, en in POOLS_APPROX:
    p(i, name, "pool", reg, lat, lon, 0, "paid", "open", None, "", "yes", "road", "", None, pl, en, S, SE)
from unverified import rows
for u in rows():
    p(u["id"], u["name"], "spring", "westfjords", u["lat"], u["lon"], 0, "free", "check", None, u["temp"], "no", u["access"], "", None, u["pl"], u["en"],
      *(("Za gorące na kąpiel. Nie wkładaj ręki ani nogi.", "Too hot to bathe in. Do not put a hand or foot in.") if u["hot"] else
        ("Część wypływów parzy. Zacznij od sprawdzenia temperatury.", "Some of the outlets are scalding. Test the temperature first.") if u["hotpart"] else ("", "")), q=f"{u['lat']},{u['lon']}")
    P[-1]["year"], P[-1]["hot"], P[-1]["sure"] = u["year"], u["hot"], u["sure"]
assert TEMP.keys() <= {x["id"] for x in P}
for x in P:
    x["temp"] = TEMP.get(x["id"], x["temp"])
    if x["id"] in HOT:
        for l, t in zip(("pl", "en"), HOT[x["id"]]): x["note"][l] = (x["note"][l] + " " + t).strip()
    if x["id"] in FIX: x["lat"], x["lon"] = FIX[x["id"]]; x["exact"] = 1
assert FIX.keys() <= {x["id"] for x in P}
# Numery ofert GYG do widzetu ze zdjeciem (zdjecie wyswietla GYG, nic nie kopiujemy)
TOUR = {"hvammsvik": 535004, "reykjabod": 1320212}
PHOTOS = pathlib.Path(__file__).parent.parent / "app/assets/photos"
for x in P:
    m = re.search(r"-t(\d+)/$", x["ticket"] or "")
    x["tour"] = int(m[1]) if m else TOUR.get(x["id"])
    x["photo"] = (PHOTOS / f"{x['id']}.jpg").exists()
unknown = {f.stem for f in PHOTOS.glob("*.jpg")} - {x["id"] for x in P}
assert not unknown, f"zdjecia bez miejsca: {unknown}"
assert len({x["id"] for x in P}) == len(P)
for x in P: assert 63.3 < x["lat"] < 66.6 and -24.6 < x["lon"] < -13.4 and x["desc"]["pl"] and x["desc"]["en"]
out = pathlib.Path(__file__).parent.parent / "app/assets/places.js"
out.write_text('window.DATA=' + json.dumps(dict(checked="2026-12-23", places=P), ensure_ascii=False, separators=(",", ":")) + ";", "utf-8")
print(len(P), "miejsc;", sum(1 for x in P if x["ticket"]), "z biletem;", sum(1 for x in P if x["tour"]), "ze zdjeciem GYG;", sum(x["photo"] for x in P), "z wlasnym")
