// Run against the --capture build on localhost:3100.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('fs')
const bench=process.argv.includes('--bench')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const page=await browser.newPage({viewport:{width:960,height:540},acceptDownloads:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 page.setDefaultTimeout(90000)
 const load=async()=>{
  await page.goto('http://127.0.0.1:3100/?capture')
  await page.waitForFunction(()=>!!window.lab)
 }
 await load()
 if(bench){
  console.log('Browser',browser.version())
  const report=await page.evaluate(()=>{
   const gl=w.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
   const step=(i,night)=>{
    const x=.61*Math.sin(.12*i),z=night?-74-i*.12:34-i*.17
    w.camera.position.set(x,height(x,z)+1.66,z)
    w.renderer.info.reset()
    w.frame(4+i*.125,.125,night?2:0,.052*Math.sin(.3*i),.05,54,false,0,0,12,35,0,night?.84:0)
    const u=new Uint8Array(4)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,u)
    return [w.renderer.info.render.calls,w.renderer.info.render.triangles]
   }
   const output={device:gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),cases:[]}
   w.renderer.info.autoReset=false
   for(const compact of [true,false]){
    let n=compact?720:960
    w.resize(n,n*9/16);w.land.quality(compact)
    w.renderer.userData={interval:compact?.55:.12}
    const dim=compact?1024:2048
    w.sky.dir.shadow.mapSize.set(dim,dim)
    w.sky.dir.shadow.map.dispose();w.sky.dir.shadow.map=null
    for(const night of [false,true]){
     const times=[],calls=[],tris=[]
     for(let i=-3;i<15;i++){
      let start=performance.now()
      const [c,t]=step(i,night)
      if(i>=0){times.push(performance.now()-start);calls.push(c);tris.push(t)}
     }
     const avg=a=>a.reduce((v,r)=>v+r,0)/a.length
     times.sort((a,b)=>a-b)
     output.cases.push({width:n,night,median:times[7],worst:times.at(-1),fps:1000/avg(times),calls:Math.round(avg(calls)),tris:Math.round(avg(tris))})
    }
   }
   return output
  })
  console.log(JSON.stringify(report,null,2))
 }else{
  await page.click('#begin')
  await page.click('#okay')
  const check=await page.evaluate(()=>{
   w.resize(800,450)
   const {g,press,shutter,render}=lab
   let results=[]
   const shot=(setup)=>{
    Object.assign(g,{cam:true,portrait:false,lens:2,sh:0,focus:0},setup)
    render(.13);shutter();results.push([g.phase,lab.look.advice])
   }
   shot({x:0,z:34,yaw:Math.PI,pitch:.06})
   shot({x:0,z:34,yaw:.31,pitch:-.15,focus:1,lens:5})
   shot({x:0,z:34,yaw:.31,pitch:-.15,portrait:true,lens:4})
   shot({x:0,z:-3,yaw:0,pitch:.12,clock:1,lens:1})
   shot({x:0,z:-27,yaw:0,pitch:.35,clock:2,lens:1})
   shot({sh:2,lens:1})
   g.yaw+=.07;render(2.1);results.push([g.phase,'shaken'])
   shot({sh:2,lens:1,yaw:0});render(2.1);results.push([g.phase,'steady'])
   shot({x:0,z:-77,yaw:.39,pitch:-.14,lens:1})
   render(8)
   return results
  })
  console.log(check)
  assert.deepEqual(check.map(a=>a[0]),[0,0,1,2,2,2,2,2,3,4])
  await page.click('#read')
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#sheet')])
  const bytes=fs.readFileSync(await download.path());assert.ok(bytes.length>1e5)
  console.log('Sheet',bytes.length)
  await page.waitForTimeout(420)
  await load()
  const restored=await page.evaluate(async()=>{
   const img=new Image();img.src=lab.g.photos.find(f=>f.stage===0).url;await img.decode()
   return [lab.g.phase,lab.g.photos.length,img.width,img.height]
  })
  assert.deepEqual(restored,[4,8,360,450]);console.log('Restored',restored)
  await page.click('#begin')
  await page.keyboard.press('j')
  await page.click('#light1')
  assert.equal(await page.evaluate(()=>lab.g.clock),1)
  await page.keyboard.press('p')
  await page.click('#leave')
  await page.click('#new');await page.click('#back')
  assert.equal(await page.evaluate(()=>lab.g.phase),4)
  console.log('End, field book, light switch, title and cancelled reset all passed.')
 }
 assert.deepEqual(errors,[])
 await browser.close()
})().catch(e=>{console.error(e);process.exit(1)})

