import { createController } from './controller.js'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildSet, giftBox, REEL_Y, REEL_X } from './machine.js'
import { CONFIG, NICE, NAUGHTY } from './config.js'
import { sound, wake } from './audio.js'
import { party } from './party.js'
import { reward } from './reward.js'

const $ = (s) => document.querySelector(s)
const SYMBOLS = [...NICE, ...NAUGHTY]
// alternate nice and naughty around the strip so the reels look mixed
const STRIP = NICE.flatMap((n, i) => [n, NAUGHTY[i]])
const N = STRIP.length

const images = await Promise.all(STRIP.map((name) => new Promise((ok, fail) => {
  const img = new Image()
  img.onload = () => ok(img); img.onerror = () => fail(new Error(`missing icon ${name}`)); img.src = `icons/${name}.png`
})))
await Promise.all(['400 100px Lobster', '700 30px Montserrat'].map((f) => document.fonts.load(f)))

/* ---------- renderer ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
let ratio = Math.min(devicePixelRatio, 1.25)
renderer.setPixelRatio(ratio)
renderer.toneMapping = THREE.ACESFilmicToneMapping
document.body.prepend(renderer.domElement)

const scene = new THREE.Scene()
const pmrem = new THREE.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.55
const key = new THREE.DirectionalLight('#fff0d8', 1.6)
key.position.set(6, 14, 10)
const rim = new THREE.DirectionalLight('#7fa8ff', 1.1)
rim.position.set(-10, 8, -6)
scene.add(key, rim)

const set = buildSet(scene, images)
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200)

/* ---------- camera shots: what to look at, how much must fit, and from which angle ---------- */
const SHOTS = {
  far: { at: [7.4, 6.4, 0], w: 30, h: 22, yaw: 0, pitch: 0.2 },
  ready: { at: [0.35, 6.2, 0.5], w: 8.8, h: 15, yaw: 0.14, pitch: 0.1 },
  lever: { at: [2.4, 6.8, 0.8], w: 6.5, h: 9, yaw: 0.55, pitch: 0.08 },
  reels: { at: [0, REEL_Y, 1.5], w: 5, h: 5, yaw: 0, pitch: 0 },
  win: { at: [0, 3.8, 2], w: 10, h: 18, yaw: -0.2, pitch: 0.36 },
}
const cam = { at: new THREE.Vector3(), dist: 30, yaw: 0, pitch: 0 }
let move = null

function resolve(shot) {
  const s = typeof shot === 'string' ? SHOTS[shot] : shot
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const dist = Math.max(s.h / 2 / half, s.w / 2 / half / camera.aspect)
  return { at: new THREE.Vector3(...s.at), dist, yaw: s.yaw, pitch: s.pitch }
}

let currentShot = 'far'
function shoot(shot, seconds = 1) {
  currentShot = shot
  move = { from: { ...cam, at: cam.at.clone() }, to: resolve(shot), t: 0, seconds }
}

function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  Object.assign(cam, resolve(currentShot))
  move = null
}
addEventListener('resize', resize)
resize()

/* ---------- tiny tween helper driven by the render loop ---------- */
const tweens = []
const tween = (seconds, step) => new Promise((done) => tweens.push({ t: 0, seconds, step, done }))
const wait = (seconds) => tween(seconds, () => {})
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)

/* ---------- game ---------- */
let state = 'attract', tries = 0, idle = 0, prizes = []
const ui = { title: $('#title'), hud: $('#hud'), result: $('#result') }

function screen(name) {
  for (const [key, el] of Object.entries(ui)) el.classList.toggle('show', key === name)
}
const cinema = (on) => document.body.classList.toggle('cinema', on)
function flash() {
  const el = $('#flash')
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go')
}

function clearPrizes() {
  prizes.forEach((p) => scene.remove(p))
  prizes = []
}

function toAttract() {
  state = 'attract'
  party.stop()
  clearPrizes(); cinema(false); screen('title'); shoot('far', 1.6)
}

function toReady() {
  state = 'ready'; idle = 0
  clearPrizes(); cinema(false); screen('hud'); shoot('ready', 0.9)
  $('#tries').textContent = `Try ${CONFIG.triesPerPlayer - tries + 1} of ${CONFIG.triesPerPlayer}`
}

