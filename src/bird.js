import * as T from 'three';
import {TAU,S} from './math.js';

// Mesh pivots are at the perch, neck and two shoulders. The bird is tiny
// enough to look through the viewfinder, but still recognizable at rest.
export async function createBird({scene,loadGLB,tint,height,x,z}){
  const tree=(await loadGLB('bird.glb')).scene;
  const bird=tree.getObjectByName('Honeyeater'),head=tree.getObjectByName('Crown');
  const port=tree.getObjectByName('Port'),starboard=tree.getObjectByName('Starboard');
  const home=bird.position.clone(),point=new T.Vector3();
  tree.position.set(x,height(x,z),z);
  tree.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=true;
    o.material=o.material.clone();
    o.material.side=T.FrontSide;
    if(o.name!=="PaleSapling")o.material.color.multiplyScalar(1.36);
    tint(o.material);
  });
  scene.add(tree);
  let flying=false,departure=true,closing=false,phase=0,turn=0,beating=0;
  function update(t,dt,player,night){
    const gap=Math.hypot(x-player.x,z-player.z);
    const s=t*(1-.38*night);
    const scan=.43*Math.tanh(5*Math.sin(s*1.51))+.19*Math.tanh(6*Math.sin(s*2.71))-.1;
    const nod=.135*Math.tanh(3.8*Math.sin(s*2.66+.7))+.025*Math.sin(s*6.9);
    if(gap<2.4&&!flying&&dt>0){
      departure=true;flying=true;closing=false;phase=0;
    }
    if(flying){
      phase+=Math.min(dt,.12)/3.58;
      if(phase>.55&&phase<.75)closing=gap>3;
      if(phase>=1){
        phase-=1;departure=false;
        if(closing){flying=false;phase=0}
      }
    }
    // Repeated rising circuits if someone is still beneath the branch.
    const rise=departure?S(0,.16,phase):1;
    const lower=closing?S(1,.82,phase):1;
    const lift=flying?rise*lower:0;
    const fly=flying?(departure?S(0,.036,phase):1)*(closing?S(1,.965,phase):1):0;
    const angle=TAU*phase;
    const yaw=angle-.54;
    const arc=.92*(1-Math.cos(angle));
    bird.position.copy(home);
    if(flying){
      bird.position.x+=2.88*(Math.sin(yaw)+Math.sin(.54));
      bird.position.z+=2.88*(Math.cos(yaw)-Math.cos(.54));
      bird.position.y+=1.5*lift+arc+fly*(.048*Math.sin(3*angle)+.011*Math.sin(42*t));
    }
    bird.rotation.set(.28*fly,-.16+fly*(yaw+.16-(phase>.5?TAU:0)),-.59*fly+.028*Math.sin(s*4.4),'YZX');
    turn+=(scan-turn)*(1-Math.exp(-dt*14));
    head.rotation.set(.06*Math.sin(s*2.21),turn*(1-fly),nod*(1-fly)+fly*.62,'YXZ');
    head.position.y=.097+.0013*Math.sin(s*4.4)-.002*nod;
    beating+=dt*TAU*7.6;
    const stroke=.94*Math.sin(beating)+.16*Math.cos(beating*2);
    for(const wing of [port,starboard]){
      const k=wing===port?-1:1;
      wing.rotation.set(k*stroke*fly,k*1.43*fly,fly*-.32+.014*Math.sin(s*4.4),'XYZ');
    }
    point.set(0,.069,0);bird.localToWorld(point);
    tree.visible=gap<100;
  }
  update(0,0,tree.position,0);
  return {update,point};
}
