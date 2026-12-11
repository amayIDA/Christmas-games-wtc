// Change these to tune the game, then reload.
export const CONFIG = {
  winChance: 0.05, // 1 in 20 spins on average: three matching NICE icons
  naughtyChance: 0.08, // three matching NAUGHTY icons (a funny result, not a win)
  nearMissChance: 0.4, // of the other spins, how often two icons match
  triesPerPlayer: 3, // the turn ends early on a win
  idleSeconds: 25, // back to the start screen when nobody plays
}

// file names in public/icons
export const NICE = ['gold-star', 'gift', 'bell', 'candy-cane', 'snowflake', 'halo', 'bow', 'gingerbread']
export const NAUGHTY = ['coal', 'elf', 'broken-ornament', 'tangled-lights', 'cracked-cane', 'warning', 'upside-gift', 'cheeky']
