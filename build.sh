#!/usr/bin/env bash
# Buduje build/IcelandHotSprings-<wersja>.apk. Wymaga JDK 17+, python3 oraz Android build-tools i platformy.
# BT = katalog build-tools, ANDROID_JAR = android.jar platformy 35
set -euo pipefail; cd "$(dirname "$0")"
VERSION_NAME=${VERSION_NAME:-0.1.19}; VERSION_CODE=${VERSION_CODE:-20}
BT=${BT:-$ANDROID_HOME/build-tools/35.0.0}; ANDROID_JAR=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
# klucz jest prywatny i nie ma go w repo: hotsprings.p12 i haslo.txt w katalogu KEYDIR
KEYDIR=${KEYDIR:-$HOME/.hotsprings}; KEYSTORE=$KEYDIR/hotsprings.p12; KEY_ALIAS=hotsprings
[ -f "$KEYSTORE" ] && [ -f "$KEYDIR/haslo.txt" ] || { echo "Brak klucza w $KEYDIR (hotsprings.p12, haslo.txt)"; exit 1; }
python3 tools/make_places.py
rm -rf build; mkdir -p build/{classes,dex,gen/com/vesturlabs/hotsprings}
# PLAY=1 wylacza wlasne aktualizacje i ich uprawnienie (wymog Google Play)
UPDATES=true; cp app/AndroidManifest.xml build/AndroidManifest.xml
if [ "${PLAY:-0}" = 1 ]; then UPDATES=false; sed -i '/REQUEST_INSTALL_PACKAGES/d' build/AndroidManifest.xml; fi
echo "package com.vesturlabs.hotsprings; final class BuildConfig { static final boolean UPDATES = $UPDATES; static final int VERSION_CODE = $VERSION_CODE; }" > build/gen/com/vesturlabs/hotsprings/BuildConfig.java
"$BT/aapt2" compile --dir app/res -o build/res.zip
"$BT/aapt2" link -I "$ANDROID_JAR" --manifest build/AndroidManifest.xml -A app/assets --java build/gen --min-sdk-version 26 --target-sdk-version 35 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -o build/base.apk build/res.zip
javac -nowarn -source 11 -target 11 -classpath "$ANDROID_JAR" -d build/classes $(find app/src build/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../base.apk classes.dex)
OUT=build/IcelandHotSprings-$VERSION_NAME.apk
"$BT/zipalign" -f -p 4 build/base.apk "$OUT"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "file:$KEYDIR/haslo.txt" --ks-key-alias "$KEY_ALIAS" "$OUT"
"$BT/apksigner" verify --print-certs "$OUT" | head -1; ls -l "$OUT"
