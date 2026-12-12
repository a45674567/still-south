import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync,existsSync,readdirSync} from 'node:fs'
let debug = process.argv.includes('--capture')
let output = 'dist'
mkdirSync(output,{recursive:true})
const {outputFiles:[{text:code}]} = await build({
 entryPoints:['src/main.js'],bundle:true,platform:'browser',write:false,minify:true,
 loader:{'.jpg':'dataurl','.glb':'binary','.mp3':'dataurl','.ttf':'dataurl','.woff2':'dataurl','.css':'text'},
 define:{'__CAPTURE__':String(debug)}, target:'es2020'
})
const credits=readdirSync('docs/licenses').map(f=>readFileSync('docs/licenses/'+f,'utf8')).join('\n\n')
writeFileSync(output+'/index.html',readFileSync('src/index.html','utf8').replace('<!--code-->',()=>'<script>'+code.replaceAll('</script','<\\/script')+'</script>').replace('<!--licenses-->',()=>credits))
