// Santa's countdown display. Everything is drawn in code; the camera never moves.
import * as THREE from 'three'
import { buildRoom } from './display.js'
import { fairyLights } from './fairy.js'

const TAU = Math.PI * 2
const RED = '#ff3048', GREEN = '#27e676', BLUE = '#3da5ff', GOLD = '#ffd36a', WHITE = '#fffbe9', COOKIE = '#ffecc5', RIBBON = '#8f0500', GARLAND = '#044529', CACAO = '#562400'

function canvas(w, h) {
  return Object.assign(document.createElement('canvas'), { width: w, height: h })
}
function textureOf(c) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const flat = (map, { opacity = 1, add = false } = {}) => new THREE.MeshBasicMaterial({
  map, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
})
function plane(parent, w, h, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

// a flat HUD element whose drawing can be refreshed
function hud(parent, w, h, x, y, z, draw, res = 110) {
  const c = canvas(Math.round(w * res), Math.round(h * res)), g = c.getContext('2d'), map = textureOf(c)
  const mesh = plane(parent, w, h, flat(map), x, y, z)
  const redraw = (next = draw) => {
    draw = next
    g.clearRect(0, 0, c.width, c.height)
    g.save(); draw(g, c.width, c.height); g.restore()
    map.needsUpdate = true
  }
  redraw()
  return { mesh, redraw }
}

function words(g, text, x, y, size, color, { align = 'center', spacing = 0.04, glow = false, max, script = false } = {}) {
  g.textAlign = align; g.textBaseline = 'middle'; g.letterSpacing = `${script ? 0 : size * spacing}px`
  do { g.font = script ? `400 ${size}px Lobster` : `700 ${size}px Montserrat` } while (max && g.measureText(text).width > max && --size > 8)
  g.fillStyle = color
  g.shadowColor = color; g.shadowBlur = glow ? size * 0.45 : 0
  g.fillText(text, x, y)
  g.shadowBlur = 0
}

function snowCap(g, w, depth) {
  g.fillStyle = '#fff'
  g.beginPath()
  g.moveTo(14, 3); g.lineTo(w - 14, 3); g.quadraticCurveTo(w - 3, 4, w - 6, depth * 0.55)
  const n = Math.max(4, Math.round(w / 70))
  for (let i = n; i > 0; i--) {
    const x1 = 6 + ((w - 12) * i) / n, x0 = 6 + ((w - 12) * (i - 1)) / n, drip = depth * (0.45 + ((i * 7) % 5) * 0.14)
    g.bezierCurveTo(x1 - (x1 - x0) * 0.2, drip * 1.35, x0 + (x1 - x0) * 0.2, drip * 1.35, x0, depth * 0.45)
  }
  g.quadraticCurveTo(3, 4, 14, 3)
  g.fill()
}
function frame(g, w, h, title) {
  const r = Math.min(w, h) * 0.12
  const fill = g.createLinearGradient(0, 0, w * 0.3, h)
  fill.addColorStop(0, '#a5160c'); fill.addColorStop(0.45, RIBBON); fill.addColorStop(1, CACAO)
  g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, r); g.fillStyle = fill; g.fill()
  g.save(); g.clip()
  g.strokeStyle = 'rgba(255,236,197,.09)'; g.lineWidth = 2
  for (let x = -h; x < w + h; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x, h); g.lineTo(x + h, 0); g.stroke() }
  g.restore()
  g.lineWidth = 8; g.strokeStyle = COOKIE; g.beginPath(); g.roundRect(5, 5, w - 10, h - 10, r); g.stroke()
  g.lineWidth = 2; g.setLineDash([9, 9]); g.beginPath(); g.roundRect(16, 16, w - 32, h - 32, r * 0.7); g.stroke(); g.setLineDash([])
  snowCap(g, w, Math.min(h * 0.17, 40))
  if (title) words(g, title, w / 2, 62, 34, WHITE, { script: true })
}

