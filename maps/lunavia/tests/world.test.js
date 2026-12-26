import test from 'node:test'
import assert from 'node:assert/strict'
import {surfaceAt} from '../src/surface.js'
import {destinations} from '../src/navigation.js'
import {coast} from '../src/landscape.js'

test('bridge ends line up with the quays and island',()=>{
  for(const s of [-1,1]){
    for(const x of [44,91])assert.ok(Math.abs(surfaceAt(x*s,0).y-2.5)<.05)
    assert.ok(Math.abs(surfaceAt(102*s,96).y-2.5)<.05)
    assert.equal(coast(96,s),102*s)
    assert.equal(coast(0,s),91*s)
    assert.equal(surfaceAt(67.5*s,0).kind,'footbridge')
    assert.equal(surfaceAt(72*s,90).kind,'sidewalk')
    for(let z=-180;z<=160;z++){
      const surface=surfaceAt(72*s,z)
      if(Math.abs(z-96)>8&&Math.abs(z)>3)assert.equal(surface.kind,'water')
    }
  }
  assert.equal(surfaceAt(0,96).y,8.698)
  assert.equal(surfaceAt(0,0).kind,'island')
  assert.equal(surfaceAt(154,-61).y,33.5)
  assert.equal(surfaceAt(105,57).y,2.5)
})
test('camera positions have valid targets and lenses',()=>{
  for(const [,eye,target,fov] of Object.values(destinations)){
    assert.ok(eye[1]>0)
    assert.ok(fov>=30&&fov<90)
    assert.ok(eye.some((v,i)=>v!==target[i]))
  }
})

test('smooth camera flights, panoramas, zoom limits and return', async t=>{
  const {navigation}=await import('../src/navigation.js')
  const {PerspectiveCamera}=await import('three')
  const original=globalThis.matchMedia
  globalThis.matchMedia=()=>({matches:false})
  t.after(()=>{globalThis.matchMedia=original})
  const canvas={style:{},addEventListener(){}}
  const cam=new PerspectiveCamera(39,1.6,.17,2400)
  const nav=navigation(canvas,cam,[],()=>{})
  nav.update(performance.now())
  for(const name of ['quay','cafe','quay','bridge','arch','park','vista','towers','light','hall','city']){
    nav.go(name)
    const now=performance.now()
    for(const step of [100,340,530,1600]){
      nav.update(now+step)
      assert.ok(cam.position.toArray().every(Number.isFinite))
      assert.ok(cam.position.y>0)
    }
    assert.equal(nav.flying,false)
    assert.equal(nav.id,name)
    assert.ok(cam.position.toArray().every((v,i)=>Math.abs(v-destinations[name][1][i])<.01))
  }
  nav.zoom(.001)
  for(let i=0;i<100;i++)nav.update(performance.now()+2000+i*30)
  assert.ok(nav.state.radius>=9)
})

test('bridge deck and sidewalks are continuous with bounded approach grades',async()=>{
  const {deck,foot,sidewalk}=await import('../src/bridges.js')
  for(let i=0;i<2040;i++){
    const x=-102+i*.1
    assert.ok(Math.abs(deck(x+.1)-deck(x))<=.006801)
    assert.ok(Math.abs(sidewalk(x+.1)-sidewalk(x))<=.0052)
  }
  for(let i=0;i<470;i++){
    const x=-23.5+i*.1
    assert.ok(Math.abs(foot(x+.1)-foot(x))<=.008001)
  }
})
