#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bash hub/install.sh
printf '\nHub installed. Open Christmas Games Hub.app to play.\n'
