// Synthesised sounds, so there are no audio files to load.
let ctx

function tone(freq, length, { at = 0, type = 'sine', to, volume = 0.15 } = {}) {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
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
  swing() { tone(260, 0.18, { type: 'triangle', to: 620, volume: 0.08 }) },
  catch() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.25, { at: i * 0.06 })) },
  gold() { [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, 0.35, { at: i * 0.07 })) },
  coal() { tone(220, 0.4, { type: 'sawtooth', to: 70, volume: 0.18 }) },
  drop() { tone(150, 0.12, { to: 90, volume: 0.08 }) },
  count() { tone(660, 0.18, { type: 'square', volume: 0.1 }) },
  go() { tone(1320, 0.4, { volume: 0.18 }) },
  end() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { at: i * 0.15 })) },
}
