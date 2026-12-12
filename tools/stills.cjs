const {chromium}=require('playwright'),fs=require('node:fs')
const dir=process.env.STILLS||'../gallery'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.on('pageerror',e=>console.log('ERROR',e))
 await p.goto('http://127.0.0.1:3100/?capture')
 await p.waitForFunction(()=>window.lab!==undefined,{},{timeout:100000})
 await p.evaluate(()=>{w.resize(1920,1080)})
 let shots=[
 ['01-Western-light',0,34,-.072,.002,0,51,0,14,35],
 ['02-Sentry',2.54,30,.186,-.145,0,19,4,8.22,70],
 ['03-In-the-branches',-4.2,20.8,0,-.051,0,9,2.8,3.31,135],
 ['04-Through-stone',0,-3,0,.093,1,46,5.6,39,28],
 ['05-Five-stars',0,-26,-.015,.352,2,59,5.6,1000,24],
 ['06-Australis',0,-52,.028,.431,2,62,0,1000,24,1],
 ['07-Two-skies',0,-78,.108,-.031,2,54,0,14,35,1],
 ['08-Spring',.25,-81,-.26,-.031,3,54,0,14,35],
 ['09-White-pan',-45,22,0,-.06,0,43,0,14,35],
 ['10-High-tide',-44,14,.01,.374,2,56,0,14,35]
 ]
 for(const [title,...view] of shots){
  if(process.argv.includes('--pan')&&parseInt(title)<9)continue
  const img=await p.evaluate(([x,z,yaw,pitch,clock,fov,fstop,focus,fl,a=0])=>{
   w.camera.position.set(x,height(x,z)+1.65,z)
   w.frame(3+clock*12,.005,clock,yaw,pitch,fov,false,0,fstop,focus,fl,0,a)
   return w.renderer.domElement.toDataURL('image/jpeg',.973).split(',')[1]
  },view)
  fs.writeFileSync(dir+'/'+title+'.jpg',Buffer.from(img,'base64'));console.log(title)
 }
 await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
