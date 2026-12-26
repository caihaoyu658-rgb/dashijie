import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {local,absolute,levelY,stairs,buildHome} from '../src/apartments.js'
import {towers,towerLevel,galleryEntry} from '../src/landmarkRooms.js'
import {landscape} from '../src/landscape.js'
import {move,street,insideTower,insideHouse} from '../src/spatial.js'

// Run the real layout and its seeded placement, without rasterizing textures.
const noop=()=>{}
const context=new Proxy({}, {get:(_,k)=>k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop:noop}):noop})
globalThis.document={createElement:()=>({getContext:()=>context})}
const props=[]
const plots=landscape(new Scene(),noop,props)
const world={plots,props}
delete globalThis.document

const expect=(a,b,label)=>assert.ok(Math.abs(a-b)<.006,label+' '+a+' vs '+b)
const go=(p,x,z)=>move(world,p,x-p.x,z-p.z)
const at=(h,p,x,z)=>{
  const target=absolute(h,x,z)
  const next=go(p,target.x,target.z)
  expect(next.x,target.x,'x at '+h.x+','+h.z+' towards '+x+','+z)
  expect(next.z,target.z,'z at '+h.x+','+h.z+' towards '+x+','+z)
  return next
}
test('walk from street through '+plots.length+' entrances and back outside',()=>{
  const failures=[]
  for(const h of plots){
    const start=absolute(h,0,h.d/2+1.6)
    try{
      const p=at(h,street(start.x,start.z),0,0)
      assert.ok(p.house===h)
      assert.equal(at(h,p,0,h.d/2+1.6).house,null)
    }catch(e){failures.push(e.message)}
  }
  assert.deepEqual(failures,[])
})
test('climb and descend every flight in all residences and shops',()=>{
  for(const h of plots){
    const back=-h.d/2+stairs.back
    let p=insideHouse(h,0,0,0)
    function traverse(from,to){
      p=at(h,p,from,back)
      p=at(h,p,0,back)
      assert.notEqual(p.flight,null)
      expect(p.y,2.5+(levelY(p.flight)+levelY(p.flight+1))*.5,'midpoint')
      const sideways=move(world,p,Math.sin(h.yaw)*2,Math.cos(h.yaw)*2)
      assert.ok(local(h,sideways.x,sideways.z).z<back+stairs.half)
      p=at(h,p,to,back)
      assert.equal(p.flight,null)
    }
    for(let i=1;i<h.floors;i++){
      p=at(h,p,0,-1.85)
      p=at(h,p,-4.1,-1.85)
      traverse(-4.1,4.1)
      expect(p.y,2.5+levelY(i),'at upper landing')
      assert.equal(p.f,i)
      p=at(h,p,4.1,-1.85)
      p=at(h,p,0,-1.85)
    }
    for(let i=h.floors-2;i>=0;i--){
      p=at(h,p,4.1,-1.85)
      traverse(4.1,-4.1)
      assert.equal(p.f,i)
      p=at(h,p,-4.1,-1.85)
    }
    p=at(h,p,0,-1.85)
    p=at(h,p,0,h.d/2+.56)
    assert.ok(!p.house)
  }
})
test('lobbies, elevator floors and window collision',()=>{
  let count=0
  for(const [i,t] of towers.entries()){
    const {x,z,rz,maxFloor}=towerLevel(i)
    const p=move(world,street(x,z+rz+2),0,-rz+2)
    assert.equal(p.tower,i)
    assert.equal(move(world,p,0,rz+1).tower,-1)
    for(let f=0;f<=maxFloor;f++){
      const loc=insideTower(i,f)
      const a=move(world,loc,0,-20)
      assert.ok(a.z-z>=1.89&&a.z-z<2)
      if(f){
        const b=move(world,loc,0,20)
        assert.equal(b.tower,i)
        expect(b.y,2.5+4+3.25*(f-1),'floor height')
        assert.ok(b.z-z<towerLevel(i,f).rz)
      }
      count++
    }
  }
  assert.equal(count,69)
})
test('gallery steps and doorway',()=>{
  const h=galleryEntry
  const start=absolute(h,0,6)
  const p=at(h,street(start.x,start.z),0,-4.15)
  assert.ok(p.gallery)
  assert.equal(p.y,4)
  assert.ok(!at(h,p,0,6).gallery)
})
test('both footbridges, main bridge and water boundary',()=>{
  for(const s of [-1,1]){
    const start=street(94*s,0)
    const end=move(world,start,-53*s,0)
    expect(end.x,41*s,'footbridge')
    const stop=move(world,street(85*s,0),0,10)
    assert.ok(stop.z<=2.04)
  }
  const cross=move(world,street(104,90.6),-208,0)
  expect(cross.x,-104,'bridge walkway')
})

test('detailed furnishings stay inside the footprint of every house',()=>{
  for(const [index,h] of plots.entries()){
    const {geometry:g}=buildHome({...h,index},true,{})
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(min.y>=-.2&&max.y<=levelY(h.floors-1)+2.8)
    assert.ok(min.x>=-h.w/2-.05&&max.x<=h.w/2+.05)
    assert.ok(min.z>=-h.d/2-.05&&max.z<=h.d/2+.05)
    assert.ok(g.index.count%3===0)
    g.dispose()
  }
})

test('living rooms and bedrooms open onto the central hall, with independent lights',async()=>{
  const {lit,toggleRoom}=await import('../src/houseLights.js')
  for(const h of plots){
    for(let f=h.style==='home'?0:1;f<h.floors-1;f++){
      const p=insideHouse(h,f,0,1.19)
      for(const s of [-1,1]){
        const a=at(h,p,s*1.98,1.19)
        at(h,a,s*1.98,3.78)
      }
      assert.equal(lit(h,f),true)
      toggleRoom(h,f)
      assert.equal(lit(h,f),false)
      assert.equal(lit(h,f+1),true)
      toggleRoom(h,f)
    }
  }
})
