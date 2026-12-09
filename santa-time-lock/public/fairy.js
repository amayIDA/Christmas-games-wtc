// Strings of fairy lights hung at several depths: twisted wire, sockets, glass bulbs, hot filament and soft halo.
// Instanced and merged, so hundreds of bulbs cost a handful of draw calls.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const COLORS = ['#ffbe6e', '#ffbe6e', '#ff4b32', '#ffbe6e', '#35d873', '#ffbe6e', '#4f9dff'].map((c) => new THREE.Color(c))

function glowTexture(stops) {
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [at, alpha] of stops) grad.addColorStop(at, `rgba(255,255,255,${alpha})`)
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}
const halo = glowTexture([[0, 0.9], [0.15, 0.4], [0.4, 0.11], [1, 0]])
const core = glowTexture([[0, 1], [0.25, 0.85], [0.6, 0.12], [1, 0]])

// a teardrop of glass, one unit in radius, hanging from the origin; brightest round the filament
function bulbGeometry() {
  const shape = [[0, -3.1], [0.3, -2.85], [0.72, -2.2], [0.96, -1.45], [0.85, -0.75], [0.52, -0.2], [0.45, 0]]
  const geo = new THREE.LatheGeometry(shape.map(([x, y]) => new THREE.Vector2(x, y)), 8)
  const p = geo.attributes.position, shade = []
  for (let i = 0; i < p.count; i++) {
    const v = 1.25 - Math.min(0.7, Math.abs(p.getY(i) + 1.4) * 0.45)
    shade.push(v, v, v)
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3))
  return geo
}

const points = (positions, texture, size) => {
  const geo = new THREE.BufferGeometry().setFromPoints(positions)
  geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(positions.length * 3), 3))
  const mat = new THREE.PointsMaterial({ map: texture, size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
  const cloud = new THREE.Points(geo, mat)
  cloud.frustumCulled = false
  return cloud
}

// strands: [from, to, sag, bulbCount, bulbRadius]
export function fairyLights(scene, strands) {
  const bulbs = [], wires = []
  for (const [from, to, sag, count, r = 0.14] of strands) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to)
    const at = (t) => { const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; return p }
    for (let i = 0; i <= count; i++) {
      const n = bulbs.length
      // each bulb leans its own way, as real ones do
      bulbs.push({ at: at(i / count), r: r * 0.75, lean: Math.sin(n * 12.9) * 0.55, tip: Math.cos(n * 7.3) * 0.45, color: COLORS[n % COLORS.length], phase: n * 2.4 })
    }
    if (count > 1) { // two cords twisted round each other
      const steps = count * 7
      for (const side of [0, Math.PI]) {
        const path = []
        for (let i = 0; i <= steps; i++) {
          const p = at(i / steps), turn = (i / steps) * count * Math.PI * 2 + side
          p.y += Math.sin(turn) * r * 0.28
          p.z += Math.cos(turn) * r * 0.28
          path.push(p)
        }
        wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), steps, r * 0.13, 3))
      }
    }
  }
  const green = new THREE.MeshStandardMaterial({ color: '#17361f', roughness: 0.55, metalness: 0.2, emissive: '#06140a' })
  if (wires.length) scene.add(new THREE.Mesh(mergeGeometries(wires), green))

  const n = bulbs.length
  const sockets = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.62, 0.9, 7).translate(0, -0.35, 0), green, n)
  const glass = new THREE.InstancedMesh(bulbGeometry().translate(0, -0.75, 0), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), n)
  const dummy = new THREE.Object3D(), down = new THREE.Vector3()
  const centres = bulbs.map((b, i) => {
    dummy.position.copy(b.at); dummy.rotation.set(b.tip, 0, b.lean); dummy.scale.setScalar(b.r); dummy.updateMatrix()
    sockets.setMatrixAt(i, dummy.matrix)
    glass.setMatrixAt(i, dummy.matrix)
    glass.setColorAt(i, b.color)
    return down.set(0, -2.2 * b.r, 0).applyEuler(dummy.rotation).add(b.at).clone().add(new THREE.Vector3(0, 0, b.r))
  })
  sockets.frustumCulled = glass.frustumCulled = false
  const size = bulbs.reduce((s, b) => s + b.r, 0) / n
  const glow = points(centres, halo, size * 15), hot = points(centres, core, size * 3.2)
  scene.add(sockets, glass, glow, hot)

  const tint = new THREE.Color(), white = new THREE.Color('#fff4dc'), spark = new THREE.Color()
  let next = 0
  return (time, speed = 1) => {
    if (time < next && time > next - 1) return // 20 times a second is plenty for a twinkle
    next = time + 0.05
    bulbs.forEach((b, i) => {
      // a slow, uneven breathing with the odd bright sparkle, different for every bulb
      const t = time * speed
      const level = 0.74 + 0.16 * Math.sin(t * 1.3 + b.phase) + 0.1 * Math.sin(t * 3.1 + b.phase * 1.7)
      glass.setColorAt(i, tint.copy(b.color).multiplyScalar(0.35 + level * 0.75))
      tint.copy(b.color).multiplyScalar(level * level * 0.75).toArray(glow.geometry.attributes.color.array, i * 3)
      spark.copy(b.color).lerp(white, 0.65).multiplyScalar(level * 0.85).toArray(hot.geometry.attributes.color.array, i * 3)
    })
    glass.instanceColor.needsUpdate = glow.geometry.attributes.color.needsUpdate = hot.geometry.attributes.color.needsUpdate = true
  }
}
