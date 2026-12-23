# Iceland Hot Springs

Android (min. 8.0), po polsku i angielsku. Interfejs: `app/assets`, powłoka: `app/src`.

- **Miejsca:** edytuj `tools/make_places.py` (status, cena, link do biletu, opisy PL/EN).
- **Budowanie:** `BT=... ANDROID_JAR=... ./build.sh`, wynik w `build/`. Numer wersji: `VERSION_NAME`, `VERSION_CODE` (kod musi rosnąć przy każdej aktualizacji).
- **Klucz:** `keys/test.keystore` służy tylko do testów. Do Google Play potrzebny jest osobny klucz, poza repo, i pakiet AAB.
- **Linki GYG:** partner `JIO7LWL`, kampania `hotsprings_app`, zawsze w przeglądarce.
- **Mapa:** kafelki OpenStreetMap wystarczą do testów. Przed dużym ruchem trzeba przejść na płatnego lub własnego dostawcę.
