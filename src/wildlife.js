import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';

const {sin,cos,atan2,acos,hypot,exp,PI}=Math;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a,b,s)=>a+s*(b-a);
const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
function ease(t){t=clamp(t);return t*t*(3-2*t)}
const lengthA=hypot(.183,.186), lengthB=hypot(.351,.376);
const restA=atan2(-.186,.183), restB=atan2(-.376,-.351);

// The feet meet the same ground in the high lookout and low feeding postures.
// Solve the knee in the animal's sagittal plane, choosing the forward bend.
function hind(b,x,y,toe){
  const d=clamp(hypot(x,y),lengthB-lengthA+.00001,lengthA+lengthB-.00001);
  const knee=atan2(y,x)+acos(clamp((lengthA**2+d*d-lengthB**2)/(2*lengthA*d),-1,1));
  const shin=atan2(y-lengthA*sin(knee),x-lengthA*cos(knee));
  const thighZ=knee-restA, shinZ=shin-restB;
  b.ThighL.rotation.z=b.ThighR.rotation.z=thighZ;
  b.ShinL.rotation.z=b.ShinR.rotation.z=shinZ-thighZ;
  b.FootL.rotation.z=b.FootR.rotation.z=toe-shinZ;
}

function pose(a,t){
  const b=a.b, f=a.eat, u=a.run, s=t+a.phase;
  const nibble=(1+sin(s*8.9)*cos(s*1.17))*.5*f;
  const stride=a.hop;
  // The hop includes a short planted phase on each side of the free arc.
  const air=clamp((stride-.115)/.77), spring=4*air*(1-air);
  const compress=1-ease(Math.min(stride,1-stride)/.115);
  const hip=.65-.167*f+u*(.033-.108*compress);
  const above=u*spring*(a.urgent?.30:.186);
  const spine=-1.25*f-u*(.65+.1*spring+.079*sin(PI*2*stride))+.011*sin(s*3.1);
  const neck=-2.19*f-u*(.73+.07*spring)-.02*nibble+.018*sin(s*2.0);
  const head=-.443*f-.10*u-.075*nibble+.033*sin(s*1.53)+.015*sin(s*3.6);
  const flick=Math.pow(Math.max(0,sin(3*s)*cos(.741*s)),8);
  b.Hip.position.y=hip+above;
  b.Spine.rotation.z=spine;
  b.Neck.rotation.set(0,.36*a.look,neck-spine,'ZYX');
  b.Head.rotation.set(.044*sin(s*1.83),.64*a.look,head-neck,'ZYX');
  b.EarL.rotation.set(-.17-.03*sin(s),.36*cos(s*2.2),.25+.73*u+.4*f+.12*sin(s*2.7)+.61*flick);
  b.EarR.rotation.set(.27+.13*sin(s*.9),-.23*sin(s*1.86),-.12+.57*u+.29*f+.09*cos(s*2.3)-.42*flick);
  // Lower back and tail uncoil in opposition, the tail tip lagging one beat.
  const tail=-.31*f-u*(.66+.175*spring+.094*cos(2*PI*stride));
  b.Tail.rotation.z=tail;
  b.Tip.rotation.z=-tail-u*(.12+.18*sin(2*PI*stride));
  b.Tip.rotation.y=.055*sin(.72*s);
  const arm=.54*f-u*(.5+.15*sin(2*PI*stride))+.012*cos(2.39*s);
  b.ArmL.rotation.z=b.ArmR.rotation.z=arm-spine;
  b.WristL.rotation.z=b.WristR.rotation.z=-.78*f-.29*u;
  b.HandL.rotation.z=b.HandR.rotation.z=.4*f+.37*u;
  const sweep=ease((air-.05)/.92);
  const land=.11-.25*clamp((stride-.885)/.115);
  const launch=-.14-.345*clamp(stride/.115);
  const footX=mix(launch,land,sweep);
  const footY=.088+.18*ease(stride/.115)*(1-sweep)+.036*spring;
  hind(b,mix(-.168,footX,u),mix(.088,footY,u)-hip,-.51*u*ease(stride/.115)*(1-sweep));
}

