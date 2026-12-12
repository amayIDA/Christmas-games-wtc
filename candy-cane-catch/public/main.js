import { createController } from './controller.js'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildItems, TAU } from './items.js'
import { buildBackdrop } from './backdrop.js'
import { party } from './party.js'
import { reward, cancelReward, REWARD_SECONDS } from './reward.js'
import { sound } from './audio.js'
import { CONFIG } from './config.js'

const $ = (s) => document.querySelector(s)
const clamp = THREE.MathUtils.clamp
await document.fonts.load('700 40px Montserrat')

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
let ratio = Math.min(devicePixelRatio, 1.25)
renderer.setPixelRatio(ratio)
document.body.prepend(renderer.domElement)

const scene = new THREE.Scene()
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.5
const key = new THREE.DirectionalLight('#fff0dc', 1.8)
key.position.set(-5, 8, 12)
scene.add(key, new THREE.AmbientLight('#ffd9d0', 0.5))

/* ---------- the animated wall ---------- */
function texture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
const backdrop = buildBackdrop(scene)
const spot = texture(64, 64, (g) => {
  const grad = g.createRadialGradient(32, 32, 1, 32, 32, 32)
  grad.addColorStop(0, '#fff'); grad.addColorStop(0.3, 'rgba(255,255,255,.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64)
})
const sprite = (color, size) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }))
  s.scale.setScalar(size)
  scene.add(s)
  return s
}

/* ---------- fixed, front-on camera: the screen is a 32 x 18 wall ---------- */
const camera = new THREE.PerspectiveCamera(24, 16 / 9, 0.1, 200)
let halfW = 16
const HALF_H = 9
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.position.set(0, 0, HALF_H / Math.tan(THREE.MathUtils.degToRad(12)))
  camera.updateProjectionMatrix()
  halfW = HALF_H * camera.aspect
  layoutColumns()
}

/* ---------- falling items, in columns so they never overlap ---------- */
const items = buildItems()
const GAP = 21.25 // 25% fewer visible items on average than with 15.9375 spacing
const TOP = 11, SPAN = GAP * 2 // two per column, wrapping from bottom to top
const falling = []
for (let col = 0; col < 8; col++) {
  for (let row = 0; row < 2; row++) {
    const mesh = items.make()
    scene.add(mesh)
    falling.push({ mesh, col, y: TOP - row * GAP - (((col * 3) % 8) * GAP) / 8, speed: 0.85 + ((col * 7) % 5) * 0.08, phase: Math.random() * TAU, kind: '', gone: 0 })
  }
}
let sinceCane = 0
function reroll(item) {
  // never go long without a candy cane
  const cane = Math.random() < CONFIG.caneShare || sinceCane >= 3
  sinceCane = cane ? 0 : sinceCane + 1
  item.kind = cane ? 'cane' : items.others[Math.floor(Math.random() * items.others.length)]
  item.mesh.geometry = items.geometries[item.kind]
}
falling.forEach(reroll)
function layoutColumns() {
  const spacing = (halfW * 2 - 2.4) / 8
  for (const f of falling) f.x = -halfW + 1.2 + spacing * (f.col + 0.5)
}

/* ---------- the catcher the joystick moves ---------- */
const catcher = new THREE.Group()
const goldMat = new THREE.MeshStandardMaterial({ color: '#ffcf52', metalness: 0.8, roughness: 0.22, emissive: '#5a3a00' })
const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 14, 56), goldMat)
catcher.add(ring)
for (let i = 0; i < 4; i++) {
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.22), goldMat)
  const a = (i * Math.PI) / 2
  tick.position.set(Math.sin(a) * 1.95, Math.cos(a) * 1.95, 0)
  tick.rotation.z = -a
  catcher.add(tick)
}
catcher.position.z = 2
scene.add(catcher)
const catcherGlow = sprite('#ffd36a', 5.5)
catcherGlow.material.opacity = 0.2

/* ---------- sparkles ---------- */
const bits = Array.from({ length: 90 }, () => ({ s: sprite('#fff', 0.5), v: new THREE.Vector2(), life: 0 }))
let nextBit = 0
function burst(x, y, n, colors) {
  for (let i = 0; i < n; i++) {
    const b = bits[nextBit++ % bits.length], a = Math.random() * TAU, v = 4 + Math.random() * 9
    b.s.position.set(x, y, 2.5)
    b.s.material.color.set(colors[i % colors.length])
    b.v.set(Math.cos(a) * v, Math.sin(a) * v)
    b.life = 0.5 + Math.random() * 0.5
  }
}

