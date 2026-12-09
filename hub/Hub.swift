import AppKit
import IOKit.hid

struct Game {
    let folder: String
    let title: String
    let detail: String
    let instructions: String
    let port: Int
}
let games = [
    Game(folder: "santa-slot-machine", title: "Santa’s Slots", detail: "A little Christmas luck", instructions: "Pull down or press a button", port: 4202),
    Game(folder: "santa-time-lock", title: "Santa HQ Time Lock", detail: "Perfect timing wins", instructions: "Press to start. Press to stop.", port: 4203),
    Game(folder: "candy-cane-catch", title: "Candy Cane Catch", detail: "Catch something sweet", instructions: "Move the ring, then press to catch", port: 4204)
]
let resources = Bundle.main.resourceURL!
let configuredRoot = (try? String(contentsOf: resources.appendingPathComponent("GamesRoot.txt"), encoding: .utf8))?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
let gamesRoot = URL(fileURLWithPath: configuredRoot, isDirectory: true)
let gold = NSColor(calibratedRed: 1, green: 0.82, blue: 0.42, alpha: 1)
func text(_ string: String, rect: NSRect, size: CGFloat, color: NSColor, weight: NSFont.Weight = .regular, align: NSTextAlignment = .center) {
    let paragraph = NSMutableParagraphStyle(); paragraph.alignment = align
    string.draw(in: rect, withAttributes: [.font: NSFont.systemFont(ofSize: size, weight: weight), .foregroundColor: color, .paragraphStyle: paragraph])
}

final class Backdrop: NSView {
    override func draw(_ dirtyRect: NSRect) {
        NSGradient(colors: [NSColor(calibratedRed: 0.25, green: 0.025, blue: 0.06, alpha: 1), NSColor(calibratedRed: 0.055, green: 0.075, blue: 0.11, alpha: 1)])!.draw(in: bounds, angle: -65)
        for i in 0..<65 {
            let x = CGFloat((i * 137 + 29) % 997) / 997 * bounds.width
            let y = CGFloat((i * 233 + 71) % 991) / 991 * bounds.height
            NSColor.white.withAlphaComponent(i % 3 == 0 ? 0.25 : 0.10).setFill()
            NSBezierPath(ovalIn: NSRect(x: x, y: y, width: i % 3 == 0 ? 3 : 2, height: i % 3 == 0 ? 3 : 2)).fill()
        }
    }
}
final class GameCard: NSButton {
    override var isFlipped: Bool { false }
    let game: Game
    let number: Int
    var highlightedChoice = false { didSet { needsDisplay = true } }
    let art: NSImage?
    init(_ game: Game, number: Int) {
        self.game = game; self.number = number
        art = NSImage(contentsOf: gamesRoot.appendingPathComponent("\(game.folder)/public/title.png"))
        super.init(frame: .zero)
        title = game.title; isBordered = false; setButtonType(.momentaryPushIn)
        setAccessibilityLabel("Play \(game.title)")
        setAccessibilityHelp(game.instructions)
    }
    required init?(coder: NSCoder) { fatalError() }
    override func draw(_ dirtyRect: NSRect) {
        let box = bounds.insetBy(dx: 3, dy: 3)
        let path = NSBezierPath(roundedRect: box, xRadius: 25, yRadius: 25)
        NSColor(calibratedRed: highlightedChoice ? 0.34 : 0.16, green: highlightedChoice ? 0.11 : 0.08, blue: 0.10, alpha: 1).setFill(); path.fill()
        (highlightedChoice ? gold : NSColor.white.withAlphaComponent(0.16)).setStroke()
        path.lineWidth = highlightedChoice ? 3 : 1; path.stroke()
        if let art = art {
            let area = NSRect(x: 24, y: bounds.height * 0.44, width: bounds.width - 48, height: bounds.height * 0.43)
            let ratio = min(area.width / art.size.width, area.height / art.size.height)
            let size = NSSize(width: art.size.width * ratio, height: art.size.height * ratio)
            art.draw(in: NSRect(x: area.midX - size.width / 2, y: area.midY - size.height / 2, width: size.width, height: size.height))
        }
        let width = bounds.width
        text(String(number), rect: NSRect(x: 22, y: bounds.height - 44, width: 26, height: 25), size: 14, color: gold, weight: .bold)
        text(game.title, rect: NSRect(x: 12, y: bounds.height * 0.31, width: width - 24, height: 34), size: width < 300 ? 21 : 25, color: .white, weight: .bold)
        text(game.detail, rect: NSRect(x: 12, y: bounds.height * 0.24, width: width - 24, height: 27), size: 15, color: NSColor.white.withAlphaComponent(0.72))
        let playRect = NSRect(x: 26, y: 28, width: width - 52, height: 45)
        let play = NSBezierPath(roundedRect: playRect, xRadius: 12, yRadius: 12)
        (highlightedChoice ? gold : NSColor.white.withAlphaComponent(0.09)).setFill(); play.fill()
        text("Play  →", rect: NSRect(x: playRect.minX, y: playRect.minY + 10, width: playRect.width, height: 25), size: 17, color: highlightedChoice ? NSColor(calibratedWhite: 0.12, alpha: 1) : .white, weight: .semibold)
    }
}
final class HubWindow: NSWindow {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { true }
}

