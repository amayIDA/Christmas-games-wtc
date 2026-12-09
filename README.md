# Christmas Games WTC

Three Christmas games with a native macOS Hub for choosing a game using a USB joystick, keyboard, or mouse.

- **Santa’s Slots** — 3D slot machine with Christmas icons.
- **Santa HQ Time Lock** — stop the timer at the right moment.
- **Candy Cane Catch** — move the ring and catch a prize.

All game source files, artwork, audio, launchers, controller tests, and Hub source code are included. The slot machine includes the fix for flickering snowy mountain peaks.

## Install the Hub on a Mac

1. Clone this repository or download and unzip it.
2. Double-click **Install Hub.command**. This installs the included Apple Silicon Hub app and copies all three games into `~/Library/Application Support/ChristmasGames/Games`. On an Intel Mac, it builds the Hub from source using Xcode command-line tools instead.
3. Open **Christmas Games Hub.app** from this folder or `~/Applications`.
4. To open the Hub automatically when you log in, double-click **hub/Enable automatic startup.command**. To turn this off, use **hub/Disable automatic startup.command**.

Installation does not enable automatic startup until you choose that step. Re-run the installer after pulling game updates. The included `hub/Christmas Games Hub.zip` contains the compiled Apple Silicon macOS app; the installer configures its paths for the current Mac.

The native Hub requires macOS 13 or later. Chrome is recommended for fullscreen play; Edge, Brave, and Chromium are also supported. First launch needs internet if Node.js or game dependencies are missing; each game launcher installs them locally. Subsequent launches work offline.

## Play a game directly

In any game folder, double-click `start.command` on macOS or `start.bat` on Windows. The native Hub and login startup are macOS-only.

For development with Node.js 18 or later:

```sh
cd santa-slot-machine  # or santa-time-lock / candy-cane-catch
npm ci
npm start
```

Game URLs:

| Game | Local URL |
| --- | --- |
| Santa’s Slots | http://127.0.0.1:4202 |
| Santa HQ Time Lock | http://127.0.0.1:4203 |
| Candy Cane Catch | http://127.0.0.1:4204 |

Game rules and odds can be edited in each game's `public/config.js`. See each game's README for controls and joystick diagnostics.

## Hub source and checks

The Swift source, icon generator, build script, and startup scripts are in `hub/`. To rebuild and install from source, run `bash hub/build.sh` with Xcode command-line tools installed. See [hub/README.md](hub/README.md).

Run controller checks from the repository root:

```sh
node --test tests/controller.test.mjs
```

Dependencies, downloaded Node.js runtimes, logs, and local machine files are excluded from Git. Package lockfiles are included so dependencies can be restored with `npm ci`.
