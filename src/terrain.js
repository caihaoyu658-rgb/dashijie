import * as T from 'three'
import {batch,dimensions} from './catalog.js'

// A shallow slice of earth with a turf cap, small stones and uneven grass edges.
export function island(w,d) {
  const layer = new T.Group()
  const geo=new T.BoxGeometry()
  const materials=new Map()
  let seed=827
  const rand=()=>((seed=Math.imul(1103515245,seed)+12345>>>0)/4294967296)
  const pick=arr=>arr[Math.floor(rand()*arr.length)]
  function box(color,x,y,z,a,b,c) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color}))
    const mesh=new T.Mesh(geo,materials.get(color))
    mesh.scale.set(a,b,c)
    mesh.position.set(x,y,z)
    layer.add(mesh)
  }
  const grass=[0x9bcf66,0x9ed268,0x9fd36b,0xa3d76c,0xa2d56a]
  const dirt=[0xb57d50,0xb77f52,0xbb8554,0xb98253,0xb67e50,0xb37a4d]
  box(0x925e40,0,-.97,0,w-.12,.18,d-.12)
  box(0xb87e4d,0,-.54,0,w-.05,.75,d-.05)
  const unit=Math.ceil(Math.max(w,d)/38)
  for(let i=0;i<w;i+=unit)for(let j=0;j<d;j+=unit){
    const a=Math.min(unit,w-i),b=Math.min(unit,d-j)
    box(pick(grass),i+(a-w)/2,-.105,j+(b-d)/2,a,.21,b)
  }
  for(const sign of [-1,1])for(const isX of [false,true]){
    const n=isX?d:w
    function edge(color,t,y,offset,l,h,depth){
      const v=sign*((isX?w:d)/2+offset)
      if(isX)box(color,v,y,t,depth,h,l)
      else box(color,t,y,v,l,h,depth)
    }
    for(let i=0;i<n;i++){
      const t=i-(n-1)/2
      edge(pick(dirt),t,-.56,-.046,1,.72,.087)
      edge(0x956441,t,-.305,-.022,1,.2,.043)
      const gap=.18+rand()*.085
      edge(0x7cb24e,t,-.196,-.011,1,gap,.055)
      for(let j=0;j<4;j++){
        const x=t+(j-1.5)*.25
        if(rand()<.38) edge(pick([0x77a947,0x86b950]),x,-.27,0,.25,.10+rand()*.18,.04)
        if(rand()<.58) edge(pick([0x9c6746,0xc99161,0xa66c44,0xd19b6a]),x,-.49-rand()*.35,0,.10+rand()*.13,.066+rand()*.074,.014)
      }
    }
  }
  const result=batch(layer)
  const vertices=[]
  for(let x=-w/2;x<=w/2;x++)vertices.push(x,.009,-d/2,x,.009,d/2)
  for(let z=-d/2;z<=d/2;z++)vertices.push(-w/2,.009,z,w/2,.009,z)
  const grid=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3)),
    new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false}))
  result.add(grid)
  return {base:result,grid}
}

// Soft contact shadows connect the bases of the miniature buildings and plants
// to the grass. Repaint the shared texture on edits, never while orbiting.
export function groundShade(w,d) {
  const ink=document.createElement('canvas'),surface=document.createElement('canvas')
  const scale=Math.min(32,768/Math.max(w,d))
  ink.width=surface.width=Math.round(w*scale)
  ink.height=surface.height=Math.round(d*scale)
  const texture=new T.CanvasTexture(surface)
  const plane=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,color:0x152e22,opacity:.37
  }))
  plane.rotation.x=-Math.PI/2
  plane.position.y=.007
  const shapes=ink.getContext('2d'),ctx=surface.getContext('2d')
  function paint(items,except) {
    shapes.clearRect(0,0,ink.width,ink.height)
    shapes.fillStyle='#fff'
    for(const item of items){
      if(item===except||item.y>.08)continue
      const [a,b,c]=dimensions(item)
      if(b<.07)continue
      const isPlant=item.id.startsWith('g-')&&!['g-wall','g-post','g-path','g-hedge'].includes(item.id)
      shapes.save()
      shapes.translate((item.x+w/2)*scale,(item.z+d/2)*scale)
      shapes.rotate(-item.ry||0)
      if(isPlant){
        const factor=b>3?.28:.41
        shapes.beginPath()
        shapes.ellipse(0,0,a*scale*factor,c*scale*factor,0,0,Math.PI*2)
        shapes.fill()
      }else{
        shapes.fillRect(-a*scale/2,-c*scale/2,a*scale,c*scale)
      }
      shapes.restore()
    }
    ctx.clearRect(0,0,surface.width,surface.height)
    ctx.filter='blur('+Math.round(scale*.22)+'px)'
    ctx.drawImage(ink,0,0)
    texture.needsUpdate=true
  }
  function dispose(){
    plane.material.dispose()
    plane.geometry.dispose()
    texture.dispose()
  }
  return {plane,paint,dispose}
}
