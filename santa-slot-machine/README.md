# Santa's Slots

3D Christmas slot machine. On Mac, double-click **start.command** and quit with **Command+Q**. On Windows, double-click `start.bat` and quit with **Alt+F4**.

## Controls
- USB joystick: pull down, or press any button
- Keyboard / arcade encoder: Down arrow, Space or Enter
- Touch: tap the button or swipe down

## Tuning
`public/config.js`: win chance, tries per player, idle time. The result of each spin is
chosen from these odds first, then the reels land on it.

## Icons
`public/icons/*.png` were cut from the supplied icon sheet after a 4x Real-ESRGAN upscale. Replace any file with a sharper
one (square PNG, transparent background, same name) and reload.

## Mac startup and USB joystick check

Double-click `start.command` to open fullscreen in Chrome (also supports Edge, Brave,
or Chromium). A normal browser opens as a fallback; keep its Terminal window open.
Node.js and dependencies are installed locally if needed; those first-time downloads
need internet. Once installed, the games run offline. Each game uses its own port and
browser profile, so the three games can be launched independently. Reopening a running
game reuses its server. Quit with Command+Q; the launcher stops its server automatically.

Plug in the USB joystick, bring the game to the front, and press a numbered button
once so the browser discovers it. Double-click **joystick-test.command** to check
live directions, buttons, connection and raw axes. Select **Play game** to continue.
Standard gamepads, USB arcade sticks using X/Y axes or a POV hat on axis 9, and USB
encoders sending keyboard keys are supported. Unplugging and reconnecting resets
held buttons. Wire arcade buttons to numbered connectors, not MODE.

For server diagnostics, run `./start.command noopen` in Terminal; Control+C stops it.
