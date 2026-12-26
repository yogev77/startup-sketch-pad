import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const code=readFileSync(new URL('../keyboard.js',import.meta.url),'utf8')
for(const layout of ['wasd','arrows','bike']){
  test(layout+' · opt-in keyboard mapping inside game frame',()=>{
    const messages=[], keys=[], listeners={}
    const pad={connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false})),axes:[0,0]}
    let tick
    const el={isConnected:true,closest:()=>false,dispatchEvent:e=>keys.push(e.type+' '+e.code)}
    const ctx={
      parent:{postMessage:m=>messages.push(m)},window:{},
      document:{currentScript:{dataset:{layout}},activeElement:el,hasFocus:()=>true,addEventListener(){},removeEventListener(){}},
      navigator:{getGamepads:()=>[pad]},
      requestAnimationFrame:fn=>{tick=fn;return 1},cancelAnimationFrame(){},
      addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener(){},
      KeyboardEvent:class {constructor(type,{code}){this.type=type;this.code=code}}
    }
    vm.runInNewContext(code,ctx)
    assert.equal(messages[0].mapped,true)
    assert.equal(messages[0].used,false)
    pad.buttons[0].pressed=true;tick()
    assert.equal(keys.length,0)
    pad.buttons[0].pressed=false;tick()
    pad.buttons[7].pressed=true;tick();tick()
    listeners.blur()
    const forward=layout==='arrows'?'ArrowUp':'KeyW'
    assert.deepEqual(keys,['keydown '+forward,'keyup '+forward])
    pad.buttons[7].pressed=false;tick()
    pad.buttons[0].pressed=true;tick()
    pad.connected=false;tick()
    assert.deepEqual(keys.slice(2),['keydown Space','keyup Space'])
    el.closest=()=>true;pad.connected=true;tick()
    assert.equal(keys.length,4)
    ctx.window.stopSketchKeyboard()
  })
}
