import {Vector3,Raycaster} from 'three'
import {gate,height,shore,TAU} from './math.js'
import {crop} from './prints.js'
import {centre,cross} from './light.js'

export const chapters=[
 {place:'The red track',title:'The listeners',time:'Golden hour',aim:'Photograph a western grey kangaroo.',tip:'Watch the edges of the track. Crouch to get close, or use a longer lens.',
 note:'Jo’s letter came with Mum’s ashes. “I’ve set up her old camera at the end of our walk. You remember the way.” I don’t. I was six. All I have are the notes on the back of four missing prints.'},
 {place:'Pinnacle country',title:'The stone window',time:'Dusk',aim:'Walk closer and frame the limestone arch.',tip:'Follow the open sand. Leave room above the crown and below the opening.',
 note:'“The ones who hear you first.” Mum taught us to watch their ears. They hear you stop walking, too. Then, if you’re quiet long enough, they get on with their evening.'},
 {place:'The threshold',title:'A hole in the sky',time:'Nightfall',aim:'Take a 2 s exposure of Crux through the arch.',tip:'Stand on the near side, about fifteen paces from the opening. Look up through it. Set the shutter to 2 s and keep still.',
 note:'“A window you can walk through.” She used to make me close one eye and fit the world inside my hands. The next line reads, “Hold the Southern Cross in the window. Count to two.”'},
 {place:'The hidden spring',title:'The other side',time:'Midnight',aim:'Find and photograph Mum’s camera at the spring.',tip:'Walk under the Cross. Watch for a rose glow above the ridge and a lantern on the near bank.',
 note:'“Walk under the Cross until it doubles.” Water. All these years I’ve remembered dust and the sound of flies. Now I can hear my sister splashing about in the dark.'},
 {place:'The return',title:'The fifth print',time:'First light',aim:'Stay a little longer, or open the field book.',tip:'Try the long lens in the twiggy sapling beside the first gum, or take a two-second exposure of the aurora.',
 note:'There’s a fifth print under the focusing cloth. Jo and me at the water’s edge, each holding one end of a long black cord. It runs all the way back to the shutter.\n\nAnd there’s Mum. Right between us, laughing.\n\nFor once, all three of us in the same photograph.'}
]
export const labels=['Western grey','Limestone arch','Southern Cross','Plate camera']
export const lens=[24,28,35,50,70,85,105,135]
export const aperture=[1.8,2.8,4,5.6,8,11,16]
export const shutters=['1/250','1/60','2 s']
export const range=[0,2,4,8,15,30,60,1000]
export const point=new Vector3(0,6.5,gate)
export function sight(w,game){
 const camera=w.camera,p=camera.position,phase=game.phase
 const z=p.z-gate,fl=lens[game.lens],focus=range[game.focus]
 const sensor=crop(camera.aspect,game.cam&&game.portrait)
 const coords=v=>{
  const q=v.clone().project(camera)
  q.x/=sensor.x;q.y/=sensor.y
  return q
 }
 const includes=(v,max=.93)=>v.z>=-1&&v.z<1&&Math.max(Math.abs(v.x),Math.abs(v.y))<max
 const animals=w.fauna.animals.map(o=>{
  const target=o.position.clone();target.y+=o.userData.state==='grazing'?.42:.91
  const uv=coords(target),d=p.distanceTo(target)
  return {target,uv,d,state:o.userData.state,merit:(includes(uv)?0:12)+d*.027+Math.hypot(uv.x,uv.y)}
 }).sort((a,b)=>a.merit-b.merit)
 const roo=animals[0],goodRoo=includes(roo.uv,.84)&&roo.d<fl*.59
 const viewArch=includes(coords(point),.78)&&z>14&&z<56&&Math.abs(p.x)<21
 const cruxIn=cruxView()
 function cruxView(){
  if(z<=4||z>23||Math.abs(p.x)>3.75)return false
  return cross.every(s=>{
   const v=s.clone().multiplyScalar(z/-s.z).add(p)
   return Math.abs(v.x)<4.8&&v.y<9.31&&includes(coords(v),.94)
  })
 }
 const dLast=p.distanceTo(w.land.point)
 const seesCamera=dLast<16&&includes(coords(w.land.point),.84)
 const fact=[goodRoo,viewArch,cruxIn&&game.clock>1.83,seesCamera]
 const target=[roo.target,point,centre.clone().multiplyScalar(300).add(p),w.land.point][phase]
 const actual=phase===2?1000:phase<4?p.distanceTo(target):0
 const aim=phase<4?coords(target):null
 const inFrame=phase<4&&includes(aim)
 const bird=w.bird?.point
 const perched=bird&&includes(coords(bird),.72)&&p.distanceTo(bird)<fl*.104&&game.clock<1.54
 const auto=perched?p.distanceTo(bird):goodRoo?roo.d:seesCamera?dLast:cruxIn&&game.clock>1.4?1000:viewArch?p.distanceTo(point):terrainFocus(camera,p)
 const focused=!focus||Math.abs(1/focus-1/actual)*fl**2/(aperture[game.ap]*35)<3.6
 if(perched)fact[0]=false
 let advice='',name='Open country'
 if(phase===0)advice=!includes(roo.uv,.84)?'Centre a kangaroo':!goodRoo?'Zoom in or move closer':'Western grey · '+roo.state
 if(phase===1)advice=z>=56?'Follow the track closer to the arch':z<=14?'Step back to see the arch':!viewArch?'Frame the opening from the track':'Limestone arch'
 if(phase===2)advice=z>23?'Walk closer to the opening':z<=4?'Step back from the arch':Math.abs(p.x)>3.75?'Line up with the middle of the arch':!cruxIn?'Frame all five stars through the opening':game.clock<=1.83?'Wait for the stars':game.sh!==2?'Set a 2 s shutter for Crux':'Crux · steady for two seconds'
 if(phase===3)advice=dLast>=16?'Follow the starlight to the spring':!seesCamera?'Frame the old camera':'The plate camera'
 if(perched)name='Singing honeyeater'
 else if(goodRoo)name='Western grey · '+roo.state
 else if(seesCamera)name='The old camera'
 else if(cruxIn&&game.clock>1.5)name='Southern Cross'
 else if(viewArch)name='Stone window'
 else if(p.x<-27&&p.z>-59)name='The white pan'
 else if(game.clock>1.72&&game.clock<2.4&&p.z<-47&&Math.cos(game.yaw)>.4&&game.pitch>.17)name='Aurora australis'
 else if(shore(p.x,p.z)<30)name=game.clock>1.6&&game.clock<2.5&&game.pitch<-.04&&Math.cos(game.yaw)>.38?'Two skies':'Spring water'
 if(perched)advice='Singing honeyeater · field study'
 if(fact[phase]&&!focused)advice='Adjust focus or return to AF'
 return {name,auto,ready:fact[phase]&&focused&&(phase!==2||game.sh===2),advice,target,roo,inFrame}
}
function terrainFocus(cam,p){
 const dir=cam.getWorldDirection(new Vector3())
 for(let d=.6;d<95;d*=1.12){
  if(p.y+dir.y*d<=height(p.x+dir.x*d,p.z+dir.z*d))return d
 }
 return 1000
}
// Ray-test the stone, timber and ground only on release, not in every preview frame.
export function clearSight(w,game,look){
 if(!look.ready)return false
 const p=w.camera.position
 const q=game.phase===2?cross.map(s=>s.clone().multiplyScalar(250).add(p)):[look.target]
 for(const target of q){
  const d=p.distanceTo(target),far=game.phase===1?Math.max(0,d-8):d-.6
  const ray=new Raycaster(p,target.clone().sub(p).normalize(),.02,far)
  if(ray.intersectObjects(w.scene.children.filter(o=>o.visible&&o.isInstancedMesh&&o.userData.solid),false).length)return false
  for(let i=.3;i<far;i+=.42){
   const a=ray.ray.at(i,new Vector3())
   if(a.y<height(a.x,a.z))return false
  }
 }
 return true
}
export function bearings(w,g,look){
 let p=w.camera.position,goal=look.target,msg=''
 if(g.phase===4)return 'Free walk · change the light in your field book'
 if(g.phase===2&&!look.ready){
  if(Math.abs(p.x)>3.4||p.z-gate>21||p.z-gate<7){
   goal=new Vector3(0,0,gate+15);goal.y=height(0,gate+15)+1.5
   msg='Stand in front of the arch'
  } else msg='Look through the window'
 }
 if(g.phase===1&&(p.z<gate+16||Math.abs(p.x)>19)){goal=new Vector3(0,2,gate+35);msg='Return to the track'}
 if(g.phase===3&&p.z>gate+3)goal=new Vector3(0,2,gate)
 const v=goal.clone().sub(p)
 let a=Math.atan2(v.x,-v.z)-g.yaw
 a=((a+Math.PI)%TAU+TAU)%TAU-Math.PI
 const y=Math.atan2(v.y,Math.hypot(v.x,v.z))-g.pitch
 let dir=Math.abs(a)>2.6?'Turn around':a>.17?'Turn right':a<-.17?'Turn left':y>.14?'Look up':y<-.14?'Look down':'Straight ahead'
 if(look.ready)return 'In frame · release the shutter'
 if(g.phase===2&&look.inFrame&&msg==='Look through the window')return look.advice
 return dir+'  ·  '+(msg||look.advice)
}
