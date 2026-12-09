// Celebration layer: big flipping confetti, long ribbon streamers, sunburst and shock rings.
// Drawn on its own canvas over the game, and only while something is on screen.
const COLORS = ['#ff2f45', '#22e06f', '#3aa8ff', '#ffd36a', '#ffffff', '#ff5fb0']
const DARK = ['#b3101f', '#0f9a48', '#1d6fc4', '#c9922b', '#c9d4e6', '#c22e7c']
const TAU = Math.PI * 2

const canvas = document.createElement('canvas')
canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20'
document.body.append(canvas)
const g = canvas.getContext('2d')

let W = 0, H = 0, U = 1 // U scales sizes and speeds with screen height
function size() {
  W = canvas.width = innerWidth
  H = canvas.height = innerHeight
  U = H / 800
}
addEventListener('resize', size)
size()

let bits = [], ribbons = [], rings = [], timers = [], running = false, last = 0
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = () => Math.floor(Math.random() * COLORS.length)

function confetti(x, y, count, angle, spread, speed) {
  for (let i = 0; i < count && bits.length < 420; i++) {
    const a = angle + rnd(-spread, spread), v = speed * rnd(0.35, 1) * U
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: rnd(12, 24) * U, h: rnd(7, 15) * U, c: pick(), shape: i % 9 === 0 ? 'star' : i % 5 === 0 ? 'dot' : 'card', flip: rnd(0, TAU), spin: rnd(-6, 6), turn: rnd(0, TAU), life: rnd(3.5, 6) })
  }
}
function streamers(x, y, count, angle, spread, speed) {
  for (let i = 0; i < count && ribbons.length < 34; i++) {
    const a = angle + rnd(-spread, spread), v = speed * rnd(0.5, 1) * U
    ribbons.push({ pts: Array.from({ length: 24 }, () => ({ x, y })), vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(), w: rnd(8, 14) * U, phase: rnd(0, TAU), life: rnd(4, 6.5) })
  }
}

function star(r) {
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, d = i % 2 ? r * 0.45 : r
    g.lineTo(Math.cos(a) * d, Math.sin(a) * d)
  }
  g.fill()
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  g.clearRect(0, 0, W, H)

  timers = timers.filter((t) => { t.in -= dt; if (t.in > 0) return true; t.run(); return false })

  rings = rings.filter((r) => {
    r.t += dt / 0.6
    if (r.t >= 1) return false
    g.globalAlpha = 1 - r.t
    g.strokeStyle = r.color
    g.lineWidth = 14 * U * (1 - r.t)
    g.beginPath(); g.arc(r.x, r.y, (30 + r.t * r.size) * U, 0, TAU); g.stroke()
    return true
  })

  g.lineCap = g.lineJoin = 'round'
  ribbons = ribbons.filter((r) => {
    r.life -= dt
    const head = r.pts[0], drag = Math.pow(0.25, dt)
    r.vx = r.vx * drag + Math.sin(now / 300 + r.phase) * 260 * U * dt
    r.vy = r.vy * drag + 520 * U * dt
    head.x += r.vx * dt
    head.y += r.vy * dt
    const seg = 13 * U
    for (let i = 1; i < r.pts.length; i++) { // each link trails the one before and sags a little
      const p = r.pts[i], q = r.pts[i - 1]
      p.y += 70 * U * dt
      const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy)
      if (d > seg) { p.x = q.x + (dx / d) * seg; p.y = q.y + (dy / d) * seg }
    }
    if (r.life <= 0 || r.pts[r.pts.length - 1].y > H + 40) return false
    g.globalAlpha = Math.min(1, r.life)
    const edge = r.pts.map((p, i) => {
      const turn = i * 0.5 - now / 160 + r.phase
      const next = r.pts[i + 1] || p, prev = r.pts[i - 1] || p
      const dx = next.x - prev.x, dy = next.y - prev.y, d = Math.hypot(dx, dy) || 1
      const taper = 1 - (i / r.pts.length) * 0.6
      const half = r.w * 0.62 * taper * (0.2 + 0.8 * Math.abs(Math.cos(turn)))
      const x = p.x + Math.sin(turn) * 9 * U, y = p.y
      return { x, y, ox: (-dy / d) * half, oy: (dx / d) * half, face: Math.cos(turn) }
    })
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1], b = edge[i]
      g.fillStyle = g.strokeStyle = b.face > 0 ? COLORS[r.c] : DARK[r.c]
      g.lineWidth = 1 // seals the seams between pieces
      g.beginPath()
      g.moveTo(a.x + a.ox, a.y + a.oy); g.lineTo(b.x + b.ox, b.y + b.oy)
      g.lineTo(b.x - b.ox, b.y - b.oy); g.lineTo(a.x - a.ox, a.y - a.oy)
      g.closePath(); g.fill(); g.stroke()
    }
    return true
  })

  bits = bits.filter((b) => {
    b.life -= dt
    const drag = Math.pow(0.2, dt)
    b.vx = b.vx * drag + Math.sin(b.flip * 0.7) * 90 * U * dt
    b.vy = b.vy * drag + 560 * U * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.flip += b.spin * dt
    b.turn += b.spin * 0.4 * dt
    if (b.life <= 0 || b.y > H + 30) return false
    const face = Math.cos(b.flip)
    g.save()
    g.globalAlpha = Math.min(1, b.life)
    g.translate(b.x, b.y)
    g.rotate(b.turn)
    g.scale(1, Math.max(0.12, Math.abs(face)))
    g.fillStyle = face > 0 ? COLORS[b.c] : DARK[b.c]
    if (b.shape === 'star') star(b.w * 0.8)
    else if (b.shape === 'dot') { g.beginPath(); g.arc(0, 0, b.h * 0.7, 0, TAU); g.fill() }
    else g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h)
    g.restore()
    return true
  })
  g.globalAlpha = 1

  running = bits.length > 0 || ribbons.length > 0 || rings.length > 0 || timers.length > 0
  if (running) requestAnimationFrame(frame)
  else g.clearRect(0, 0, W, H)
}
function wake() {
  if (running) return
  running = true
  last = performance.now()
  requestAnimationFrame(frame)
}
const later = (seconds, run) => timers.push({ in: seconds, run })

export const party = {
  // small burst at a point on the screen, for a catch or a start
  pop(x = W / 2, y = H / 2) {
    confetti(x, y, 45, -Math.PI / 2, Math.PI, 650)
    rings.push({ x, y, t: 0, size: 190, color: '#ffe9a8' })
    wake()
  },
  // the full show: corner cannons, streamers, then confetti rain
  win() {
    const cannons = () => {
      confetti(0, H, 85, -1.05, 0.4, 1900); confetti(W, H, 85, Math.PI + 1.05, 0.4, 1900)
      streamers(0, H, 7, -1.1, 0.35, 1900); streamers(W, H, 7, Math.PI + 1.1, 0.35, 1900)
    }
    cannons()
    later(0.9, cannons)
    for (let i = 0; i < 14; i++) later(0.5 + i * 0.22, () => {
      confetti(rnd(0, W), -20, 10, Math.PI / 2, 0.6, 220)
      if (i % 2) streamers(rnd(W * 0.08, W * 0.92), -30, 1, Math.PI / 2, 0.5, 300)
    })
    wake()
  },
  stop() { bits = []; ribbons = []; rings = []; timers = [] },
}