addEventListener('resize', resize)
resize()

/* ---------- controls: joystick or arrow keys to move, any button to catch ---------- */
const keys = new Set()
let pressed = false
const stick = new THREE.Vector2()
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.code === 'Tab') return
  e.preventDefault()
  keys.add(e.code)
  if (!e.repeat && !e.code.startsWith('Arrow') && !/^Key[WASD]$/.test(e.code)) pressed = true
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('blur', () => keys.clear())
addEventListener('pointerdown', (e) => { // touch or mouse: jump there and catch
  e.preventDefault()
  catcher.position.set((e.clientX / innerWidth - 0.5) * halfW * 2, (0.5 - e.clientY / innerHeight) * 18, 2)
  pressed = true
})
addEventListener('contextmenu', (e) => e.preventDefault())

const controller = createController()
function readInput() {
  const input = controller()
  let { x, y } = input
  if (input.buttonPressed) pressed = true
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1
  stick.set(clamp(x, -1, 1), -clamp(y, -1, 1))
  if (stick.length() > 1) stick.normalize()
}

/* ---------- game ---------- */
let state = 'title', clock = 0, score = 0, lastCount = 0, snap = 9, shake = 0, over = null

function panel(name) {
  for (const id of ['title', 'result']) $('#' + id).classList.toggle('show', id === name)
  $('#hud').classList.toggle('show', !name) // the result card already shows the score
}
function banner(text, color) {
  const el = $('#banner')
  el.textContent = text; el.style.color = color
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop')
}
function hud() {
  const left = state === 'count' ? CONFIG.seconds : Math.max(0, CONFIG.seconds - clock)
  $('#time').textContent = Math.ceil(left)
  $('#dial').style.setProperty('--left', `${(left / CONFIG.seconds) * 360}deg`)
  $('#dial').classList.toggle('hurry', state === 'play' && left <= 5)
  $('#score').textContent = score
  $('#target').textContent = CONFIG.target
}
function toTitle() {
  state = 'title'; clock = 0
  party.stop()
  cancelReward()
  panel('title')
}
function countIn() {
  state = 'count'; clock = 0; score = 0; lastCount = 4
  catcher.position.set(0, 0, 2)
  panel(null); hud()
}
function finish() {
  const won = score >= CONFIG.target
  hud()
  state = 'over'; clock = 0
  over = won
  sound.end()
  $('#resultTitle').textContent = won ? 'Candy Champion!' : "Time's up!"
  $('#resultScore').textContent = `${score} / ${CONFIG.target}`
  $('#resultText').textContent = won ? 'You caught them all in time' : 'So sweet! Try once more'
  $('#result').classList.toggle('won', won)
  if (!won) return panel('result')
  panel(null)
  $('#hud').classList.remove('show')
  clock = -REWARD_SECONDS // the result timer waits for the celebration
  const icon = Object.assign(new Image(), { src: 'cane.png' })
  reward({ title: 'Candy Champion!', sub: `${score} points. Unstoppable!`, icon, onReveal: () => { party.win(); panel('result') } })
}

// the item under the catcher, preferring a candy cane
function aimed() {
  let best = null, bestRank = Infinity
  for (const f of falling) {
    if (f.gone > 0) continue
    const d = Math.hypot(f.mesh.position.x - catcher.position.x, f.mesh.position.y - catcher.position.y)
    const rank = d - (f.kind === 'cane' ? 1 : 0)
    if (d < CONFIG.catchRadius && rank < bestRank) { best = f; bestRank = rank }
  }
  return best
}

function grab(target) {
  snap = 0
  if (!target) return sound.swing()
  const { x, y } = target.mesh.position
  if (target.kind === 'cane') {
    score = Math.min(CONFIG.target, score + CONFIG.perCane)
    target.gone = 0.35
    sound.catch(); banner(`+${CONFIG.perCane}`, '#ffe08a')
    burst(x, y, 26, ['#ffd36a', '#ffffff', '#5dff9a'])
    backdrop.pulse()
    party.pop((x / (halfW * 2) + 0.5) * innerWidth, (0.5 - y / (HALF_H * 2)) * innerHeight)
    if (score >= CONFIG.target) { burst(0, 0, 90, ['#ffd36a', '#ffffff', '#5dff9a', '#6db8ff']); finish() }
  } else {
    score = Math.max(0, score - CONFIG.wrongPenalty)
    shake = 0.4
    sound.coal(); banner('Only candy canes!', '#ffffff')
    burst(x, y, 10, ['#ff8a70'])
  }
}

