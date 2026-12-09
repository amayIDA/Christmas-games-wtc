// Change these, then reload.
export const CONFIG = {
  target: 10, // seconds
  countdown: 3, // 3-2-1 before the clock starts; 0 starts at once
  winWithin: 0.1, // a stop this close to the target wins (0.1 = 9.90 to 10.10)
  hideTimeAfter: 0, // 0 = always show the running time; e.g. 3 hides it after 3 s (much harder)
  maxSeconds: 20, // the timer stops itself here
  resultSeconds: 7, // how long the result stays before the start screen
}
