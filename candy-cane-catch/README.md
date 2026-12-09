# Catch the Candy Cane

3D catching game for landscape screens: a red sparkle wall of falling Christmas characters. On Mac, double-click **start.command** and quit with **Command+Q**. On Windows, double-click `start.bat` and quit with **Alt+F4**.

## Controls
- **Joystick** (or arrow keys / WASD): move the gold ring.
- **Any joystick button** (or Space): catch what is inside the ring. It turns green over a candy cane.
- Only candy canes score; catching anything else loses a point. Reach 30 before the time runs out.

The game window must be in front for the joystick to register. On a USB joystick board, wire
the button to a numbered K connector, not MODE.

## Tuning
`public/config.js`: round length, target score, points, penalty, fall speed, how forgiving a catch is.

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
