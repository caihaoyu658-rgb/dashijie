// All coordinates, including camera collisions, use metres and Y up.
// The same floor descriptions drive room generation and accessibility.
import {local,absolute,advanceInside,levelY} from './apartments.js'
import {towers,towerLevel,obstacle,galleryEntry,galleryFloor} from './landmarkRooms.js'
import {surfaceAt} from './surface.js'
import {coast,islandWidth,islandAxis} from './landscape.js'

const {abs,hypot,max,min}=Math
export const eyeHeight=1.65
export const homeNames={home:'临街住宅',book:'旧书店',flower:'花店',bakery:'甜品店',cafe:'河岸咖啡馆'}
export function street(x,z){
  return {x,z,y:galleryFloor(x,z)??surfaceAt(x,z)?.y??2.5,f:0,flight:null,tower:-1,house:null}
}
export function insideHouse(h,f,x,z){
  const p=absolute(h,x,z)
  return {...street(p.x,p.z),house:h,f,y:2.5+levelY(f)}
}
export function insideTower(i,f=0){
  const level=towerLevel(i,f)
  return {...street(level.x,level.z+3.48),tower:i,f:level.floor,y:level.y}
}
function inTower(i,f,x,z){
  const level=towerLevel(i,f)
  const px=x-level.x,pz=z-level.z
  if(Math.abs(px)<1.87&&pz<1.89&&pz>-2.09)return false
  if(obstacle(i,f,px,pz))return false
  const entrance=!f&&Math.abs(px)<1.27&&pz>0
  return entrance||hypot(px/(level.rx-.43),pz/(level.rz-.43))<1
}

export function moveTo(world,p,x,z){
  if(p.house){
    const h=p.house
    const now=local(h,x,z),prev=local(h,p.x,p.z)
    if(!p.f&&now.z>h.d/2+.34&&abs(now.x)<.68)return street(x,z)
    const r=advanceInside(h,p,now.x,now.z,prev)
    if(!r)return
    return {...p,...r,x,z}
  }
  if(p.tower!==-1){
    const i=p.tower
    const t=towerLevel(i,p.f)
    if(!p.f&&abs(x-t.x)<1.27&&z>t.z+t.rz+.36)return street(x,z)
    if(inTower(i,p.f,x,z))return {...p,x,z}
    return
  }
  const q=local(galleryEntry,x,z)
  const front=-.018*q.x*q.x
  if(p.gallery){
    if(q.z>front+.35&&abs(q.x)<1.64)return street(x,z)
    if(abs(q.x)>4.58||q.z<-5.57||q.z>front-.27&&abs(q.x)>1.64)return
    return {...p,x,z}
  }
  const ground=surfaceAt(x,z)
  if(!ground||ground.kind==='water')return
  if(ground.kind==='footbridge'&&abs(z)>2.04)return
  if((ground.kind==='road'||ground.kind==='sidewalk')&&abs(z-96)>6.93)return
  if(ground.kind==='sidewalk'&&abs(abs(z-96)-6.51)<.47&&abs(x-19.8*Math.round(x/19.8))<.52)return
  if(ground.kind==='bank'){
    const s=Math.sign(x)
    if(abs(x-coast(z,s))<.46&&abs(z)>2.04&&abs(z-96)>6.93)return
  }
  if(ground.kind==='island'){
    if(abs(x-islandAxis(z))>islandWidth(z)-.52&&abs(z)>2.04)return
    if(abs(q.x)<1.64&&q.z<front+.34&&q.z>front-.72){
      return {...p,x,z,y:4,gallery:true}
    }
    if(Math.hypot(x/32.9,z/20.3)<1&&!(q.z>=front+.05&&abs(q.x)<5.2))return
    if(abs(q.x)<5.05&&q.z<front+.25&&q.z> -6.45)return
  }
  for(let i=0;i<towers.length;i++){
    const t=towers[i]
    if(hypot(t.x-x,t.z-z)>t.r+1)continue
    if(abs(x-t.x)<1.27&&z-t.z>0&&z-t.z<=.95*t.r+.35)return {...p,x,z,tower:i,y:2.5}
    if((abs(x-t.x)>=1.27||z<t.z)&&hypot(t.x-x,t.z-z)<.97*t.r+.26)return
  }
  for(const h of world.plots){
    if(abs(h.x-x)>10||abs(h.z-z)>10)continue
    const v=local(h,x,z)
    if(h.style!=='cafe'&&abs(abs(v.x)-.97)<.245&&v.z>h.d/2&&v.z<h.d/2+1.08)return
    if(abs(v.x)>h.w/2+.36||abs(v.z)>h.d/2+.36)continue
    if(abs(v.x)<.67&&v.z>h.d/2-.42)return insideHouse(h,0,v.x,v.z)
    return
  }
  for(const t of world.props){
    if(abs(t.x-x)<t.r+.2&&hypot(t.x-x,t.z-z)<t.r+.18)return
  }
  const y=galleryFloor(x,z)??ground.y
  if(abs(p.y-y)>.41)return
  return {...p,x,z,y}
}

// A short step prevents crossing thin walls when the frame rate dips.
export function move(world,position,dx,dz){
  const n=max(1,Math.ceil(hypot(dx,dz)/.055))
  let p=position
  for(let i=0;i<n;i++){
    p=moveTo(world,p,p.x+dx/n,p.z+dz/n)||
      (dx&&moveTo(world,p,p.x+dx/n,p.z))||
      (dz&&moveTo(world,p,p.x,p.z+dz/n))||p
  }
  return p
}
