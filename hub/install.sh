#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$(cd .. && pwd)"
APP="$HOME/Applications/Christmas Games Hub.app"
GAMES="$HOME/Library/Application Support/ChristmasGames/Games"

if [ "$(uname -m)" != arm64 ]; then
  echo "Building the Hub for this Mac (requires Xcode command-line tools)..."
  exec bash ./build.sh
fi

mkdir -p "$HOME/Applications" "$GAMES"
for GAME in santa-slot-machine santa-time-lock candy-cane-catch; do
  ditto --noextattr "$ROOT/$GAME" "$GAMES/$GAME"
done
ditto -x -k "Christmas Games Hub.zip" "$HOME/Applications"
printf '%s\n' "$GAMES" > "$APP/Contents/Resources/GamesRoot.txt"
codesign --force --sign - "$APP"
"$APP/Contents/MacOS/ChristmasGamesHub" --self-test
ln -sfn "$APP" "$ROOT/Christmas Games Hub.app"
echo "To open the Hub at login, run hub/Enable automatic startup.command."