final class Joystick {
    let manager = IOHIDManagerCreate(kCFAllocatorDefault, IOOptionBits(kIOHIDOptionsTypeNone))
    var move: ((Int) -> Void)?
    var press: (() -> Void)?
    var connection: ((Int) -> Void)?
    var states: [String: Int] = [:]
    var count = 0
    func start() {
        let matches: [[String: Int]] = [
            [kIOHIDDeviceUsagePageKey: 1, kIOHIDDeviceUsageKey: 4],
            [kIOHIDDeviceUsagePageKey: 1, kIOHIDDeviceUsageKey: 5]
        ]
        IOHIDManagerSetDeviceMatchingMultiple(manager, matches as CFArray)
        let context = Unmanaged.passUnretained(self).toOpaque()
        IOHIDManagerRegisterDeviceMatchingCallback(manager, { ctx, _, _, _ in
            let owner = Unmanaged<Joystick>.fromOpaque(ctx!).takeUnretainedValue()
            owner.count += 1; owner.connection?(owner.count)
        }, context)
        IOHIDManagerRegisterDeviceRemovalCallback(manager, { ctx, _, _, _ in
            let owner = Unmanaged<Joystick>.fromOpaque(ctx!).takeUnretainedValue()
            owner.count = max(0, owner.count - 1); owner.states.removeAll(); owner.connection?(owner.count)
        }, context)
        IOHIDManagerRegisterInputValueCallback(manager, { ctx, _, _, value in
            Unmanaged<Joystick>.fromOpaque(ctx!).takeUnretainedValue().input(value)
        }, context)
        IOHIDManagerScheduleWithRunLoop(manager, CFRunLoopGetMain(), CFRunLoopMode.commonModes.rawValue)
        IOHIDManagerOpen(manager, IOOptionBits(kIOHIDOptionsTypeNone))
    }
    func input(_ value: IOHIDValue) {
        guard NSApp.isActive else { states.removeAll(); return }
        let element = IOHIDValueGetElement(value)
        let usage = IOHIDElementGetUsage(element), page = IOHIDElementGetUsagePage(element)
        let raw = IOHIDValueGetIntegerValue(value)
        let key = "\(Unmanaged.passUnretained(IOHIDElementGetDevice(element)).toOpaque()):\(IOHIDElementGetCookie(element))"
        let last = states[key] ?? 0
        if page == 9 {
            states[key] = raw == 0 ? 0 : 1
            if raw != 0 && last == 0 { press?() }
        } else if page == 1 && (usage == 0x30 || usage == 0x31) {
            let low = IOHIDElementGetLogicalMin(element), high = IOHIDElementGetLogicalMax(element)
            guard high > low else { return }
            let normalized = Double(raw - low) / Double(high - low) * 2 - 1
            let direction = normalized < -0.6 ? -1 : normalized > 0.6 ? 1 : 0
            states[key] = direction
            if direction != 0 && direction != last { move?(direction) }
        } else if page == 1 && usage == 0x39 {
            let hat = raw - IOHIDElementGetLogicalMin(element)
            let direction = (0...7).contains(hat) ? ([0, 6, 7].contains(hat) ? -1 : 1) : 0
            states[key] = direction
            if direction != 0 && direction != last { move?(direction) }
        }
    }
}