/* ---------- background: Christmas wrapping on the display, drawn once ---------- */
function wallTexture() {
  const c = canvas(2048, 1536), g = c.getContext('2d')
  const grad = g.createRadialGradient(1024, 720, 100, 1024, 768, 1250)
  grad.addColorStop(0, '#0a6b42'); grad.addColorStop(0.55, GARLAND); grad.addColorStop(1, '#01150c')
  g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height)
  g.strokeStyle = 'rgba(255,236,197,.07)'; g.lineWidth = 3
  for (let x = -1536; x < 3584; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 1536, 1536); g.moveTo(x, 1536); g.lineTo(x + 1536, 0); g.stroke() }
  g.fillStyle = 'rgba(255,251,233,.16)'; g.textAlign = 'center'; g.textBaseline = 'middle'
  for (let row = 0; row < 12; row++) for (let col = 0; col < 16; col++) {
    g.font = `${(row + col) % 3 ? 40 : 62}px serif`
    g.fillText((row * 3 + col) % 4 ? '❄' : '★', col * 138 + (row % 2) * 69, row * 134 + 40)
  }
  return textureOf(c)
}

/* ---------- big layered 3D numbers with neon edges ---------- */
const GLYPHS = {
  0: [[60, 40, 140, 40, 170, 70, 170, 230, 140, 260, 60, 260, 30, 230, 30, 70, 60, 40, 78, 40]],
  1: [[55, 85, 108, 40, 108, 260]],
  2: [[35, 75, 65, 40, 140, 40, 170, 70, 170, 118, 35, 260, 170, 260]],
  3: [[35, 40, 140, 40, 170, 70, 170, 120, 140, 148, 170, 178, 170, 230, 140, 260, 35, 260], [140, 148, 80, 148]],
  4: [[138, 260, 138, 40, 30, 192, 175, 192]],
  5: [[165, 40, 40, 40, 40, 142, 140, 142, 170, 172, 170, 230, 140, 260, 35, 260]],
  6: [[160, 40, 70, 40, 35, 75, 35, 230, 65, 260, 140, 260, 170, 230, 170, 175, 140, 145, 35, 145]],
  7: [[30, 40, 170, 40, 85, 260]],
  8: [[60, 40, 140, 40, 170, 70, 170, 120, 140, 148, 60, 148, 30, 120, 30, 70, 60, 40, 78, 40], [60, 148, 30, 178, 30, 230, 60, 260, 140, 260, 170, 230, 170, 178, 140, 148]],
  9: [[165, 155, 60, 155, 30, 125, 30, 70, 60, 40, 135, 40, 165, 70, 165, 225, 130, 260, 40, 260]],
  '-': [[55, 150, 145, 150]],
  lock: [[62, 150, 62, 90, 100, 52, 138, 90, 138, 150], [40, 150, 160, 150, 160, 250, 40, 250, 40, 150, 60, 150], [100, 188, 100, 215]],
}

function glyphSet(edge) {
  const set = {}
  for (const [key, strokes] of Object.entries(GLYPHS)) {
    const make = (layers) => {
      const c = canvas(240, 340), g = c.getContext('2d')
      g.translate(20, 20); g.lineJoin = 'round'; g.lineCap = 'round'
      const trace = (width, style, blur = 0) => {
        g.lineWidth = width; g.strokeStyle = style; g.shadowColor = edge; g.shadowBlur = blur
        for (const p of strokes) {
          g.beginPath(); g.moveTo(p[0], p[1])
          for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1])
          g.stroke()
        }
      }
      layers(g, trace)
      return textureOf(c)
    }
    set[key] = {
      face: make((g, trace) => {
        const silver = g.createLinearGradient(0, 30, 0, 270)
        silver.addColorStop(0, '#ffffff'); silver.addColorStop(0.5, '#a99a8c'); silver.addColorStop(1, '#fff0d4')
        trace(42, edge, 22); trace(30, silver); trace(5, 'rgba(255,255,255,.6)')
      }),
      side: make((g, trace) => { trace(42, edge); trace(36, '#160d24') }),
    }
  }
  return set
}

function bigDigit(parent, height) {
  const w = (height * 240) / 340
  const group = new THREE.Group()
  parent.add(group)
  const layers = [0, 1, 2, 3, 4, 5].map((i) => plane(group, w, height, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, opacity: i === 5 ? 1 : 0.55 }), 0, 0, i * 0.09))
  return {
    group,
    set(glyph) {
      layers.forEach((l, i) => {
        l.material.map = i === 5 ? glyph.face : glyph.side
        l.material.needsUpdate = true
      })
    },
  }
}

