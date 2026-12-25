import {catalog,dimensions} from './catalog.js'

const clean=n=>Math.round(n*10000)/10000
const axes=['x','y','z']

export function footprint(item){
  const [w,h,d]=dimensions(item)
  const cs=Math.abs(Math.cos(item.ry||0)),sn=Math.abs(Math.sin(item.ry||0))
  return [w*cs+d*sn,h,d*cs+w*sn]
}

export function place(brush,existing,point,normal,align) {
  const cat=catalog.get(brush.id).cat
  // Open latticework is difficult to target. Snapping to the segment's axis
  // also lets builders click anywhere on the last section to continue upwards.
  if(align&&cat==='塔楼'&&existing&&catalog.get(existing.id).cat==='塔楼') {
    const overlap=existing.id==='l-wheel'&&brush.id==='l-antenna'?.41*(existing.sy||1):0
    return {...brush,x:existing.x,y:clean(existing.y+dimensions(existing)[1]-overlap),z:existing.z}
  }
  const next={...brush}
  const side=Math.abs(normal.y)<.55
  const sideX=side&&Math.abs(normal.x)>Math.abs(normal.z)
  const sideZ=side&&!sideX
  if(align&&side&&cat==='门窗'&&brush.ry===undefined) {
    next.ry=sideX?Math.sign(normal.x)*Math.PI/2:normal.z<0?Math.PI:0
  }
  const [w,h,d]=footprint(next)
  const step=cat==='方块'?1:.5
  const round=(a,offset=0)=>align?Math.round((a-offset)/step)*step+offset:a
  let {x,y,z}=point
  if(sideX)x+=Math.sign(normal.x)*w/2
  else x=round(x,w/2)
  if(sideZ)z+=Math.sign(normal.z)*d/2
  else z=round(z,d/2)
  if(side)y=round(y-h/2)
  else if(normal.y<0)y-=h
  return {...next,x:clean(x),y:clean(Math.max(0,y)),z:clean(z)}
}
export function row(item,axis,count,gap){
  const extent=footprint(item)[axes.indexOf(axis)]
  const result=[]
  for(let i=1;i<=count;i++){
    const coordinate=clean(item[axis]+(extent+gap)*i)
    if(Math.abs(coordinate)>256)break
    result.push({...item,[axis]:coordinate})
  }
  return result
}
