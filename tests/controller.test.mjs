import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createController, decodePad, getPads } from '../candy-cane-catch/public/controller.js'
let pads = [], splash = false, events = 0
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => pads } })
globalThis.document = { hidden: false, querySelector: () => splash ? {} : null }
globalThis.dispatchEvent = () => { events++ }
function pad({ mapping = '', axes = [0, 0], buttons = [], index = 0, id = 'USB arcade' } = {}) {
  return { mapping, axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: buttons.includes(i) })), index, id, connected: true }
}
test('all standalone games use the same controller implementation', async () => {
  const source = await readFile(new URL('../candy-cane-catch/public/controller.js', import.meta.url), 'utf8')
  for (const name of ['santa-time-lock', 'santa-slot-machine']) assert.equal(await readFile(new URL(`../${name}/public/controller.js`, import.meta.url), 'utf8'), source)
})
test('analog deadzone, D-pad and generic action buttons', () => {
  assert.deepEqual(decodePad(pad({ axes: [0.1, -0.1] })), { x: 0, y: 0, buttons: [] })
  assert.deepEqual(decodePad(pad({ mapping: 'standard', buttons: [13, 14, 0] })), { x: -1, y: 1, buttons: [0] })
  assert.deepEqual(decodePad(pad({ buttons: [12] })).buttons, [12])
})
test('all eight POV hat directions and neutral', () => {
  const directions = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]]
  for (let i=0;i<8;i++) {
    const axes = Array(10).fill(0); axes[9] = -1 + i*2/7
    const input = decodePad(pad({ axes })); assert.deepEqual([input.x,input.y], directions[i])
  }
  const axes = Array(10).fill(0); axes[9] = 3.29
  assert.deepEqual(decodePad(pad({ axes })), { x: 0, y: 0, buttons: [] })
})
test('button edges do not repeat; disconnect and reconnect resets held state', () => {
  const read = createController(); pads = [pad({ buttons: [0] })]
  assert.equal(read().buttonPressed, true); assert.equal(read().buttonPressed, false)
  pads=[]; read(); pads=[pad({ buttons: [0] })]; assert.equal(read().buttonPressed,true)
  pads=[pad({buttons:[0,1]})]; assert.equal(read().buttonPressed,true)
})
test('slot lever fires once per pull, including a standard D-pad down', () => {
  const read = createController(); pads=[pad({mapping:'standard',buttons:[13]})]
  assert.equal(read().downPressed,true); assert.equal(read().downPressed,false)
  pads=[pad()]; read(); pads=[pad({axes:[0,1]})]; assert.equal(read().downPressed,true)
})
test('splash consumes the first press and background tabs cannot play', () => {
  const read=createController(); splash=true; events=0; pads=[pad({buttons:[0]})]
  assert.equal(read().buttonPressed,false); assert.equal(events,1)
  splash=false; assert.equal(read().buttonPressed,false)
  pads=[pad()]; read(); document.hidden=true; pads=[pad({buttons:[1]})]
  assert.equal(read().buttonPressed,false); document.hidden=false; assert.equal(read().buttonPressed,false)
})
test('unavailable Gamepad API keeps keyboard-only games working', () => {
  navigator.getGamepads=()=>{throw new Error('disabled')}; assert.deepEqual(getPads(),[])
  delete navigator.getGamepads; assert.deepEqual(getPads(),[])
})
