import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buttons,readPad,connectPad} from '../pad.mjs'

const fake = id => ({
  id, index:0, connected:true, mapping:'standard', axes:[0.1,0,1,-1],
  buttons:buttons.map(()=>({pressed:false,value:0}))
})
for (const id of ['DualSense Wireless Controller','Xbox Wireless Controller']) {
  test(id+' · standard layout, sticks and triggers',()=>{
    const pad=fake(id)
    pad.buttons[7].value=0.6
    for (let i=0;i<buttons.length;i++) {
      pad.buttons[i].pressed=true
      const state=readPad(pad)
      assert.deepEqual(state.left,[0,0])
      assert.ok(Math.abs(Math.hypot(...state.right)-1)<1e-8)
      assert.equal(state.values.rt,0.6)
      assert.deepEqual(buttons.filter(k=>state.pressed[k]),[buttons[i]])
      pad.buttons[i].pressed=false
    }
  })
}
test('unavailable devices and invalid deadzone',()=>{
  assert.equal(readPad(null),null)
  assert.equal(readPad({...fake(),mapping:''}),null)
  assert.throws(()=>readPad(fake(),1),RangeError)
})
test('edge triggers, disconnect, shutdown and capability-only messages',()=>{
  let tick, ended=false
  const events=[], messages=[], pad=fake()
  const win=globalThis.window=new EventTarget()
  globalThis.parent={postMessage:m=>messages.push(m)}
  globalThis.document={hasFocus:()=>true}
  Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>[pad]},configurable:true})
  globalThis.requestAnimationFrame=f=>{tick=f;return 1}
  globalThis.cancelAnimationFrame=()=>{ended=true}
  const stop=connectPad((s,taps)=>{
    events.push(s?taps:null)
    return s?.pressed.south
  },{controls:{south:'Jump'}})
  pad.buttons[0].pressed=true
  tick();tick();pad.connected=false;tick();tick()
  assert.deepEqual(events,[['south'],[],null])
  win.dispatchEvent(new Event('blur'))
  stop()
  assert.ok(ended)
  assert.deepEqual(messages,[false,true].map(used=>({type:'sketch-pad:ready:v1',controls:{south:'Jump'},used})))
  connectPad(()=>{},{announce:false})()
  assert.equal(messages.length,2)
})
