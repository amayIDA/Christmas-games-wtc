// All sound is synthesised, so there are no audio files to load.
let ctx

export function wake() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
}

function tone(freq, at, length, { type = 'sine', volume = 0.15, to } = {}) {
  if (!ctx) return
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + length)
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t); osc.stop(t + length)
}

const bell = (f, at, v = 0.12) => { tone(f, at, 0.6, { volume: v }); tone(f * 2.76, at, 0.25, { volume: v / 3 }) }

export const sound = {
  start() { tone(120, 0, 1.6, { type: 'triangle', to: 900, volume: 0.12 }); [0.2, 0.5, 0.8, 1.1, 1.4].forEach((t, i) => bell(1200 + i * 180, t, 0.07)) },
  lever() { tone(300, 0, 0.35, { type: 'sawtooth', to: 70, volume: 0.1 }) },
  tick() { tone(900 + Math.random() * 200, 0, 0.04, { type: 'square', volume: 0.025 }) },
  stop(i) { tone(170, 0, 0.18, { type: 'square', to: 60, volume: 0.18 }); bell(660 + i * 220, 0.02) },
  win() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, i * 0.12, 0.16)) },
  naughty() { [400, 360, 300].forEach((f, i) => tone(f, i * 0.22, 0.25, { type: 'sawtooth', to: f * 0.8, volume: 0.09 })) },
  miss() { tone(440, 0, 0.25, { volume: 0.1 }); tone(330, 0.2, 0.4, { volume: 0.1 }) },
}
