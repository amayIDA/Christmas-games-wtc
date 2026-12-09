// The physical set: a big Santa HQ display standing in a decorated room.
import * as THREE from 'three'

const TAU = Math.PI * 2
const LIGHTS = ['#ff2f45', '#22e06f', '#3aa8ff', '#ffd36a']

const metal = (color, extra) => new THREE.MeshStandardMaterial({ color, metalness: 0.75, roughness: 0.28, ...extra })

function texture(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function rounded(shape, w, h, r) {
  const x = -w / 2, y = -h / 2
  shape.moveTo(x + r, y)
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r)
  shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r)
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y)
  return shape
}

function ringGeometry(w, h, thick, depth) {
  const shape = rounded(new THREE.Shape(), w + thick * 2, h + thick * 2, 0.6)
  shape.holes.push(rounded(new THREE.Path(), w, h, 0.35))
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 2, curveSegments: 6 })
}

export function buildRoom(scene) {
  scene.add(new THREE.HemisphereLight('#bcd4ff', '#300a12', 0.9))
  const key = new THREE.DirectionalLight('#fff2dd', 1.4)
  key.position.set(3, 6, 10)
  scene.add(key)

  const mats = {
    red: metal('#b50f24'), green: metal('#0f7a3d'), blue: metal('#1657c9'), gold: metal('#e8b64c'),
    dark: metal('#141826', { roughness: 0.45 }),
  }
  const bulbs = LIGHTS.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }))
  const base = LIGHTS.map((c) => new THREE.Color(c))

  // back wall and floor
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshBasicMaterial({ toneMapped: false, map: texture(512, 512, (g, w, h) => {
    g.fillStyle = '#070a18'; g.fillRect(0, 0, w, h)
    for (const [x, y, r, c] of [[0.22, 0.4, 0.33, '150,16,38'], [0.8, 0.45, 0.33, '8,104,62'], [0.5, 0.75, 0.3, '20,60,150']]) {
      const grad = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r)
      grad.addColorStop(0, `rgba(${c},.7)`); grad.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = grad; g.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(220,235,255,${0.15 + Math.random() * 0.5})`
      g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5)
    }
  }) }))
  backdrop.position.z = -7
  scene.add(backdrop)

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: texture(1024, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, 'rgba(20,26,52,0)'); grad.addColorStop(0.35, 'rgba(22,30,60,.9)'); grad.addColorStop(1, '#05060d')
    g.fillStyle = grad; g.fillRect(0, 0, w, h)
    for (let i = -14; i <= 14; i++) { g.strokeStyle = i % 2 ? 'rgba(255,60,80,.35)' : 'rgba(40,220,120,.35)'; g.beginPath(); g.moveTo(w / 2 + i * 30, 0); g.lineTo(w / 2 + i * 110, h); g.stroke() }
    g.strokeStyle = 'rgba(70,150,255,.3)'
    for (let y = 8, step = 8; y < h; y += step, step *= 1.35) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
  }) }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  // the display itself, rebuilt to suit the screen shape
  const frame = new THREE.Group()
  scene.add(frame)
  const stripes = texture(64, 64, (g) => {
    g.fillStyle = '#f4f4f6'; g.fillRect(0, 0, 64, 64)
    g.fillStyle = '#d3152f'
    for (let x = -64; x < 128; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x + 80, 64); g.lineTo(x + 64, 64); g.fill() }
  })
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping
  const candy = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.35, metalness: 0.15 })

  function buildFrame(w, h, y) {
    frame.traverse((o) => o.geometry?.dispose())
    frame.clear()
    frame.position.y = y
    const part = (geo, mat, x = 0, yy = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, z); frame.add(m); return m }
    part(ringGeometry(w, h, 0.5, 1), mats.red, 0, 0, -0.85)
    part(ringGeometry(w - 0.2, h - 0.2, 0.18, 0.2), mats.gold, 0, 0, 0.18)
    // candy cane rails down both sides
    for (const side of [-1, 1]) {
      const len = h - 1
      const geo = new THREE.CylinderGeometry(0.14, 0.14, len, 12)
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len * 1.2)
      part(geo, candy, side * (w / 2 + 0.28), 0, 0.42)
    }
    // fairy lights running round the bezel
    const bulb = new THREE.SphereGeometry(0.12, 10, 8)
    const across = Math.round(w / 0.85), down = Math.round(h / 0.85)
    let n = 0
    for (let i = 0; i <= across; i++) for (const s of [-1, 1]) part(bulb, bulbs[n++ % 4], -w / 2 + (w * i) / across, s * (h / 2 + 0.27), 0.34)
    for (let i = 1; i < down; i++) for (const s of [-1, 1]) part(bulb, bulbs[n++ % 4], s * (w / 2 + 0.55), -h / 2 + (h * i) / down, 0.1)
  }

  // neck joining the display to the console
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.6), mats.dark)
  scene.add(stand)

  return {
    mats,
    layout({ w, h, y, floorY }) {
      buildFrame(w, h, y)
      floor.position.set(0, floorY, 0)
      const top = y - h / 2 - 0.4
      stand.scale.set(2.2, top - floorY, 1)
      stand.position.set(0, (top + floorY) / 2, -1.2)
    },
    update(time, busy) {
      // twinkle by colour group; deliberately irregular so it can't be counted
      bulbs.forEach((m, i) => m.color.copy(base[i]).multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin(time * (busy ? 3.7 : 1.3) * (1 + i * 0.23) + i * 1.7))))
    },
  }
}
