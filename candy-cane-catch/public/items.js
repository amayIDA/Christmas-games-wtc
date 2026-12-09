// The six Christmas characters, built in code. Each is merged into one mesh so a full wall stays cheap.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = Math.PI * 2
const RED = '#e01b24', WHITE = '#fffaf2', GOLD = '#ffc23d', GREEN = '#1d9e4b', BLACK = '#1b1210'
const SKIN = '#ffc9a0', BROWN = '#a4581f', TAN = '#e7b57a', GINGER = '#d98a35'

function part(geo, color, [x, y, z] = [0, 0, 0], { scale = [1, 1, 1], rot = [0, 0, 0] } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo
  g.deleteAttribute('uv')
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale)))
  const c = new THREE.Color(color), colors = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}
const ball = (r) => new THREE.SphereGeometry(r, 16, 12)
const cyl = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 14)
const cone = (r, h) => new THREE.ConeGeometry(r, h, 16)
const eyes = (x, y, z, r = 0.11) => [-x, x].map((px) => part(ball(r), BLACK, [px, y, z]))

function candyCane() {
  const path = new THREE.CatmullRomCurve3([[0.35, -1.4], [0.35, -0.4], [0.33, 0.5], [0.15, 1.05], [-0.3, 1.2], [-0.68, 0.92], [-0.7, 0.45]].map(([x, y]) => new THREE.Vector3(x + 0.1, y, 0)))
  const tube = new THREE.TubeGeometry(path, 72, 0.26, 14).toNonIndexed()
  const uv = tube.attributes.uv, colors = new Float32Array(uv.count * 3)
  const red = new THREE.Color(RED), white = new THREE.Color(WHITE)
  for (let i = 0; i < uv.count; i += 3) { // one colour per triangle keeps the stripes crisp
    const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3, v = (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3
    const c = Math.floor(u * 14 + v * 2) % 2 ? white : red
    for (let k = 0; k < 3; k++) c.toArray(colors, (i + k) * 3)
  }
  tube.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  tube.deleteAttribute('uv')
  const ends = [0, 1].map((t) => { const p = path.getPoint(t); return part(ball(0.26), RED, [p.x, p.y, p.z]) })
  return [tube, ...ends]
}

const santa = () => [
  part(ball(0.8), SKIN, [0, 0, 0]),
  ...[[-0.62, -0.35, 0.3], [-0.36, -0.68, 0.45], [0, -0.82, 0.5], [0.36, -0.68, 0.45], [0.62, -0.35, 0.3], [-0.2, -0.45, 0.62], [0.2, -0.45, 0.62]].map((p) => part(ball(0.36), WHITE, p)),
  ...[-0.2, 0.2].map((x) => part(ball(0.2), WHITE, [x, -0.2, 0.8], { scale: [1.35, 0.7, 0.8] })),
  part(ball(0.17), '#ff8f7a', [0, -0.02, 0.84]),
  ...eyes(0.27, 0.18, 0.74),
  part(cone(0.8, 1.15), RED, [0.12, 1.05, -0.05], { rot: [0, 0, -0.25] }),
  part(new THREE.TorusGeometry(0.68, 0.19, 10, 24), WHITE, [0, 0.52, 0], { rot: [Math.PI / 2, 0, 0] }),
  part(ball(0.24), WHITE, [0.38, 1.6, 0]),
]

const snowman = () => [
  part(ball(0.9), WHITE, [0, -0.65, 0]),
  part(ball(0.62), WHITE, [0, 0.52, 0]),
  part(new THREE.TorusGeometry(0.5, 0.15, 10, 22), RED, [0, 0.1, 0], { rot: [Math.PI / 2, 0, 0] }),
  part(new THREE.BoxGeometry(0.26, 0.7, 0.16), RED, [0.34, -0.28, 0.78], { rot: [-0.2, 0, 0.12] }),
  part(cyl(0.66, 0.66, 0.1), BLACK, [0, 1.02, 0]),
  part(cyl(0.42, 0.45, 0.6), '#26202a', [0, 1.34, 0]),
  part(cyl(0.455, 0.46, 0.14), RED, [0, 1.15, 0]),
  ...eyes(0.22, 0.66, 0.56, 0.09),
  part(cone(0.11, 0.5), '#ff8a1e', [0, 0.48, 0.78], { rot: [Math.PI / 2, 0, 0] }),
  ...[-0.5, -0.85].map((y) => part(ball(0.1), BLACK, [0, y, 0.88])),
]

function reindeer() {
  const antler = (s) => [
    part(cyl(0.09, 0.11, 0.95), TAN, [s * 0.52, 1.05, 0], { rot: [0, 0, s * -0.4] }),
    part(cyl(0.07, 0.08, 0.55), TAN, [s * 0.88, 1.22, 0], { rot: [0, 0, s * -1.15] }),
    part(cyl(0.07, 0.08, 0.45), TAN, [s * 0.48, 1.42, 0], { rot: [0, 0, s * 0.35] }),
  ]
  return [
    part(ball(0.82), BROWN, [0, 0, 0], { scale: [1, 1.1, 0.9] }),
    part(ball(0.52), TAN, [0, -0.52, 0.45], { scale: [1.1, 0.85, 1] }),
    part(ball(0.23), RED, [0, -0.38, 1]),
    ...eyes(0.3, 0.14, 0.7, 0.13),
    ...[-1, 1].map((s) => part(cone(0.24, 0.62), BROWN, [s * 0.88, 0.45, 0], { rot: [0, 0, s * -1.05] })),
    ...antler(-1), ...antler(1),
  ]
}

function gingerbread() {
  const limb = (x, y, angle) => part(new THREE.CapsuleGeometry(0.27, 0.6, 4, 12), GINGER, [x, y, 0], { rot: [0, 0, angle], scale: [1, 1, 0.7] })
  return [
    part(ball(0.62), GINGER, [0, 0.72, 0], { scale: [1, 1, 0.65] }),
    part(ball(0.66), GINGER, [0, -0.28, 0], { scale: [1, 1.15, 0.62] }),
    limb(-0.72, 0, 1.25), limb(0.72, 0, -1.25), limb(-0.4, -1, -0.45), limb(0.4, -1, 0.45),
    ...eyes(0.2, 0.84, 0.4, 0.085),
    part(new THREE.TorusGeometry(0.22, 0.045, 8, 18, Math.PI), WHITE, [0, 0.62, 0.41], { rot: [0, 0, Math.PI] }),
    ...[[0, -0.05, RED], [0, -0.42, GREEN]].map(([x, y, c]) => part(ball(0.12), c, [x, y, 0.42])),
    ...[[-0.98, 0.08], [0.98, 0.08], [-0.55, -1.28], [0.55, -1.28]].map(([x, y]) => part(new THREE.TorusGeometry(0.19, 0.045, 6, 16), WHITE, [x, y, 0.18])),
  ]
}

const gift = () => [
  part(new THREE.BoxGeometry(1.55, 1.3, 1.2), RED, [0, -0.3, 0]),
  part(new THREE.BoxGeometry(1.75, 0.38, 1.35), '#f2333b', [0, 0.48, 0]),
  part(new THREE.BoxGeometry(0.3, 1.75, 1.38), GOLD, [0, -0.13, 0]),
  ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.3, 0.11, 8, 18), GOLD, [s * 0.3, 0.98, 0], { rot: [0, 0, s * -0.55], scale: [1.15, 0.85, 1] })),
  part(ball(0.18), GOLD, [0, 0.8, 0.1]),
]

export function buildItems() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08 })
  const geometries = Object.fromEntries(Object.entries({ cane: candyCane, santa, snowman, reindeer, gingerbread, gift }).map(([name, make]) => [name, mergeGeometries(make())]))
  return {
    others: ['santa', 'snowman', 'reindeer', 'gingerbread', 'gift'],
    make: () => new THREE.Mesh(geometries.cane, material),
    geometries,
  }
}

export { TAU }
