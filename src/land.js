import bird from '../assets/bird.glb'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import rocksLOD from '../assets/karst-low.glb'
import gumLOD from '../assets/gum-low.glb'
import karst from '../assets/karst.glb'
import gum from '../assets/gum.glb'
import roo from '../assets/roo.glb'
import {S,mix,sat,rand,noise,gate,pond,shore,track,height,pan,TAU} from './math.js'
const glbs={'bird.glb':bird,rocksLOD,gumLOD,'karst.glb':karst,'gum.glb':gum,'roo.glb':roo}
const loader=new GLTFLoader()
export const loadGLB=file=>loader.parseAsync(glbs[file].buffer,'')
const V=T.Vector3,C=T.Color,rng=rand(99109)
const R=(a,b)=>mix(a,b,rng())
const coin=()=>rng()<.5?1:-1
const obj=new T.Object3D()
function mesh(scene,g,m,cast=true){
 const o=new T.Mesh(g,m)
 scene.add(o);o.castShadow=cast;o.receiveShadow=true;return o
}
function geometry(p,c,i){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 if(i)g.setIndex(i)
 g.computeVertexNormals()
 return g
}
function ground(scene,tint,shades){
 // Denser tessellation through the walkable corridor.
 const coord=Array.from({length:257},(_,i)=>{
  const d=Math.abs(i-128)
  return (d*.837+Math.max(0,d-100)**2*.19)*Math.sign(i-128)
 })
 const p=[],c=[],idx=[],k=coord.length
 const shadowGrid=new Map()
 const cell=(x,z)=>Math.floor(x/9)*1000+Math.floor(z/9)
 for(const [x,z,r] of shades){
  for(let a=x-r-10;a<x+r+10;a+=9)for(let b=z-r-10;b<z+r+10;b+=9){
   let key=cell(a,b);if(!shadowGrid.has(key))shadowGrid.set(key,[])
   shadowGrid.get(key).push([x,z,r])
  }
 }
 for(let i=0;i<k;i++)for(let j=0;j<k;j++){
  let x=coord[j],z=coord[i]-24,y=height(x,z)
  p.push(x,y,z)
  const d=shore(x,z),path=S(1.,4,Math.abs(x-track(z))+noise(x*.4,z*.4))
  let col=new C(0xe4b17a).lerp(new C(0xb56a3f),path*(.48+.52*noise(x*.09,z*.09)))
  col.lerp(new C(0x957454),path*S(.4,.82,noise(x*.05,z*.05))*S(.1,1,noise(x*.27,z*.27)))
  col.lerp(new C(0x67503c),1-S(10,13,d))
  col.lerp(new C(0xf1c68f),pan(x,z))
  let occl=1
  for(const [a,b,r] of shadowGrid.get(cell(x,z))||[]){
   occl=Math.min(occl,.35+.65*S(.35,1.83,Math.hypot(a-x,b-z)/r))
  }
  col.multiplyScalar(occl*(.86+.23*noise(.52*x,.52*z)))
  c.push(col.r,col.g,col.b)
  if(i<k-1&&j<k-1){let a=i*k+j;idx.push(a,a+k,a+1,a+k,a+k+1,a+1)}
 }
 mesh(scene,geometry(p,c,idx),tint(new T.MeshLambertMaterial({vertexColors:true}),'earth'),false)
 // Four bespoke horizons of weathered mesas and scree.
 for(let l=0;l<4;l++){
  let vs=[],colors=[],tri=[],steps=640
  for(let i=0;i<=steps;i++){
   let th=i*TAU/steps,x=Math.sin(th),z=-Math.cos(th)
   let hill=noise(x*4+8,z*4-l*6), detail=noise(x*44,z*44+l*10)
   let radius=100+l*63+noise(5*x+31,z*5+l*3)*44
   let peak= S(.46,.75,hill)*(.065+l*.019)+.078+hill*.078+detail*.025
   let cap=radius*peak
   for(let j=0;j<10;j++){
    let u=j/9,r=radius*(.8+u*.28+.022*noise(x*95+l,z*95+j*.1)+.12*S(.75,1,u))
    let h=-8+(cap+8)*u+(noise(x*17,z*17+l)*.06-.02)*radius+R(-.6,.6)
    h*=1-.43*S(.77,1,-z)
    vs.push(x*r,h,z*r-30)
    const col=new C([0xb86647,0x944c39,0x5e4244,0x493741][l]).multiplyScalar(R(.69,1.06)*(j===8?.7:1))
    colors.push(col.r,col.g,col.b)
    let a=i*10+j;if(i<steps&&j<9)tri.push(a,a+10,a+1,a+1,a+10,a+11)
   }
  }
  mesh(scene,geometry(vs,colors,tri),tint(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})),false)
 }
}
function tuft(type){
 const p=[],c=[],ids=[]
 let n=[32,14,23,21][type]
 for(let i=0;i<n;i++){
  let f=Math.sqrt(rng()),th=R(0,TAU),cs=Math.cos(th),sn=Math.sin(th)
  let root=f*.18,spread=f*R(.12,.49),high=R(.26,.68)*(1-.68*f**3),width=R(.009,.023)
  const green=type===2||type===3
  if(type===2){high*=1.42;width*=3.2}
  if(type===3){high*=2.4;spread*=.62}
  const dark=new C(green?0x463f1e:0x5d361c),straw=new C(green?0xb4ae73:0xffdc87)
  straw.lerp(new C(green?0x6c8049:0xcd823b),rng())
  let a=p.length/3
  for(let j=0;j<=3;j++){
   const b=j/3,k=root+b**1.6*spread
   const y=high*b*(1.34-b*.34)-.033
   const tone=dark.clone().lerp(straw,b**.68)
   for(let side of [-1,1]){
    let w=side*width*(type===2?Math.sin(.2+2.94*b):1-b*.96)
    p.push(k*cs+w*sn+.05*b,y,k*sn-w*cs)
    c.push(tone.r,tone.g,tone.b)
   }
   if(j<3){const q=a+2*j;ids.push(q,q+2,q+1,q+1,q+2,q+3)}
  }
  if((type===0||type===3)&&i%5===0){
   let t=p.length/3,x=p[p.length-3],y=p[p.length-2],z=p[p.length-1]
   for(const [b,w] of [[0,0],[.09,-.014],[.09,.014],[.19,0]]){
    p.push(x+b*cs*.36+w*sn,y+b,z+b*sn*.36-w*cs)
    c.push(.94,.69,.31)
   }
   ids.push(t,t+1,t+2,t+1,t+2,t+3)
  }
 }
 const g=geometry(p,c,ids),norm=g.attributes.normal
 for(let i=0;i<norm.count;i++)norm.setY(i,Math.abs(norm.getY(i))+.34)
 g.normalizeNormals();return g
}
function tripod(scene,tint){
 const rig=new T.Group();scene.add(rig)
 const at=new V(3.6,0,pond+12.4);at.y=height(at.x,at.z)
 rig.position.copy(at);rig.rotation.y=-.43
 const make=(g,col,x,y,z)=>{let o=mesh(rig,g,tint(new T.MeshLambertMaterial({color:col})));o.position.set(x,y,z);return o}
 const box=(w,h,d,col,x,y,z)=>make(new T.BoxGeometry(w,h,d),col,x,y,z)
 const dark=0x332720,brass=0xce8b42
 for(let i=0;i<3;i++){
  let th=i*TAU/3,leg=make(new T.CylinderGeometry(.029,.016,1.58,8),0x9f5428,.27*Math.cos(th),.65,.27*Math.sin(th))
  leg.quaternion.setFromUnitVectors(new V(0,1,0),new V(-.54*Math.cos(th),1.42,-.54*Math.sin(th)).normalize())
 }
 box(.47,.36,.36,dark,0,1.57,0)
 for(let z of [-.19,.19]){
  box(.56,.43,.056,0x9a5025,0,1.57,z)
  box(.48,.35,.06,brass,0,1.57,z)
  box(.44,.31,.068,dark,0,1.57,z)
 }
 for(let [r,z,col] of [[.145,.25,brass],[.122,.30,dark],[.095,.31,0x344f54]]){
  make(new T.CylinderGeometry(r,r,.094,24),col,0,1.57,z).rotation.x=Math.PI/2
 }
 box(.66,.044,.58,0xab3120,0,1.82,-.08)
 for(let i=0;i<10;i++)box(.052,.53+Math.sin(i*1.3)*.1,.086,0xab3120,-.222+i*.05,1.56,-.35+.04*Math.cos(i*1.5))
 const lamp=make(new T.CylinderGeometry(.13,.13,.29,16),0xffdd88,.74,.21,.12)
 lamp.material=tint(new T.MeshBasicMaterial({color:0xffcd73}))
 for(const y of [.05,.38])make(new T.CylinderGeometry(.13,.16,.065,16),dark,.74,y,.12)
 const light=new T.PointLight(0xff962a,5,6)
 light.position.set(.7,.69,.2);rig.add(light)
 return {point:at.clone().add(new V(0,1.45,0)),light}
}
function water(scene,u){
 const shader=Reflector.ReflectorShader
 const mat={...shader,uniforms:{...shader.uniforms,uNoise:u.uNoise,uTime:u.uTime},
 fragmentShader:shader.fragmentShader.replace('void main() {',`
 uniform sampler2D uNoise;
 uniform float uTime;
 void main(){`).replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
 vec2 uv=vUv.xy/vUv.w;
 float wave=texture2D(uNoise,uv*vec2(.46,4.2)+vec2(.016,.018)*uTime).r;
 vec4 base=texture2D(tDiffuse,uv+vec2(.002,.011)*(wave-.5));`)
 .replace('vec3( blendOverlay( base.rgb, color ) )','(base.rgb*vec3(.65,.85,.94)+vec3(.006,.015,.016))')}
 const w=new Reflector(new T.PlaneGeometry(30,24),{clipBias:.001,textureWidth:768,textureHeight:512,shader:mat,multisample:0,color:0xb4cecb})
 w.material.uniforms.uTime=u.uTime;w.material.uniforms.uNoise=u.uNoise
 w.position.set(0,.30,pond);w.rotation.x=-Math.PI/2;scene.add(w)
 return w
}
export async function landscape(scene,{tint,uniforms}){
 const [rocks,trees,rLow,tLow]=await Promise.all(['karst.glb','gum.glb','rocksLOD','gumLOD'].map(loadGLB))
 const samples={},spans=[1,1.25,1.10,.75,.72,1.3,.84,.53]
 const walls=[],shades=[],batches=new Map(),lod=[]
 const stamp=(key,x,z,scale=1,rot=R(0,TAU),rad=0,y=height(x,z),sy=scale,tilt=0)=>{
  const bare=pan(x,z)
  if(x>-49.5&&x<-38.5&&z>1&&z<28&&rad>.39)return
  if(bare>.22&&(key.startsWith('gum')||key.startsWith('tuft')))return
  if(bare>.5&&key.startsWith('spire')){scale*=.61;sy*=.90}
  const cell=key+'|'+Math.floor(x/19)+'|'+Math.floor(z/19)
  if(!batches.has(cell))batches.set(cell,{key,list:[]})
  obj.position.set(x,y,z);obj.rotation.set(0,rot,tilt,'YXZ');obj.scale.set(scale,sy,scale);obj.updateMatrix()
  batches.get(cell).list.push(obj.matrix.clone())
  if(rad>0)shades.push([x,z,rad*scale])
  if(rad*scale>.39)walls.push([x,z,rad*scale])
 }
 const collision=(x,z,margin=.28)=>walls.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+margin)**2)
 const canWalk=(x,z)=>!collision(x,z)&&shore(x,z)>11.4&&Math.abs(x)<72&&Math.abs(z+24)<100
 for(const o of rocks.scene.children){
  samples[o.name]=[{g:o.geometry,low:rLow.scene.getObjectByName(o.name)?.geometry,m:tint(new T.MeshLambertMaterial({vertexColors:true}),'rock')}]
 }
 for(const g of trees.scene.children){
  samples[g.name]=g.children.map(o=>{
   let mat=new T.MeshLambertMaterial()
   for(let key of ['color','map','alphaTest','side','vertexColors','alphaMap'])mat[key]=o.material[key]
   const leaf=o.name.includes('sprays')
   if(leaf){mat.side=T.DoubleSide;mat.alphaTest=.34}
   return {g:o.geometry,low:tLow.scene.getObjectByName(o.name)?.geometry,m:tint(mat,leaf?'leaf':'basic')}
  })
 }
 stamp('arch',0,gate,1,0,0,0)
 for(let a of [-1,1]){
  walls.push([a*7.9,gate,3.46])
  shades.push([a*7.9,gate,4.5])
 }
 const rock=(j,x,z,s=1)=>stamp((j<5?'spire'+j:'stone'+(j-5)),x,z,s,R(0,TAU),spans[j]*.94,height(x,z)-.11*s,R(.84,1.21)*s,R(-.12,.12))
 const tree=(i,x,z,s=1,a=R(0,TAU))=>stamp('gum'+i,x,z,s,a,.56,height(x,z)-.1)
 tree(0,-9.1,21,1.23,0);tree(3,15,6,1.09);tree(2,25,-8,1.4)
 tree(1,-12,-20,1.1);tree(3,-5,-58,.86);tree(2,13,-74,1.3)
 tree(0,-13,-87,1.1,0);tree(1,17,-101,1.25);tree(3,6,-110,1.12);tree(2,-14,-111,1.23)
 for(const r of [[0,11,18,1.12],[4,8,17],[2,12,15,.86],[3,-6,11,1.21],[0,-8,8,1.17],[1,-6,-4],[3,7,-11,.91],[0,9,-17,1.35],[0,-12,-38,1.4],[1,10,-53,1.23],[0,8,-64],[3,-7,-73],[2,17,-81,1.1],[0,-20,-78,1.4],[2,-12,30],[5,5.4,27,.61],[6,-4,29,.87]])rock(...r)
 for(let i=0;i<67;i++){
  let x=coin()*R(12,76),z=R(-127,68)
  if(shore(x,z)>13&&!collision(x,z,2))tree(i%4,x,z,R(.54,1.18))
 }
 for(let i=0;i<74;i++){
  let x=coin()*R(14,82),z=R(-114,68)
  for(let j=0;j<5;j++){
   let a=x+R(-7,7),b=z+R(-8,8)
   if(Math.abs(a)<8||collision(a,b,.9)||shore(a,b)<11.5)continue
   rock((rng()*7)|0,a,b,R(.52,1.45))
  }
 }
 for(let i=0;i<4;i++)samples['tuft'+i]=[{g:tuft(i),m:tint(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),'grass')}]
 for(let i=0;i<6700;i++){
  let x=R(-62,62),z=R(-126,62),d=shore(x,z),wet=d<14
  if(d<10)continue
  const amount=noise(.106*x,.106*z)*.8+noise(.32*x,.32*z)*.2
  if(!wet && amount<.42)continue
  let size=R(.38,1.48)
  for(let j=0;j<(amount>.56?4:2);j++){
   const a=x+R(-1.7,1.7),b=z+R(-1.7,1.7)
   const s=size*R(.44,1.3)*(.32+.68*S(1,4,Math.abs(a-track(b))))
   if(s<.34||Math.abs(a)<3&&b<gate+3&&b>gate-3)continue
   let k=wet?3:rng()<.13?2:j?1:0
   stamp('tuft'+k,a,b,s,R(0,TAU),0,height(a,b)-.015)
  }
 }
 for(let i=0;i<2600;i++){
  const x=R(-33,33),z=R(-116,60)
  stamp('stone2',x,z,R(.04,.28),R(0,TAU),0,height(x,z)-.025,R(.07,.34),R(-.38,.38))
 }
 // A pair of tall sentinels and progressively smaller stones create a
 // second sightline. Keep the gap open for a running mob.
 const salt=rand(3687)
 for(const [x,z,s] of [[-49,-1,1.13],[-41,-2,1.22],[-54,12,.66],[-35,7,.68]]){
  if(!collision(x,z,.8))stamp('spire0',x,z,s,salt()*6.28,1,height(x,z)-.16,s*1.2)
 }
 for(let i=0;i<104;i++){
  const x=-32-salt()*59,z=54-salt()*117
  if(collision(x,z,1.28)||(Math.abs(x+45)<6&&z<31&&z>-3))continue
  const size=.34+.74*salt()
  stamp(salt()>.4?'spire0':'spire3',x,z,size,salt()*6.28,1,height(x,z)-.12,size*1.15)
 }
 for(let i=0;i<450;i++){
  const x=-31-salt()*43,z=42-salt()*82
  stamp('stone2',x,z,.04+salt()*.19,salt()*6.28,0,height(x,z)-.011,.06+salt()*.15)
 }
 for(const {key,list} of batches.values()){
  const tuft=key.startsWith('tuft'),chips=key==='stone2'
  for(const {g,m,low} of samples[key]){
   const o=new T.InstancedMesh(g,m,list.length)
   o.receiveShadow=true;o.castShadow=!chips
   o.userData.solid=!tuft&&!chips&&!m.map
   list.forEach((mat,i)=>o.setMatrixAt(i,mat))
   o.computeBoundingSphere()
   lod.push({o,tuft,chips,count:list.length,max:tuft?33:chips?27:key.startsWith('gum')?108:192,g,low,near:chips?0:34,cast:!chips})
   scene.add(o)
  }
 }
 ground(scene,tint,shades)
 const camera=tripod(scene,tint);walls.push([camera.point.x,camera.point.z,.58])
 const lake=water(scene,uniforms)
 let compact=false
 return {canWalk,walls,point:camera.point,quality(low){compact=low;lake.getRenderTarget().setSize(low?448:768,low?300:512)},update(t,p,n){
  for(const {o,tuft,chips,count,max,near,g,low,cast} of lod){
   const d=o.boundingSphere.distanceToPoint(p)
   o.visible=d<max*(compact?(tuft||chips?.49:.75):1)
   if(!o.visible)continue
   o.count=compact&&tuft?Math.ceil(count*.54):count
   o.castShadow=cast&&d<(compact?16:33)
   o.geometry=(low && d>=(compact?near*.32:near))?low:g
  }
  lake.visible=p.z<-54
  camera.light.intensity=(4+.12*Math.sin(t*13))*n
 }}
}