const spot = (() => {
  const c = canvas(64, 64), g = c.getContext('2d')
  const grad = g.createRadialGradient(32, 32, 1, 32, 32, 32)
  grad.addColorStop(0, '#fff'); grad.addColorStop(0.3, 'rgba(255,255,255,.65)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64)
  return textureOf(c)
})()

function glint(parent, color, w, h, x, y, z) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spot, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  s.position.set(x, y, z); s.scale.set(w, h, 1); parent.add(s)
  return s
}

function particles(parent, count, { size, gravity, drag }) {
  const pos = new Float32Array(count * 3).fill(-999), vel = new Float32Array(count * 3), life = new Float32Array(count), col = new Float32Array(count * 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const points = new THREE.Points(geo, new THREE.PointsMaterial({ map: spot, size, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))
  points.frustumCulled = false
  parent.add(points)
  const tint = new THREE.Color()
  let next = 0
  return {
    emit(n, [x, y, z], colors, speed, up = 0, seconds = 1.4, spread = 0) {
      for (let i = 0; i < n; i++) {
        const k = next++ % count, a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7)
        pos.set([x + (Math.random() - 0.5) * spread, y, z], k * 3)
        vel.set([Math.cos(a) * v, Math.sin(a) * v + up, (Math.random() - 0.4) * v * 0.5], k * 3)
        tint.set(colors[i % colors.length]).toArray(col, k * 3)
        life[k] = seconds * (0.6 + Math.random() * 0.4)
      }
      geo.attributes.color.needsUpdate = true
    },
    update(dt) {
      for (let k = 0; k < count; k++) {
        if (life[k] <= 0) continue
        life[k] -= dt
        vel[k * 3 + 1] -= gravity * dt
        for (let a = 0; a < 3; a++) {
          vel[k * 3 + a] *= 1 - drag * dt
          pos[k * 3 + a] += vel[k * 3 + a] * dt
        }
        if (life[k] <= 0) pos[k * 3 + 1] = -999
      }
      geo.attributes.position.needsUpdate = true
    },
  }
}

function wreath(mats) {
  const g = new THREE.Group()
  const leaf = new THREE.IcosahedronGeometry(0.36, 0), berry = new THREE.SphereGeometry(0.17, 10, 8)
  const pine = new THREE.MeshStandardMaterial({ color: '#12753f', roughness: 0.65, flatShading: true })
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU
    const m = new THREE.Mesh(leaf, pine)
    m.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, (i % 2) * 0.14)
    m.rotation.set(i, i * 2, 0)
    g.add(m)
    if (i % 3 === 0) {
      const b = new THREE.Mesh(berry, i % 2 ? mats.red : mats.gold)
      b.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0.45)
      g.add(b)
    }
  }
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 8, 18), mats.red)
    loop.position.set(side * 0.4, -1.12, 0.55); loop.rotation.z = side * 0.35; loop.scale.y = 0.7
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.1), mats.red)
    tail.position.set(side * 0.3, -1.65, 0.5); tail.rotation.z = side * 0.4
    g.add(loop, tail)
  }
  return g
}

