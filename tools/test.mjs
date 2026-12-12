import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {height,shore,gate} from '../src/math.js'
import {crop} from '../src/prints.js'
for(const script of ['karst','roo','bird']){
 const r=spawnSync(process.execPath,['tools/'+script+'-test.mjs'],{stdio:'inherit'})
 assert.equal(r.status,0)
}
assert.ok(Math.abs(crop(16/9,true).x*16/9-.8)<1e-10)
assert.equal(crop(.5,true).y,.625)
assert.deepEqual(crop(16/9,false),{x:1,y:1})
for(let z=30;z>-81;z-=.4){
 assert.ok(shore(0,z)>11.4)
 assert.ok(Math.abs(height(0,z)-height(0,z-.4))<.65)
}
assert.ok(Math.abs(height(0,gate))<.1)
const html=readFileSync('dist/index.html','utf8')
assert.ok(html.includes('Still South'))
assert.ok(!html.match(/<script[^>]*src=["']http/))
console.log('Checked the traverse, crop geometry and self-contained build.')