/* ---------- loop ---------- */
let last = performance.now(), slow = 0
function frame(now) {
  const raw = (now - last) / 1000
  const dt = Math.min(raw, 0.05)
  const time = now / 1000
  last = now
  // weak graphics: drop resolution once frames stay slow
  slow = raw > 1 / 35 && raw < 0.25 ? slow + dt : Math.max(0, slow - dt)
  if (slow > 2.5 && ratio > 0.7) { ratio = Math.max(0.7, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); slow = 0 }

  readInput()
  const target = state === 'play' ? aimed() : null
  if (state === 'title') {
    if (pressed) countIn()
  } else if (state === 'count') {
    clock += dt
    const n = 3 - Math.floor(clock / 0.8)
    if (n !== lastCount) {
      lastCount = n
      if (n > 0) { banner(String(n), '#ffe08a'); sound.count() }
      else { banner('Catch!', '#5dff9a'); sound.go(); state = 'play'; clock = 0 }
    }
  } else if (state === 'play') {
    clock += dt
    if (pressed && snap > 0.22) grab(target)
    if (state === 'play') { hud(); if (clock >= CONFIG.seconds) finish() }
  } else {
    clock += dt
    if (over && Math.random() < dt * 4) burst((Math.random() - 0.5) * 24, Math.random() * 8 - 2, 18, ['#ffd36a', '#5dff9a', '#6db8ff', '#ffffff'])
    if (clock > CONFIG.resultSeconds || (pressed && clock > 2)) toTitle()
  }
  pressed = false

  if (state === 'count' || state === 'play') {
    catcher.position.x = clamp(catcher.position.x + stick.x * CONFIG.moveSpeed * dt, -halfW + 2, halfW - 2)
    catcher.position.y = clamp(catcher.position.y + stick.y * CONFIG.moveSpeed * dt, -7, 6)
  }
  catcher.visible = catcherGlow.visible = state === 'count' || state === 'play'
  snap += dt
  ring.scale.setScalar(1 - Math.sin(Math.min(snap / 0.22, 1) * Math.PI) * 0.28)
  const onCane = target?.kind === 'cane'
  goldMat.color.set(onCane ? '#4dff8c' : '#ffcf52')
  goldMat.emissive.set(onCane ? '#0a6b2c' : '#5a3a00')
  catcherGlow.material.color.set(onCane ? '#4dff8c' : '#ffd36a')
  catcherGlow.position.set(catcher.position.x, catcher.position.y, 1.5)
  shake = Math.max(0, shake - dt)

  for (const f of falling) {
    f.y -= CONFIG.fallSpeed * f.speed * dt
    if (f.y < TOP - SPAN) { f.y += SPAN; f.gone = 0; reroll(f) }
    const m = f.mesh
    m.position.set(f.x + (shake && f === target ? Math.sin(time * 60) * shake : 0), f.y, 0)
    m.rotation.y = Math.sin(time * 1.3 + f.phase) * 0.45
    m.rotation.z = (f.kind === 'cane' ? 0.25 : 0) + Math.sin(time * 0.9 + f.phase) * 0.12
    if (f.gone > 0) { // caught: pops and vanishes until it wraps round again
      f.gone = Math.max(0.0001, f.gone - dt)
      const k = f.gone / 0.35
      m.scale.setScalar(k * 1.6)
    } else m.scale.setScalar(f === target ? 1.2 : 1)
  }
  for (const b of bits) {
    b.life = Math.max(0, b.life - dt)
    b.v.y -= 12 * dt
    b.s.position.x += b.v.x * dt
    b.s.position.y += b.v.y * dt
    b.s.material.opacity = Math.min(1, b.life * 2.5)
    b.s.visible = b.life > 0
  }
  backdrop.update(dt, time, camera.aspect, state === 'over' && over)

  document.body.dataset.state = state
  renderer.render(scene, camera)
}
hud()
toTitle()
renderer.setAnimationLoop(frame)
$('#loading').remove()
