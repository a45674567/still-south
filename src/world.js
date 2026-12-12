import {createBird} from './bird.js'
import * as T from 'three'
import {lighting} from './light.js'
import {landscape,loadGLB} from './land.js'
import {film,airborne} from './film.js'
import {height} from './math.js'
import {createWildlife} from './wildlife.js'
export async function world(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,16/9,.07,650)
 const sky=await lighting(scene,renderer)
 const land=await landscape(scene,sky)
 const fauna=await createWildlife({scene,height,loadGLB,tint:sky.tint,canWalk:land.canWalk,herds:[[3.86,22,3],[-9,-12,2],[-7,-79,3],[28,-42,2],[-43,5,2]]})
 const bird=await createBird({scene,loadGLB,tint:sky.tint,height,x:-4.2,z:17.5})
 land.walls.push([-3.68,17.5,.11])
 const air=airborne(scene,sky)
 const pipeline=film(renderer,scene,camera,sky)
 let night=0
 function frame(t,dt,clock,yaw,pitch,fov,crouch=false,ev=0,fstop=0,focus=14,fl=35,iso=0,aurora=0){
  const p=camera.position
  camera.rotation.set(pitch,-yaw,0,'YXZ')
  camera.fov=fov;camera.updateProjectionMatrix()
  const wind=.48+.19*Math.sin(t*.241)+.12*Math.cos(t*.71)+.18*Math.sin(t*.103)
  sky.uniforms.uAurora.value=aurora
  night=sky.update(t,clock,p,wind)
  land.update(t,p,night)
  if(dt>0)fauna.update(t,dt,p,night,crouch)
  bird.update(t,dt,p,night)
  air(t,night)
  pipeline.draw(ev,fstop,focus,fl,iso)
  return {wind,night}
 }
 return {renderer,camera,scene,sky,land,fauna,bird,frame,resize:pipeline.resize}
}
