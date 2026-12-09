# Christmas Games Hub

Open **Christmas Games Hub.app** in the ChristmasGames folder or in your user Applications folder.
It also opens automatically when you log in.

- Click a game card to play.
- With a USB joystick: move left/right or up/down to select, then press a numbered button.
- With the keyboard: use the arrow keys or 1–3 to select, then Return or Space to play.
- Esc or Command+Q closes the hub. Command+Q quits a running game.

After a selection, the hub starts that game's existing launcher in the background and
quits once the game server is ready. No Terminal window is needed. The hub does not
reopen after you quit the game; reopen the app to choose another game.

The hub uses its installed game files in `~/Library/Application Support/ChristmasGames/Games`.
The original folders in Downloads can still be launched independently. To apply later
changes from those folders to the hub, rebuild it with `hub/build.sh`.
Game startup logs are saved in `~/Library/Logs/ChristmasGames`.

To disable login startup, double-click **Disable automatic startup.command** in this folder.
To enable it again, double-click **Enable automatic startup.command**.

## Maintenance

`build.sh` compiles the native AppKit application, generates its icon, copies the games into Application Support, installs it at
`~/Applications/Christmas Games Hub.app`, and adds a shortcut in ChristmasGames.
Requires Xcode command-line tools. The compiled application does not require Xcode,
Python, or Swift to run. Games still use their existing Node.js launchers.

`enable-login.sh` registers the `local.christmasgames.hub` LaunchAgent in the current
user's GUI session. It runs at login without restarting after game selection.

The hub reads USB joystick/gamepad HID events directly. It does not capture keyboards
or mice through HID or request Input Monitoring access.
