#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
APP="$HOME/Applications/Christmas Games Hub.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
swiftc -O -swift-version 5 -framework AppKit -framework IOKit Hub.swift -o "$APP/Contents/MacOS/ChristmasGamesHub"
GAMES="$HOME/Library/Application Support/ChristmasGames/Games"
mkdir -p "$GAMES"
for GAME in santa-slot-machine santa-time-lock candy-cane-catch; do
  ditto --noextattr "$ROOT/$GAME" "$GAMES/$GAME"
done
printf '%s\n' "$GAMES" > "$APP/Contents/Resources/GamesRoot.txt"
ICONSET=$(mktemp -d)/Hub.iconset
mkdir -p "$ICONSET"
swift Icon.swift "$ICONSET/icon_512x512@2x.png"
for SIZE in 16 32 128 256 512; do
  sips -z "$SIZE" "$SIZE" "$ICONSET/icon_512x512@2x.png" --out "$ICONSET/icon_${SIZE}x${SIZE}.png" >/dev/null
  if [ "$SIZE" != 512 ]; then
    DOUBLE=$((SIZE * 2))
    sips -z "$DOUBLE" "$DOUBLE" "$ICONSET/icon_512x512@2x.png" --out "$ICONSET/icon_${SIZE}x${SIZE}@2x.png" >/dev/null
  fi
done
iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/Hub.icns"
rm -rf "$(dirname "$ICONSET")"
python3 - "$APP" <<'PY'
import plistlib,sys
from pathlib import Path
app=Path(sys.argv[1])
with (app/'Contents/Info.plist').open('wb') as f:
    plistlib.dump({'CFBundleName':'Christmas Games Hub','CFBundleDisplayName':'Christmas Games Hub','CFBundleIdentifier':'local.christmasgames.hub','CFBundleExecutable':'ChristmasGamesHub','CFBundlePackageType':'APPL','CFBundleIconFile':'Hub.icns','CFBundleShortVersionString':'1.0','CFBundleVersion':'1','LSMinimumSystemVersion':'13.0','NSHighResolutionCapable':True,'NSHumanReadableCopyright':'Christmas Games'},f)
PY
codesign --force --sign - "$APP"
ln -sfn "$APP" "$ROOT/Christmas Games Hub.app"
"$APP/Contents/MacOS/ChristmasGamesHub" --self-test
