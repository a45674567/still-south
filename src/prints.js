// This crop describes the sensor. Preview, sight tests and export share it.
export function crop(aspect,portrait){
 if(!portrait)return {x:1,y:1}
 return {x:Math.min(.8/aspect,1),y:Math.min(aspect/.8,1)}
}
export function develop(frame,portrait){
 if(!portrait)return frame.toDataURL('image/jpeg',.938)
 const output=document.createElement('canvas'),{x,y}=crop(frame.width/frame.height,true)
 const w=output.width=Math.floor(frame.width*x),h=output.height=Math.floor(frame.height*y)
 output.getContext('2d').drawImage(frame,(frame.width-w)/2,(frame.height-h)/2,w,h,0,0,w,h)
 return output.toDataURL('image/jpeg',.96)
}
export function memory(look,g){
 if(look.name==='Singing honeyeater')return 'That little hook of a bill. The way the branch goes on nodding after the bird has left. Mum could spend half a roll on the empty branch.'
 if(look.name==='The white pan')return 'At noon we could step over our shadows. Coming back, we had to run to catch them.'
 if(look.name==='Aurora australis')return 'Jo rang me once, excited about a blush of pink in the south. I thought it was the town lights until she sent the long exposure.'
 if(look.name==='Two skies')return 'Jo used to jump off the bank to see how long it took the sky to mend.'
 if(look.name.includes('grazing'))return 'Head down again. I’ve finally been still enough to be forgotten.'
 if(look.name.includes('fleeing'))return 'Two strokes in the sand where the long feet came down. Next time I’ll wait further back.'
 if(look.name.includes('watching'))return 'One ear towards me, one towards the rest of the mob. I wonder what else is out there.'
 if(look.name==='Stone window'&&g.clock>1.4)return 'In the last of the light the limestone turns the colour of a storm cloud.'
 if(g.phase===4&&g.clock>2.8)return 'This one is mine. No instructions on the back.'
 return ''
}
export async function saveSheet(photos){
 const paper=document.createElement('canvas')
 paper.width=2520;paper.height=2060
 const a=paper.getContext('2d')
 a.fillStyle='#eee8d8';a.fillRect(0,0,paper.width,paper.height)
 a.fillStyle='#282622';a.font='112px Garamond';a.fillText('Still',110,156)
 a.font='112px Italic';a.fillText('South',303,156)
 a.font='30px DM';a.fillText('30° 36′ S     /     115° 09′ E',2020,140)
 a.fillRect(110,206,2300,2)
 for(const f of photos.filter(f=>f.stage>=0)){
  const i=f.stage,im=new Image();im.src=f.url;await im.decode()
  const x=110+1180*(i%2),y=270+875*Math.floor(i/2)
  const scale=Math.min(1120/im.width,713/im.height)
  const w=im.width*scale,h=im.height*scale
  a.fillStyle='#222222';a.fillRect(x,y,1120,713)
  a.drawImage(im,x+(1120-w)/2,y+(713-h)/2,w,h)
  a.font='48px Garamond';a.fillText('0'+(i+1)+'   '+f.name,x,y+779)
  a.font='23px DM';a.fillText(f.meta,x,y+823)
 }
 const link=document.createElement('a')
 link.href=paper.toDataURL('image/jpeg',.97);link.download='Still South — four prints.jpg';link.click()
}
