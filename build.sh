#!/usr/bin/env bash
# Buduje build/IcelandHotSprings-<wersja>.apk. Wymaga JDK 17+, python3 oraz Android build-tools i platformy.
# BT = katalog build-tools, ANDROID_JAR = android.jar platformy 36
# PLAY=1: pakiet do Google Play (build/*.aab), potrzebny jeszcze BUNDLETOOL = bundletool-all.jar
set -euo pipefail; cd "$(dirname "$0")"
VERSION_NAME=${VERSION_NAME:-1.0.1}; VERSION_CODE=${VERSION_CODE:-22}
BT=${BT:-$ANDROID_HOME/build-tools/36.0.0}; ANDROID_JAR=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-36/android.jar}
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
"$BT/aapt2" link -I "$ANDROID_JAR" --manifest build/AndroidManifest.xml -A app/assets --java build/gen --min-sdk-version 26 --target-sdk-version 36 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -o build/base.apk build/res.zip
SRC=app/src
if [ "${PLAY:-0}" = 1 ]; then # w sklepie nie moze byc nawet kodu wlasnych aktualizacji
  cp -r app/src build/src; SRC=build/src
  echo 'package com.vesturlabs.hotsprings; final class Updater { Updater(android.app.Activity a, android.webkit.WebView w) {} void check(boolean b) {} void install() {} void onResume() {} void close() {} }' > build/src/com/vesturlabs/hotsprings/Updater.java
fi
javac -nowarn -source 11 -target 11 -classpath "$ANDROID_JAR" -d build/classes $(find "$SRC" build/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output build/dex $(find build/classes -name '*.class')
if [ "${PLAY:-0}" = 1 ]; then
  AAB=build/IcelandHotSprings-$VERSION_NAME.aab
  "$BT/aapt2" link --proto-format -I "$ANDROID_JAR" --manifest build/AndroidManifest.xml -A app/assets --min-sdk-version 26 --target-sdk-version 36 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -o build/proto.apk build/res.zip
  mkdir -p build/module && (cd build/module && unzip -q ../proto.apk && mkdir -p manifest dex && mv AndroidManifest.xml manifest/ && cp ../dex/classes.dex dex/ && zip -q -r ../base.zip .)
  java -jar "$BUNDLETOOL" build-bundle --modules=build/base.zip --output="$AAB"
  jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$KEYSTORE" -storepass:file "$KEYDIR/haslo.txt" "$AAB" "$KEY_ALIAS" >/dev/null
  jarsigner -verify "$AAB" | grep -i verified; java -jar "$BUNDLETOOL" validate --bundle="$AAB" >/dev/null; ls -l "$AAB"; exit 0
fi
(cd build/dex && zip -q ../base.apk classes.dex)
OUT=build/IcelandHotSprings-$VERSION_NAME.apk
"$BT/zipalign" -f -p 4 build/base.apk "$OUT"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "file:$KEYDIR/haslo.txt" --ks-key-alias "$KEY_ALIAS" "$OUT"
"$BT/apksigner" verify --print-certs "$OUT" | head -1; ls -l "$OUT"
