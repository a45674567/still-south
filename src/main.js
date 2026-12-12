import * as T from 'three'
import serif from '../assets/serif.ttf'
import italic from '../assets/italic.ttf'
import sans from '../assets/sans.ttf'
import css from './style.css'
import {createAudio} from './audio.js'
import {book} from './book.js'
import {crop,develop,memory} from './prints.js'
import {world} from './world.js'
import {S,ease,sat,track,height,shore} from './math.js'
import {chapters,labels,lens,aperture,shutters,range,sight,clearSight,bearings} from './story.js'

const $=id=>document.getElementById(id),canvas=$('vista')
const style=document.createElement('style')
style.textContent=[['Garamond',serif],['Italic',italic],['DM',sans]].map(([font,url])=>'@font-face{font-family:'+font+';src:url('+url+');font-display:swap}').join('')+css
document.head.appendChild(style)
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
const storage='still-south-v1',prefs='still-south-settings'
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))||def}catch{return def}}
const options=read(prefs,{mute:false,bob:true,width:1440})
const filmSpeeds=[0,100,200,400,800,1600,3200,6400]
let filmISO=100,aurora=0
const cameraDefault={lens:2,ap:3,focus:0,sh:0,ev:0,iso:0}
function fresh(){return {...cameraDefault,x:0,z:34,yaw:0,pitch:-.05,crouch:false,cam:false,portrait:false,phase:0,clock:0,light:3,photos:[]}}
const g=fresh()
let audio,started=false,playing=false,raw=false,t=0,look,notice='',expiry=0,infoTime=0,showGuide=false,exposure=null,endAt=0
let velocity=new T.Vector2(),keys=new Set(),pad=new T.Vector2(),pace=0
let held=false,dirty=false,bookOpen=false
const keep=read(storage,null)
if(keep)Object.assign(g,keep)
let db
function initArchive(){
 return new Promise(resolve=>{
  try{
   const op=indexedDB.open(storage,1)
   op.onupgradeneeded=()=>op.result.createObjectStore('roll')
   op.onsuccess=()=>{
    db=op.result
    const load=db.transaction('roll').objectStore('roll').get('photos')
    load.onsuccess=()=>{if(keep&&Array.isArray(load.result))g.photos=load.result;resolve()}
    load.onerror=resolve
   }
   op.onerror=op.onblocked=resolve
  }catch{resolve()}
 })
}
function save(photos=false){
 const state={phase:g.phase,light:g.light,x:g.x,z:g.z,pitch:g.pitch,yaw:g.yaw,clock:g.clock}
 try{
  if(!db)state.photos=g.photos
  localStorage.setItem(storage,JSON.stringify(state))
  if(db&&photos){
   const trx=db.transaction('roll','readwrite')
   trx.objectStore('roll').put(g.photos,'photos')
   trx.onerror=()=>notify('Photo storage full · save your favourites from the field book')
  }
 }catch{notify('Storage unavailable · save photographs before leaving')}
}
const notify=(s,seconds=3.4)=>{notice=s;expiry=t+seconds}
async function run(){
 const [w]=await Promise.all([world(canvas),initArchive(),document.fonts.ready])
 const p=w.camera.position
 const test=__CAPTURE__&&new URLSearchParams(location.search).has('capture')
 const desktop=!matchMedia('(pointer:coarse)').matches
 const sw=/SwiftShader|llvmpipe/i.test((()=>{const gl=w.renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');return ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):''})())
 if(sw&&!read(prefs,null)&&!test)options.width=720
 if(sw&&!test){
  w.sky.dir.shadow.mapSize.set(1024,1024)
  w.renderer.userData={interval:.55}
 }
 if(document.querySelector('meta[name=downloads]'))$('downloads').hidden=false
 const modal=$('modal')
 function resize(){
  const k=Math.min(devicePixelRatio||1,options.width/innerWidth,options.width*.8/innerHeight)
  w.resize(Math.floor(innerWidth*k),Math.floor(innerHeight*k))
  w.land.quality(options.width<=720)
  dirty=true
 }
 function tone(){
  try{localStorage.setItem(prefs,JSON.stringify(options))}catch{}
  $('audioBtn').querySelector('use').setAttribute('href',options.mute?'#mute':'#audio')
  audio?.mute(options.mute);resize()
 }
 function activate(){
  if(!audio){audio=createAudio();audio.mute(options.mute)}
 }
 function ui(){
  audio?.cue('page')
  bookOpen=!modal.hidden
  playing=started&&!bookOpen
  $('home').hidden=started||bookOpen
  $('hud').hidden=!playing||raw
  $('vista').style.cursor=playing?'crosshair':'default'
  if(!playing){
   if(document.pointerLockElement)document.exitPointerLock()
   keys.clear();pad.set(0,0);drag=null;velocity.set(0,0);exposure=null;held=false
  }
  if(audio&&!playing)audio.update(.016,{paused:true,phase:g.phase,speed:0,wind:0,water:0,grass:0,night:0})
  dirty=true
 }
 function close(){modal.hidden=true;ui()}
 function resume(){
  started=true;close()
  infoTime=t+9;activate()
  if(!test&&desktop&&canvas.requestPointerLock)try{
   canvas.requestPointerLock()?.catch(()=>{})
  }catch{}
 }
 function title(clear=false){
  if(clear===true){Object.assign(g,fresh());save(true)}
  else if(started)save()
  started=false;endAt=0;g.cam=false;raw=false;close();menu()
 }
 function menu(){
  const returning=g.phase||g.photos.length||Math.abs(g.z-34)>2
  $('begin').querySelector('span').textContent=returning?'Continue journey':'Begin journey'
  $('begin').onclick=()=>{activate();returning?resume():pages.intro()}
  $('new')?.remove()
  if(returning){
   const b=document.createElement('button');b.id='new';b.textContent='Start over';b.onclick=()=>pages.restart()
   $('guide').parentNode.appendChild(b)
  }
 }
 const pages=book({g,ui,modal,onResume:resume,onStart:resume,onClose:close,reset:title,save,tone,options})
 $('guide').onclick=()=>pages.guide()
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}}
 $('audioBtn').onclick=()=>{activate();options.mute=!options.mute;tone()}
 function pause(){if(playing){save();pages.pause()}}
 function hud(){
  const c=chapters[g.phase],go=g.cam
  $('finder').hidden=$('tCam').hidden=!go
  $('info').hidden=go
  $('info').style.opacity=t<infoTime?'1':'0'
  $('loc').textContent=(g.phase===4?'Afterword':'0'+(g.phase+1)+' / 04')+'    ·    '+c.place
  $('aim').textContent=c.aim
  $('tip').textContent=c.tip
  const ready=look.ready
  $('finder').classList.toggle('vertical',g.portrait)
  const {x,y}=crop(w.camera.aspect,g.portrait)
  if(go){
   $('finder').style.setProperty('--cropX',((1-x)*50)+'%')
   $('finder').style.setProperty('--cropY',((1-y)*50)+'%')
  }
  $('finder').classList.toggle('ready',ready)
  $('reading').classList.toggle('ready',ready)
  if(go){
   const fl=lens[g.lens],f=range[g.focus]||look.auto
   $('numbers').innerHTML='<span>'+fl+' mm</span><span>ƒ/'+aperture[g.ap]+'</span><span>'+shutters[g.sh]+'</span><span>'+(g.focus?'MF ':'AF ')+(f>=999?'∞':f.toFixed(1)+' m')+'</span><span>ISO '+(g.iso?'':'A')+filmISO+'</span><span>'+(g.ev>0?'+':'')+g.ev.toFixed(1)+' EV</span>'
   $('reading').textContent=exposure?'Hold still   ·   '+Math.max(0,2-t+exposure.start).toFixed(1)+' s':(ready?'●   ':'')+(look.advice||look.name)
  }
  const legend=go?[['Space','Shutter'],['− +','Zoom'],['Q','Shutter speed'],['E','Aperture'],['F','Focus'],['T','Crop'],['C','Lower']]:[['WASD','Walk'],['C','Camera'],['J','Field book'],['H','Bearings'],['Esc','Menu']]
  if($('walk').dataset.mode!==String(go)){
   $('walk').innerHTML=legend.map(([k,a])=>'<span><kbd>'+k+'</kbd>'+a+'</span>').join('')
   $('walk').dataset.mode=go
  }
  const text=t<expiry?notice:showGuide?bearings(w,g,look):
   !go&&g.phase>0&&g.phase<4&&t<infoTime-3&&t>infoTime-8?[
   '', '“The ones who hear you first.”   —   Mum’s field notes',
   '“Hold the Southern Cross in the window. Count to two.”',
   '“Walk under the Cross until it doubles.”'
   ][g.phase]:''
  $('hint').hidden=!text;$('hint').textContent=text
 }
 function storeFrame(url,wasMoving){
  const wanted=look.ready
  const valid=wanted&&!wasMoving&&clearSight(w,g,look)
  let stage=valid?g.phase:-1
  const f={url,stage,note:memory(look,g),name:valid?labels[stage]:look.name,meta:lens[g.lens]+' mm   /   ƒ '+aperture[g.ap]+'   /   '+shutters[g.sh]+'   /   ISO '+filmISO+'   /   '+g.ev.toFixed(1)+' EV'}
  if(g.photos.filter(o=>o.stage<0).length>=18&&!valid)g.photos.splice(g.photos.findIndex(o=>o.stage<0),1)
  g.photos.push(f)
  $('flash').animate([{opacity:.86},{opacity:0}],{duration:320})
  if(valid){
   g.phase++;g.cam=false;g.portrait=false;showGuide=false;infoTime=t+12
   Object.assign(g,cameraDefault)
   audio?.cue(g.phase===4?'end':'discovery')
   notify('Plate 0'+g.phase+'   ·   '+f.name+'     /     Field book updated',4)
   if(g.phase===4)endAt=t+7.8
  } else {
   notify(wasMoving?'The frame moved · keep still for the whole exposure':wanted?'Your view was blocked · step into the clear':f.note?'New field note · '+f.name+'    /    See all photos':g.phase===4?'Saved to the field book':'Saved as a study · '+look.advice,3)
  }
  save(true);hud()
 }
 function shutter(){
  if(!playing||!g.cam||!look||exposure)return
  audio?.cue('shutter')
  if(g.sh===2){
   const acc=document.createElement('canvas');acc.width=canvas.width;acc.height=canvas.height
   exposure={start:t,ctx:acc.getContext('2d'),n:0,x:g.x,z:g.z,a:g.yaw,b:g.pitch,moved:false}
  }else storeFrame(develop(canvas,g.portrait),false)
 }
 function advanceExposure(){
  const e=exposure
  if(!e)return
  if(Math.hypot(g.x-e.x,g.z-e.z)>.12||Math.abs(g.yaw-e.a)+Math.abs(g.pitch-e.b)>.026)e.moved=true
  e.ctx.globalAlpha=1/++e.n;e.ctx.drawImage(canvas,0,0)
  if(t-e.start>=1.99){
   audio?.cue('shutter');exposure=null;storeFrame(develop(e.ctx.canvas,g.portrait),e.moved)
  }
 }
 function press(k){
  if(k==='KeyM'){options.mute=!options.mute;tone();notify(options.mute?'Sound muted':'Sound on');return}
  if(!modal.hidden){
   if(k==='Escape'||k==='KeyP'||k==='KeyJ')pages.close()
   else if(k==='Enter'||k==='Space')$('card').querySelector('.solid')?.click()
   return
  }
  if(!playing){if(k==='Enter'||k==='Space')$('begin').click();return}
  if(k==='KeyJ'){pages.journal();return}
  if(k==='Escape'||k==='KeyP'){pause();return}
  if(k==='KeyV'){raw=!raw;$('hud').hidden=raw}
  if(k==='KeyH'){showGuide=!showGuide;expiry=0;infoTime=t+8}
  if(k==='KeyX'){g.crouch=!g.crouch;notify(g.crouch?'Crouching · a quieter approach':'Standing',1.5)}
  if(k==='KeyC'){g.cam=!g.cam;exposure=null;expiry=0;infoTime=t+6}
  if(!g.cam||exposure)return
  if(k==='Space'||k==='Enter')shutter()
  if(k==='KeyR')Object.assign(g,cameraDefault,{portrait:false})
  if(k==='KeyT')g.portrait=!g.portrait
  if(k==='KeyE')g.ap=(g.ap+1)%aperture.length
  if(k==='KeyQ')g.sh=(g.sh+1)%shutters.length
  if(k==='KeyI')g.iso=(g.iso+1)%filmSpeeds.length
  if(k==='KeyF')g.focus=(g.focus+1)%range.length
  if(k==='BracketLeft'||k==='BracketRight')g.ev=clip(g.ev+(k==='BracketLeft'?-.5:.5),-2,2)
  if(k==='Minus'||k==='Equal')g.lens=clip(g.lens+(k==='Minus'?-1:1),0,lens.length-1)
 }
 let drag=null,padId=null
 const lookAround=(x,y)=>{
  const factor=(g.cam?24/lens[g.lens]:1)*.0027
  g.yaw+=x*factor;g.pitch=clip(g.pitch-y*factor,-1.44,1.51)
 }
 onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if((e.code==='Space'||e.code==='Enter')&&document.activeElement?.matches('button:focus-visible,a:focus-visible'))return
  if(e.code==='Space'||e.code.startsWith('Arrow')||e.code==='Enter')e.preventDefault()
  if(e.repeat)return
  keys.add(e.code);press(e.code)
 }
 onkeyup=e=>keys.delete(e.code)
 onblur=()=>{if(!test){keys.clear();pause()}}
 addEventListener('pagehide',()=>{if(started)save()})
 canvas.oncontextmenu=e=>e.preventDefault()
 document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&held&&playing)pause()
  held=document.pointerLockElement===canvas
 })
 canvas.onpointerdown=e=>{
  if(!playing)return
  if(e.button===2){press('KeyC');return}
  if(held){if(g.cam)shutter();return}
  drag={x:e.clientX,y:e.clientY,d:0,id:e.pointerId};canvas.setPointerCapture(e.pointerId)
 }
 document.addEventListener('pointermove',e=>{
  if(!playing)return
  if(held)lookAround(e.movementX,e.movementY)
  else if(drag&&e.pointerId===drag.id){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(x)+Math.abs(y)
   lookAround(x*1.85,y*1.85)
  }
 })
 canvas.onpointerup=e=>{if(drag?.id===e.pointerId){if(drag.d<5&&g.cam&&desktop)shutter();drag=null}}
 canvas.onpointercancel=()=>drag=null
 canvas.onwheel=e=>{if(playing&&g.cam)press(e.deltaY<0?'Equal':'Minus')}
 for(const b of document.querySelectorAll('[data-key]'))b.onclick=()=>press(b.dataset.key)
 const stick=$('pad')
 function trackPad(e){
  const r=stick.getBoundingClientRect()
  pad.set((e.clientX-r.x-r.width/2)/36,(e.clientY-r.y-r.height/2)/36).clampLength(0,1)
  stick.firstChild.style.transform='translate('+pad.x*29+'px,'+pad.y*29+'px)'
 }
 stick.onpointerdown=e=>{padId=e.pointerId;stick.setPointerCapture(padId);trackPad(e)}
 stick.onpointermove=e=>{if(e.pointerId===padId)trackPad(e)}
 stick.onpointercancel=stick.onpointerup=()=>{padId=null;pad.set(0,0);stick.firstChild.style.transform=''}
 function walk(dt){
  const down=k=>+keys.has(k)
  const turn=1.36*(g.cam?21/lens[g.lens]:1)
  g.yaw+=(down('ArrowRight')-down('ArrowLeft'))*dt*turn
  g.pitch=clip(g.pitch+(down('ArrowUp')-down('ArrowDown'))*dt*turn,-1.44,1.51)
  const v=new T.Vector2(down('KeyD')-down('KeyA')+pad.x,down('KeyS')-down('KeyW')+pad.y).clampLength(0,1)
  const speed=g.crouch?1.48:g.cam?1.99:down('ShiftLeft')||down('ShiftRight')?6.3:3.42
  v.rotateAround(new T.Vector2(),g.yaw).multiplyScalar(speed)
  velocity.lerp(v,1-Math.exp(-dt*12))
  const slope=height(g.x+velocity.x*.19,g.z+velocity.y*.19)-height(g.x,g.z)
  const gait=1-clip(.74*slope,0,.52)
  const x=g.x+velocity.x*dt*gait,z=g.z+velocity.y*dt*gait
  const a=g.x,b=g.z
  if(w.land.canWalk(x,g.z))g.x=x
  if(w.land.canWalk(g.x,z))g.z=z
  if(Math.abs(x)>71.8||Math.abs(z+24)>99.7)notify('The track ends here · turn back towards the valley',2)
  const dist=Math.hypot(a-g.x,b-g.z)
  pace+=dist*2.9
  return dist/Math.max(.001,dt)
 }
 function render(dt){
  t+=dt
  let moving=0,env
  if(!started){
   aurora=0
   p.set(0,height(0,34)+1.67,34)
   env=w.frame(t,.00001,0,-.112+.009*Math.sin(t*.105),.012,49)
  } else {
   if(playing){
    const steps=Math.max(1,Math.ceil(dt/.115))
    for(let i=0;i<steps;i++)moving+=walk(dt/steps)/steps
   }
   const target=g.phase===0?0:g.phase===1?1:g.phase===4?g.light:2
   g.clock+=clip(target-g.clock,-dt*.16,dt*.16)
   const bob=options.bob?.03*Math.sin(pace)*sat(moving/2):0
   const eye=height(g.x,g.z)+(g.crouch?1.02:1.66)
   p.set(g.x,Math.abs(p.z-g.z)>1.1||!playing?eye:ease(p.y,eye+2*bob,15,dt),g.z)
   const aspect=w.camera.aspect
   const fov=g.cam?2*Math.atan(18/Math.max(aspect,1.08)/lens[g.lens])*180/Math.PI:54
   const f=range[g.focus]||look?.auto||13
   // A bounded incident meter keeps twilight printable, and a manual
   // override trades motion, sensor grain and depth of field.
   const night=S(1,2,g.clock)*(1-S(2,3,g.clock))
   const stops=5.65*night+1.65*S(0,1,g.clock)*(1-night)*(1-S(2,3,g.clock))
   const rated=clip(100*(aperture[g.ap]/5.6)**2 * 2**stops * [1,.24,.021][g.sh],100,6400)
   filmISO=filmSpeeds[g.iso]||Math.round(rated/10)*10
   const ev=clip(g.ev+Math.log2(filmISO/rated),-3.2,3.2)
   const south=g.phase>=3?S(-31,-57,g.z):0
   aurora=ease(aurora,south*(g.cam&&g.sh===2?1.21:.78),1.05,dt)
   env=w.frame(t,dt,g.clock,g.yaw,g.pitch,fov,g.crouch,g.cam?ev:0,g.cam?aperture[g.ap]:0,f,lens[g.lens],g.cam?filmISO:0,aurora)
   look=sight(w,g)
   advanceExposure()
   if(playing)hud()
   if(endAt&&t>=endAt){endAt=0;pages.ending()}
  }
  if(audio)audio.update(dt,{speed:moving,night:env.night,wind:env.wind,water:1-S(9,32,shore(p.x,p.z)),grass:S(1.5,7,Math.abs(p.x-track(p.z))),phase:g.phase,paused:!playing,yaw:g.yaw,player:p,animals:w.fauna.animals})
 }
 let last=0
 function loop(ms){
  const dt=Math.min(sw?.30:.14,(ms-last)*.001)
  if(!document.hidden&&(!bookOpen||dirty)&&(dirty||started||ms-last>40)){
   dirty=false;last=ms;render(dt)
  }
  requestAnimationFrame(loop)
 }
 window.addEventListener('resize',resize)
 menu();tone();ui();render(0)
 $('loading').hidden=true
 if(test){
  window.w=w;window.height=height
  window.lab={g,render,press,resume,keys,pause,shutter,pages,get look(){return look},get t(){return t},get playing(){return playing}}
 }else requestAnimationFrame(loop)
}
run().catch(err=>{
 console.error(err)
 $('loading').textContent='Still South needs a WebGL 2 browser. '+err.message
})

