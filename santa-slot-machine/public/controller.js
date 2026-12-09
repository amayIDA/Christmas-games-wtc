// Shared controller behavior, kept in each game so its folder remains portable.
const HAT = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]
export function getPads() {
  try { return Array.from(navigator.getGamepads?.() || []).filter(p => p && p.connected !== false) }
  catch { return [] }
}
export function decodePad(pad) {
  const axis = i => Number.isFinite(pad.axes[i]) && Math.abs(pad.axes[i]) > 0.25 ? pad.axes[i] : 0
  let x = axis(0), y = axis(1)
  const buttons = []
  pad.buttons.forEach((b, i) => {
    if (!b.pressed) return
    if (pad.mapping === 'standard' && i >= 12 && i <= 15) {
      x += i === 14 ? -1 : i === 15 ? 1 : 0
      y += i === 12 ? -1 : i === 13 ? 1 : 0
    } else buttons.push(i)
  })
  // USB arcade encoders can expose a POV hat on axis 9; values outside [-1,1] mean neutral.
  const hat = pad.axes[9]
  if (Number.isFinite(hat) && Math.abs(hat) <= 1.05) {
    const step = Math.round((hat + 1) * 3.5)
    if (step >= 0 && step < 8 && Math.abs(hat - (-1 + step * 2 / 7)) < 0.08) {
      x += HAT[step][0]; y += HAT[step][1]
    }
  }
  return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), buttons }
}
export function createController() {
  const previous = new Map()
  return () => {
    let x = 0, y = 0, buttonPressed = false, downPressed = false
    const seen = new Set()
    for (const pad of getPads()) {
      const key = `${pad.index}:${pad.id}`
      seen.add(key)
      const input = decodePad(pad), last = previous.get(key)
      x += input.x; y += input.y
      buttonPressed ||= input.buttons.some(i => !last?.buttons.includes(i))
      downPressed ||= input.y > 0.6 && !(last?.y > 0.6)
      previous.set(key, input)
    }
    for (const key of previous.keys()) if (!seen.has(key)) previous.delete(key)
    if (document.hidden) return { x: 0, y: 0, buttonPressed: false, downPressed: false }
    // Consume the splash-dismissal press so it cannot also start a round.
    const splash = document.querySelector('#splash')
    if (buttonPressed || downPressed) dispatchEvent(new Event('joystickinput'))
    if (splash) return { x: 0, y: 0, buttonPressed: false, downPressed: false }
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), buttonPressed, downPressed }
  }
}
