import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog, fresh, dimensions, projects} from '../src/catalog.js'
import {decode} from '../src/storage.js'
import {place, row} from '../src/placement.js'

test('catalogue and blueprints have valid dimensions and survive a file round trip', () => {
  assert.ok(catalog.size>=50)
  for (const part of catalog.values()) {
    assert.equal(part.size.length,3)
    assert.ok(part.size.every(n=>n>0&&Number.isFinite(n)))
  }
  for(const key of Object.keys(projects)){
    const plot=fresh(key)
    const copy=decode(JSON.stringify(plot))
    assert.equal(copy.items.length,plot.items.length)
    assert.equal(copy.name,plot.name)
    for(const [i,item] of copy.items.entries()){
      assert.deepEqual(dimensions(item),dimensions(plot.items[i]))
      assert.ok(item.y>=0)
      assert.ok(Math.abs(item.x)<=plot.w/2&&Math.abs(item.z)<=plot.d/2)
    }
  }
})
test('rebuilding the tower on a blank plot aligns its nine segments with the reference', () => {
  const origin={x:0,y:0,z:0}
  const normal={x:0,y:1,z:0}
  let last=null
  const tower=fresh('tower').items.filter(i=>catalog.get(i.id).cat==='塔楼')
  assert.equal(tower.length,9)
  for(const section of tower){
    last=place({id:section.id},last,origin,normal,true)
    assert.equal(last.x,0)
    assert.equal(last.z,0)
    assert.ok(Math.abs(last.y+.08-section.y)<1e-5)
  }
})
test('surface normals orient windows and place adjacent cubes',()=>{
  const wall={id:'wall',x:0,y:0,z:0}
  const p={x:1,y:1.5,z:.25}
  const n={x:1,y:0,z:0}
  const window=place({id:'h-sash'},wall,p,n,true)
  assert.equal(window.ry,Math.PI/2)
  assert.equal( place({id:'h-sash',ry:0},wall,p,n,true).ry,0)
  const cube=place({id:'grass'},wall,p,n,true)
  assert.deepEqual(cube,{id:'grass',x:1.5,y:1,z:.5})
})
test('repeating a rotated beam uses its extent in world coordinates',()=>{
  const beam={id:'beam',x:0,y:1,z:0,ry:Math.PI/2}
  assert.deepEqual(row(beam,'z',3,.5).map(i=>i.z),[3.5,7,10.5])
  assert.equal(beam.z,0)
})
test('invalid project data is rejected before the editor is modified',()=>{
  const base=fresh('home')
  assert.throws(()=>decode('null'))
  assert.throws(()=>decode(JSON.stringify({...base,w:100000})))
  for(const edit of [{x:null},{sy:-1},{sz:0},{id:'fake'}]){
    const items=[{...base.items[0],...edit}]
    assert.throws(()=>decode(JSON.stringify({...base,items})))
  }
})
