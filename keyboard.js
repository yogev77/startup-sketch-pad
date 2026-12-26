// Startup Sketch Pad · MIT · load this classic script inside the game document.
;(() => {
  const options = document.currentScript?.dataset ?? {}
  const layout = options.layout || 'wasd'
  if (!['wasd', 'arrows', 'bike'].includes(layout)) return
  const bike = layout === 'bike'
  const directions = layout === 'arrows'
    ? ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
    : ['KeyW', 'KeyS', 'KeyA', 'KeyD']
  const actions = bike
    ? ['Space', 'KeyJ', 'KeyN', 'KeyV', 'ShiftLeft', 'ShiftLeft']
    : ['Space', 'Escape', 'KeyC', 'Enter', 'KeyQ', 'KeyE']
  const hints = bike
    ? {left:'Steer', rt:'Pedal', lt:'Brake', rb:'Sprint', south:'Hop', east:'Jetpack', west:'Labels', north:'View'}
    : {left:layout === 'arrows' ? 'Arrow keys' : 'WASD', south:'Space', east:'Escape', west:'C', north:'Enter', lb:'Q', rb:'E'}
  const status = {type:'sketch-pad:ready:v1', mapped:true, used:false, controls:hints}
  const announce = parent !== window && options.announce !== 'false'
  function receive(event) {
    if (event.source === parent && event.origin.startsWith('https://') &&
        event.data?.type === 'sketch-pad:query:v1') {
      parent.postMessage(status, event.origin)
    }
  }
  if (announce) {
    addEventListener('message', receive)
    parent.postMessage(status, '*')
  }

  const held = new Map()
  const codes = {ArrowLeft:37, ArrowUp:38, ArrowRight:39, ArrowDown:40, Space:32, Escape:27, Enter:13, ShiftLeft:16}
  let armed = false
  let frame
  function send(type, code, el) {
    const key = code.startsWith('Key') ? code.slice(3).toLowerCase()
      : code === 'Space' ? ' ' : code === 'ShiftLeft' ? 'Shift' : code
    const n = codes[code] || key.toUpperCase().charCodeAt(0)
    const shiftKey = code === 'ShiftLeft' ? type === 'keydown' : held.has('ShiftLeft')
    const target = el.isConnected ? el : document
    target.dispatchEvent(new KeyboardEvent(type, {
      code, key, shiftKey, keyCode:n, which:n, bubbles:true, cancelable:true, composed:true
    }))
  }
  function clear() {
    armed = false
    for (const [code, el] of held) {
      held.delete(code)
      send('keyup', code, el)
    }
  }
  function tick() {
    frame = requestAnimationFrame(tick)
    const el = document.activeElement || document.body
    if (document.hidden || !document.hasFocus() || !el ||
        el.closest('input, textarea, select, [contenteditable], iframe')) return clear()
    let pad
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find(p => p?.connected && p.mapping === 'standard')
    } catch { return clear() }
    if (!pad) return clear()
    const down = i => !!pad.buttons[i]?.pressed
    const [x, y] = pad.axes
    const active = [down(12)||down(7)||y < -.48, down(13)||down(6)||y > .48,
      down(14)||x < -.48, down(15)||x > .48, ...actions.map((_, i) => down(i))]
    // Wait for neutral so the button that launched the game cannot fire an action.
    if (!armed) { armed = !active.some(Boolean); return }
    const next = new Set([...directions,...actions].filter((_, i) => active[i]))
    for (const [code, target] of held) {
      if (next.has(code)) continue
      held.delete(code)
      send('keyup', code, target)
    }
    for (const code of next) {
      if (held.has(code)) continue
      held.set(code, el)
      send('keydown', code, el)
    }
  }
  addEventListener('blur', clear)
  addEventListener('pagehide', clear)
  document.addEventListener('visibilitychange', clear)
  frame = requestAnimationFrame(tick)
  window.stopSketchKeyboard = () => {
    cancelAnimationFrame(frame)
    removeEventListener('blur', clear)
    removeEventListener('pagehide', clear)
    removeEventListener('message', receive)
    document.removeEventListener('visibilitychange', clear)
    clear()
    delete window.stopSketchKeyboard
  }
})()
