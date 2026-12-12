import * as T from 'three'
import {rand,TAU} from './math.js'
export function film(renderer,scene,camera,sky){
 const target=new T.WebGLRenderTarget(2,2,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(2,2)})
 const plane=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const u={...sky.uniforms,frame:{value:target.texture},depth:{value:target.depthTexture},px:{value:new T.Vector2()},lightuv:{value:new T.Vector2()},exposure:{value:1},focus:{value:12},aperture:{value:0},noiseISO:{value:0}}
 let mat=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position,1.);}`,fragmentShader:`
 varying vec2 st;
 uniform sampler2D frame,depth;
 uniform float uNight,uTime,exposure,focus,aperture,noiseISO;
 uniform vec2 px,lightuv;
 float hash(vec2 p){return fract(52.982*.99999*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 sampleFilm(vec2 uv){
   vec3 v=texture2D(frame,uv).rgb;
   if(aperture>.001){
    float invz=(1.-texture2D(depth,uv).r)*(1./.07-1./650.)+1./650.;
    float radius=min(12.,aperture*abs(invz-1./focus));
    if(radius>.42){
     vec2 stepUV=vec2(0.,1.);
     for(int i=0;i<16;i++){
      stepUV=mat2(-.737,-.675,.675,-.737)*stepUV;
      v+=texture2D(frame,uv+stepUV*px*radius*sqrt(float(i+1)*.0625)).rgb;
     }
     v*=1./17.;
    }
   }
   return v;
 }
 void main(){
   float g=hash(gl_FragCoord.xy+fract(uTime)*133.);
   vec3 col=sampleFilm(st);
   vec2 off=st-lightuv;
   float decay=(1.-smoothstep(0.,.63,length(off)));
   if(decay>.01 && uNight<.96){
    vec3 shafts=vec3(0.);
    for(int i=0;i<10;i++){
     vec2 s=st-off*(float(i)+g)*.068;
     shafts+=min(vec3(2.),max(texture2D(frame,s).rgb-.7,vec3(0.)));
    }
    col+=shafts*.014*decay;
   }
   vec2 q=st-.5;
   col*=exposure*1.16*(1.-.68*dot(q,q));
   col*=mix(vec3(1.,.973,.946),vec3(.95,1.02,1.10),uNight);
   col=clamp(col*(1.55*col+.18)/(col*(1.44*col+.72)+.18),0.,1.);
   col=pow(col,vec3(.46));
   col=col*.98+vec3(.025,.031,.046)*(1.-col);
   float lum=dot(col,vec3(.21,.72,.07));
   col=mix(vec3(lum),col,.94);
   col+=(g-.5)*(.022+.009*uNight+.029*noiseISO);
   gl_FragColor=vec4(col,1.);
 }`})
 plane.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 function resize(w,h){
  renderer.setSize(w,h,false);target.setSize(w,h)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  u.px.value.set(1/w,1/h)
 }
 function draw(ev=0,fstop=0,focus=15,fl=35,iso=0){
  camera.updateMatrixWorld()
  const projected=sky.uniforms.uSun.value.clone().multiplyScalar(55).add(camera.position).project(camera)
  u.lightuv.value.set(projected.x*.5+.5,projected.y*.5+.5)
  if(projected.z>1)u.lightuv.value.x=-5
  u.noiseISO.value=iso?Math.log2(iso/100)/6:0;u.exposure.value=2**ev;u.focus.value=focus;u.aperture.value=fstop?fl**2/(35*fstop)*target.width/1300:0
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(plane,ortho)
 }
 return {draw,resize}
}
export function airborne(scene,sky){
 const random=rand(333)
 const p=Float32Array.from({length:3000},()=>random())
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3))
 const dust=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:sky.uniforms,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float uTime,uWind,uNight;
   uniform vec3 uSun;
   varying float alpha;
   void main(){
    vec3 p=position*vec3(30.,8.,30.);
    p.x+=uTime*(.75+.71*uWind);
    p.y+=.64*sin(uTime*1.6+position.x*38.);
    p.z+=uTime*.27;
    p=mod(p-cameraPosition,vec3(30.,8.,30.))-vec3(15.,4.,15.);
    vec4 view=viewMatrix*vec4(cameraPosition+p,1.);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(24./(-view.z),1.,5.);
    alpha=(1.-smoothstep(8.,15.,length(p)))*(.13+.74*pow(max(dot(normalize(p),uSun),0.),3.))*(1.-.94*uNight);
   }`,fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(1.,.74,.39,alpha*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));}`
 }))
 dust.frustumCulled=false;scene.add(dust)
 const birds=new T.Group()
 for(let i=0;i<7;i++){
  const b=new T.BufferGeometry()
  b.setAttribute('position',new T.Float32BufferAttribute([-.64,0,.13,0,0,-.14,0,0,.16,.64,0,.19,0,0,-.14,0,0,.16],3))
  const o=new T.Mesh(b,new T.MeshBasicMaterial({color:0x251f20,side:T.DoubleSide,fog:false}))
  o.position.set(i*2,random()*2,random()*7);birds.add(o)
 }
 scene.add(birds)
 return (t,n)=>{
  birds.visible=n<.6
  birds.position.set(39*Math.sin(t*.072-.44),14+Math.sin(t*.65),-34+33*Math.cos(t*.072-2))
  birds.rotation.y=t*.072+1.58
  birds.children.forEach((o,i)=>{
   const a=o.geometry.attributes.position
   a.setY(0,.12+.3*Math.sin(t*8+i)*Math.max(0,Math.cos(t*1.4+i)))
   a.setY(3,a.getY(0));a.needsUpdate=true
  })
 }
}
