#!/usr/bin/env bash
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); cd "$D"
: "${ANDROID_JAR:?Path to Android SDK 35 android.jar}"
: "${ANDROID_BUILDTOOLS:?Path to Android build-tools containing aapt2 and d8}"
: "${ECJ_JAR:?Path to Eclipse compiler JAR}"
mkdir -p out/classes
java -jar "$ECJ_JAR" -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d out/classes $(find src -name '*.java')
"$ANDROID_BUILDTOOLS/d8" --min-api 28 --lib "$ANDROID_JAR" --output out $(find out/classes -name '*.class')
"$ANDROID_BUILDTOOLS/aapt2" compile --dir res -o out/resources.zip
"$ANDROID_BUILDTOOLS/aapt2" link -o out/manifest.apk -I "$ANDROID_JAR" -R out/resources.zip --auto-add-overlay --manifest AndroidManifest.xml --min-sdk-version 28 --target-sdk-version 35
