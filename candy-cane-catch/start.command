#!/bin/bash
# Double-click to play. Command+Q quits. "test" opens the USB joystick check.
# "noopen" runs only the server until Control+C (useful for diagnostics).
set -o pipefail
cd "$(dirname "$0")" || exit 1
PORT=4204
GAME_ID="candy-cane-catch"
MODE="${1:-play}"
URL="http://127.0.0.1:$PORT/"
SERVER=""
WAKE=""
TEMP=""
say() { printf '%s\n' "$*"; }
fail() { say ""; say "Something went wrong: $*"; [ -t 0 ] && read -r -p "Press Return to close."; exit 1; }
cleanup() {
  if [ -n "$SERVER" ]; then kill "$SERVER" 2>/dev/null; wait "$SERVER" 2>/dev/null; fi
  [ -n "$WAKE" ] && kill "$WAKE" 2>/dev/null
  [ -n "$TEMP" ] && rm -rf "$TEMP"
  return 0
}
trap cleanup EXIT
trap 'exit 0' INT TERM HUP
case "$MODE" in
  play|noopen) ;;
  test) URL="${URL}joystick.html" ;;
  *) fail "Usage: start.command [test|noopen]" ;;
esac
say ""; say "  Falling Candy Cane Catch"; say ""

# Finder does not inherit your Terminal PATH. Also recognize the bundled Codex Node.
export PATH="$PWD/.node-mac/bin:/opt/homebrew/bin:/usr/local/bin:$PATH:/Applications/ChatGPT.app/Contents/Resources"
node_ok() { command -v node >/dev/null 2>&1 && node -e "process.exit(+process.versions.node.split('.')[0]>=18?0:1)" >/dev/null 2>&1; }
if ! node_ok; then
  say "[1/3] Installing Node.js locally (first run needs internet)..."
  ARCH=x64; [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = "1" ] && ARCH=arm64
  BASE="https://nodejs.org/dist/latest-v22.x"
  TEMP=$(mktemp -d) || fail "could not create a temporary folder"
  curl -fsSL --connect-timeout 15 --max-time 60 "$BASE/SHASUMS256.txt" -o "$TEMP/sums" || fail "could not reach nodejs.org"
  FILE=$(awk -v arch="$ARCH" '$2 ~ "^node-v[0-9.]+-darwin-" arch "\\.tar\\.gz$" { print $2; exit }' "$TEMP/sums")
  [ -n "$FILE" ] || fail "could not find Node.js for this Mac"
  curl -fL --connect-timeout 15 --max-time 300 "$BASE/$FILE" -o "$TEMP/$FILE" || fail "Node.js download failed"
  (cd "$TEMP" && awk -v file="$FILE" '$2 == file' sums | shasum -a 256 -c -) || fail "Node.js checksum did not match"
  mkdir -p .node-mac || fail "could not create .node-mac"
  tar -xzf "$TEMP/$FILE" -C .node-mac --strip-components=1 || fail "could not unpack Node.js"
  hash -r
  node_ok || fail "Node.js will not run. Install it from https://nodejs.org and try again."
fi
say "[1/3] Node.js ready"
for f in three/build/three.module.js @fontsource/cinzel/package.json @fontsource/montserrat/package.json @fontsource/lobster/package.json; do
  if [ ! -f "node_modules/$f" ]; then
    command -v npm >/dev/null 2>&1 || fail "Dependencies are missing. Install Node.js with npm from https://nodejs.org, then try again."
    say "[2/3] Installing dependencies (first run needs internet)..."
    npm install --omit=dev --no-audit --no-fund || fail "npm install failed"
    break
  fi
done
say "[2/3] Dependencies ready"

# Reuse only this game's server. Never terminate an unrelated app on its port.
health() { curl -fsS --connect-timeout 1 --max-time 2 "http://127.0.0.1:$PORT/__health" 2>/dev/null; }
EXPECTED=$(node -p 'JSON.stringify({ game: process.argv[1], root: process.cwd() })' "$GAME_ID")
if [ "$(health)" = "$EXPECTED" ]; then
  say "[3/3] Game is already running. Reopening it..."
else
  say "[3/3] Starting..."
  node server.js &
  SERVER=$!
  READY=0
  for ((i=0; i<60; i++)); do
    kill -0 "$SERVER" 2>/dev/null || fail "Port $PORT is busy or the server failed. Close the other copy and try again."
    if [ "$(health)" = "$EXPECTED" ]; then READY=1; break; fi
    sleep 0.25
  done
  [ "$READY" = 1 ] || fail "the game server did not become ready"
fi
if [ "$MODE" = noopen ]; then
  say "Server ready at $URL — Control+C stops it."
  if [ -n "$SERVER" ]; then wait "$SERVER"; else say "Using the already running server."; fi
  exit $?
fi
BROWSER=""
for app in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  for location in "/Applications" "$HOME/Applications"; do
    if [ -x "$location/$app.app/Contents/MacOS/$app" ]; then BROWSER="$location/$app.app/Contents/MacOS/$app"; break 2; fi
  done
done
say ""; say "Press a joystick button once to activate it. Command+Q quits."
if [ -n "$BROWSER" ]; then
  # A separate profile keeps the game independent of normal browser windows.
  "$BROWSER" --kiosk --autoplay-policy=no-user-gesture-required --no-first-run --no-default-browser-check \
    --disable-background-mode --disable-pinch --overscroll-history-navigation=0 --disable-features=Translate \
    --user-data-dir="$HOME/Library/Application Support/SantaHQ/kiosk-$PORT" "$URL" >/dev/null 2>&1 &
  GAME=$!
  caffeinate -dims -w "$GAME" 2>/dev/null &
  WAKE=$!
  wait "$GAME"
  RESULT=$?
  [ "$RESULT" = 0 ] || fail "The browser could not open (code $RESULT). Quit the game's browser and try again."
else
  say "Chrome is recommended for fullscreen and joystick play. Opening the default browser."
  open "$URL" || fail "could not open the browser"
  caffeinate -dims -w "$$" 2>/dev/null &
  WAKE=$!
  read -r -p "Keep this Terminal open. Press Return here to stop the game."
fi
