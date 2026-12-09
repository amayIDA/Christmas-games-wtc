// Animated background: flowing red silk, light curtains and drifting twinkles, all on the graphics card.
import * as THREE from 'three'

const fragmentShader = `
precision mediump float;
varying vec2 vUv;
uniform float uTime, uAspect, uPulse, uParty;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }

// one layer of falling, twinkling stars
float stars(vec2 p, float scale, float speed) {
  p = p * scale + vec2(0.0, uTime * speed);
  vec2 cell = floor(p), f = fract(p) - 0.5;
  float h = hash(cell);
  f += (vec2(h, fract(h * 7.0)) - 0.5) * 0.6;
  float twinkle = 0.5 + 0.5 * sin(uTime * (2.0 + h * 4.0) + h * 30.0);
  float d = length(f);
  float cross = max(0.0, 1.0 - abs(f.x) * 30.0) * max(0.0, 1.0 - abs(f.y) * 6.0)
              + max(0.0, 1.0 - abs(f.y) * 30.0) * max(0.0, 1.0 - abs(f.x) * 6.0);
  return step(0.72, h) * twinkle * (smoothstep(0.13, 0.0, d) + cross * 0.5);
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
  float t = uTime * 0.35;

  // slow warping makes the colours flow like silk
  vec2 q = p;
  q.x += 0.18 * sin(q.y * 3.0 + t * 1.7);
  q.y += 0.14 * sin(q.x * 4.0 - t * 1.3);
  float silk = sin(q.x * 5.0 + sin(q.y * 4.0 + t) * 2.0 + t);
  float silk2 = sin((q.x + q.y) * 7.0 - t * 1.6);

  vec3 col = mix(vec3(0.27, 0.0, 0.04), vec3(0.62, 0.02, 0.07), 0.5 + 0.5 * silk);
  col += vec3(0.20, 0.03, 0.02) * pow(0.5 + 0.5 * silk2, 4.0);

  // light curtains hanging from the top
  float x = p.x + 0.03 * sin(p.y * 5.0 + t * 2.0);
  float curtain = pow(0.5 + 0.5 * sin(x * 38.0 + sin(x * 9.0 - t * 2.0) * 3.0), 10.0);
  col += vec3(1.0, 0.42, 0.18) * curtain * 0.16 * (0.4 + vUv.y);

  // northern lights ribbon: green and gold
  float band = p.y - 0.18 - 0.12 * sin(p.x * 2.4 + t * 1.5) - 0.05 * sin(p.x * 6.0 - t * 2.3);
  col += mix(vec3(0.05, 0.55, 0.25), vec3(0.95, 0.65, 0.15), 0.5 + 0.5 * sin(p.x * 2.0 + t)) * exp(-band * band * 55.0) * 0.28;

  col += vec3(1.0, 0.85, 0.55) * (stars(p, 9.0, 0.35) * 0.7 + stars(p + 3.7, 17.0, 0.55) * 0.45);

  // a catch sends a ring of light outwards; winning spins up golden rays
  float r = length(p);
  float wave = r - (1.0 - uPulse) * 1.2;
  col += vec3(1.0, 0.75, 0.3) * exp(-wave * wave * 60.0) * uPulse * 0.5;
  float rays = pow(0.5 + 0.5 * sin(atan(p.y, p.x) * 14.0 + uTime * 1.5), 3.0);
  col += vec3(1.0, 0.72, 0.2) * rays * uParty * (0.45 - r * 0.25);

  col *= 1.0 - 0.45 * smoothstep(0.35, 1.05, r);
  gl_FragColor = vec4(col, 1.0);
}`

export function buildBackdrop(scene) {
  const uniforms = { uTime: { value: 0 }, uAspect: { value: 16 / 9 }, uPulse: { value: 0 }, uParty: { value: 0 } }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  scene.add(mesh)
  return {
    pulse() { uniforms.uPulse.value = 1 },
    update(dt, time, aspect, celebrating) {
      uniforms.uTime.value = time % 600
      uniforms.uAspect.value = aspect
      uniforms.uPulse.value = Math.max(0, uniforms.uPulse.value - dt * 1.4)
      uniforms.uParty.value += ((celebrating ? 1 : 0) - uniforms.uParty.value) * Math.min(1, dt * 3)
    },
  }
}
