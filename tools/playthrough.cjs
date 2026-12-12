// Build with node tools/build.mjs --capture and serve dist on port 3100.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const check=process.argv.includes('--check'),dir=process.env.CAPTURE_DIR||'../play'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const page=await browser.newPage({viewport:{width:check?640:960,height:check?360:540}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
 await page.goto('http://127.0.0.1:3100/?capture')
 await page.waitForFunction(()=>window.lab!==undefined,{},{timeout:80000})
 await page.evaluate(small=>{
  const {g,press,keys,render}=lab
  if(small) w.renderer.render=(scene,cam)=>{scene.updateMatrixWorld();cam.updateMatrixWorld()}
  w.renderer.userData={interval:small?1:.36}
  w.sky.dir.shadow.mapSize.set(small?512:1536,small?512:1536)
  w.sky.dir.shadow.map.dispose();w.sky.dir.shadow.map=null
  const ramp=(a,b,t)=>{
   const f=Math.max(0,Math.min(1,(t-a)/(b-a)))
   return f*f*(3-2*f)
  }
  const motion=(a,b,t,v,end)=>v+(end-v)*ramp(a,b,t)
  let prev=0,metrics=[]
  window.playStep=(i,draw)=>{
   const t=i/8,go=(k,v)=>v?keys.add(k):keys.delete(k)
   if(i===16)document.querySelector('#begin').click()
   if(i===36)document.querySelector('#okay').click()
   if(t>=4.5&&t<12.25){
    g.yaw=motion(4.7,7,t,0,.308)*(1-ramp(10.32,12,t))
    g.pitch=motion(4.7,7,t,-.05,-.155)+.192*ramp(10.32,12,t)
    if(t===6)press('KeyC')
    if(t===7||t===8)press('Equal')
    if(t===10)press('Space')
   }
   if(t>=12&&t<29){
    go('KeyW',g.z>-3&&t<23)
    g.pitch=motion(12,25,t,.037,.119)
    if(t===23||t===25.5)press('KeyJ')
    if(t===26)press('KeyC')
    if(t===27)press('Minus')
   }
   if(t===29)press('Space')
   if(t>=29&&t<47.5){
    go('KeyW',g.z>-27&&t>=30)
    g.pitch=motion(29,36,t,.119,.164)+.192*ramp(36,40,t)
    if(t===40)press('KeyC')
    if(t===41)press('Minus')
    if(t===42.25||t===43.75)press('KeyQ')
    if(t===45)press('Space')
   }
   if(t>=47.5&&t<60){
    const active=g.z>-76.5&&t>=48
    go('ShiftLeft',active);go('KeyW',active)
    g.pitch=motion(47.5,50,t,.356,.072)-.229*ramp(51,57.5,t)
    if(!active&&t>53)g.yaw=motion(56,58,t,0,Math.atan2(w.land.point.x,g.z-w.land.point.z))
    if(t===57.5)press('KeyC')
   }
   if(t===60)press('Space')
   if(t>=60&&t<68){
    g.yaw=motion(60,66,t,g.yaw,-.25)
    g.pitch=motion(60,67,t,-.157,.034)
    go('KeyW',t>60.875&&t<62.125)
   }
   if(draw)render(.125)
   return [t,g.phase,+g.z.toFixed(2),+g.x.toFixed(2),+g.clock.toFixed(2),lab.look?.advice,lab.look?.ready]
  }
 },check)
 let start=Date.now(),last
 for(let i=0;i<560;i++){
  const hold=(i>0&&i<16)||(i>16&&i<36)||(i>184&&i<204)||i>544
  const draw=!hold||i===17||i===185
  const step=await page.evaluate(([i,run])=>playStep(i,run),[i,draw])
  if(i%16===0||[79,80,231,232,359,376,479,480].includes(i))console.log(Math.round((Date.now()-start)/1000),...step)
  if([80,232,376,480].includes(i)&&step[1]!==[80,232,376,480].indexOf(i)+1)throw Error('Plate not registered '+step)
  if(!check){
   let fn=dir+'/'+String(i).padStart(4,'0')+'.jpg'
   if(!draw)fs.copyFileSync(last,fn)
   else{await page.screenshot({path:fn,type:'jpeg',quality:96});last=fn}
  }
 }
 const end=await page.evaluate(()=>[lab.g.phase,lab.g.photos.length,document.querySelector('#card h2').innerText])
 console.log('Ending',end)
 assert.equal(end[0],4);assert.equal(end[1],4);assert.deepEqual(errors,[])
 await browser.close()
})().catch(e=>{console.log(e);process.exit(1)})
