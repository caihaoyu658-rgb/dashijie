import {deck,foot} from './bridges.js'
import * as T from 'three'
import {height} from './landscape.js'

const {atan2,PI,sin,cos,max,min,hypot,exp}=Math
const clamp=T.MathUtils.clamp
const up=new T.Vector3(0,1,0)
const tau=PI*2
const delta=a=>a-tau*Math.round(a/tau)

// Positions, points of interest and default lenses in metres (Y up).
export const destinations={
  city:  ['全城', [35,289,379], [-4,26,-7],36],
  hall:  ['星澜艺术馆', [26,43,85], [0,11,0],38,[0,30,-3]],
  quay:  ['滨河街', [58,34,77], [109,7,40],41,[108,17,39]],
  bridge:['星月桥', [80,11,137], [17,7,95],43,[17,13,96]],
  towers:['云帆塔', [-116,106,139], [-136,72,-50],46,[-116,81,-39]],
  park:  ['望月亭', [117,69,-16], [154,35,-61],39,[154,46,-61]],
  light: ['星湾灯塔', [68,35,-100], [30,10,-148],40,[30,23,-148]],
  cafe:  ['河岸咖啡馆',[116.27,4.17,55.5],[108,4.04,55],69],
  walk:  ['石岸步道',[103.85,4.15,61],[100.5,4.95,48],73],
  arch:  ['桥下水景',[73,2.1,118],[33,7.1,96],54],
  vista: ['山顶观景台',[147.6,36.5,-58.2],[0,8,17],59]
}
export const overview=['city','hall','quay','bridge','towers','park','light']
export const parents={cafe:'quay',walk:'quay',arch:'bridge',vista:'park'}
export const stationName=k=>destinations[k][0]

function preset(id,aspect) {
  const [,eye,look,fov]=destinations[id]
  const [a,b,c]=eye,[x,y,z]=look,dx=a-x,dz=c-z,h=hypot(dx,dz)
  if(id==='city'&&aspect<.97){
    const t=clamp((.97-aspect)/.4,0,1)
    return {x:-5,y:4,z:0,radius:clamp(317/aspect,425,578),az:.1+t*.747,elev:.68+t*.117,fov}
  }
  const factor=parents[id]?1:clamp((id==='city'?1.48:1.14)/aspect,1,id==='city'?2.3:2.05)
  return {x,y,z,az:atan2(dx,dz),elev:atan2(b-y,h),radius:hypot(h,b-y)*factor,fov}
}

