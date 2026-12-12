import * as T from 'three'
import starMap from '../assets/stars.jpg'
import {rand,sat,S} from './math.js'
const V=T.Vector3, U=value=>({value})
export const crux = [[12.443,-63.10,1.2],[12.795,-59.69,1],[12.519,-57.11,1.1],[12.252,-58.75,.77],[12.356,-60.40,.51]]
const lat=-30.6*Math.PI/180, sidereal=19.35
const axis = new V(0,1,0)
const zenith = new V(0,Math.cos(lat),-Math.sin(lat))
const pole = new V(0,Math.sin(lat),Math.cos(lat))
const west = new V(1,0,0)
function star(ra,dec){
 const a=(sidereal-ra)*Math.PI/12,d=dec*Math.PI/180
 return zenith.clone().multiplyScalar(Math.cos(a)*Math.cos(d)).addScaledVector(pole,Math.sin(d)).addScaledVector(west,Math.sin(a)*Math.cos(d))
}
const middle=star(12.5,-60)
const rotation=Math.atan2(middle.x,-middle.z)
for(const v of [zenith,pole,west])v.applyAxisAngle(axis,rotation)
export const cross=crux.map(([ra,d])=>star(ra,d))
export const centre=star(12.5,-60)
export const toWest=rotation
const skyCode=`
 uniform vec3 uSun, uHaze, uTwilight, uZenith, uLight;
 uniform float uNight,uTime,uWind;
 uniform sampler2D uNoise;
 float cloudNoise(vec2 p){
  vec3 q=texture2D(uNoise,p).rgb;
  return q.g*.50+q.r*.24+texture2D(uNoise,p*3.87+0.1).g*.19+texture2D(uNoise,p*13.2-.35).r*.07;
 }
 vec3 lowSky(vec3 d) {
  float sun=max(0.,dot(uSun,d));
  float y=max(0.,d.y);
  vec3 c=mix(uHaze, uTwilight,1.-exp(-y*6.));
  c=mix(c,uZenith,1.-exp(-pow(y,1.53)*8.5));
  c+=uLight*(.15*pow(sun,4.)+.24*pow(sun,14.)+.47*pow(sun,45.)+1.15*pow(sun,320.));
  return c;
 }
`
const vert=`varying vec3 vRay;
void main(){
 vRay=position;
 vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=clip.xyww;
}`
const frag=skyCode+`
 varying vec3 vRay;
 uniform vec3 uPole, uWest, uEquator;
 uniform sampler2D uGalaxy;
 uniform vec3 uCrux[5];
 uniform float uAurora;
 void main(){
 vec3 d=normalize(vRay);
 float y=max(0.,d.y), a=length(d-uSun);
 vec3 c=lowSky(d);
 c+=uLight*(vec3(10.,9.,5.)*(1.-smoothstep(.012,.015,a))+.22*exp(-a*85.)+1.0*exp(-a*32.));
 if (uNight>.001 && y>0.) {
   float ra=${sidereal/24} - atan(dot(d,uWest),dot(d,uEquator))/6.283185;
   vec2 uv=vec2(.5-ra,.5+asin(clamp(dot(d,uPole),-1.,1.))/3.141593);
   vec3 g=texture2D(uGalaxy,uv,-.58).rgb;
   vec3 band=texture2D(uGalaxy,uv,3.3).rgb;
   float b=dot(band,vec3(.3333));
   vec3 nebula=pow(max(g-.058,vec3(0.)),vec3(2.))*vec3(.86,1.08,1.56);
   nebula+=vec3(.10,.20,.32)*smoothstep(.12,.45,b);
   nebula+=vec3(.54,.30,.19)*smoothstep(.22,.54,b);
   for(int i=0;i<5;i++){
    float r=length(uCrux[i]-d)*(i==4?1.64:1.);
    nebula+=vec3(.75,.91,1.)*(exp(-r*700.)*7.+exp(-r*125.)*.35);
   }
   // A high-altitude red aurora. Slowly shear vertical streamers across the
   // southern horizon, leaving dark gaps and stars above the curtains.
   float az=atan(d.x,-d.z);
   float w=smoothstep(-.32,.74,-d.z);
   float field=uNight*uAurora*w;
   float sweep=az-.18*y+.035*sin(az*6.+uTime*.085)+.056*sin(az*2.3+uTime*.12);
   float fold=texture2D(uNoise,vec2(sweep*.74+.022*uTime,.462+.019*y)).r;
   float pillar=texture2D(uNoise,vec2(sweep*.23-.008*uTime,.31+.041*y)).r;
   float waves=.57+.53*pillar+.54*pow(fold,3.)+.11*sin(az*17.+.3*uTime);
   float center=.28+.04*cos(az*3.+uTime*.084)+.05*(pillar-.5);
   float veil=exp(-pow(abs(y-center)*4.36,2.));
   float rays=exp(-pow(abs(y-center-.14)*3.2,2.));
   vec3 light=vec3(.30,.048,.173)*(veil*.65+rays*.33)*waves
             +vec3(.35,.165,.105)*exp(-pow(abs(y-.105)*8.,2.))
             +vec3(.34,.124,.29)*rays*pow(max(0.,pillar*1.25+.48*fold-.41),4.);
   c+=field*light*smoothstep(-.04,.10,y);
   c+=nebula*(1.58-.64*field)*uNight*uNight*smoothstep(.0,.22,y);
 }
 vec2 pos = d.xz/(y+.058);
 vec2 p=pos*vec2(.089,.17)+vec2(uTime*.00087,.341);
 float curl=texture2D(uNoise,p*.71).g;
 float cl=cloudNoise(p*vec2(.81,1.21)+.13*curl);
 float streaks=cloudNoise(p*vec2(.82,3.8)-.12*curl+uTime*.0009);
 float density=smoothstep(.52,.75,cl*.62+streaks*.38+.047*uWind);
 float lit=smoothstep(.47,.68,cl+.14*(y-.4));
 vec3 whisp=mix(uHaze*.62+uLight*.94,uTwilight*.54+uLight*.19,lit);
 c=mix(c,whisp,density*smoothstep(.0,.12,y)*(.84-uNight*.57));
 gl_FragColor=vec4(c,1.);
}`
function texture(){
 const n=512,buf=new Uint8Array(n*n*4),rnd=rand(32423)
 const fb=new Float32Array(n*n)
 for(let k=4;k<=n;k*=2){
  const g=Float32Array.from({length:k*k},()=>rnd())
  const at=(x,y)=>g[(x%k)+(y%k)*k]
  for(let y=0,i=0;y<n;y++){
   let sy=k*y/n,b=sy|0,t=S(0,1,sy-b)
   for(let x=0;x<n;x++,i++){
    let sx=k*x/n,a=sx|0,u=S(0,1,sx-a)
    let v=((at(a,b)*(1-u)+at(a+1,b)*u)*(1-t)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*t)-.5
    fb[i]+=v*(4/k)**.61
    if(k===16)buf[4*i+1]=255*sat(.5+.88*fb[i])
    if(k===64)buf[4*i]=255*sat(.5+.94*fb[i])
    if(k===n){buf[4*i+2]=255*rnd();buf[4*i+3]=255*sat(.5+1.25*fb[i])}
   }
  }
 }
 const t=new T.DataTexture(buf,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export async function lighting(scene,renderer){
 const dir=new T.DirectionalLight(),amb=new T.HemisphereLight()
 const stars=await new T.TextureLoader().loadAsync(starMap)
 stars.wrapS=T.RepeatWrapping
 const uniforms={
  uSun:U(new V()),uAurora:U(0),uNight:U(0),uTime:U(0),uWind:U(0),uNoise:U(texture()),uCrux:U(cross),
  uHaze:U(new T.Color()),uTwilight:U(new T.Color()),uZenith:U(new T.Color()),uLight:U(new T.Color()),
  uPole:U(pole),uEquator:U(zenith),uWest:U(west),uGalaxy:U(stars)
 }
 let sky=new T.Mesh(new T.SphereGeometry(1,30,20),new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,side:T.BackSide,depthWrite:false,uniforms}))
 sky.frustumCulled=false;sky.renderOrder=7
 scene.add(sky,amb,dir,dir.target)
 Object.assign(dir.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:220})
 dir.shadow.mapSize.set(2048,2048);dir.castShadow=true
 dir.shadow.bias=-.00018;dir.shadow.normalBias=.027;dir.shadow.radius=2
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 scene.fog=new T.Fog(0x0,1,270)
 // Share a height-dependent atmospheric perspective across imported and procedural meshes.
 T.ShaderChunk.fog_pars_vertex+='\nvarying vec3 vWorld;\n'
 T.ShaderChunk.fog_vertex+='\nvWorld=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;\n'
 T.ShaderChunk.fog_pars_fragment+='\nvarying vec3 vWorld;\n'+skyCode
 T.ShaderChunk.fog_fragment=`
 vec3 ray=vWorld-cameraPosition;
 float dist=length(ray);
 float h=clamp(exp(-(vWorld.y+cameraPosition.y-4.)*.061),.3,1.65);
 float dust=(.82+.56*uWind)*(.55+.45*h);
 float mist=1.-exp(-dist*(.00245+.0014*uWind+.0004*uNight)*dust);
 vec3 aerial=lowSky(normalize(ray));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,aerial*.95,clamp(mist,0.,.985));
 `
 function tint(mat,kind='basic'){
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,uniforms)
   if(kind==='rock'||kind==='earth'){
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
       vec2 st=${kind==='rock'?'vWorld.xz+vec2(.52,1.)*vWorld.y':'vWorld.xz'};
       vec4 bed=texture2D(uNoise,st*.087);
       vec4 grit=texture2D(uNoise,st*.34);
       vec4 wide=texture2D(uNoise,st*.014);
       float ridge=sin(st.y*26.+st.x*7.4+bed.g*4.+wide.r*17.);
       float fleck=(bed.b-.5)*.33+(grit.b-.5)*.31;
       float grain=(grit.r-.5)*.22+(bed.r-.5)*.31;
       ${kind==='earth'?`
       float dune=smoothstep(11.,32.,-vWorld.x)*smoothstep(-85.,-49.,vWorld.z);
       float phase=st.y*16.-st.x*3.4+2.4*sin(st.x*.88+st.y*.33)+wide.r*14.+bed.r*2.6;
       float duneRipple=sin(phase)*.21+sin(phase*2.+.76)*.056;
       float ripple=mix(ridge*.115*(.7+wide.r),duneRipple,dune)*clamp(1.2-vFogDepth*.037,0.,1.);
       diffuseColor.rgb*=max(.35,.79+.42*wide.r+fleck+grain+ripple);
       diffuseColor.rgb*=mix(vec3(.88,.70,.63),vec3(1.,1.05,1.13),wide.g);
       `:`
       float mark=texture2D(uNoise,vec2(st.x*.04,(vWorld.y+.27*bed.g)*.4)).r;
       diffuseColor.rgb*=max(.22,.91+.18*wide.r+.21*(mark-.45)+fleck+grain-.23*smoothstep(.68,.8,grit.r));
       `}
    `)
   }
   if(kind==='leaf'||kind==='grass'){
    sh.vertexShader='uniform float uTime,uWind;\n'+sh.vertexShader.replace('#include <project_vertex>',`
     vec4 wp=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     wp=instanceMatrix*wp;
     #endif
     float flutter=sin(uTime*1.64+wp.x*.9+wp.z*.66)+.42*sin(uTime*3.1+wp.z*2.3+wp.x*2.);
     transformed.x+=flutter*(.024+uWind*.057)*${kind==='leaf'?'min(1.,max(0.,position.y*.14))':'position.y'};
     #include <project_vertex>
    `)
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
     float scatter=pow(max(0.,dot(normalize(vWorld-cameraPosition),uSun)),5.);
     outgoingLight+=diffuseColor.rgb*(.10+.77*scatter)*uLight;
     #include <opaque_fragment>`)
   }
  }
  mat.customProgramCacheKey=()=>kind
  return mat
 }
 let last=-1
 function update(t,clock,pos,wind){
  const n=S(1,2,clock)*(1-S(2,3,clock)),dawn=S(2,3,clock)
  const dusk=S(0,1,clock)*(1-n)*(1-dawn)
  const v=uniforms
  v.uTime.value=t;v.uNight.value=n;v.uWind.value=wind
  const c=(a,b,k,f)=>new T.Color(a).lerp(new T.Color(b),dusk).lerp(new T.Color(k),n).lerp(new T.Color(f),dawn)
  v.uHaze.value.copy(c(0xffae75,0xff9972,0x445671,0xffd3bc))
  v.uTwilight.value.copy(c(0xffbf8f,0xce797c,0x162b48,0xffb799))
  v.uZenith.value.copy(c(0x39649b,0x3a4464,0x060e20,0x608899))
  v.uLight.value.copy(c(0xffbb6d,0xff7f48,0x000000,0xffb894)).multiplyScalar(1-n)
  const angle=.49-dawn*1.04
  v.uSun.value.set(Math.sin(angle),.195-.235*dusk-.43*n,-Math.cos(angle)).normalize()
  const source=v.uSun.value.clone().lerp(new V(-.64,.78,-.2),n).normalize()
  dir.color.copy(c(0xffc88c,0xff965a,0x94bcff,0xffc59d))
  dir.intensity=4.72-2.97*dusk-4.21*n
  amb.color.copy(c(0xd3dbeb,0xffc7ce,0x7997d0,0xfce4da))
  amb.groundColor.copy(c(0xcf7e57,0xb75c63,0x594f6f,0xe89265))
  amb.intensity=1.00-.28*dusk-.67*n
  if(t-last>(renderer.userData?.interval||.12)||last<0||t<last||pos.distanceTo(dir.target.position)>17){
    dir.target.position.set(pos.x,0,pos.z-9)
    dir.position.copy(dir.target.position).addScaledVector(source,100)
    renderer.shadowMap.needsUpdate=true;last=t
  }
  return n
 }
 return {uniforms,tint,update,dir}
}

