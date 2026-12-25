import {place} from './placement.js'
import * as T from 'three'
import { landmarkLighting } from "./landmarks.js"
import { houseLighting } from "./house.js"
import { daylight, instance, model, transform, dimensions, frameCamera, projectedBounds } from './catalog.js'
import { island, groundShade } from './terrain.js'
import { paintSky } from './sky.js'

const rad=Math.PI/180
const clamp=T.MathUtils.clamp
const unit=new T.BoxGeometry(1,1,1)
const wire=new T.EdgesGeometry(unit)
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function marker() {
  const group=new T.Group()
  const frame=new T.LineSegments(wire,new T.LineBasicMaterial({transparent:true,depthTest:false}))
  const fill=new T.Mesh(unit,new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,opacity:.16}))
  frame.renderOrder=6
  fill.renderOrder=5
  group.add(frame,fill)
  group.visible=false
  group.show=(item,color)=>{
    group.visible=!!item
    if(!item)return
    const [w,h,d]=dimensions(item)
    group.scale.set(w+.01,h+.01,d+.01)
    group.position.set(item.x,item.y+h/2,item.z)
    group.rotation.y=item.ry||0
    frame.material.color.set(color)
    fill.material.color.set(color)
  }
  return group
}

function position(cam,target,yaw,pitch) {
  cam.position.setFromSphericalCoords(400,Math.PI/2-pitch,yaw).add(target)
  cam.lookAt(target)
  cam.updateMatrixWorld(true)
}
function lighting(lights,plot) {
  const {sun}=lights
  sun.castShadow=true
  const y=Math.max(8,...plot.items.map(item=>item.y+dimensions(item)[1]))/2
  const r=Math.max(plot.w*.68,plot.d*.68,y*1.21)
  sun.position.set(-5,10,7).multiplyScalar(r/4).add(v(0,y,0))
  sun.target.position.set(0,y,0)
  const c=sun.shadow.camera
  Object.assign(c,{left:-r,right:r,top:r,bottom:-r,near:.1,far:r*6})
  c.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00013
  sun.shadow.normalBias=.018
  sun.shadow.radius=2
}
const previews=new Map()
export function preview(plot) {
  if(previews.has(plot.key))return previews.get(plot.key)
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.setSize(496,370)
  const scene=new T.Scene()
  const cam=new T.OrthographicCamera(-1,1,1,-1,1,1200)
  position(cam,v(),31*rad,(plot.key==='tower'?15:28)*rad)
  const {base,grid}=island(plot.w,plot.d)
  grid.visible=!plot.items.length
  const root=new T.Group()
  root.add(base,...plot.items.map(instance))
  scene.add(root)
  lighting(daylight(scene),plot)
  frameCamera(cam,root,496/370,1.1)
  renderer.render(scene,cam)
  const result=renderer.domElement.toDataURL()
  previews.set(plot.key,result)
  renderer.dispose()
  renderer.forceContextLoss()
  base.children.forEach(n=>n.geometry.dispose())
  return result
}
export class World {
  constructor(canvas,sky,events){
    this.canvas=canvas
    this.bg=sky
    this.events=events
    this.scene=new T.Scene()
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,1400)
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.renderer.shadowMap.autoUpdate=false
    this.lights=daylight(this.scene)
    this.root=new T.Group()
    this.selected=marker()
    this.hover=marker()
    this.scene.add(this.root,this.selected,this.hover)
    this.meshes=new Map()
    this.picker=new T.Raycaster()
    this.target=v()
    this.zoom=1
    this.night=false
    this.gridOn=true
    this.bind()
  }
  draw(shadows=false){
    if(shadows)this.renderer.shadowMap.needsUpdate=true
    if(!this.frame)this.frame=requestAnimationFrame(()=>{
      this.frame=null
      this.renderer.render(this.scene,this.camera)
    })
  }
  updateCamera(){
    const {camera:c,yaw,pitch,target,width,height,rect}=this
    position(c,target,yaw,pitch)
    const px=this.span/(height*this.zoom)
    const cx=rect.x+rect.w*.5,cy=rect.y+rect.h*.5
    c.left=-cx*px
    c.right=(width-cx)*px
    c.top=cy*px
    c.bottom=(cy-height)*px
    c.updateProjectionMatrix()
    this.events.view(yaw,pitch,this.zoom)
    this.draw()
  }
  fit(recenter=true){
    if(recenter) {
      this.target.set(0,0,0)
      this.zoom=1
      this.yaw=31*rad
      this.pitch=(this.plot.key==='tower'?15:28)*rad
    }
    const cam=new T.OrthographicCamera()
    position(cam,v(),31*rad,(this.plot.key==='tower'?15:28)*rad)
    const bounds=projectedBounds(this.root,cam)
    const size=bounds.getSize(v()),center=bounds.getCenter(v())
    this.span=Math.max(size.x/this.rect.w,size.y/this.rect.h)*this.height*(this.width<=760?1.04:1.085)
    if(recenter){
      // Center the projected silhouette while orbiting about a point inside it.
      this.target.set(center.x/Math.cos(this.yaw),center.y/Math.cos(this.pitch),0)
      this.target.y-=this.target.x*Math.tan(this.pitch)*Math.sin(this.yaw)
    }
    this.updateCamera()
  }
  resize(rect){
    const w=this.width=this.canvas.clientWidth,h=this.height=this.canvas.clientHeight
    this.rect=rect
    const dpr=Math.min(window.devicePixelRatio||1,2)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w,h,false)
    paintSky(this.bg,w,h,this.night,dpr)
    if(this.plot)this.fit(false)
  }
  load(plot){
    if(this.base) {
      this.root.remove(this.base)
      this.scene.remove(this.shade.plane)
      this.shade.dispose()
      this.base.children.forEach(m=>m.geometry.dispose())
      this.grid.material.dispose()
    }
    const {grid,base}=island(plot.w,plot.d)
    this.shade=groundShade(plot.w,plot.d)
    this.scene.add(this.shade.plane)
    this.base=base
    this.grid=grid
    grid.visible=this.gridOn
    this.root.add(base)
    this.sync(plot)
    this.fit()
  }
  sync(plot) {
    this.plot=plot
    const items=new Set(plot.items)
    for(const [item,mesh] of this.meshes) {
      if(items.has(item))continue
      this.root.remove(mesh)
      this.meshes.delete(item)
    }
    for(const item of items){
      if(this.meshes.has(item))continue
      const mesh=instance(item)
      mesh.children.forEach(obj=>obj.userData.item=item)
      this.meshes.set(item,mesh)
      this.root.add(mesh)
    }
    this.root.updateMatrixWorld(true)
    this.shade.paint(plot.items)
    lighting(this.lights,plot)
    this.draw(true)
  }
  setNight(night){
    this.night=night
    landmarkLighting(night)
    houseLighting(night)
    const {sun,sky,rim}=this.lights
    sky.color.set(night?0x94baff:0xecf4ff)
    sky.groundColor.set(night?0x7873c2:0xf4dbcb)
    sky.intensity=night?1.02:1.8
    sun.color.set(night?0xaedbff:0xfff5e5)
    sun.intensity=night?1.24:2.2
    rim.intensity=night?1.02:.7
    paintSky(this.bg,this.width,this.height,night,this.renderer.getPixelRatio())
    this.draw()
  }
  orbit(dx,dy) {
    this.yaw-=dx*.008
    this.pitch=clamp(this.pitch+dy*.007,rad*3,rad*89.95)
    this.updateCamera()
  }
  pan(dx,dy) {
    const dir=v(-dx,dy,0).applyQuaternion(this.camera.quaternion)
    this.target.addScaledVector(dir,this.span/this.height/this.zoom)
    this.updateCamera()
  }
  scale(factor,point) {
    const last=this.zoom
    this.zoom=clamp(last*factor,.25,40)
    if(point) {
      const {x,y,w,h}=this.rect
      const delta=1-this.zoom/last
      this.pan((point.x-x-w/2)*delta,(point.y-y-h/2)*delta)
    } else this.updateCamera()
  }
  active(item,moving) {
    this.selected.show(moving?null:item,0x00d6cb)
    this.hideHover()
    let changed=false
    for(const [i,o] of this.meshes){
      if(o.visible===(i===moving))changed=true
      o.visible=i!==moving
    }
    if(changed)this.shade.paint(this.plot.items,moving)
    this.draw(changed)
  }
  hideHover(){
    this.hover.visible=false
    if(this.ghost)this.ghost.visible=false
    this.draw()
  }
  showGhost(item){
    if(!this.ghost||this.ghost.name!==item.id){
      if(this.ghost){
        this.scene.remove(this.ghost)
        for(const m of this.ghost.children)m.material.dispose()
      }
      this.ghost=model(item.id)
      this.ghost.name=item.id
      for(const m of this.ghost.children) {
        m.material=new T.MeshBasicMaterial({color:0x15c8bd,opacity:.37,transparent:true,depthWrite:false})
        m.castShadow=false
      }
      this.scene.add(this.ghost)
    }
    this.ghost.visible=true
    transform(this.ghost,item)
    this.hover.show(item,0x009d93)
    this.draw()
  }
  // Surface picking uses the hit point for larger walls, so e.g. windows can
  // be attached anywhere along a facade. A snapped 1 m block stays on-grid.
  pick({x,y,altKey},apply){
    const {mode,brush,moving,snap,cinema}=this.events.tool()
    if(cinema)return
    this.picker.setFromCamera(new T.Vector2(x/this.width*2-1,1-y/this.height*2),this.camera)
    const hit=this.picker.intersectObjects([...this.meshes.values()],true)
      .find(h=>h.object.userData.item!==moving)
    const existing=hit?.object.userData.item
    this.hideHover()
    if(mode!=='build'&&!moving) {
      if(apply)this.events.click(existing)
      else if(existing)this.hover.show(existing,mode==='delete'?0xff4c43:0x00d6cb)
      this.canvas.style.cursor=existing?'pointer':'grab'
      return
    }
    const p=hit?.point.clone()??this.picker.ray.intersectPlane(new T.Plane(v(0,1,0),0),v())
    if(!p||(!hit&&(Math.abs(p.x)>this.plot.w/2||Math.abs(p.z)>this.plot.d/2))){
      this.canvas.style.cursor='grab'
      return
    }
    const normal=hit?hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld)):v(0,1,0)
    const item=place(brush,existing,p,normal,snap&&!altKey)
    this.canvas.style.cursor='crosshair'
    if(apply)this.events.click(item)
    else this.showGhost(item)
  }
  bind() {
    const c=this.canvas
    const point=e=>({x:e.clientX,y:e.clientY-c.getBoundingClientRect().top,altKey:e.altKey})
    let gesture,hoverFrame
    const pointers=new Map()
    const gap=()=>{
      const [a,b]=pointers.values()
      return Math.hypot(a.x-b.x,a.y-b.y)
    }
    c.addEventListener('contextmenu',e=>e.preventDefault())
    c.addEventListener('pointerdown',e=>{
      cancelAnimationFrame(hoverFrame)
      c.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,point(e))
      gesture={start:point(e),pan:e.button!==0||e.shiftKey,moved:pointers.size>1}
      this.hideHover()
    })
    c.addEventListener('pointermove',e=>{
      const p=point(e)
      if(!pointers.has(e.pointerId)) {
        if(!gesture&&e.pointerType!=='touch'){
          cancelAnimationFrame(hoverFrame)
          hoverFrame=requestAnimationFrame(()=>this.pick(p,false))
        }
        return
      }
      const prev=pointers.get(e.pointerId)
      if(pointers.size>1){
        const dist=gap()
        pointers.set(e.pointerId,p)
        if(dist>1)this.scale(gap()/dist)
        this.pan((p.x-prev.x)/2,(p.y-prev.y)/2)
        return
      }
      if(!gesture.moved&&Math.hypot(p.x-gesture.start.x,p.y-gesture.start.y)<5)return
      c.style.cursor='grabbing'
      gesture.moved=true
      pointers.set(e.pointerId,p)
      if(gesture.pan)this.pan(p.x-prev.x,p.y-prev.y)
      else this.orbit(p.x-prev.x,p.y-prev.y)
    })
    const release=e=>{
      pointers.delete(e.pointerId)
      if(pointers.size||!gesture)return
      if(e.type==='pointerup'&&!gesture.moved&&!gesture.pan)this.pick(point(e),true)
      gesture=null
      c.style.cursor='grab'
    }
    c.addEventListener('pointerup',release)
    c.addEventListener('pointercancel',release)
    c.addEventListener('pointerleave',()=>{cancelAnimationFrame(hoverFrame);this.hideHover()})
    c.addEventListener('wheel',e=>{
      e.preventDefault()
      this.hideHover()
      this.scale(Math.exp(-clamp(e.deltaY,-200,200)*.0018),point(e))
    },{passive:false})
  }
  photo(){
    this.hideHover()
    const save=this.selected.visible
    this.selected.visible=false
    const grid=this.grid.visible
    this.grid.visible=false
    const cam=this.camera.clone()
    const width=1920,height=1440
    const result=document.createElement('canvas')
    paintSky(result,width,height,this.night)
    frameCamera(cam,this.root,width/height,1.13)
    const dpr=this.renderer.getPixelRatio()
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(width,height,false)
    this.renderer.render(this.scene,cam)
    result.getContext('2d').drawImage(this.canvas,0,0)
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(this.width,this.height,false)
    this.grid.visible=grid
    this.selected.visible=save
    this.draw()
    return result.toDataURL()
  }
}
