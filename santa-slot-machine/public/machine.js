// Builds the whole 3D set from simple shapes: no model files, cheap enough for integrated graphics.
import * as THREE from 'three'
import { decorate } from './decor.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const TAU = Math.PI * 2
export const REEL_Y = 6.7
export const REEL_X = [-1.4, 0, 1.4]
const CELL = 1.25, REEL_R = 2.1, ARC = 2.7

const paint = (color, roughness = 0.25, metalness = 0.25) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
export const MAT = {
  red: paint('#8f0500', 0.2, 0.4),
  darkRed: paint('#4d0300', 0.35),
  gold: paint('#f0bd55', 0.22, 0.9),
  white: paint('#fbf6ee', 0.55, 0),
  green: paint('#1f6b35', 0.6, 0),
  black: paint('#160405', 0.8, 0),
}

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
const box = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 2, r)
const ball = (r, detail = 16) => new THREE.SphereGeometry(r, detail, Math.max(8, detail - 4))

export function texture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// one tall strip holding every icon; each reel scrolls its own copy
function reelStrip(images) {
  // drawn in 256-unit cells at 1.5x: 384 px per icon, well within 8192 px textures
  return texture(384, 384 * images.length, (g) => {
    g.scale(1.5, 1.5)
    images.forEach((img, k) => {
      const y = 256 * (images.length - 1 - k)
      g.fillStyle = '#fff6e4'; g.fillRect(0, y, 256, 256)
      g.fillStyle = 'rgba(196,140,50,.45)'; g.fillRect(24, y, 208, 3)
      g.imageSmoothingQuality = 'high'
      g.drawImage(img, 18, y + 18, 220, 220)
    })
  })
}

// curved window face; shading toward top and bottom sells the cylinder
function reelGeometry(count) {
  const geo = new THREE.PlaneGeometry(CELL, ARC, 1, 24)
  const pos = geo.attributes.position, uv = geo.attributes.uv, colors = []
  for (let i = 0; i < pos.count; i++) {
    const s = pos.getY(i), a = s / REEL_R
    pos.setXYZ(i, pos.getX(i), REEL_R * Math.sin(a), REEL_R * (Math.cos(a) - 1))
    uv.setY(i, s / (CELL * count))
    const shade = Math.max(0.12, Math.cos(a * 1.9))
    colors.push(shade, shade, shade)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geo
}

function reels(parent, images) {
  const base = reelStrip(images), geo = reelGeometry(images.length)
  return REEL_X.map((x, i) => {
    const map = base.clone()
    map.wrapT = THREE.RepeatWrapping
    map.anisotropy = 4
    add(parent, geo, new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false }), x, REEL_Y, 1.5)
    const reel = {
      pos: i * 5, // measured in symbols
      set(p) { this.pos = p; map.offset.y = (p + 0.5) / images.length },
    }
    reel.set(reel.pos)
    return reel
  })
}

function sign(parent) {
  const map = texture(1024, 300, (g, w, h) => {
    g.fillStyle = '#7d0b12'; g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffd98a'; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36)
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.shadowColor = '#ffbf4d'; g.shadowBlur = 30; g.fillStyle = '#ffe7ae'
    g.font = '400 128px Lobster'; g.fillText("Santa's", w / 2, 100)
    g.font = '400 112px Lobster'; g.fillText('✦ Slots ✦', w / 2, 212)
  })
  add(parent, box(5.4, 1.85, 0.7, 0.3), MAT.gold, 0, 9.65, 0.6)
  add(parent, new THREE.PlaneGeometry(5.05, 1.48), new THREE.MeshBasicMaterial({ map, toneMapped: false }), 0, 9.65, 0.96)
}

function bulbs(parent) {
  const on = new THREE.MeshBasicMaterial({ color: '#fff2b8', toneMapped: false })
  const off = new THREE.MeshBasicMaterial({ color: '#9a6420', toneMapped: false })
  const geo = ball(0.1, 10), list = []
  const line = (x0, y0, x1, y1, n, z) => {
    for (let i = 0; i < n; i++) list.push(add(parent, geo, off, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, z))
  }
  const [l, r, b, t] = [-2.35, 2.35, REEL_Y - 1.6, REEL_Y + 1.6]
  line(l, t, r, t, 14, 1.8); line(r, t, r, b, 9, 1.8); line(r, b, l, b, 14, 1.8); line(l, b, l, t, 9, 1.8)
  return (time, speed) => {
    const step = Math.floor(time * speed)
    list.forEach((m, i) => (m.material = (i + step) % 3 === 0 ? on : off))
  }
}