async function start() {
  if (state !== 'attract') return
  state = 'intro'; tries = CONFIG.triesPerPlayer
  wake(); sound.start(); screen(null); cinema(true); flash()
  shoot('lever', 1.5)
  await wait(1.7)
  toReady()
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

function outcome() {
  const roll = Math.random()
  if (roll < CONFIG.winChance) { const s = pick(NICE); return [s, s, s] }
  if (roll < CONFIG.winChance + CONFIG.naughtyChance) { const s = pick(NAUGHTY); return [s, s, s] }
  const a = pick(SYMBOLS), b = pick(SYMBOLS.filter((s) => s !== a))
  if (Math.random() < CONFIG.nearMissChance) return [a, a, b]
  return [a, b, pick(SYMBOLS.filter((s) => s !== a && s !== b))]
}

function spinReel(reel, symbol, seconds, index) {
  const from = reel.pos
  // land exactly on the chosen symbol after several full turns
  const to = Math.ceil((from + N * (2 + index)) / N) * N + STRIP.indexOf(symbol)
  let last = from
  return tween(seconds, (k) => {
    const overshoot = 1.1
    const e = 1 + (overshoot + 1) * (k - 1) ** 3 + overshoot * (k - 1) ** 2 // ease out with a small bounce
    reel.set(from + (to - from) * e)
    if (index === 2 && Math.floor(reel.pos) !== Math.floor(last)) sound.tick()
    last = reel.pos
  })
}

async function pull() {
  if (state !== 'ready') return
  state = 'spinning'; tries--
  wake(); sound.lever(); screen(null); cinema(true)
  shoot('lever', 0.35)
  await tween(0.45, (k) => set.setLever(ease(k)))
  const result = outcome()
  shoot('reels', 0.9)
  const spins = set.reels.map((reel, i) => spinReel(reel, result[i], 2.2 + i * 1.1, i).then(() => {
    sound.stop(i)
    // lean toward the next reel still spinning
    if (i < 2) shoot({ at: [REEL_X[i + 1] * 0.45, REEL_Y, 1.5], w: 4.4 - i * 0.5, h: 4.4 - i * 0.5, yaw: REEL_X[i + 1] * 0.08, pitch: 0 }, 0.9)
  }))
  await tween(0.7, (k) => set.setLever(1 - ease(k)))
  await Promise.all(spins)
  shoot('reels', 0.4)
  await wait(0.7)
  await reveal(result)
}

function dropPrizes() {
  const colors = ['#b3121b', '#1f6b35', '#e9e0cf', '#2c5f9e', '#b3121b']
  colors.forEach((color, i) => {
    const gift = giftBox(color, 0.8)
    gift.visible = false
    scene.add(gift); prizes.push(gift)
    wait(i * 0.28).then(() => {
      gift.visible = true
      const x = ((i % 3) - 1) * 0.75
      tween(1.1, (k) => {
        const s = k * k // slides faster as it goes
        gift.position.set(x * (0.5 + k * 0.6), 3.15 - 2.2 * s, 1.5 + 3.9 * s + (i > 2 ? -0.5 * k : 0))
        gift.rotation.set(0.55 * (1 - k), k * (i - 2) * 0.6, 0)
      })
    })
  })
}

async function reveal(result) {
  const won = result[0] === result[1] && result[1] === result[2]
  const nice = won && NICE.includes(result[0])
  const naughty = won && !nice
  flash()
  if (nice) {
    sound.start(); cinema(false); shoot('win', 1.4)
    await reward({
      title: 'Nice List Hero!', sub: 'Three in a row. You did it!', icon: images[STRIP.indexOf(result[0])],
      onReveal: () => { sound.win(); set.confetti.burst(); party.win() },
    })
    dropPrizes(); await wait(1.2)
  }
  else { if (naughty) party.pop(innerWidth / 2, innerHeight * 0.4); naughty ? sound.naughty() : sound.miss(); shoot('ready', 1); await wait(0.9) }

  const again = !nice && tries > 0
  $('#resultTitle').textContent = nice ? "You're on the Nice List!" : naughty ? 'Cheeky! Naughty List!' : again ? 'So close!' : 'Merry Christmas!'
  $('#resultText').textContent = nice ? 'Three in a row. Collect your prize!' : again ? `${tries} ${tries === 1 ? 'try' : 'tries'} left` : 'Thanks for playing'
  // reuse the pictures loaded at start-up, so the result never waits on the server
  $('#icons').replaceChildren(...result.map((name) => Object.assign(images[STRIP.indexOf(name)].cloneNode(), { alt: name })))
  $('#next').textContent = again ? 'Try again' : 'Finish'
  ui.result.className = `glass show ${nice ? 'nice' : ''}`
  cinema(false)
  state = 'result'; idle = 0
}

function next() {
  if (state !== 'result') return
  party.stop()
  if ($('#next').textContent === 'Try again') toReady()
  else toAttract()
}

// one "go" action for touch, keyboard and joystick
function action() {
  idle = 0
  if (state === 'attract') start()
  else if (state === 'ready') pull()
  else if (state === 'result') next()
}

$('#start').addEventListener('click', start)
$('#pull').addEventListener('click', pull)
$('#next').addEventListener('click', next)

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return
  if (!e.repeat && ['ArrowDown', 'Enter', 'Space', 'KeyS'].includes(e.code)) { e.preventDefault(); action() }
})

