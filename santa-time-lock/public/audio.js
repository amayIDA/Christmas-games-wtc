// All sound is synthesised, so there are no audio files to load.
let ctx

function tone(freq, length, { at = 0, type = 'sine', volume = 0.18, to } = {}) {
  ctx ??= new AudioContext()
  ctx.resume()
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

export const sound = {
  count() { tone(660, 0.18, { type: "square", volume: 0.12 }); tone(1320, 0.1, { volume: 0.08 }) },
  click() { tone(220, 0.09, { type: 'square', to: 80, volume: 0.2 }) },
  start() { tone(180, 0.7, { type: 'triangle', to: 900 }); [0.1, 0.25, 0.4].forEach((at, i) => tone(1300 + i * 220, 0.35, { at, volume: 0.07 })) },
  tick() { tone(1200, 0.05, { type: 'square', volume: 0.04 }) },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { tone(f, 0.5, { at: i * 0.12 }); tone(f * 2.76, 0.2, { at: i * 0.12, volume: 0.05 }) }) },
  clunk() { tone(150, 0.3, { type: 'square', to: 40, volume: 0.3 }); tone(900, 0.4, { volume: 0.1 }) },
  lose() { tone(320, 0.3, { type: 'sawtooth', to: 240, volume: 0.12 }); tone(230, 0.55, { at: 0.25, type: 'sawtooth', to: 110, volume: 0.12 }) },
}
