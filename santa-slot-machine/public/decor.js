// Santa's gift factory at night: workshop and gears on the left, a conveyor on a viaduct carrying
// presents away to a moonlit village, Santa's sleigh on the right, and garlands and lights in layers.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { fairyLights } from './fairy.js'

const TAU = Math.PI * 2

export function decorate(scene, MAT, giftBox, texture) {
  const std = (color, roughness = 0.5, metalness = 0.1, extra) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra })
  const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false })
  const m = {
    ...MAT,
    snow: std('#e6efff', 0.85, 0, { emissive: '#1d2a52' }), pine: std('#0d4a2c', 0.7, 0), wood: std('#562400', 0.75, 0), plank: std('#7a3a10', 0.7, 0),
    stone: std('#6c6f9a', 0.85, 0), roof: std('#34407a', 0.7, 0), house: std('#8a4a2a', 0.8, 0), house2: std('#4d5a8c', 0.8, 0),
    mountain: std('#3d4f96', 1, 0), purple: std('#7b2fa8', 0.35, 0.25), ribbon: std('#c4120a', 0.3, 0.3),
    window: glow('#ffce6e'), warm: glow('#ffab3d'), moon: glow('#f4f8ff'),
  }
  const root = new THREE.Group()
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    parent.add(mesh)
    return mesh
  }
  const group = (x, y, z, scale = 1, ry = 0, parent = root) => {
    const g = new THREE.Group()
    g.position.set(x, y, z); g.scale.setScalar(scale); g.rotation.y = ry
    parent.add(g)
    return g
  }
  const ball = (r, d = 14) => new THREE.SphereGeometry(r, d, Math.max(6, d - 4))
  const cyl = (a, b, h, d = 12) => new THREE.CylinderGeometry(a, b, h, d)
  const cone = (r, h, d = 12) => new THREE.ConeGeometry(r, h, d)
  const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 1, r)
  const torus = (r, t, arc = TAU) => new THREE.TorusGeometry(r, t, 8, 28, arc)
  const sprite = (map, color, size, x, y, z, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))
    s.position.set(x, y, z); s.scale.setScalar(size); scene.add(s)
    return s
  }
  const halo = texture(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,255,255,.9)'); grad.addColorStop(0.35, 'rgba(255,255,255,.3)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
  })

  /* ---------- building blocks ---------- */
  function pine(x, z, s) {
    const g = group(x, 0, z, s)
    add(g, cyl(0.35, 0.45, 1), m.wood, 0, 0.5)
    for (let i = 0; i < 4; i++) {
      const r = 2.5 - i * 0.48, y = 1.8 + i * 1.25
      add(g, cone(r, 2.2, 12), m.pine, 0, y)
      add(g, cone(r * 0.72, 1.15, 12), m.snow, 0, y + 0.58)
    }
  }

  function bow(x, y, z, s, parent = root) {
    const g = group(x, y, z, s, 0, parent)
    for (const side of [-1, 1]) {
      add(g, torus(0.42, 0.17), m.ribbon, side * 0.46, 0.1, 0, 0, side * 0.35, side * 0.3).scale.set(1.2, 0.75, 1)
      add(g, box(0.34, 1.15, 0.12), m.ribbon, side * 0.35, -0.65, 0, 0, 0, side * 0.45)
    }
    add(g, ball(0.24), m.ribbon, 0, 0, 0.12)
  }

  function bell(x, y, z, s, tilt = 0) {
    const g = group(x, y, z, s)
    g.rotation.z = tilt
    const profile = [[0.02, 0.9], [0.28, 0.82], [0.42, 0.55], [0.48, 0.1], [0.62, -0.3], [0.85, -0.52], [0.8, -0.6]].map(([px, py]) => new THREE.Vector2(px, py))
    add(g, new THREE.LatheGeometry(profile, 22), m.gold)
    add(g, torus(0.8, 0.08), m.gold, 0, -0.55, 0, Math.PI / 2)
    add(g, ball(0.2), m.gold, 0, -0.65)
    add(g, torus(0.14, 0.05), m.gold, 0, 1)
  }

  function garland(from, to, sag, count, thickness = 0.34) {
    const leaf = new THREE.IcosahedronGeometry(thickness, 0)
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to)
    for (let i = 0; i <= count; i++) {
      const t = i / count, p = a.clone().lerp(b, t)
      p.y -= Math.sin(t * Math.PI) * sag
      add(root, leaf, m.pine, p.x, p.y + ((i % 3) - 1) * thickness * 0.3, p.z, i, i * 2)
      if (i % 5 === 2) add(root, ball(thickness * 0.45, 10), i % 2 ? m.ribbon : m.gold, p.x, p.y, p.z + thickness * 0.8)
    }
  }

  function lantern(x, y, z, s, post = true) {
    const g = group(x, y, z, s)
    if (post) { add(g, cyl(0.13, 0.2, 2.4), m.gold, 0, -1.7); add(g, cyl(0.55, 0.65, 0.3), m.gold, 0, -2.9) }
    add(g, box(1, 0.18, 1), m.gold, 0, -0.5)
    add(g, cyl(0.34, 0.34, 0.9, 8), m.warm, 0, 0.05)
    for (const [cx, cz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) add(g, cyl(0.05, 0.05, 0.95, 6), m.gold, cx, 0.05, cz)
    add(g, cone(0.75, 0.55, 4), m.gold, 0, 0.78, 0, 0, Math.PI / 4)
    add(g, ball(0.28, 10), m.snow, 0, 1.05).scale.set(1.5, 0.6, 1.5)
    sprite(halo, '#ffae3d', 4.2 * s, x, y, z + 0.5, 0.7)
  }

  function house(x, z, s, wall, tower = false) {
    const g = group(x, 0, z, s)
    add(g, box(3.4, 2.8, 2.6), wall, 0, 1.4)
    add(g, cone(2.8, 2.2, 4), m.roof, 0, 3.85, 0, 0, Math.PI / 4).scale.z = 0.8
    add(g, cone(1.9, 1.35, 4), m.snow, 0, 4.4, 0, 0, Math.PI / 4).scale.z = 0.82
    for (const wx of [-0.9, 0.9]) add(g, new THREE.PlaneGeometry(0.8, 0.9), m.window, wx, 1.6, 1.32)
    if (tower) {
      add(g, box(1.5, 6.5, 1.5), wall, 0, 3.25, -0.4)
      add(g, cone(1.25, 3.4, 8), m.roof, 0, 8.2, -0.4)
      add(g, new THREE.CircleGeometry(0.45, 16), m.window, 0, 5.4, 0.37)
    }
  }

  function gear(radius, teeth, x, y, z, speed) {
    const shape = new THREE.Shape()
    for (let i = 0; i <= teeth * 4; i++) {
      const a = (i / (teeth * 4)) * TAU, r = i % 4 < 2 ? radius : radius * 0.82
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    for (let k = 0; k < 5; k++) { // spoke windows
      const hole = new THREE.Path(), a = (k / 5) * TAU
      hole.absarc(Math.cos(a) * radius * 0.45, Math.sin(a) * radius * 0.45, radius * 0.19, 0, TAU, true)
      shape.holes.push(hole)
    }
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.25, bevelEnabled: false, curveSegments: 8 }), m.gold)
    mesh.position.set(x, y, z)
    scene.add(mesh)
    const hub = new THREE.Mesh(ball(radius * 0.18), m.gold)
    hub.position.z = 0.25
    mesh.add(hub)
    gears.push([mesh, speed])
  }
  const gears = []

  /* ---------- sky ---------- */
  scene.background = texture(16, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0, '#050c33'); grad.addColorStop(0.45, '#12307a'); grad.addColorStop(0.68, '#3a5fae'); grad.addColorStop(1, '#101c4a')
    g.fillStyle = grad; g.fillRect(0, 0, 16, 512)
  })
  scene.fog = new THREE.Fog('#2a468f', 48, 105)
  add(root, ball(2.7, 28), m.moon, 15, 15, -30)
  sprite(halo, '#a8c8ff', 14, 15, 15, -29.5, 0.7)
  const starGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 260 }, (_, i) => new THREE.Vector3(((i * 127) % 120) - 60, 6 + ((i * 71) % 40), -42)))
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ map: halo, size: 0.7, transparent: true, depthWrite: false, fog: false })))
  for (const [x, r, h] of [[-30, 14, 13], [-8, 17, 10], [16, 15, 12], [36, 16, 15]]) {
    // Join the lower slope and snowy peak at one edge. Overlapping full cones
    // put both materials on the same surface and flicker as the camera sways.
    add(root, new THREE.CylinderGeometry(r * 0.35, r, h * 0.65, 7, 1, true), m.mountain, x, h * 0.325 - 1, -40)
    add(root, new THREE.ConeGeometry(r * 0.35, h * 0.35, 7, 1, true), m.snow, x, h * 0.825 - 1, -40)
  }

  /* ---------- village in the distance ---------- */
  house(14, -24, 1, m.house, true)
  for (const [x, z, s, w] of [[5, -27, 0.9, m.house2], [9, -23, 0.8, m.house], [19, -22, 1, m.house2], [24, -26, 1.1, m.house], [17.5, -29, 0.9, m.house], [11, -30, 1, m.house2], [28, -20, 1, m.house2], [-2, -30, 1, m.house], [-24, -22, 1.2, m.house2]]) house(x, z, s, w)
  for (const [x, z, s] of [[2, -22, 0.9], [21, -17, 0.95], [26, -15, 1.2], [7, -29, 1], [-19, -16, 1.4], [-25, -10, 1.3], [-2, -24, 0.8]]) pine(x, z, s)

  /* ---------- Santa's workshop, left ---------- */
  const wx = -11.4, wz = -6
  add(root, box(9, 12, 1.2), m.wood, wx, 6, wz - 1)
  for (let i = 0; i < 11; i++) add(root, box(9.05, 0.09, 0.1), m.plank, wx, 0.8 + i * 1.1, wz - 0.35)
  add(root, new THREE.PlaneGeometry(5, 5.4), std('#c46a1a', 0.8, 0, { emissive: '#8a3a00' }), wx, 4.9, wz - 0.32)
  add(root, new THREE.CircleGeometry(2.5, 28, 0, Math.PI), std('#c46a1a', 0.8, 0, { emissive: '#8a3a00' }), wx, 7.6, wz - 0.32)
  add(root, torus(2.7, 0.3, Math.PI), m.gold, wx, 7.6, wz)
  add(root, torus(3.15, 0.12, Math.PI), m.gold, wx, 7.6, wz)
  for (const side of [-2.7, 2.7]) add(root, box(0.55, 5.8, 0.6), m.gold, wx + side, 4.7, wz)
  for (const [sy, count] of [[7.1, 4], [5.7, 5]]) { // shelves full of presents
    add(root, box(4.8, 0.16, 0.7), m.plank, wx, sy, wz)
    for (let i = 0; i < count; i++) {
      const g = giftBox(['#c4120a', '#0a6b42', '#7b2fa8', '#2c63b8'][(i + count) % 4], 0.7 + (i % 2) * 0.15)
      g.position.set(wx - 1.8 + i * (3.6 / (count - 1)), sy + 0.46, wz + 0.1)
      root.add(g)
    }
  }
  // sloping roof under a thick layer of snow, with icicles
  for (const side of [-1, 1]) {
    add(root, box(6, 0.45, 2.6), m.wood, wx + side * 2.55, 12.5, wz, 0, 0, side * -0.38)
    add(root, box(6.2, 0.55, 2.7), m.snow, wx + side * 2.55, 12.98, wz, 0, 0, side * -0.38)
  }
  for (let i = 0; i < 22; i++) {
    const t = i / 21, px = wx - 5.2 + t * 10.4, py = 12.95 - Math.abs(t - 0.5) * 4.1
    add(root, ball(0.36, 10), m.snow, px, py - 0.25, wz + 1.2).scale.y = 0.7
    if (i % 2) add(root, cone(0.1, 0.5 + (i % 5) * 0.18, 6), m.snow, px, py - 0.85, wz + 1.25, Math.PI)
  }
  garland([wx - 4.4, 10.4, wz + 0.4], [wx + 4.4, 10.4, wz + 0.4], -1.1, 36, 0.4)
  // big wreath with a bow above the arch
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU
    add(root, new THREE.IcosahedronGeometry(0.42, 0), m.pine, wx + Math.cos(a) * 1.15, 11.2 + Math.sin(a) * 1.15, wz + 0.7, i, i)
    if (i % 3 === 0) add(root, ball(0.16, 8), i % 2 ? m.ribbon : m.gold, wx + Math.cos(a) * 1.15, 11.2 + Math.sin(a) * 1.15, wz + 1.15)
  }
  bow(wx, 10.3, wz + 1.2, 1.15)
  lantern(wx + 3.9, 6.4, wz + 0.6, 0.85, false)
  gear(1.7, 14, wx - 3.9, 6.6, wz + 0.1, 0.35)
  gear(1.15, 11, wx - 3.1, 4.2, wz + 0.45, -0.55)
  gear(0.85, 9, wx - 4.2, 2.8, wz + 0.7, 0.8)
  for (const [x, y, s] of [[wx - 3.4, 0.9, 1.7], [wx - 1.8, 0.6, 1.15]]) {
    add(root, box(s, s, s), m.plank, x, y, wz + 1.2)
    add(root, box(s * 1.1, 0.25, s * 1.1), m.snow, x, y + s / 2 + 0.08, wz + 1.2)
  }

  /* ---------- conveyor on a viaduct ---------- */
  const path = new THREE.CatmullRomCurve3([[-11.4, 3.2, -6.2], [-8.5, 3.2, -4.8], [-4.5, 3, -7.5], [2, 2.8, -8], [7.5, 3, -9], [10.5, 3.6, -13], [7.5, 4.3, -18], [10, 4.8, -24], [17, 5.2, -29]].map((p) => new THREE.Vector3(...p)))
  const planks = texture(64, 64, (g) => {
    g.fillStyle = '#5a3a55'; g.fillRect(0, 0, 64, 64)
    g.fillStyle = '#8b6178'; g.fillRect(0, 6, 64, 40)
    g.fillStyle = '#2a1630'; g.fillRect(0, 0, 64, 6)
  })
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping
  const SEG = 110, pos = [], uv = [], index = [], rails = [[], []]
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG, p = path.getPointAt(t), d = path.getTangentAt(t)
    const side = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(1.15)
    for (const [k, s] of [[0, -1], [1, 1]]) {
      const v = p.clone().addScaledVector(side, s)
      pos.push(v.x, v.y, v.z); uv.push(k, t * 70)
      rails[k].push(v.clone().setY(v.y + 0.18))
    }
    if (i < SEG) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const deck = new THREE.BufferGeometry()
  deck.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  deck.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  deck.setIndex(index)
  deck.computeVertexNormals()
  scene.add(new THREE.Mesh(deck, new THREE.MeshStandardMaterial({ map: planks, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide })))
  const railBulbs = []
  for (const rail of rails) {
    const curve = new THREE.CatmullRomCurve3(rail)
    add(root, new THREE.TubeGeometry(curve, 90, 0.17, 8), m.gold)
    add(root, new THREE.TubeGeometry(curve, 90, 0.28, 8), m.ribbon, 0, -0.38)
    for (let i = 1; i < 46; i++) { const p = curve.getPointAt(i / 46); railBulbs.push([[p.x, p.y - 0.15, p.z + 0.3], [p.x + 0.01, p.y - 0.15, p.z + 0.3], 0, 1, 0.1]) }
  }
  for (let i = 2; i < 20; i++) { // stone piers and arches
    const t = i / 20, p = path.getPointAt(t), d = path.getTangentAt(t), turn = Math.atan2(-d.z, d.x)
    add(root, box(0.7, p.y - 0.5, 1.7), m.stone, p.x, (p.y - 0.5) / 2, p.z, 0, turn)
    add(root, torus(1.05, 0.22, Math.PI), m.stone, p.x, p.y - 1.55, p.z, 0, turn)
  }
  const cargo = Array.from({ length: 12 }, (_, i) => {
    const g = giftBox(['#c4120a', '#0a6b42', '#7b2fa8'][i % 3], 1.25)
    scene.add(g)
    return g
  })

  /* ---------- Santa's sleigh, right ---------- */
  const sleigh = group(9.6, 0, -0.5, 1.15, -0.35)
  const hull = new THREE.Shape()
  hull.moveTo(-2.3, 1.1); hull.quadraticCurveTo(-2.6, 3.4, -1.5, 3.1); hull.quadraticCurveTo(-0.8, 1.9, 0.4, 2); hull.quadraticCurveTo(1.6, 2.1, 2.1, 2.7); hull.quadraticCurveTo(2.9, 1.1, 1.4, 0.75); hull.lineTo(-1.4, 0.75); hull.quadraticCurveTo(-2.2, 0.8, -2.3, 1.1)
  add(sleigh, new THREE.ExtrudeGeometry(hull, { depth: 1.7, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 2 }), m.ribbon, 0, 0, -0.85)
  for (const z of [-0.85, 0.95]) {
    const rim = new THREE.CatmullRomCurve3([[-2.3, 1.1], [-2.35, 2.9], [-1.5, 3.1], [-0.6, 2.1], [0.4, 2], [1.4, 2.2], [2.1, 2.7]].map(([x, y]) => new THREE.Vector3(x, y, z)))
    add(sleigh, new THREE.TubeGeometry(rim, 40, 0.11, 8), m.gold)
    const runner = new THREE.CatmullRomCurve3([[-2.6, 0.4], [-2, 0.12], [1.6, 0.12], [2.7, 0.45], [2.85, 1.1], [2.45, 1.3]].map(([x, y]) => new THREE.Vector3(x, y, z)))
    add(sleigh, new THREE.TubeGeometry(runner, 40, 0.13, 8), m.gold)
    for (const x of [-1.2, 1]) add(sleigh, cyl(0.08, 0.08, 0.8, 8), m.gold, x, 0.45, z)
  }
  for (const [x, y, s, c, r] of [[-1.2, 2.45, 1.1, '#0a6b42', 0.3], [0, 2.55, 1.35, '#7b2fa8', -0.2], [1.1, 2.4, 0.9, '#c4120a', 0.5], [-0.5, 3.4, 0.75, '#2c63b8', 0.1]]) {
    const g = giftBox(c, s)
    g.position.set(x, y, 0); g.rotation.y = r
    sleigh.add(g)
  }

  /* ---------- around the machine ---------- */
  lantern(-6.1, 3.2, 2.2, 1.05); lantern(6.1, 3.2, 2.2, 1.05)
  for (const [x, z, s] of [[-14.5, 1, 1.05], [14.8, -4, 1.3], [-10.8, 5.5, 0.55], [12.4, 4.5, 0.62], [-7.8, -2.2, 0.7], [13.5, 1, 0.8]]) pine(x, z, s)
  for (const [x, z, size, c, r] of [
    [-4.8, 3.9, 1.2, '#c4120a', 0.5], [-6.9, 4.4, 0.9, '#0a6b42', 1], [-4.2, 5.7, 0.65, '#7b2fa8', -0.4], [-8.8, 2.8, 1.15, '#2c63b8', 0.3],
    [4.9, 3.8, 1.05, '#7b2fa8', -0.5], [6.8, 4.6, 0.75, '#c4120a', 0.6],
  ]) {
    const g = giftBox(c, size)
    g.position.set(x, size / 2, z); g.rotation.y = r
    root.add(g)
  }

  // greenery, bow and bell across the front of the machine
  garland([-2.9, 4.65, 1.9], [2.9, 4.65, 1.9], 0.3, 30, 0.24)
  bow(0, 4.6, 2.3, 0.95)
  bell(0, 3.85, 2.35, 0.55)
  for (const x of [-2.85, 2.85]) { add(root, ball(0.55), m.snow, x, 3.85, 1.6).scale.set(1.3, 0.45, 1); add(root, ball(0.5), m.snow, x * 1.05, 0.5, 2.1).scale.set(1.5, 0.5, 1) }
  for (const side of [-1, 1]) { // golden gear windows in the base
    add(root, box(1.15, 2.3, 0.1), m.wood, side * 2, 1.9, 1.42)
    add(root, torus(0.58, 0.07), m.gold, side * 2, 2.5, 1.52)
  }
  gear(0.52, 10, -2, 2.5, 1.45, 0.9); gear(0.42, 9, -1.9, 1.45, 1.45, -1.1)
  gear(0.52, 10, 2, 2.5, 1.45, -0.9); gear(0.42, 9, 1.9, 1.45, 1.45, 1.1)

  /* ---------- ground ---------- */
  add(root, new THREE.CircleGeometry(60, 48), std('#8ea6e0', 0.95, 0, { emissive: '#101c48' }), 0, -0.02, 0, -Math.PI / 2)
  for (const [x, z, r] of [[-12, 5.5, 2.2], [-8.5, 7.5, 1.4], [12.5, 5.5, 2.4], [8.5, 7.8, 1.3], [-17, -2, 3], [17, -2, 3], [-6, -5, 2], [5, -5.5, 2.2], [15, -12, 4], [-16, -12, 4]]) {
    add(root, ball(r, 18), m.snow, x, -r * 0.3, z).scale.set(1.5, 0.45, 1)
  }

  /* ---------- overhead: beam of greenery with bells ---------- */
  garland([-15, 14.9, -2], [0, 14.4, -2], 1.7, 48); garland([0, 14.4, -2], [15, 14.9, -2], 1.7, 48)
  for (const x of [-7.5, 7.5]) {
    add(root, cyl(0.04, 0.04, 1.6, 4), m.gold, x, 12.2, -1.8)
    bell(x - 0.55, 11, -1.8, 0.9, -0.3); bell(x + 0.55, 10.8, -1.7, 0.9, 0.3)
    bow(x, 12.1, -1.4, 0.75)
  }

  // one mesh per material
  root.updateMatrixWorld(true)
  const buckets = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(o.matrixWorld)
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    buckets.get(o.material).push(geo)
  })
  for (const [material, geos] of buckets) scene.add(new THREE.Mesh(mergeGeometries(geos), material))

  /* ---------- fairy lights, back to front ---------- */
  const farLights = fairyLights(scene, [
    ...railBulbs,
    [[-4, 12, -20], [10, 10.5, -20], 2, 24, 0.17], [[10, 10.5, -20], [27, 12.5, -20], 2.4, 24, 0.17],
  ])
  const midLights = fairyLights(scene, [
    [[-15.8, 10.2, -5.2], [-11.4, 12.9, -4.6], 0.2, 12], [[-11.4, 12.9, -4.6], [-7, 10.2, -5.2], 0.2, 12],
    [[-14, 7.6, -4.4], [-8.8, 7.6, -4.4], -2.3, 16, 0.11],
    [[-7, 10.4, -4], [0, 12.4, -4], 1.6, 18], [[0, 12.4, -4], [8, 10.6, -4], 1.6, 18], [[8, 10.6, -4], [18, 12.4, -4], 1.8, 20],
  ])
  const nearLights = fairyLights(scene, [
    [[-15, 14.2, -0.8], [0, 13.8, -0.8], 1.9, 30], [[0, 13.8, -0.8], [15, 14.2, -0.8], 1.9, 30],
    [[-14, 0.5, 6], [-7, 0.4, 7], -0.15, 18, 0.11], [[7, 0.4, 7], [14, 0.5, 6], -0.15, 18, 0.11],
    [[-2.9, 4.8, 2.2], [2.9, 4.8, 2.2], 0.45, 20, 0.08],
  ])

  return (time) => {
    farLights(time, 0.7); midLights(time, 1); nearLights(time, 1.4)
    for (const [mesh, speed] of gears) mesh.rotation.z = time * speed
    planks.offset.y = -(time * 0.9) % 1
    cargo.forEach((g, i) => {
      const t = (time * 0.025 + i / cargo.length) % 1
      path.getPointAt(t, g.position)
      g.position.y += 0.66
      const d = path.getTangentAt(t)
      g.rotation.y = Math.atan2(-d.z, d.x)
      g.scale.setScalar(Math.min(1, t * 14, (1 - t) * 14))
    })
  }
}
