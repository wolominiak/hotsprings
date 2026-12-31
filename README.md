# Iceland Hot Springs

Android (min. 8.0), po polsku i angielsku. Interfejs: `app/assets`, powłoka: `app/src`.

- **Import OSM:** GitHub Actions raz w miesiącu odświeża `data/osm_candidates.json`. To tylko lista kandydatów, nic nie trafia samo do apki.
- **Trasa:** `tools/build_routes.py` (GitHub Actions, co kwartał) buduje `app/assets/routes.bin`, liczy ją `app/assets/route.js`. Nowa sieć dróg trafia do użytkowników z kolejną wersją apki.
- **Mapa offline:** `.github/workflows/offline-map.yml` co kwartał buduje plik i publikuje go w wydaniach, apka czyta `map/latest.json`.
- **Warunki:** `supabase/functions/hotsprings-now` (projekt Supabase `rabaty`): MET Norway, Vegagerðin, NOAA, z pamięcią w tabeli `hotsprings_cache`.
- **Zgłoszenia:** `db/hotsprings_reports.sql`, tabela w projekcie Supabase `rabaty`.
- **Do sprawdzenia:** niepotwierdzone źródła są w `tools/unverified.py`. Po sprawdzeniu przenieś miejsce do `places_extra.py`.
- **Miejsca:** edytuj `tools/make_places.py` i `tools/places_extra.py` (status, cena, link do biletu, opisy PL/EN).
- **Budowanie:** `BT=... ANDROID_JAR=... ./build.sh`, wynik w `build/`. Numer wersji: `VERSION_NAME`, `VERSION_CODE` (kod musi rosnąć przy każdej aktualizacji).
- **Aktualizacje:** `./release.sh` buduje APK i zapisuje go w `update/` razem z `latest.json`. Po wypchnięciu na `main` zainstalowane apki pokażą pasek z przyciskiem. Do sklepu buduj z `PLAY=1`, wtedy ten mechanizm znika.
- **Pobieranie:** https://github.com/wolominiak/hotsprings/raw/main/update/IcelandHotSprings.apk zawsze daje najnowszą wersję.
- **Klucz:** od 0.1.19 prywatny, poza repo (`~/.hotsprings/hotsprings.p12` i `haslo.txt`). Ten sam klucz trzeba wgrać do Google Play jako klucz podpisywania aplikacji, wtedy wersja z linku zaktualizuje się ze sklepu. Pakiet AAB do sklepu: `PLAY=1 BUNDLETOOL=... ./build.sh`. Polityka prywatności: `PRIVACY.md`, zasady dla zdjęć: `RULES.md`.
- **Linki GYG:** partner `JIO7LWL`, kampania `hotsprings_app`, zawsze w przeglądarce.
- **Zdjęcia:** płatne miejsca pokazują zdjęcie z widżetu GYG. Własne zdjęcie: zapisz je jako `app/assets/photos/<id>.jpg` (id z `make_places.py`, np. `hellulaug.jpg`, około 1200 px szerokości) i zbuduj. Trafi na górę karty i zastąpi widżet.
- **Mapa:** kafelki OpenStreetMap wystarczą do testów. Przed dużym ruchem trzeba przejść na płatnego lub własnego dostawcę.
- **Wygląd:** jasny, ciemny albo jak w telefonie (`theme.js`, `look()` w `app.js`, kolory w `app.css`). Kolor pinezki i wody oznacza temperaturę. Rysunki nagłówków tworzy `tools/make_scenes.py`. Ciemna mapa online to filtr `#night` w `index.html`, a offline osobna paleta w `offline.js`.
- **Zdjęcia od użytkowników:** `photos.js` (karta, wysyłanie, lista do akceptacji), `Shots.java` (aparat i galeria, zmniejszanie), `PhotoJob.java` (powiadomienia tylko na telefonie z `hotsprings_trusted`, sprawdza co około 15 minut), funkcja `supabase/functions/hotsprings-photo`, tabele w `db/hotsprings_photos.sql`. Nowe zdjęcie leży w prywatnym koszyku `hotsprings-wait`, a po akceptacji trafia do publicznego `hotsprings-photos`.