export function navigation(canvas,cam,plots,onFocus,lowPower=false){
  let id='city',goal=preset(id,cam.aspect),view={...goal},lastTime=0,flight=null
  let dirty=true,resetView=true
  const reduced=lowPower||matchMedia('(prefers-reduced-motion: reduce)').matches
  const dir=new T.Vector3()
  const plane=new T.Plane(up,-2.5),ray=new T.Raycaster()
  const pointers=new Map()
  let start=null,lastTap=null

  function change(k){
    id=k
    onFocus(k)
  }
  function go(k){
    if(!(k in destinations))return
    const to=preset(k,cam.aspect)
    const from={...view}
    to.az=from.az+delta(to.az-from.az)
    const span=hypot(from.x-to.x,from.z-to.z)
    const fade=!!(parents[id]||parents[k])
    flight={from,to,start:performance.now(),duration:reduced?0:fade?650:clamp(740+span*2.1,850,1420),arc:fade?0:Math.min(68,span*.28),fade}
    goal=to
    resetView=true
    change(k)
    dirty=true
  }
  function interrupt(){
    if(flight){
      if(flight.fade)view={...goal}
      goal={...view};flight=null
      canvas.style.opacity=''
    }
    resetView=false
    dirty=true
  }
  function bounded(){
    goal.x=clamp(goal.x,-188,190);goal.z=clamp(goal.z,-164,152)
    goal.radius=clamp(goal.radius,9.5,max(485,preset('city',cam.aspect).radius*1.06))
    goal.elev=clamp(goal.elev,.058,1.536)
    goal.y=clamp(goal.y,2.5,65)
  }
  function orientation(s){
    dir.set(sin(s.az)*cos(s.elev),sin(s.elev),cos(s.az)*cos(s.elev))
    return dir
  }
  function look(dx,dy){
    interrupt()
    const fixed=parents[id]
    goal.az-=dx*(fixed?-.0048:.0052)
    goal.elev+=dy*(fixed?.0045:.0048)
    if(fixed)goal.elev=clamp(goal.elev,-1.23,1.24)
    else bounded()
  }
  function pan(dx,dy){
    if(parents[id])return look(dx,dy)
    interrupt()
    const scale=2*goal.radius*Math.tan(goal.fov*PI/360)/innerHeight
    const a=goal.az
    const depth=dy/max(.29,sin(goal.elev))
    goal.x-=scale*(dx*cos(a)+depth*sin(a))
    goal.z-=scale*(-dx*sin(a)+depth*cos(a))
    goal.y+=(height(goal.x,goal.z)-goal.y)*min(1,hypot(dx,dy)/85)
    bounded()
  }
  function under(x,y){
    const p=new T.Vector3()
    ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam)
    plane.constant=-view.y
    return ray.ray.intersectPlane(plane,p)
  }
  function zoom(ratio,x,y){
    interrupt()
    if(parents[id]){
      goal.fov=clamp(goal.fov*ratio,30,89)
      return
    }
    const old=goal.radius
    goal.radius*=ratio
    bounded()
    if(x!=null&&ratio<1){
      const p=under(x,y)
      if(!p)return
      const t=(1-goal.radius/old)
      goal.x+=(p.x-goal.x)*t
      goal.z+=(p.z-goal.z)*t
      goal.y+=(height(goal.x,goal.z)-goal.y)*t
      bounded()
    }
  }
  function north(){
    interrupt()
    goal.az-=delta(goal.az)
  }
  function tap(x,y){
    if(parents[id])return
    const t=performance.now()
    if(lastTap&&t-lastTap.t<375&&hypot(x-lastTap.x,y-lastTap.y)<25){
      const point=under(x,y)
      if(point){
        interrupt()
        goal.x=point.x;goal.z=point.z;goal.y=height(point.x,point.z)+2.4;goal.radius*=.51
        bounded()
      }
      lastTap=null
      return
    }
    lastTap={t,x,y}
    // Use actual viewing rays to keep landmarks selectable after orbiting.
    const v=new T.Vector3(),bounds=new T.Box3(),hit=new T.Vector3()
    under(x,y)
    let nearest=Infinity,k=null
    for(const [key,px,pz,w,h,d] of [
      ['hall',0,0,66,25,42],['quay',112,41,14,14,72],['bridge',0,96,203,10,14],
      ['towers',-137,-51,66,130,38],['park',154,-61,18,43,18],['light',30,-148,10,21,10]
    ]){
      bounds.setFromCenterAndSize(v.set(px,h/2,pz),new T.Vector3(w,h,d))
      if(ray.ray.intersectBox(bounds,hit)){
        const r=hit.distanceTo(cam.position)
        if(r<nearest){nearest=r;k=key}
      }
    }
    if(k==='quay'&&id==='quay'){
      bounds.setFromCenterAndSize(v.set(114,8,57),new T.Vector3(13,14,16))
      if(ray.ray.intersectBox(bounds,hit))go('cafe')
    }
    else if(k&&k!==id)go(k)
  }

  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(exp(clamp(e.deltaY*(e.deltaMode?15:1),-160,160)*.0015),e.clientX,e.clientY)
  },{passive:false})
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    start=pointers.size===1?{x:e.clientX,y:e.clientY,button:e.button}:null
    canvas.style.cursor='grabbing'
  }
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    const x=e.clientX,y=e.clientY,dx=x-prev.x,dy=y-prev.y
    if(pointers.size===1){
      if(hypot(x-(start?.x??x),y-(start?.y??y))>4)start=null
      if(e.buttons===2||e.buttons===4||e.shiftKey)pan(dx,dy)
      else look(dx,dy)
    }else if(pointers.size===2){
      const other=Array.from(pointers.values()).find(p=>p!==prev)
      const d=hypot(other.x-prev.x,other.y-prev.y)
      const d2=hypot(other.x-x,other.y-y)
      pan(dx/2,dy/2)
      if(d>4&&d2>4)zoom(d/d2)
    }
    pointers.set(e.pointerId,{x,y})
  }
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
    if(!pointers.delete(e.pointerId))return
    if(!pointers.size)canvas.style.cursor=''
    if(start?.button===0&&e.type==='pointerup')tap(e.clientX,e.clientY)
    start=null
  }

  function update(now){
    const dt=clamp((now-lastTime)/1000,0,.2)
    lastTime=now
    if(!dirty)return false
    if(flight){
      const {start,from,to,duration,arc,fade}=flight
      const a=duration===0?1:clamp((now-start)/duration,0,1),u=a*a*(3-2*a)
      if(fade){
        canvas.style.opacity=String(Math.abs(2*a-1))
        if(a<=.5)return false
        view={...to}
      }else{
        for(const key in view)view[key]=from[key]+(to[key]-from[key])*u
        view.radius+=sin(u*PI)*arc
      }
      if(a===1){flight=null;canvas.style.opacity='';view={...goal};dirty=false}
    }else{
      dirty=false
      for(const k in view){
        const d=goal[k]-view[k]
        if(reduced||Math.abs(d)<.00005)view[k]=goal[k]
        else {view[k]+=d*(1-exp(-dt*15));dirty=true}
      }
    }
    const {x,y,z,radius,fov}=view
    orientation(view)
    if(parents[id]){
      cam.position.fromArray(destinations[id][1])
      cam.lookAt(cam.position.clone().sub(dir))
    }else{
      cam.position.set(x,y,z).addScaledVector(dir,radius)
      const {x:cx,z:cz}=cam.position
      let floor=height(cx,cz)+1.55
      for(const h of plots){
        const across=!!(Math.abs(Math.sin(h.yaw))>.5)
        const outside=max(Math.abs(cx-h.x)-(across?h.d:h.w)/2,Math.abs(cz-h.z)-(across?h.w:h.d)/2)
        if(outside<3)floor=max(floor,(5.5+3.75*h.floors)*clamp(1-outside/3,0,1))
      }
      // A roof envelope stops the camera going through the landmark shells.
      for(const [px,pz,rx,rz,h] of [[0,0,30,19,31],[-159,-45,12,12,104],[-136,-61,13,13,152],[-115,-42,10,10,88],[154,-61,8.6,8.6,48],[30,-148,4.5,4.5,24]]){
        const norm=hypot((cx-px)/rx,(cz-pz)/rz)
        floor=max(floor,h*clamp((1.46-norm)*2.6,0,1))
      }
      if(Math.abs(cz-96)<8&&Math.abs(cx)<103)floor=max(floor,1.9+deck(cx))
      if(Math.abs(cz)<3&&Math.abs(cx)>=44&&Math.abs(cx)<91)floor=max(floor,1.88+foot(Math.abs(cx)-67.5))
      cam.position.y=max(cam.position.y,floor)
      cam.lookAt(x,y,z)
    }
    cam.fov=fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return true
  }
  function resize(){
    if(resetView){view=preset(id,cam.aspect);goal={...view};flight=null;canvas.style.opacity=''}
    dirty=true
  }
  return {go,zoom,north,pan,look,update,resize,get id(){return id},get state(){return view},get flying(){return !!flight}}
}
