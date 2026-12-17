#!/bin/bash
# Builds MyDaySky.apk with Ubuntu's own packages:
#   apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange openjdk-21-jdk-headless
# KEY=keystore file and PASS=its password sign it. Keep both private: an update needs the same key.
set -e
cd "$(dirname "$0")"
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar; OUT=${OUT:-/tmp/mydaysky}; CODE=${CODE:-1}; NAME=${NAME:-1.0}
rm -rf "$OUT"; mkdir -p "$OUT"/{gen,classes,assets/web}
cp ../docs/{index.html,app.js,prayers.js,style.css,font.woff2,icon.svg,icon-192.png,icon-180.png,manifest.webmanifest} "$OUT/assets/web/"
P="--min-sdk-version 26 --target-sdk-version 35 --version-code $CODE --version-name $NAME"
aapt package -f -m -J "$OUT/gen" -M AndroidManifest.xml -S res -I $JAR $P
javac -nowarn -Xlint:none -source 8 -target 8 -bootclasspath $JAR -d "$OUT/classes" "$OUT"/gen/com/digitalqalam/mydaysky/R.java src/com/digitalqalam/mydaysky/*.java
dalvik-exchange --dex --min-sdk-version=26 --output="$OUT/classes.dex" "$OUT/classes"
aapt package -f -M AndroidManifest.xml -S res -A "$OUT/assets" -I $JAR $P -0 arsc -F "$OUT/raw.apk"
(cd "$OUT" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/raw.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --min-sdk-version 26 --out "$OUT/MyDaySky.apk" "$OUT/aligned.apk"
echo "$OUT/MyDaySky.apk"
