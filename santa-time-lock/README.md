# Santa HQ Time Lock

Stop the clock at exactly 10.00. On Mac, double-click **start.command** and quit with **Command+Q**. On Windows, double-click `start.bat` and quit with **Alt+F4**.

## The button
Any keyboard key, joystick button, mouse click or touch counts as a press.
Set a programmable USB button to **Space** or **Enter**. Do not use a combination such as
Alt+Tab: Windows takes it and switches away from the game.

A button wired to a USB joystick board must be on a numbered K connector (not MODE),
and the game window must be in front for presses to register.

To see what a button sends, start the game and open `http://127.0.0.1:4203/detect.html`.

## Tuning
`public/config.js`: target, how close wins, whether the running time is hidden, and the
3-2-1 countdown before the clock starts (`countdown: 0` starts on the first press).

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
