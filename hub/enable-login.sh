#!/bin/bash
set -euo pipefail
APP="$HOME/Applications/Christmas Games Hub.app"
[ -x "$APP/Contents/MacOS/ChristmasGamesHub" ] || { echo "Build the hub first with hub/build.sh."; exit 1; }
LABEL=local.christmasgames.hub
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs/ChristmasGames"
python3 - "$APP" "$PLIST" <<'PY'
import plistlib,sys
from pathlib import Path
with open(sys.argv[2], 'wb') as f:
    plistlib.dump({'Label':'local.christmasgames.hub','ProgramArguments':['/usr/bin/open','-a',sys.argv[1]],'RunAtLoad':True,'LimitLoadToSessionType':'Aqua','StandardOutPath':str(Path.home()/'Library/Logs/ChristmasGames/hub-startup.log'),'StandardErrorPath':str(Path.home()/'Library/Logs/ChristmasGames/hub-startup.log')},f)
PY
plutil -lint "$PLIST"
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Christmas Games Hub will open at login."
