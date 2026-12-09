// Change these, then reload.
export const CONFIG = {
  seconds: 30, // length of one round
  target: 30, // score needed to win
  perCane: 3, // points for each candy cane (30 / 3 = 10 canes to win)
  wrongPenalty: 1, // points lost for catching anything else; 0 = no penalty
  caneShare: 0.4,  // share of falling items that are candy canes
  fallSpeed: 2, // how fast everything falls
  moveSpeed: 16, // how fast the joystick moves the catcher
  catchRadius: 1.7, // how close the catcher must be (higher = easier)
  resultSeconds: 9,
}