// Short-lived billows, shared geometry and one draw call. Values are metre
// sizes in local scene units, independent of the camera lens and resolution.
function dustPool(scene){
  const N=32, geom=new THREE.BufferGeometry();
  const alpha=new THREE.BufferAttribute(new Float32Array(N),1);
  const pos=new THREE.BufferAttribute(new Float32Array(N*3),3);
  geom.setAttribute('position',pos);geom.setAttribute('life',alpha);
  const material=new THREE.ShaderMaterial({
    uniforms:{night:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`
      attribute float life;
      varying float a;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        a=life*(1.-smoothstep(15.,62.,-p.z));
        gl_PointSize=clamp((1.18-life)*250.*projectionMatrix[1][1]/max(1.,-p.z),1.,90.);
      }`,
    fragmentShader:`
      uniform float night;
      varying float a;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(mix(vec3(.84,.51,.24),vec3(.082,.1,.125),night),.33*a*(1.-smoothstep(.0,.5,r)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const cloud=new THREE.Points(geom,material);cloud.frustumCulled=false;scene.add(cloud);
  let index=0;
  return {
    push(p){
      for(let i=0;i<4;i++){
        const j=index++%N;
        pos.setXYZ(j,p.x+.08*sin(8*j),p.y+.085,p.z+.16*cos(2*j));
        alpha.setX(j,1-.07*i);
      }
    },
    update(dt,night){
      let count=0;
      for(let i=0;i<N;i++){
        if(alpha.getX(i)<=0)continue;
        count++;
        alpha.setX(i,Math.max(0,alpha.getX(i)-dt*(1.2+.3*sin(i))));
        pos.setX(i,pos.getX(i)+dt*(.48+.2*sin(i)));
        pos.setY(i,pos.getY(i)+dt*(.32+.14*cos(i)));
      }
      material.uniforms.night.value=night;
      alpha.needsUpdate=pos.needsUpdate=cloud.visible=!!count;
    }
  };
}

// Short-range ambient shadow catches the paws and the resting tail where
// the directional shadow map loses detail. It lifts away during each hop.
function grounding(model){
  const plane=new THREE.PlaneGeometry(3.0,1.36);
  plane.rotateX(-Math.PI/2);plane.translate(-.32,.027,0);
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{weight:{value:1},grazing:{value:0}},
    vertexShader:`
      varying vec2 at;
      void main(){
        at=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 at;
      uniform float weight,grazing;
      float spot(vec2 a){return exp(-dot(a,a));}
      void main(){
        vec2 p=vec2(at.x,abs(at.y));
        float d=.22*spot(at*vec2(1.55,3.4));
        d+=.37*spot((p-vec2(.04,.114))*vec2(5.,14.));
        d+=.25*spot((p-vec2(-1.06,.025))*vec2(3.8,12.));
        d+=.26*grazing*spot((p-vec2(.72,.03))*vec2(4.5,7.));
        gl_FragColor=vec4(.017,.006,.002,d*weight);
      }`
  });
  const ground=new THREE.Mesh(plane,mat);
  model.add(ground);return ground;
}

export async function createWildlife({scene,height,loadGLB,herds,tint=()=>{},canWalk=()=>true}){
  let seed=20462;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const animals=[], crowd=[], dust=dustPool(scene);
  const base=(await loadGLB('roo.glb')).scene;
  const far=base.getObjectByName('GreyFar');
  far.removeFromParent();
  const near=base.getObjectByName('Grey').geometry;
  for(const [cx,cz,n] of herds){
    const group=[];
    for(let i=0;i<n;i++){
      let x=cx,z=cz;
      for(let j=0;i&&j<48;j++){
        const d=2.9+rand()*3.9, yaw=rand()*2*PI;
        x=cx+d*cos(yaw); z=cz+d*sin(yaw);
        if(canWalk(x,z)&&animals.every(r=>hypot(r.position.x-x,r.position.z-z)>2.25))break;
        x=cx;z=cz;
      }
      if(i&&x===cx&&z===cz)continue;
      const root=new THREE.Group(), model=clone(base), b={};
      model.traverse(node=>{
        if(node.isBone)b[node.name]=node;
        if(node.isMesh){
          node.castShadow=node.receiveShadow=true;
          node.material=node.material.clone();
          node.material.side=THREE.FrontSide;
          node.material.color.setScalar(i?.72+rand()*.48:1);
          tint(node.material);
          node.boundingSphere=new THREE.Sphere(new THREE.Vector3(-.18,.82,0),1.88);
        }
      });
      root.name='Western grey';
      model.scale.setScalar(i===0?1.04:(i===2?.674:.829+rand()*.205));
      root.position.set(x,height(x,z),z);
      root.rotation.y=PI+(i?rand()*2.6-1.3:.07);
      root.add(model);scene.add(root);
      const a={b,root,model,mesh:model.getObjectByName('Grey'),ground:grounding(model),group,x,z,cx,cz,phase:rand()*24,eat:i?1:0,run:0,look:0,
        timer:7+rand()*4,grazing:i>0,hop:0,remaining:0,urgent:false,alarm:0,
        targetYaw:root.rotation.y,planned:false,forage:10+rand()*17};
      group.push(a);crowd.push(a);animals.push(root);
      root.userData.landings=0;
      root.userData.state=i?'grazing':'watching';
      pose(a,0);
    }
  }

  // Check both path samples and landing, turning toward clear ground. The
  // home bias keeps the animals near their patch when the danger passes.
  function plan(a,player){
    const x=a.x, z=a.z, y=height(x,z);
    const headHome=hypot(x-a.cx,z-a.cz)>5;
    let yaw=a.urgent?atan2(player.z-z,x-player.x):headHome?
      atan2(z-a.cz,a.cx-x):a.root.rotation.y;
    yaw+=rand()*.74-.37;
    const d=(a.urgent?2.24:1.15)*a.model.scale.x;
    for(let i=0;i<14;i++){
      const dir=yaw+Math.ceil(i/2)*(i%2?.455:-.455);
      const dx=d*cos(dir), dz=-d*sin(dir);
      if(!canWalk(x+dx,z+dz)||!canWalk(x+.5*dx,z+.5*dz)||
        Math.abs(height(x+dx,z+dz)-y)>.29*d)continue;
      if(a.group.some(o=>o!==a&&hypot(o.x+ (o.dx||0)-x-dx,o.z+ (o.dz||0)-z-dz)<1.25))continue;
      a.dx=dx; a.dz=dz; a.targetYaw=dir; a.planned=true;
      return;
    }
    a.remaining=0; a.alarm=0;
  }

  function update(t,dt,player,night,crouched){
    dt=Math.min(dt,.14);
    for(const a of crowd){
      const {root,model}=a,p=root.position;
      const dist=hypot(player.x-p.x,player.z-p.z);
      if(dist>162){root.visible=false;continue}
      root.visible=true;
      // Hysteresis avoids swapping the geometry repeatedly near the cut.
      if(dist>32)a.mesh.geometry=far.geometry;
      else if(dist<29)a.mesh.geometry=near;
      const alarm=dist<(crouched?3.3:6.8), attention=dist<(crouched?5.4:10);
      if(alarm&&a.alarm<=0){
        for(const m of a.group)if(hypot(m.x-p.x,m.z-p.z)<11)m.alarm=1.25+rand()*.43;
      }
      a.alarm=Math.max(0,a.alarm-dt);
      if(a.alarm>0&&!a.urgent){
        a.remaining=4+Math.floor(rand()*3);
        a.urgent=true;a.timer=4.4;a.grazing=false;
      }
      if(a.timer<=0&&!a.remaining){
        a.grazing=!a.grazing;
        a.timer=a.grazing?5+rand()*7+night*3:3+rand()*6;
      }
      if(!a.remaining&&!attention){
        a.timer-=dt;a.forage-=dt;
        if(a.forage<=0){
          a.remaining=hypot(a.x-a.cx,a.z-a.cz)>5?4:1+Math.floor(rand()*2);
          a.forage=16+rand()*20-8*night;
        }
      }
      const feed=a.grazing&&!attention&&!a.remaining;
      a.eat=mix(a.eat,feed?1:0,1-exp(-(a.urgent?12:4.2)*dt));
      if(a.remaining&&!a.planned)plan(a,player);
      const delta=turn(root.rotation.y,a.targetYaw);
      root.rotation.y+=clamp(delta,-dt*7,dt*7);
      const move=a.remaining&&a.eat<.12&&Math.abs(delta)<.44;
      if(move){
        a.hop+=dt/(a.urgent?.56:.48);
        if(a.hop>=1){
          a.x+=a.dx;a.z+=a.dz;
          a.hop-=1;
          a.remaining--;
          a.dx=a.dz=0;a.planned=false;
          if(!a.remaining)a.hop=0;
          p.set(a.x,height(a.x,a.z),a.z);
          root.userData.landings++;
          if(dist<47)dust.push(p);
        }
        p.x=a.x+a.hop*a.dx;p.z=a.z+a.hop*a.dz;p.y=height(p.x,p.z);
      }
      if(!a.remaining)a.urgent=false;
      a.run=mix(a.run,move?1:0,1-exp(-dt*(move?19:9)));
      const gaze=attention?clamp(turn(root.rotation.y,atan2(p.z-player.z,player.x-p.x)),-.8,.8):
        .26*sin(.79*t+a.phase)+.16*sin(1.62*t+a.phase);
      a.look=mix(a.look,gaze*(1-a.eat)*(1-a.run),1-exp(-dt*5));
      // Follow the slope from tail tip to forepaws.
      const dx=cos(root.rotation.y),dz=-sin(root.rotation.y);
      const slope=(height(p.x+dx*.65,p.z+dz*.65)-height(p.x-dx*1.15,p.z-dz*1.15))/1.80;
      model.rotation.z=clamp(slope,-.30,.30);
      a.ground.visible=dist<26;
      if(a.ground.visible){
        a.ground.rotation.x=clamp((height(p.x-dz*.4,p.z+dx*.4)-height(p.x+dz*.4,p.z-dx*.4))/-0.8,-.3,.3);
        const shadows=a.ground.material.uniforms;
        shadows.weight.value=(1-.94*a.run)*ease((26-dist)/6);
        shadows.grazing.value=a.eat;
      }
      root.userData.state=a.remaining?(a.urgent?'fleeing':'bounding'):a.eat>.6?'grazing':'watching';
      pose(a,t);
    }
    dust.update(dt,night);
  }
  return {animals,update};
}
