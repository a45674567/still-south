// Assemble the private preview. The offline HTML never depends on this page.
import {copyFileSync as copy,readFileSync as read,writeFileSync as write,mkdirSync as mkdir,readdirSync as list} from 'node:fs'
import path from 'node:path'
const root=process.argv[2]||'../release',gallery=process.argv[3]||'../gallery'
mkdir(root,{recursive:true})
const files=list(gallery).filter(f=>f.endsWith('.jpg')).sort()
const poster=files[5]
for(const f of files)copy(path.join(gallery,f),path.join(root,f))
for(const f of ['serif','italic','sans'])copy('assets/'+f+'.ttf',path.join(root,f+'.ttf'))
copy('dist/index.html',path.join(root,'Still-South.html'))
write(path.join(root,'index.html'),read('dist/index.html','utf8')
 .replace('<head>','<head><meta name="downloads" content="available">')
 .replace('Developing the light…','Developing the light…</p><p style="font:15px DM"><a href="downloads.html" style="color:#efce96">Downloads & films ↗</a>'))
const names=['Western light','The sentry','In the branches','Through stone','Five stars','Aurora australis','Two skies','The spring','The white pan','High tide']
const downloads=[
 ['Still-South.html','Offline game','Single HTML file · WebGL 2'],
 ['Still-South-Linux.zip','Linux executable','x86-64 · Requires an installed browser'],
 ['Still-South-Mac.zip','Mac launcher','Unsigned · Apple Silicon and Intel · Untested on Mac'],
 ['Still-South-Studio.zip','Studio archive','Git repository · Source, Blender files, project notes and tests'],
 ['Still-South-Photographs.zip','Ten photographs','1920 × 1080 · In-engine stills'],
 ['Still-South-Trailer.mp4','Cinematic trailer','45 seconds · MP4'],
 ['Still-South-Walkthrough.mp4','Gameplay film','70 seconds · MP4 · Contains the ending']
]
write(path.join(root,'downloads.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Still South · Studio archive</title><style>
@font-face{font-family:Heading;src:url(serif.ttf)}@font-face{font-family:Slant;src:url(italic.ttf)}@font-face{font-family:DM;src:url(sans.ttf)}
*{box-sizing:border-box}body{margin:auto;padding:0 5vw 8vw;max-width:1520px;background:#181a1c;color:#fcf5e9;font:16px/1.6 DM,Arial,sans-serif}a{color:inherit;text-decoration:none}a:hover{color:#f5c58e}
header{display:flex;justify-content:space-between;align-items:center;padding:32px 0;border-bottom:1px solid #fff4}
small{font:12px DM;letter-spacing:.15em;text-transform:uppercase;color:#edc69c}h1,h2{font:clamp(70px,9vw,158px)/.98 Heading,Georgia;letter-spacing:-.042em;margin:52px 0 30px}h2{font-size:clamp(40px,4.3vw,68px)}em{font-family:Slant;font-style:normal}
main{display:grid;grid-template-columns:1.27fr 1fr;gap:6vw}video,img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}video{background:#090809}
.file{padding:20px 0 18px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #fff3;font-size:19px}.file span{display:block;color:#ccc7c1;font-size:14px}
p{max-width:60ch;color:#d5d0ca}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:28px}.grid a{display:grid;gap:12px}b{font-size:26px;font-weight:400}.reel{margin-bottom:14px}
@media(max-width:850px){main{display:block}.grid{grid-template-columns:1fr}header{font-size:14px}small{font-size:10px}}
</style>
<header><small>✦ &nbsp; Studio archive</small><a href="./">Return to the game ↗</a></header>
<h1>Still <em>South</em></h1>
<main><div><video class="reel" poster="${poster}" preload="none" controls playsinline src="Still-South-Trailer.mp4"></video>
<small>Official trailer · 00:45</small>
<p>Download the offline game and open it in a current desktop browser with hardware acceleration. All models, music and fonts are built in. Your field book stays in the browser where you play.</p>
<p>Both desktop launchers use the installed browser. The Mac app is unsigned. Use the offline HTML if your system blocks it. The studio archive includes the build and design notes, test results and measured performance.</p>
</div><div>${downloads.map(([url,label,caption])=>'<a class="file" download href="'+url+'"><div>'+label+'<span>'+caption+'</span></div><b>↓</b></a>').join('')}</div></main>
<h2>The <em>walk</em></h2><main><video poster="${files[0]}" preload="none" playsinline controls src="Still-South-Walkthrough.mp4"></video><div><small>Gameplay film · 01:10</small><p>This recorded walk reveals all four photographs and the ending. It was captured before the final aurora and bird pass. Both films use separate, timed mixes of the game’s original score and field sounds.</p></div></main>
<h2>From the <em>field</em></h2><div class="grid">${files.map((f,i)=>'<a href="'+f+'" download><img loading="lazy" src="'+f+'" alt="'+names[i]+'"><small>'+String(i+1).padStart(2,'0')+' &nbsp; / &nbsp; '+names[i]+' &nbsp; ↓</small></a>').join('')}</div></html>`)

