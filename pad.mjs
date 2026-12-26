// Standard Gamepad layout. No browser globals are read at import time.
export const buttons = Object.freeze([
  'south','east','west','north','lb','rb','lt','rt','select','start',
  'ls','rs','up','down','left','right','home'
])

export function readPad(pad, deadzone = 0.16) {
  if (!pad?.connected || pad.mapping !== 'standard') return null
  if (!(deadzone >= 0 && deadzone < 1)) throw new RangeError('Invalid deadzone')
  function stick(i) {
    const x = pad.axes[i] || 0, y = pad.axes[i+1] || 0
    const length = Math.hypot(x,y)
    if (length <= deadzone) return [0,0]
    const scale = (Math.min(1,length)-deadzone)/(1-deadzone)/length
    return [x*scale,y*scale]
  }
  const pressed = {}, values = {}
  buttons.forEach((name,i) => {
    const button = pad.buttons[i]
    pressed[name] = !!button?.pressed
    values[name] = button?.value ?? 0
  })
  return {index:pad.index, left:stick(0), right:stick(2), pressed, values}
}

// The embedding page may ask whether the game has opted into gamepad controls.
// A reply contains only capability metadata, action labels and an optional acknowledgement.
export function connectPad(onFrame, {deadzone = 0.16, announce = true, controls = {}} = {}) {
  if (typeof onFrame !== 'function') throw new TypeError('Expected a frame handler')
  if (!Number.isFinite(deadzone) || deadzone < 0 || deadzone >= 1) throw new RangeError('Invalid deadzone')
  let frame, previous = null
  let used = false
  const hints = {}
  for (const name of ['left','right','dpad',...buttons]) {
    if (typeof controls[name] === 'string') hints[name] = controls[name].slice(0,32)
  }
  function status() {
    return {type:'sketch-pad:ready:v1',controls:hints,used}
  }
  function announceSupport() {
    if (parent !== window) parent.postMessage(status(), '*')
  }
  function query(event) {
    if (parent !== window && event.source === parent && event.origin.startsWith('https://')
      && event.data?.type === 'sketch-pad:query:v1') {
      parent.postMessage(status(),event.origin)
    }
  }
  function clear() {
    if (previous) { previous = null; onFrame(null,[]) }
  }
  function tick() {
    frame = requestAnimationFrame(tick)
    if (document.hidden || !document.hasFocus()) return clear()
    let pads
    try { pads = navigator.getGamepads?.() || [] } catch { return clear() }
    const pad = Array.from(pads).find(p => p?.connected && p.mapping === 'standard')
    const state = readPad(pad,deadzone)
    if (!state) return clear()
    if (previous && previous.index !== state.index) clear()
    const taps = buttons.filter(k => state.pressed[k] && !previous?.pressed[k])
    previous = state
    const handled = onFrame(state,taps)
    if (announce && !used && handled === true && (buttons.some(k=>state.pressed[k])
      || state.left.some(Boolean) || state.right.some(Boolean))) {
      used = true
      announceSupport()
    }
  }
  if (announce) {
    window.addEventListener('message',query)
    announceSupport()
  }
  window.addEventListener('blur',clear)
  frame = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('message',query)
    window.removeEventListener('blur',clear)
    clear()
  }
}