export function buildScene(scene, sleighImage, target) {
  scene.background = new THREE.Color('#070a18')
  const room = buildRoom(scene)
  const wallMap = wallTexture()
  const wall = plane(scene, 1, 1, new THREE.MeshBasicMaterial({ map: wallMap, toneMapped: false }), 0, 0, -0.7)
  const gloss = plane(scene, 1, 1, flat(textureOf((() => {
    const c = canvas(256, 256), g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 256, 256)
    for (const [at, a] of [[0, 0.16], [0.28, 0.05], [0.29, 0], [0.62, 0], [0.63, 0.06], [0.75, 0]]) grad.addColorStop(at, `rgba(210,230,255,${a})`)
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256)
    return c
  })()), { add: true }), 0, 0, 0.9)

  // gold-of-the-future sleigh: the supplied silhouette tinted cyan
  const sleigh = canvas(600, Math.round((600 * sleighImage.height) / sleighImage.width))
  const sg = sleigh.getContext('2d', { willReadFrequently: true })
  sg.drawImage(sleighImage, 0, 0, sleigh.width, sleigh.height)
  const px = sg.getImageData(0, 0, sleigh.width, sleigh.height)
  for (let i = 0; i < px.data.length; i += 4) {
    px.data[i + 3] = 255 - px.data[i]
    px.data[i] = 255; px.data[i + 1] = 211; px.data[i + 2] = 106
  }
  sg.putImageData(px, 0, 0)

  /* title and target */
  const header = new THREE.Group()
  scene.add(header)
  // the title artwork sits like a marquee over the top of the display, with light sweeping across it
  const logoArt = new THREE.TextureLoader().load('title.png')
  logoArt.colorSpace = THREE.SRGBColorSpace
  const logoTime = { value: 0 }
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4 * 0.507), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { map: { value: logoArt }, time: logoTime },
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform float time; varying vec2 v;
      void main() {
        vec4 c = texture2D(map, v);
        float sweep = smoothstep(0.07, 0.0, abs(v.x + v.y * 0.25 - (fract(time / 3.4) * 2.6 - 0.6)));
        gl_FragColor = vec4(c.rgb + sweep * 0.7, c.a);
        #include <colorspace_fragment>
      }`,
  }))
  logo.renderOrder = 5
  scene.add(logo)
  hud(header, 5.4, 0.9, 0, -1.35, 0, (g, w, h) => {
    frame(g, w, h, '', RED)
    words(g, `Target ${target.toFixed(2)} seconds`, w / 2, h * 0.6, h * 0.46, WHITE, { script: true, max: w * 0.9 })
  })

  /* main tilted slab */
  const slab = new THREE.Group()
  scene.add(slab)
  // stacked outlines give the slab thickness
  for (let i = 0; i < 4; i++) {
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(10.2, 7)), new THREE.LineBasicMaterial({ color: COOKIE, transparent: true, opacity: 0 }))
    edge.position.z = -0.8 + i * 0.2
    slab.add(edge)
  }
  const face = (g, w, h) => {
    frame(g, w, h, '')
    g.fillStyle = 'rgba(30,8,0,.62)'
    g.beginPath(); g.roundRect(w * 0.04, h * 0.18, w * 0.92, h * 0.64, 26); g.fill()
    g.strokeStyle = COOKIE; g.lineWidth = 3; g.stroke()
  }
  hud(slab, 10.2, 7, 0, 0, -0.15, face, 100)
  const labelText = (text, color) => (g, w, h) => words(g, text, w / 2, h * 0.58, h * 0.7, color, { script: true, max: w * 0.95 })
  const label = hud(slab, 8, 0.8, 0, 2.8, 0.1, labelText('Your Time', WHITE))
  const readout = hud(slab, 9, 0.6, 0, -2.95, 0.1, () => {})
  const scan = plane(slab, 9.6, 0.5, flat(spot, { opacity: 0.35, add: true }), 0, 0, 0.8)
  scan.material.color.set(GOLD)
  scan.visible = false
  const glints = [glint(slab, RED, 4.5, 0.35, 0.6, 3.5, 0.2), glint(slab, GREEN, 5.5, 0.45, -1.2, -3.5, 0.2), glint(slab, BLUE, 0.35, 3, -5.1, 0.8, 0.2)]

  const sets = { green: glyphSet(GREEN), red: glyphSet(RED), blue: glyphSet(BLUE) }
  // before the result: seconds glow red, hundredths glow green
  const setFor = (i) => sets[palette === 'xmas' ? (i < 2 ? 'red' : 'green') : palette]
  const places = [-3.45, -1.35, 1.35, 3.45].map((x) => {
    const d = bigDigit(slab, 3.7)
    d.group.position.set(x, -0.05, 0.2)
    return d
  })
  const dotGroup = new THREE.Group()
  slab.add(dotGroup)
  const dotMats = [0, 1, 2].map((i) => {
    const m = flat(spot)
    m.color.set(GOLD)
    plane(dotGroup, 0.9 - i * 0.2, 0.9 - i * 0.2, m, 0, -1.3, 0.3 + i * 0.12)
    return m
  })
  const centre = bigDigit(slab, 4.4)
  centre.group.position.set(0, -0.05, 0.4)
  centre.group.visible = false

  let palette = 'xmas', shown = '', centreT = 9

  /* side telemetry */
  const left = new THREE.Group(), right = new THREE.Group()
  scene.add(left, right)
  hud(left, 4.9, 3.1, 0, 0, 0, (g, w, h) => {
    frame(g, w, h, "Santa's Sleigh")
    const sh = Math.min(h * 0.58, (w * 0.84 * sleigh.height) / sleigh.width), sw = (sh * sleigh.width) / sleigh.height
    g.drawImage(sleigh, (w - sw) / 2, h * 0.27, sw, sh * 0.95)
    words(g, '● On the way', w / 2, h * 0.87, 28, '#7dffab', { script: true })
  })
  let progress = 0
  const processing = (time, busy) => (g, w, h) => {
    frame(g, w, h, busy ? 'Wrapping…' : 'Gift Workshop')
    ;['Reindeer power', 'Nice list', 'Cocoa level'].forEach((name, row) => {
      const y = 108 + row * 68
      words(g, name, 34, y, 21, COOKIE, { align: 'left' })
      // wanders at uneven speeds, so it cannot be used to count seconds
      const level = 0.55 + 0.45 * Math.sin(time * (busy ? 2.3 : 0.6) * (1 + row * 0.37) + row * 2)
      for (let i = 0; i < 20; i++) {
        g.fillStyle = i / 20 < level ? [WHITE, '#35d06f', '#ffc23d'][row] : 'rgba(30,8,0,.55)'
        g.fillRect(34 + i * ((w - 68) / 20), y + 18, (w - 68) / 20 - 5, 22)
      }
    })
  }
  const bars = hud(right, 4.9, 3.1, 0, 0, 0, processing(0, false))
  const wreaths = [wreath(room.mats), wreath(room.mats)]
  scene.add(...wreaths)

  // fairy lights in depth: behind the display, framing it, and along the floor
  const mirror = (strands) => strands.flatMap(([a, b, ...rest]) => [[a, b, ...rest], [[-a[0], a[1], a[2]], [-b[0], b[1], b[2]], ...rest]])
  const farLights = fairyLights(scene, mirror([
    [[-24, 11, -5], [-12, 9, -5], 3.2, 20, 0.17], [[-24, 5, -5], [-12, 3, -5], 2.8, 18, 0.17], [[-24, -1, -5], [-12, -3, -5], 2.4, 16, 0.17],
  ]))
  const midLights = fairyLights(scene, mirror([
    [[-12.4, 9.4, -1], [-12.7, -3.6, -1], 0, 14], [[-14.2, 9.6, -2], [-14.5, -1.4, -2], 0, 11], [[-16, 9.8, -3], [-16.3, 0.8, -3], 0, 9],
  ]))
  const nearLights = fairyLights(scene, mirror([
    [[-17, 9.4, 0.5], [-1.4, 8.7, 0.5], 0.55, 26], [[-17, -7.4, 1], [-3.2, -8.9, 1], 0.9, 20], [[-14, -9.3, 3], [-4, -9.5, 3], -0.2, 15, 0.1],
  ]))

  /* hologram button */
  const button = new THREE.Group()
  scene.add(button)
  const ringArt = (draw) => { const c = canvas(512, 512), g = c.getContext('2d'); g.translate(256, 256); draw(g); return textureOf(c) }
  const arc = (g, r, from, to, width, color) => { g.lineWidth = width; g.strokeStyle = color; g.shadowColor = color; g.shadowBlur = 14; g.beginPath(); g.arc(0, 0, r, from, to); g.stroke() }
  const outer = plane(button, 4.7, 4.7, flat(ringArt((g) => { for (let i = 0; i < 3; i++) arc(g, 232, i * 2.09, i * 2.09 + 1.5, 10, [RED, GREEN, BLUE][i]); g.setLineDash([4, 14]); arc(g, 212, 0, TAU, 12, GOLD) })), 0, 0, 0.1)
  const inner = plane(button, 4.7, 4.7, flat(ringArt((g) => { arc(g, 190, 0.3, 2.4, 6, GREEN); arc(g, 190, 3.4, 5.5, 6, RED); arc(g, 172, 0, TAU, 2, WHITE) })), 0, 0, 0.2)
  const core = new THREE.Group()
  button.add(core)
  const round = (r1, r2, d, mat, z) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, d, 40), mat)
    m.rotation.x = Math.PI / 2; m.position.z = z; button.add(m)
    return m
  }
  round(1.75, 1.95, 0.5, room.mats.dark, -0.45)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.16, 12, 48), room.mats.gold)
  collar.position.z = -0.1
  button.add(collar)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.48, 32, 20), new THREE.MeshStandardMaterial({ color: '#d80f2c', metalness: 0.35, roughness: 0.22, emissive: '#3a0008' }))
  dome.scale.z = 0.32
  core.add(dome)
  const buttonText = hud(core, 3, 3, 0, 0, 0.62, () => {})
  const buttonGlow = glint(button, RED, 7, 7, 0, 0, -0.2)

  /* message strip */
  const footer = new THREE.Group()
  scene.add(footer)
  const messageArt = (title, sub, color) => (g, w, h) => {
    frame(g, w, h, '')
    words(g, title, w / 2, h * 0.44, h * 0.36, color === GREEN ? '#8dffb4' : color === RED ? '#ffb3a8' : WHITE, { script: true, max: w * 0.9 })
    words(g, sub, w / 2, h * 0.76, h * 0.16, COOKIE, { max: w * 0.88 })
  }
  const message = hud(footer, 9.4, 2, 0, 0, 0, messageArt('', '', GOLD))

  const sparks = particles(scene, 700, { size: 0.3, gravity: 7, drag: 1 })
  const snow = particles(scene, 220, { size: 0.12, gravity: 0, drag: 0 })
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }))
  wave.position.z = 1
  scene.add(wave)

  let pressT = 9, waveT = 9, glitch = 0, lockT = -1, snowClock = 0, hudClock = 0

  function draw(text) {
    if (text === shown) return
    shown = text
    places.forEach((d, i) => d.set(setFor(i)[text[i]]))
  }

  return {
    // what the camera has to fit, and where each part goes for this screen shape
    // landscape screens only; a narrower window just shows more room around it
    layout() {
      const place = (o, x, y, s = 1) => { o.position.set(x, y, 0); o.scale.setScalar(s) }
      const screen = { w: 21.5, h: 11.2, y: 1.8 }
      room.layout({ ...screen, floorY: -9.7 })
      for (const m of [wall, gloss]) { m.scale.set(screen.w, screen.h, 1); m.position.y = screen.y }
      // crop the screen artwork instead of stretching it
      const k = screen.w / screen.h / (2048 / 1536)
      wallMap.repeat.set(Math.min(1, k), Math.min(1, 1 / k))
      wallMap.offset.set((1 - wallMap.repeat.x) / 2, (1 - wallMap.repeat.y) / 2)
      place(header, 0, 7.35, 0.8); logo.position.set(0, 9.75, 1); place(slab, 0, 1.75, 0.9) // logo sits above the frame, never over it
      place(left, -7.7, 3.5); place(right, 7.7, 3.5)
      place(wreaths[0], -7.7, -0.4, 1.05); place(wreaths[1], 7.7, -0.4, 1.05)
      place(footer, 0, -2.65, 0.75)
      place(button, 0, -7.15, 0.9) // clear gap below the display frame
      return { w: 24.6, h: 21.4, y: 0.85 }
    },
    time(seconds) {
      draw(seconds === null ? '----' : String(Math.min(9999, Math.floor(seconds * 100 + 1e-6))).padStart(4, '0'))
    },
    color(name) {
      palette = name
      const hex = { xmas: GOLD, green: GREEN, red: RED }[name]
      dotMats.forEach((m) => m.color.set(hex))
      const text = shown
      shown = ''
      if (text) draw(text)
    },
    // one large glyph in the middle of the slab: countdown numbers or the lock
    big(glyph, name = 'green') {
      const on = glyph !== null
      centre.group.visible = on
      places.forEach((d) => (d.group.visible = !on))
      dotGroup.visible = !on
      if (on) { centre.set(sets[name][glyph]); centreT = 0 }
    },
    label: (text, color = WHITE) => label.redraw(labelText(text, color)),
    say: (title, sub, color = GOLD) => message.redraw(messageArt(title, sub, color)),
    setButton: (a, b) => buttonText.redraw((g, w, h) => {
      words(g, a, w / 2, h * 0.42, h * 0.17, WHITE, { script: true, glow: true })
      words(g, b, w / 2, h * 0.6, h * 0.17, WHITE, { script: true, glow: true })
    }),
    press(color = GOLD) {
      pressT = 0; waveT = 0
      wave.material.color.set(color)
      sparks.emit(80, [button.position.x, button.position.y, 1], [color, WHITE], 9, 1, 0.8)
    },
    celebrate() {
      lockT = 0
      for (const x of [-4.5, 0, 4.5]) sparks.emit(180, [x, slab.position.y - 2, 1.5], [GREEN, RED, BLUE, GOLD], 10, 7, 2.4)
    },
    fail() {
      glitch = 0.7
      sparks.emit(150, [0, slab.position.y, 1.5], [RED, '#ff8a5c'], 11, 0, 1.1)
    },
    reset() { lockT = -1 },
    // mode: 'ready' | 'countdown' | 'running' | 'win' | 'lose'
    update(dt, time, mode) {
      const busy = mode === 'running' || mode === 'countdown'
      pressT += dt; waveT += dt; centreT += dt

      core.scale.setScalar((1 - Math.sin(Math.min(pressT / 0.22, 1) * Math.PI) * 0.14) * (mode === 'ready' ? 1 + Math.sin(time * 3) * 0.025 : 1))
      outer.rotation.z -= dt * (busy ? 2.2 : 0.45)
      inner.rotation.z += dt * (busy ? 3.1 : 0.7)
      buttonGlow.material.opacity = (busy ? 0.32 : 0.16) + Math.sin(time * (busy ? 8 : 3)) * 0.08

      const w = Math.min(waveT / 0.65, 1)
      wave.position.set(button.position.x, button.position.y, 1)
      wave.scale.setScalar((1.6 + w * 2.2) * button.scale.x); wave.material.opacity = (1 - w) * 0.7

      scan.position.y = 2.4 - ((time * (busy ? 3.4 : 1)) % 4.8)
      glints.forEach((s, i) => (s.material.opacity = 0.55 + Math.sin(time * 2.3 + i * 2) * 0.35))

      // numbers punch in; after a win the time and the lock take turns
      centre.group.scale.setScalar(1 + Math.max(0, 0.3 - centreT) * 2.5)
      if (lockT >= 0) {
        lockT += dt
        const showLock = lockT < 1.4
        if (showLock !== centre.group.visible) this.big(showLock ? 'lock' : null, 'green')
      }

      glitch = Math.max(0, glitch - dt)
      places.forEach((d, i) => (d.group.position.y = -0.05 + (glitch > 0 ? (Math.random() - 0.5) * glitch * 0.6 : 0) + (mode === 'win' ? Math.sin(time * 8 - i) * 0.08 : 0)))

      logoTime.value = time
      logo.scale.setScalar(1 + Math.sin(time * 1.7) * 0.025)
      farLights(time, 0.7); midLights(time, 1); nearLights(time, 1.4)
      room.update(time, busy)

      hudClock += dt
      if (hudClock > 0.12) { // telemetry refreshes at 8 fps, plenty and cheap
        hudClock = 0
        progress = time
        bars.redraw(processing(progress, busy))
        readout.redraw((g, cw, ch) => words(g, '❄  seconds  ❄', cw / 2, ch / 2, ch * 0.8, COOKIE, { script: true }))
      }

      snowClock += dt
      while (snowClock > 0.06) { snowClock -= 0.06; snow.emit(1, [0, 12, 1], ['#eaf2ff'], 0.4, -1.8, 12, 28) }
      sparks.update(dt); snow.update(dt)
    },
  }
}