function wreath(parent, x, y, z, r) {
  const group = new THREE.Group()
  group.position.set(x, y, z); parent.add(group)
  const leaf = new THREE.IcosahedronGeometry(r * 0.28, 0)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU
    const m = add(group, leaf, MAT.green, Math.cos(a) * r, Math.sin(a) * r, (i % 2) * 0.1)
    m.rotation.set(i, i * 2, 0)
    if (i % 5 === 0) add(group, ball(r * 0.11, 10), MAT.red, Math.cos(a) * r, Math.sin(a) * r, r * 0.3)
  }
  for (const side of [-1, 1]) {
    const bow = add(group, new THREE.ConeGeometry(r * 0.25, r * 0.6, 8), MAT.red, side * r * 0.3, -r, r * 0.3)
    bow.rotation.z = side * Math.PI / 2
  }
}

function candyTexture() {
  const map = texture(64, 64, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64)
    g.strokeStyle = '#d0121c'; g.lineWidth = 20
    for (let x = -64; x < 128; x += 45.25) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 64, 0); g.stroke() }
  })
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(1, 6)
  return map
}

function lever(parent) {
  add(parent, box(1.0, 1.3, 1.1, 0.2), MAT.gold, 3.35, 5.4, 1.0)
  const pivot = new THREE.Group()
  pivot.position.set(3.95, 5.4, 1.0); parent.add(pivot)
  const stick = new THREE.MeshStandardMaterial({ map: candyTexture(), roughness: 0.25 })
  add(pivot, new THREE.CylinderGeometry(0.17, 0.17, 2.8, 14), stick, 0, 1.4, 0)
  add(pivot, ball(0.52, 24), MAT.red, 0, 3.0, 0)
  add(pivot, new THREE.CylinderGeometry(0.2, 0.2, 0.2, 12), MAT.gold, 0, 2.52, 0)
  return (amount) => (pivot.rotation.x = amount * 2.0) // 0 = up, 1 = pulled toward the player
}

export function giftBox(color, size) {
  const g = new THREE.Group()
  add(g, box(size, size, size, size * 0.08), paint(color, 0.35))
  add(g, new THREE.BoxGeometry(size * 1.02, size * 1.02, size * 0.18), MAT.gold)
  add(g, new THREE.BoxGeometry(size * 0.18, size * 1.02, size * 1.02), MAT.gold)
  for (const s of [-1, 1]) {
    const loop = add(g, new THREE.TorusGeometry(size * 0.16, size * 0.05, 8, 16), MAT.gold, s * size * 0.14, size * 0.62, 0)
    loop.rotation.z = s * 0.5
  }
  return g
}

