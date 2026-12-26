const $=id=>document.getElementById(id)
const error=e=>$('notice').textContent=e.message
async function init(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 if(!tab.url?.startsWith('https://'))return
 const embedded=['startupsketch.com','www.startupsketch.com'].includes(new URL(tab.url).hostname)
 const target={tabId:tab.id}
 const [{result:src}]=embedded?await chrome.scripting.executeScript({target,func:()=>document.querySelector('dialog.gameShell[open] iframe')?.src}):[{result:tab.url}]
 if(!src||!src.startsWith('https://'))return
 // Jetpack City's public entry point redirects through the old Ride Any City URL.
 const entry=new URL(src)
 const cycling=(entry.hostname==='jetpackcity.com'&&entry.pathname==='/')||
   (entry.hostname==='dannomayernotabot.github.io'&&['/jetpack-city/','/ride-any-city/'].includes(entry.pathname))
 const url=cycling?new URL('https://dannomayernotabot.github.io/jetpack-city/'):entry
 const key=url.origin+url.pathname
 const matchURL=cycling?url.href:src
 $('game').textContent='Game host · '+url.hostname
 $('layout').value=(await chrome.storage.local.get(key))[key]||(cycling?'bike':'off')
 const tips=$('tips').textContent
 $('layout').onchange=()=>{
   $('tips').textContent=$('layout').value==='bike'?'R2 pedals, L2 brakes. Steer with the left stick. Hold R1 to sprint. × hops, ○ toggles jetpack, △ changes view and □ toggles labels.':tips
 }
 $('layout').onchange()
 $('apply').disabled=false
 $('apply').onclick=async()=>{
  try{
   const mode=$('layout').value
   const perm={origins:[url.origin+'/*']}
   if(embedded&&mode!=='off'&&!await chrome.permissions.request(perm))throw Error('Permission declined. Native controls remain available.')
   const frames=embedded?{...target,allFrames:true}:target
   const results=await chrome.scripting.executeScript({target:frames,func:identify,args:[matchURL]})
   const match=results.find(f=>f.result&&(embedded?f.frameId!==0:f.frameId===0))
   if(match){
    const result=await chrome.scripting.executeScript({target:{...target,documentIds:[match.documentId]},func:mapPad,args:[mode,matchURL]})
    if(!result[0]?.result)throw Error('Game changed. Reopen the extension.')
   }else if(mode!=='off')throw Error('Game frame unavailable. Redirects and nested players may be unsupported.')
   await chrome.storage.local.set({[key]:mode})
   $('notice').textContent=mode==='off'?'Mapping off.':'Mapping on. Click the game, then press a controller button.'
  }catch(e){error(e)}
 }
}
function identify(src){
 return window.parent===window.top&&location.origin+location.pathname===new URL(src).origin+new URL(src).pathname
}
function mapPad(mode,src){
 if(location.origin+location.pathname!==new URL(src).origin+new URL(src).pathname||parent!==top)return false
 if(window!==top&&!/^https:\/\/(www\.)?startupsketch\.com$/.test(location.ancestorOrigins[0]))return false
 globalThis.stopSketchPad?.()
 if(mode==='off')return true
 const bike=mode==='bike'
 const keys=mode==='wasd'||bike?['KeyW','KeyS','KeyA','KeyD']:['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
 const held=new Map()
 let raf=0,armed=false
 function send(type,code,target){
  const key=code==='ShiftLeft'?'Shift':code==='Space'?' ':code.startsWith('Key')?code.slice(3).toLowerCase():code
  const n=({ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40,Space:32,Enter:13,Escape:27,Tab:9,ShiftLeft:16})[code]||key.toUpperCase().charCodeAt(0)
  target.dispatchEvent(new KeyboardEvent(type,{key,code,shiftKey:code==='ShiftLeft'?type==='keydown':held.has('ShiftLeft'),keyCode:n,which:n,bubbles:true,cancelable:true,composed:true}))
 }
 function release(){for(const [code,el] of held)send('keyup',code,el.isConnected?el:document);held.clear();armed=false}
 function poll(){
  raf=requestAnimationFrame(poll)
  const el=document.activeElement||document.body
  if(document.hidden||!document.hasFocus()||el?.closest('input,textarea,select,[contenteditable]'))return release()
  let pad
  try {pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')}
  catch {return release()}
  if(!pad)return release()
  const down=i=>pad.buttons[i]?.pressed
  const [x,y]=pad.axes
  const flags=[down(12)||down(7)||y<-.48,down(13)||down(6)||y>.48,down(14)||x<-.48,down(15)||x>.48,down(0),down(1),down(2),down(3)]
  flags.push(down(4),down(5),down(8),down(10),down(11),pad.axes[2]<-.48,pad.axes[2]>.48,pad.axes[3]<-.48,pad.axes[3]>.48,window===top&&down(9))
  if(!armed){armed=!flags.some(Boolean);return}
  const actions=bike?['Space','KeyJ','KeyN','KeyV','ShiftLeft','ShiftLeft','Tab','ShiftLeft','KeyR']:['Space','Escape','KeyC','Enter','KeyQ','KeyE','Tab','ShiftLeft','KeyR']
  const next=new Set([...keys,...actions,'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyP'].filter((_,i)=>flags[i]))
  for(const [code,target] of held)if(!next.has(code)){send('keyup',code,target.isConnected?target:document);held.delete(code)}
  for(const code of next)if(!held.has(code)){held.set(code,el);send('keydown',code,el)}
 }
 globalThis.stopSketchPad=()=>{cancelAnimationFrame(raf);release();removeEventListener('blur',release);removeEventListener('pagehide',globalThis.stopSketchPad);delete globalThis.stopSketchPad}
 addEventListener('blur',release)
 addEventListener('pagehide',globalThis.stopSketchPad)
 raf=requestAnimationFrame(poll)
 return true
}
init().catch(error)
