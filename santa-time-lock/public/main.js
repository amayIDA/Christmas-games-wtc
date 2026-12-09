import { createController } from './controller.js'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildScene } from './scene.js'
import { sound } from './audio.js'
import { party } from './party.js'
import { reward, cancelReward, REWARD_SECONDS } from './reward.js'
import { CONFIG } from './config.js'

const $ = (s) => document.querySelector(s)
const sleigh = new Image()
sleigh.src = 'sleigh.png'
await Promise.all([sleigh.decode(), document.fonts.load('700 40px Montserrat'), document.fonts.load('400 40px Lobster')])

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
let ratio = Math.min(devicePixelRatio, 1.25)
renderer.setPixelRatio(ratio)
document.body.prepend(renderer.domElement)

const scene = new THREE.Scene()
// soft studio reflections for the metal frame and button; computed once
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.6
const set = buildScene(scene, sleigh, CONFIG.target)
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200)

// the camera is placed once per screen size and never moves during play
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  const fit = set.layout()
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const dist = Math.max(fit.h / 2 / half, fit.w / 2 / half / camera.aspect)
  camera.position.set(0, fit.y, dist)
  camera.lookAt(0, fit.y, 0)
}
addEventListener('resize', resize)
resize()

/* ---------- game ---------- */
const RED = '#ff3048', GREEN = '#27e676'
let state, startedAt = 0, stoppedAt = 0, lastTick = 0, backTimer, countTimer
let best = Number(sessionStorage.getItem('best') ?? Infinity)

function flash(kind) {
  const el = $('#flash')
  el.className = ''; void el.offsetWidth; el.className = kind
}

function ready() {
  state = 'ready'
  party.stop()
  cancelReward()
  clearTimeout(backTimer); clearTimeout(countTimer)
  set.reset(); set.big(null); set.color('xmas'); set.time(0)
  set.label('Your Time'); set.setButton('Tap to', 'Start')
  set.say(`Stop at exactly ${CONFIG.target.toFixed(2)}`, best === Infinity ? 'Hit the button to start the clock' : `★ Closest so far: ${best.toFixed(2)} s off`)
}

function countdown(n) {
  if (n <= 0) return start()
  state = 'countdown'
  set.big(n, ['green', 'blue', 'red'][(n - 1) % 3]); set.label('Get ready!')
  set.setButton('Get', 'Ready')
  set.say('Here we go…', 'The clock starts after the countdown', RED)
  sound.count()
  countTimer = setTimeout(() => countdown(n - 1), 850)
}

function start() {
  state = 'running'
  startedAt = performance.now(); lastTick = 0
  set.big(null); set.color('xmas'); set.time(0)
  set.label('Counting…'); set.setButton('Tap to', 'Stop')
  set.say('Count carefully…', 'Hit the button to lock the time')
  party.pop(innerWidth / 2, innerHeight * 0.4)
  set.press(RED); flash('white'); sound.start()
}

function stop(at) {
  stoppedAt = performance.now()
  // judge exactly what is shown on the display
  const seconds = Math.floor((Math.min(at - startedAt, CONFIG.maxSeconds * 1000) / 1000) * 100 + 1e-6) / 100
  const off = Math.abs(seconds - CONFIG.target)
  const win = off <= CONFIG.winWithin + 1e-9
  state = win ? 'win' : 'lose'
  if (off < best) { best = off; sessionStorage.setItem('best', best) }
  set.color(win ? 'green' : 'red'); set.time(seconds); set.setButton('Play', 'Again')
  if (win) {
    set.label('Perfect timing!', GREEN)
    set.say(off < 0.005 ? 'Perfect lock!' : 'You win!', "Santa's sleigh leaves on time", GREEN)
    flash('green'); sound.clunk()
    stoppedAt += REWARD_SECONDS * 1000 // presses wait for the celebration
    reward({
      title: 'Master of Time!', icon: Object.assign(new Image(), { src: 'star.png' }), sub: `Locked at ${seconds.toFixed(2)} seconds`,
      onReveal: () => { set.celebrate(); party.win(); sound.win() },
    })
  } else {
    const early = seconds < CONFIG.target
    set.label('Not quite!')
    set.say(off < 0.5 ? 'So close!' : early ? 'Too early!' : 'Too late!', `${off.toFixed(2)} s ${early ? 'before' : 'after'} ${CONFIG.target.toFixed(2)}`, RED)
    if (off < 0.5) party.pop(innerWidth / 2, innerHeight * 0.4) // a near miss still gets a little cheer
    set.fail(); flash('red'); sound.lose()
  }
  backTimer = setTimeout(ready, (CONFIG.resultSeconds + (win ? REWARD_SECONDS : 0)) * 1000)
}

/* ---------- input: any key, joystick button, click or touch is "the button" ---------- */
let lastPress = 0
function press(at = performance.now()) {
  if (at - lastPress < 200) return // contact bounce
  lastPress = at
  if (state === 'countdown') return
  if ((state === 'win' || state === 'lose') && at - stoppedAt < 1500) return // let the result be seen
  sound.click()
  if (state === 'running') { set.press(); stop(at) }
  else if (state === 'ready') { set.press(); countdown(CONFIG.countdown) }
  else { set.press(); ready() }
}

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return
  e.preventDefault()
  if (!e.repeat) press(e.timeStamp)
})
addEventListener('pointerdown', (e) => { e.preventDefault(); press(e.timeStamp) })
addEventListener('contextmenu', (e) => e.preventDefault())

// polled faster than the screen refreshes so the stop time stays accurate
const controller = createController()
setInterval(() => {
  if (controller().buttonPressed) press()
}, 8)

/* ---------- loop ---------- */
let last = performance.now(), slow = 0
function frame(now) {
  const raw = (now - last) / 1000
  const dt = Math.min(raw, 0.1)
  last = now

  // weak graphics: drop resolution once frames stay slow
  slow = raw > 1 / 35 && raw < 0.25 ? slow + dt : Math.max(0, slow - dt)
  if (slow > 2.5 && ratio > 0.7) { ratio = Math.max(0.7, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); slow = 0 }

  if (state === 'running') {
    const seconds = Math.max(0, (performance.now() - startedAt) / 1000)
    if (seconds >= CONFIG.maxSeconds) stop(startedAt + CONFIG.maxSeconds * 1000)
    else {
      set.time(CONFIG.hideTimeAfter && seconds > CONFIG.hideTimeAfter ? null : seconds)
      if (Math.floor(seconds) > lastTick) { lastTick = Math.floor(seconds); sound.tick() }
    }
  }

  set.update(dt, now / 1000, state)
  document.body.dataset.state = state
  renderer.render(scene, camera)
}
ready()
renderer.setAnimationLoop(frame)
$('#loading').remove()
