import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createBird} from '../src/bird.js';

const scene=new T.Scene();
const bird=await createBird({
  scene,x:4,z:-12,tint:()=>{},height:()=>.57,
  loadGLB:name=>new GLTFLoader().parseAsync(fs.readFileSync(new URL('../assets/'+name,import.meta.url)).buffer,'')
});
const start=bird.point.clone(), player=new T.Vector3(4,2.2,-8.5);
const body=scene.getObjectByName('Honeyeater');
assert(Math.abs(start.y-2.289)<.001);
let last=start.clone(),top=start.y,bank=body.quaternion.clone();
for(let i=0;i<720;i++){
  player.z=i>=120&&i<390?-10.7:-8.5;
  bird.update(i/60,1/60,player,.125);
  const d=start.distanceTo(bird.point);
  if(i<120||i>620)assert(d<.005);
  assert(bird.point.distanceTo(last)<.2);
  assert(body.quaternion.angleTo(bank)<.33);
  bank.copy(body.quaternion);last.copy(bird.point);
  top=Math.max(top,bird.point.y);
}
assert(top>start.y+3);
let triangles=0;
scene.traverse(child=>{if(child.isMesh)triangles+=child.geometry.index.count/3});
console.log('Passed perch, departure, circling, return and continuity checks.',triangles,'triangles including tree.');