final class Hub: NSObject, NSApplicationDelegate {
    var window: HubWindow!
    var cards: [GameCard] = []
    var selected = 0
    var launching = false
    var launcher: Process?
    var monitor: Any?
    var status = NSTextField(labelWithString: "Move the joystick or use ← →. Press a button or Return to play.")
    let joystick = Joystick()
    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        let menu = NSMenu(); let item = NSMenuItem(); menu.addItem(item)
        let appMenu = NSMenu(); appMenu.addItem(withTitle: "Quit Christmas Games Hub", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"); item.submenu = appMenu; NSApp.mainMenu = menu
        let frame = NSScreen.main?.frame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        window = HubWindow(contentRect: frame, styleMask: [.borderless], backing: .buffered, defer: false)
        window.title = "Christmas Games Hub"
        window.isReleasedWhenClosed = false
        let background = Backdrop(frame: frame); window.contentView = background
        let content = NSStackView(); content.orientation = .vertical; content.alignment = .centerX; content.spacing = 16
        content.translatesAutoresizingMaskIntoConstraints = false; background.addSubview(content)
        func label(_ string: String, size: CGFloat, color: NSColor, weight: NSFont.Weight = .regular) -> NSTextField {
            let l = NSTextField(labelWithString: string); l.font = .systemFont(ofSize: size, weight: weight); l.textColor = color; l.alignment = .center; return l
        }
        content.addArrangedSubview(label("✦  SANTA HQ  ✦", size: 16, color: gold, weight: .bold))
        content.addArrangedSubview(label("Choose your Christmas game", size: frame.width < 1100 ? 34 : 44, color: .white, weight: .bold))
        content.addArrangedSubview(label("Three ways to play. Let the festivities begin.", size: 18, color: NSColor.white.withAlphaComponent(0.65)))
        let row = NSStackView(); row.orientation = .horizontal; row.distribution = .fillEqually; row.spacing = 22
        for (i, game) in games.enumerated() {
            let card = GameCard(game, number: i + 1); card.tag = i; card.target = self; card.action = #selector(pick(_:)); cards.append(card); row.addArrangedSubview(card); card.heightAnchor.constraint(equalTo: row.heightAnchor).isActive = true
        }
        content.addArrangedSubview(row)
        row.widthAnchor.constraint(equalTo: content.widthAnchor).isActive = true
        row.heightAnchor.constraint(equalToConstant: min(450, frame.height * 0.51)).isActive = true
        status.font = .systemFont(ofSize: 15); status.textColor = gold; status.alignment = .center
        content.addArrangedSubview(status)
        content.addArrangedSubview(label("Click a card  ·  Keys 1–3 select a game  ·  Esc or ⌘Q to quit", size: 13, color: NSColor.white.withAlphaComponent(0.5)))
        NSLayoutConstraint.activate([
            content.centerXAnchor.constraint(equalTo: background.centerXAnchor), content.centerYAnchor.constraint(equalTo: background.centerYAnchor),
            content.widthAnchor.constraint(equalToConstant: min(1200, frame.width - 90))
        ])
        updateSelection()
        monitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self = self, !event.modifierFlags.contains(.command), !event.modifierFlags.contains(.control), !event.modifierFlags.contains(.option) else { return event }
            if self.launching { return nil }
            switch event.keyCode {
            case 123, 126: self.navigate(-1)
            case 124, 125: self.navigate(1)
            case 36, 49, 76: self.launch(self.selected)
            case 53: NSApp.terminate(nil)
            default:
                if let n = Int(event.charactersIgnoringModifiers ?? ""), (1...3).contains(n) { self.selected = n - 1; self.updateSelection() }
                else { return event }
            }
            return nil
        }
        joystick.move = { [weak self] direction in self?.navigate(direction) }
        joystick.press = { [weak self] in guard let self = self else { return }; self.launch(self.selected) }
        joystick.connection = { [weak self] count in
            guard let self = self, !self.launching else { return }
            self.status.stringValue = count > 0 ? "Joystick connected  ·  Move to choose. Press a button to play." : "Connect a joystick, or use ← → and Return to play."
        }
        joystick.start()
        NSApp.presentationOptions = [.autoHideDock, .autoHideMenuBar]
        window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
        if let arg = CommandLine.arguments.firstIndex(of: "--launch"), CommandLine.arguments.indices.contains(arg + 1), let index = games.firstIndex(where: { $0.folder == CommandLine.arguments[arg + 1] }) {
            DispatchQueue.main.async { self.launch(index) }
        }
    }
    func navigate(_ direction: Int) { guard !launching else { return }; selected = (selected + direction + games.count) % games.count; updateSelection() }
    func updateSelection() { for (i, card) in cards.enumerated() { card.highlightedChoice = i == selected } }
    @objc func pick(_ sender: NSButton) { selected = sender.tag; updateSelection(); launch(selected) }
    func launch(_ index: Int) {
        guard !launching else { return }
        let game = games[index]
        let script = gamesRoot.appendingPathComponent("\(game.folder)/start.command")
        guard FileManager.default.isExecutableFile(atPath: script.path) else { showError("The game launcher is missing or cannot run at:\n\(script.path)"); return }
        launching = true
        status.stringValue = "Opening \(game.title)…"
        for card in cards { card.isEnabled = false }
        let logFolder = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/ChristmasGames", isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: logFolder, withIntermediateDirectories: true)
            let logURL = logFolder.appendingPathComponent("\(game.folder).log")
            FileManager.default.createFile(atPath: logURL.path, contents: nil)
            let log = try FileHandle(forWritingTo: logURL)
            let process = Process(); process.executableURL = URL(fileURLWithPath: "/usr/bin/nohup")
            process.arguments = ["/bin/bash", script.path]; process.currentDirectoryURL = script.deletingLastPathComponent()
            process.standardInput = FileHandle.nullDevice; process.standardOutput = log; process.standardError = log
            var env = ProcessInfo.processInfo.environment; env["PATH"] = "/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin"; process.environment = env
            try process.run(); launcher = process; try? log.close()
            waitForGame(game, process: process, remaining: 300)
        } catch { showError("Could not start \(game.title): \(error.localizedDescription)") }
    }
    func waitForGame(_ game: Game, process: Process, remaining: Int) {
        var request = URLRequest(url: URL(string: "http://127.0.0.1:\(game.port)/__health")!); request.timeoutInterval = 1
        URLSession.shared.dataTask(with: request) { data, _, _ in
            let health = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: String] }
            DispatchQueue.main.async {
                if health?["game"] == game.folder && health?["root"] == gamesRoot.appendingPathComponent(game.folder).path {
                    // The launcher is detached from this app and continues after the hub quits.
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { NSApp.terminate(nil) }
                } else if !process.isRunning || remaining <= 0 {
                    self.showError("\(game.title) could not start. Check its log in ~/Library/Logs/ChristmasGames, then try again.")
                } else {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.waitForGame(game, process: process, remaining: remaining - 1) }
                }
            }
        }.resume()
    }
    func showError(_ message: String) {
        launching = false; for card in cards { card.isEnabled = true }
        status.stringValue = "Choose a game to try again."
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert(); alert.messageText = "Couldn’t open the game"; alert.informativeText = message; alert.addButton(withTitle: "OK"); alert.runModal()
    }
}

if CommandLine.arguments.contains("--self-test") {
    guard !configuredRoot.isEmpty, games.count == 3 else { fatalError("Missing game configuration") }
    for game in games {
        precondition(FileManager.default.isExecutableFile(atPath: gamesRoot.appendingPathComponent("\(game.folder)/start.command").path))
        precondition(NSImage(contentsOf: gamesRoot.appendingPathComponent("\(game.folder)/public/title.png")) != nil)
    }
    print("PASS: all three launchers and game artwork found at \(gamesRoot.path)")
} else {
    let app = NSApplication.shared
    let delegate = Hub(); app.delegate = delegate; app.run()
}
