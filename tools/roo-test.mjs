// Node-only rig regression. Does not require a GPU, DOM, or browser.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createWildlife} from '../src/wildlife.js';

const scene=new THREE.Scene(), player=new THREE.Vector3(0,1.5,9);
const wildlife=await createWildlife({
  scene,height:()=>0,herds:[[0,0,1],[84,0,5]],canWalk:(x,z)=>z>-11.5,
  loadGLB:n=>new GLTFLoader().parseAsync(fs.readFileSync(new URL('../assets/'+n,import.meta.url)).buffer,'')
});
assert.equal(wildlife.animals.length,6);
const roo=wildlife.animals[0], mesh=roo.getObjectByName('Grey');
const v=new THREE.Vector3(), states=new Set();
const frames=30*40;
for(let frame=0;frame<frames;frame++){
  if(frame===130)player.z=4.6;
  if(frame===240)player.z=4;
  if(frame===420)player.z=40;
  wildlife.update(frame/30,1/30,player,frame/frames,frame<240);
  scene.updateMatrixWorld(true);
  if(frame===239){
    assert.equal(roo.userData.landings,0);
    assert.equal(roo.userData.state,'watching');
    assert.equal(roo.position.length(),0);
  }
  if(frame===419)assert(roo.userData.landings>=4);
  for(const animal of wildlife.animals){
    states.add(animal.userData.state);
    assert(animal.position.z>-11.5);
    assert(Number.isFinite(animal.position.length()));
  }
  if(frame%10===0){
    mesh.skeleton.update();
    let low=100,high=-100;
    for(let j=0;j<mesh.geometry.attributes.position.count;j++){
      mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
      assert(Number.isFinite(v.length()));
      low=Math.min(v.y,low);high=Math.max(v.y,high);
    }
    assert(high>0.5&&high<2.3&&low>-.14&&low<.55);
    if(frame===0)assert(high>1.65&&high<1.8);
  }
}
assert.deepEqual(states,new Set(['watching','fleeing','bounding','grazing']));
console.log('Passed both geometry levels, four behaviours, alarm response, crouch and boundary checks.');