function cabinet(scene, images) {
  const m = new THREE.Group()
  scene.add(m)
  // pedestal
  add(m, box(6.2, 0.5, 4.2, 0.2), MAT.gold, 0, 0.25, 0)
  add(m, box(5.4, 3.0, 3.2, 0.3), MAT.red, 0, 1.95, -0.2)
  add(m, box(6.4, 0.45, 4.0, 0.18), MAT.gold, 0, 3.6, 0)
  // body, built around the reel opening
  add(m, box(6.0, 5.6, 1.2, 0.4), MAT.red, 0, 6.6, -0.6)
  add(m, box(6.0, 1.35, 2.2, 0.35), MAT.red, 0, 4.45, 0.6)
  add(m, box(6.0, 0.9, 2.2, 0.35), MAT.red, 0, 8.5, 0.6)
  for (const s of [-1, 1]) add(m, box(0.85, 3.3, 2.2, 0.3), MAT.red, s * 2.57, REEL_Y, 0.6)
  add(m, new THREE.PlaneGeometry(4.3, 2.9), MAT.black, 0, REEL_Y, 0.05)
  const r = reels(m, images)
  // gold window frame, reel dividers and win line
  for (const s of [-1, 1]) {
    add(m, box(4.55, 0.22, 0.35, 0.08), MAT.gold, 0, REEL_Y + s * 1.38, 1.7)
    add(m, box(0.22, 2.98, 0.35, 0.08), MAT.gold, s * 2.16, REEL_Y, 1.7)
    add(m, box(0.12, 2.6, 0.2, 0.05), MAT.gold, s * 0.7, REEL_Y, 1.52)
    const arrow = add(m, new THREE.ConeGeometry(0.17, 0.35, 4), MAT.gold, s * 2.12, REEL_Y, 1.95)
    arrow.rotation.z = s * Math.PI / 2
  }
  const setBulbs = bulbs(m)
  sign(m)
  // snow along the roof
  for (let i = 0; i < 17; i++) {
    const s = add(m, ball(0.42 + (i % 3) * 0.1, 12), MAT.white, -2.8 + i * 0.35, 10.6 - Math.abs(i - 8) * 0.012, 0.35)
    s.scale.y = 0.5
  }
  wreath(m, 0, 11.35, 0.4, 0.75)
  // button deck, chute and tray
  add(m, box(3.0, 0.75, 0.2, 0.1), MAT.black, 0, 3.0, 1.45)
  const ramp = new THREE.Group()
  ramp.position.set(0, 2.75, 1.5); ramp.rotation.x = 0.55; m.add(ramp)
  add(ramp, box(2.8, 0.16, 4.2, 0.06), MAT.darkRed, 0, 0, 2.1)
  for (const s of [-1, 1]) add(ramp, box(0.18, 0.5, 4.3, 0.08), MAT.gold, s * 1.45, 0.18, 2.1)
  add(m, box(3.8, 0.45, 1.9, 0.18), MAT.gold, 0, 0.23, 5.4)
  return { reels: r, setBulbs, setLever: lever(m) }
}

const dot = (inner, outer) => texture(128, 128, (g) => {
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  grad.addColorStop(0, inner); grad.addColorStop(1, outer)
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
})

function snow(scene) {
  const N = 450, points = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) points.set([(Math.random() - 0.5) * 36, Math.random() * 24, (Math.random() - 0.5) * 30], i * 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(points, 3))
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: dot('#fff', 'rgba(255,255,255,0)'), size: 0.22, transparent: true, depthWrite: false })))
  return (dt, speed) => {
    for (let i = 0; i < N; i++) {
      let y = points[i * 3 + 1] - dt * speed * (0.8 + (i % 5) * 0.25)
      if (y < 0) y += 24
      points[i * 3 + 1] = y
    }
    geo.attributes.position.needsUpdate = true
  }
}

function confetti(scene) {
  const N = 180, bits = []
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N)
  const colors = ['#ffd873', '#ffffff', '#ff5a5f', '#4fc775']
  for (let i = 0; i < N; i++) mesh.setColorAt(i, new THREE.Color(colors[i % 4]))
  mesh.visible = false
  mesh.frustumCulled = false
  scene.add(mesh)
  const dummy = new THREE.Object3D()
  let life = 0
  return {
    burst() {
      life = 4.5; mesh.visible = true
      for (let i = 0; i < N; i++) bits[i] = {
        p: new THREE.Vector3(0, 8, 2),
        v: new THREE.Vector3((Math.random() - 0.5) * 11, Math.random() * 10, Math.random() * 6 - 1),
        spin: Math.random() * 10,
      }
    },
    update(dt) {
      if (life <= 0) return
      life -= dt
      bits.forEach((b, i) => {
        b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt * 1.1)
        b.p.addScaledVector(b.v, dt); b.p.y -= dt * 1.2
        dummy.position.copy(b.p)
        dummy.rotation.set(life * b.spin, life * b.spin * 0.7, i)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
      if (life <= 0) mesh.visible = false
    },
  }
}

export function buildSet(scene, images) {
  const twinkle = decorate(scene, MAT, giftBox, texture)
  return { ...cabinet(scene, images), twinkle, snow: snow(scene), confetti: confetti(scene) }
}
