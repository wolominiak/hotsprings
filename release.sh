#!/usr/bin/env bash
# Buduje wersje i przygotowuje ja do aktualizacji w apce. Potem: git add -A && git commit && git push
set -euo pipefail; cd "$(dirname "$0")"
./build.sh
APK=$(ls build/IcelandHotSprings-*.apk); rm -rf update; mkdir update; cp "$APK" update/
cp "$APK" update/IcelandHotSprings.apk # staly link do udostepniania, zawsze najnowsza wersja
CODE=$("${BT:-$ANDROID_HOME/build-tools/35.0.0}/aapt2" dump badging "$APK" | sed -n "s/.*versionCode='\([0-9]*\)'.*/\1/p" | head -1)
NAME=$(basename "$APK" .apk); NAME=${NAME#IcelandHotSprings-}
printf '{"versionCode":%s,"versionName":"%s","file":"%s","sha256":"%s"}\n' "$CODE" "$NAME" "$(basename "$APK")" "$(sha256sum "$APK" | cut -d' ' -f1)" > update/latest.json
cat update/latest.json