// swipe down anywhere = pull the lever
let swipeFrom = null
renderer.domElement.addEventListener('pointerdown', (e) => (swipeFrom = e.clientY))
renderer.domElement.addEventListener('pointerup', (e) => {
  if (swipeFrom !== null && e.clientY - swipeFrom > innerHeight * 0.08) action()
  swipeFrom = null
})
addEventListener('contextmenu', (e) => e.preventDefault())

// USB joystick: pull the stick down, or press any button
const controller = createController()
function pollJoystick() {
  const input = controller()
  if (input.buttonPressed || input.downPressed) action()
}

/* ---------- loop ---------- */
let last = performance.now(), slow = 0
function frame(now) {
  const raw = (now - last) / 1000
  const dt = Math.min(raw, 0.1)
  last = now
  const time = now / 1000

  // weak graphics: drop resolution once frames stay slow
  slow = raw > 1 / 35 && raw < 0.25 ? slow + dt : Math.max(0, slow - dt)
  if (slow > 2.5 && ratio > 0.7) { ratio = Math.max(0.7, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); slow = 0 }

  pollJoystick()
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]
    tw.t += dt
    const k = Math.min(tw.t / tw.seconds, 1)
    tw.step(k)
    if (k === 1) { tweens.splice(i, 1); tw.done() }
  }

  if (move) {
    move.t += dt
    const k = ease(Math.min(move.t / move.seconds, 1))
    cam.at.lerpVectors(move.from.at, move.to.at, k)
    for (const p of ['dist', 'yaw', 'pitch']) cam[p] = THREE.MathUtils.lerp(move.from[p], move.to[p], k)
    if (move.t >= move.seconds) move = null
  }
  const sway = state === 'attract' ? Math.sin(time * 0.35) * 0.07 : Math.sin(time * 0.7) * 0.02
  const yaw = cam.yaw + sway
  camera.position.set(
    cam.at.x + Math.sin(yaw) * Math.cos(cam.pitch) * cam.dist,
    cam.at.y + Math.sin(cam.pitch) * cam.dist,
    cam.at.z + Math.cos(yaw) * Math.cos(cam.pitch) * cam.dist,
  )
  camera.lookAt(cam.at)

  set.setBulbs(time, state === 'spinning' ? 16 : state === 'result' ? 9 : 3)
  set.twinkle(time)
  set.snow(dt, state === 'intro' ? 7 : 1.1)
  set.confetti.update(dt)
  if (state === 'ready' || state === 'result') {
    idle += dt
    if (idle > CONFIG.idleSeconds) toAttract()
  }
  renderer.render(scene, camera)
}
renderer.setAnimationLoop(frame)
$('#loading').remove()
screen('title')
