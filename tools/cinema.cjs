const {chromium}=require('playwright'),fs=require('fs')
const add=process.argv.includes("--aurora")
const dry=process.argv.includes('--stills')
const mode=dry?'stills':'feature'
const dir=process.env.CAPTURE_DIR||'../'+mode
fs.mkdirSync(dir,{recursive:true})
const rate=10
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const page=await b.newPage({viewport:{width:dry?960:1280,height:dry?540:720}})
 page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('SCENE'))console.log(m.text().slice(0,1500))})
 page.on('pageerror',msg=>console.log('ERROR',msg.message,msg.stack?.slice(0,450)))
 await page.goto("http://127.0.0.1:3100/?capture")
 await page.waitForFunction(()=>window.w!==undefined,{},{timeout:60000})
 await page.evaluate(()=>{
  const {frame,sky,camera,fauna,renderer}=window.w
  renderer.userData={interval:.36}
  sky.dir.shadow.mapSize.set(1536,1536)
  sky.dir.shadow.map.dispose();sky.dir.shadow.map=null
  const p=camera.position
  window.filmShot=(t,first)=>{
   let x=0,z=34,y=1.61,yaw=0,pitch=0,fov=50,clock=0,ev=0,focus=0,stop=0,fl=0
   const r=fauna.animals[0].position
   if(t<5.3){
    z=35-t*.56; x=-.6+t*.15; pitch=.048-.023*t; yaw=-.083+.042*t; fov=47-t*.72
   }else if(t<10.3){
    const u=t-5.3;z=30-u*.17;x=3.1+u*.113;y=1.0;fov=19-u*.4
    pitch=Math.atan2(r.y+1.06-height(x,z)-y,z-r.z);yaw=Math.atan2(r.x-.1-x,z-r.z)
    stop=3.5;fl=85;focus=Math.hypot(x-r.x,z-r.z)
   }else if(t<14.4){
    const u=t-10.3;z=28-u*1.17;x=2.1;y=1.18;fov=37
    pitch=Math.atan2(r.y+.78-height(x,z)-y,Math.hypot(r.x-x,z-r.z));yaw=Math.atan2(r.x-x,z-r.z)
   }else if(t<20.3){
    const u=t-14.4;z=4-u*2.3;x=-4.3+u*.76;y=1.12;fov=47-u*.8;pitch=.085+u*.012;yaw=-.02+u*.011;clock=.54+.145*u
   }else if(t<26.4){
    const u=t-20.3;z=-26-.3*u;x=-1.1+.21*u;y=1.65;fov=64-u*2.3;pitch=.258+.026*u;yaw=.050-.012*u;clock=1.48+.52*Math.min(1,u/3.4)
   }else if(t<31.1){
    const u=t-26.4;z=-47-u*.8;x=1;y=1.44;clock=2;fov=64;pitch=.83-u*.108;yaw=.21-u*.056
   }else if(t<36){
    const u=t-31.1;z=-76-u*.85;x=-.8+u*.35;y=1.42;clock=2;fov=48;pitch=-.045-.028*u;yaw=.14+.044*u
   }else{
    const u=t-36;z=-81-u*.3;x=1.1-.34*u;y=1.53;clock=2.14+Math.min(.86,u*.235);fov=58;pitch=-.17+.047*u;yaw=-.18-u*.042
   }
   p.set(x,height(x,z)+y,z)
   frame(t,t<9.8?.057:.1,clock,yaw,pitch,fov,false,ev,stop,focus,fl,0,Math.min(1,Math.max(0,(t-26.4)/.92)))
   return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
  }
 })
 let start=Date.now()
 for(const i of add && !dry?Array.from({length:151},(_,i)=>i+264):add?[266,286,303,325,350,371,392]:dry?[0,52,58,87,129,164,209,247,283,326,366,407]:Array.from({length:415},(_,i)=>i)){
  let img=await page.evaluate(s=>filmShot(s),i/rate)
  fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(img,'base64'))
  if(i%10===0)console.log(i,(Date.now()-start)/1e3)
 }
 await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
