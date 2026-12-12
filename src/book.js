import {saveSheet} from './prints.js'
import {chapters,labels} from './story.js'
export function book({g,ui,modal,onResume,onClose,onStart,reset,save,tone,options}){
 const card=document.querySelector('#card')
 const btn=(id,name,primary=false)=>'<button id="'+id+'" class="'+(primary?'solid':'')+'">'+name+'</button>'
 const row=(...x)=>'<div class="row">'+x.join('')+'</div>'
 const over=s=>'<div class="eyebrow">'+s+'</div>'
 const action=(id,fn)=>{card.querySelector('#'+id).onclick=fn}
 let close=onClose
 function open(body,back=onClose,big=false){
  close=back;modal.hidden=false;ui()
  card.className=big?'journal':''
  card.innerHTML='<button class="close" aria-label="Close"><svg><use href="#close"/></svg></button>'+body
  card.querySelector('.close').onclick=()=>close()
  modal.scrollTop=0
 }
 function guide(back=onClose){
  const controls=[['Walk · hurry','WASD · Shift'],['Look','Mouse drag / arrows'],['Crouch','X'],['Raise or lower camera','C / right click'],['Photograph','Click / Space'],['Focal length','Wheel / − +'],['Shutter · aperture','Q · E'],['Focus · ISO','F · I'],['4∶5 portrait crop','T'],['Exposure compensation','[  ]'],['Reset camera','R'],['Read field book','J'],['Get bearings','H'],['Mute · hide HUD','M · V'],['Pause','Esc / P'],['Zoom · study birds','105–135 mm']]
  open(over('Field guide')+'<h2>Working with <em>light</em></h2><p>Retrace a family walk through the limestone country of Western Australia. Read the notes, frame each subject and take four photographs to bring on first light.</p><div class="controls">'+controls.map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')+'</div>'+
  '<p class="help">Auto ISO meters the scene. Press I to override it. Use a low f-number to soften the background. Cycle focus from AF through metres to infinity. For stars, choose 2 s and keep still until the shutter closes.</p><p class="help">Beyond the first gum, turn left into open sand. The longest shadows fall between two narrow pillars.</p><p class="small">On touchscreens, use the left pad to walk and swipe to look. Tap the camera to raise it, Tv for shutter speed, + or − to zoom, and the circle to shoot. Rotate to landscape for more room.</p>'+
  row(btn('okay','Got it',true),btn('credits','Credits')),back)
  action('okay',back);action('credits',()=>credits(()=>guide(back)))
 }
 function credits(back){
  open(over('Still South')+'<h2>Credits</h2><p>Made for this project with Three.js, Blender, original models, animation, music and synthesised field sounds.</p><p>Star atlas by NASA’s Scientific Visualization Studio, <em>Deep Star Maps 2020</em>, Ernie Wright. Based on Gaia and Hipparcos data. Cormorant Garamond and DM Sans are distributed under the SIL Open Font License.</p><p class="help">A fictional family walk inspired by the limestone country near Nambung. This game is not a navigation guide.</p><details><summary>Software and type licences</summary><pre style="white-space:pre-wrap;max-height:25vh;overflow:auto;font-size:11px"></pre></details>'+row(btn('back','Back',true)),back)
  card.querySelector('pre').textContent=document.querySelector('#licenses').content.textContent
  action('back',back)
 }
 function pause(){
  open(over('Journey paused')+'<h2>Still <em>South</em></h2><p>'+chapters[g.phase].aim+'</p>'+row(btn('okay','Resume',true),btn('read','Field book'),btn('help','Field guide'),btn('set','Settings'),btn('leave','Title screen')),onResume)
  action('okay',onResume);action('read',()=>journal(pause));action('help',()=>guide(pause));action('set',settings);action('leave',()=>reset(false))
 }
 function settings(){
  open(over('Settings')+'<h2>Out in the field</h2><p>The resolution limit changes the size of the 3D image. Use a lower limit if the walk feels slow.</p>'+row(btn('size','Limit · '+options.width+' px'),btn('music',options.mute?'Sound off':'Sound on'),btn('bob',options.bob?'Head movement on':'Head movement off'))+row(btn('okay','Done',true)),pause)
  action('size',()=>{options.width=({1920:1440,1440:960,960:720,720:1920})[options.width]||1440;tone();settings()})
  action('music',()=>{options.mute=!options.mute;tone();settings()})
  action('bob',()=>{options.bob=!options.bob;tone();settings()})
  action('okay',pause)
 }
 function journal(back=onResume){
  const c=chapters[g.phase],story=Array.from({length:4},(_,i)=>g.photos.find(f=>f.stage===i))
  const print=(f,i)=>'<button data-print="'+g.photos.indexOf(f)+'"><img alt="" src="'+f.url+'">'+(f.stage>=0?labels[f.stage]:f.name)+'</button>'
  open(over('Field book   /   '+g.phase+' of 4')+'<h2>'+c.title+'</h2><div class="plates">'+story.map((f,i)=>f?print(f,i):'<div><div class="empty">0'+(i+1)+'</div></div>').join('')+'</div><p class="lead">'+c.note+'</p><p>'+c.aim+' '+c.tip+'</p>'+
  (g.phase===4?'<p class="help">Revisit the valley</p>'+row(...['Sunset','Dusk','Night','Dawn'].map((s,i)=>btn('light'+i,s,g.light===i))):'')+
  row(btn('okay','Back to the walk',true),btn('all','All photos ('+g.photos.length+')'),g.phase===4?btn('sheet','Save four prints'):btn('help','Field guide'),btn('set','Menu')),back,true)
  action('okay',onResume);action('set',pause);action('all',()=>archive(()=>journal(back)));if(g.phase===4)action('sheet',()=>saveSheet(g.photos));else action('help',()=>guide(()=>journal(back)))
  card.querySelectorAll('[data-print]').forEach(el=>el.onclick=()=>detail(g.photos[+el.dataset.print],()=>journal(back)))
  if(g.phase===4)for(let i=0;i<4;i++)action('light'+i,()=>{g.light=g.clock=i;save();onResume()})
 }
 function archive(back){
  open(over('Contact sheet')+'<h2>Photographs</h2><div class="plates" id="archive">'+g.photos.map((f,i)=>'<button data-print="'+i+'"><img src="'+f.url+'" alt="">'+f.name+'</button>').reverse().join('')+'</div><p class="help">The four story prints and your most recent 18 studies stay in this browser when storage is available. Select a photograph to save a copy.</p>'+row(btn('okay','Back',true)),back,true)
  card.querySelectorAll('[data-print]').forEach(el=>el.onclick=()=>detail(g.photos[+el.dataset.print],()=>archive(back)))
  action('okay',back)
 }
 function detail(f,back){
  open(over(f.meta)+'<h2>'+f.name+'</h2><img class="print" src="'+f.url+'" alt="'+f.name+'">'+(f.stage>=0?'<p>'+chapters[f.stage+1].note+'</p>':f.note?'<p class="lead">'+f.note+'</p>':'')+row(btn('okay','Back',true),'<a download="Still-South-'+(g.photos.indexOf(f)+1)+'.jpg" href="'+f.url+'">Save photograph ↓</a>'),back,true)
  action('okay',back)
 }
 function ending(){
  open(over('First light    /    04 of 04')+'<h2>The <em>fifth</em> print</h2><p class="lead">'+chapters[4].note+'</p><hr><p>We scatter her ashes at sunrise. Jo takes one end of the cord. I take the other.</p>'+row(btn('read','See your photographs',true),btn('okay','Stay by the water')),onResume)
  action('read',()=>journal());action('okay',onResume)
 }
 function intro(){
  open(over('A letter from Jo')+'<h2>The missing <em>prints</em></h2><p class="lead">'+chapters[0].note+'</p><hr><p>01 &nbsp; “Start with the ones who hear you first.”</p><p class="help">Photograph a kangaroo. Use C to raise the camera, use the mouse to look, scroll to zoom and click to shoot. H gives you bearings.</p>'+row(btn('okay','Start the walk',true),btn('help','Field guide')),onStart)
  action('okay',onStart);action('help',()=>guide(intro))
 }
 function restart(){
  open(over('A fresh roll')+'<h2>Start again?</h2><p>This clears the field book and photographs saved in this browser. Save the prints you want to keep before starting over.</p>'+row(btn('okay','New journey',true),btn('back','Cancel')),onClose)
  action('okay',()=>{reset(true);intro()});action('back',onClose)
 }
 return {pause,intro,guide,journal,ending,restart,close:()=>close()}
}
