#!/bin/bash
LABEL=local.christmasgames.hub
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
rm -f "$HOME/Library/LaunchAgents/$LABEL.plist"
printf '%s\n' 'Christmas Games Hub automatic startup is disabled. You can still open the app manually.'
