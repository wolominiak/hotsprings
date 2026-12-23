#!/usr/bin/env bash
# Buduje build/IcelandHotSprings-<wersja>.apk. Wymaga JDK 17+, python3 oraz Android build-tools i platformy.
# BT = katalog build-tools, ANDROID_JAR = android.jar platformy 35
set -euo pipefail; cd "$(dirname "$0")"
VERSION_NAME=${VERSION_NAME:-0.1.0}; VERSION_CODE=${VERSION_CODE:-1}
BT=${BT:-$ANDROID_HOME/build-tools/35.0.0}; ANDROID_JAR=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
KEYSTORE=${KEYSTORE:-keys/test.keystore}; KEYSTORE_PASS=${KEYSTORE_PASS:-android}; KEY_ALIAS=${KEY_ALIAS:-test}
python3 tools/make_places.py
rm -rf build; mkdir -p build/{gen,classes,dex}
"$BT/aapt2" compile --dir app/res -o build/res.zip
"$BT/aapt2" link -I "$ANDROID_JAR" --manifest app/AndroidManifest.xml -A app/assets --java build/gen --min-sdk-version 26 --target-sdk-version 35 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" -o build/base.apk build/res.zip
javac -nowarn -source 11 -target 11 -classpath "$ANDROID_JAR" -d build/classes $(find app/src build/gen -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$ANDROID_JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../base.apk classes.dex)
OUT=build/IcelandHotSprings-$VERSION_NAME.apk
"$BT/zipalign" -f -p 4 build/base.apk "$OUT"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KEYSTORE_PASS" --ks-key-alias "$KEY_ALIAS" "$OUT"
"$BT/apksigner" verify --print-certs "$OUT" | head -1; ls -l "$OUT"
