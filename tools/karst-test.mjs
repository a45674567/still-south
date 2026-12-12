// Read the shipped files through the same loader used in the game.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

async function load(file) {
  const data = await readFile(new URL('../assets/' + file + '.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  scene.updateMatrixWorld(true)
  return scene
}

const primary = await load('karst')
const distant = await load('karst-low')
assert.equal(primary.children.length,9)
assert.equal(distant.children.length,8)

for (const root of [primary,distant]) {
  for (const mesh of root.children) {
    const g=mesh.geometry
    assert.equal(mesh.position.length(),0)
    assert.equal(mesh.material.vertexColors,true)
    assert.equal(g.attributes.color.count,g.attributes.position.count)
    assert.equal(g.attributes.normal.count,g.attributes.position.count)
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y < 0)
    if (root===distant) {
      assert.ok(g.index.count<=900)
      const original=primary.getObjectByName(mesh.name).geometry.boundingBox
      for(const side of ['min','max']) {
        assert.ok(g.boundingBox[side].distanceTo(original[side])<.001)
      }
    }
  }
}

const arch=primary.getObjectByName('arch')
const ray=new Raycaster()
for (let x=-4; x<=4; x+=.1) {
  for (let y=0; y<=2; y+=.2) {
    ray.set(new Vector3(x,y,10),new Vector3(0,0,-1))
    assert.equal(ray.intersectObject(arch).length,0,'Passage blocked at '+x+','+y)
  }
}
ray.set(new Vector3(0,0,0),new Vector3(0,1,0))
const roof=ray.intersectObject(arch)[0].distance
assert.ok(roof>8 && roof<11)
console.log('Rock meshes and passage clear. Centre clearance',roof.toFixed(2),'m.')
