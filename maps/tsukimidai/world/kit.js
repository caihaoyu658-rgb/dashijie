import * as T from 'three'

// Place static features into local geometry batches, with colours stored per vertex.
// A street block can then be culled with a single frustum test.
export function kit(scene) {
  let seed=84931
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const blocks=[],floors=[],batches=new Map(),primitives=new Map()
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const backMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  backMat.shadowSide=T.DoubleSide
  const temp=new T.Object3D(),v=new T.Vector3(),n=new T.Vector3(),c=new T.Color(),normal=new T.Matrix3()
  const cube=new T.BoxGeometry(), globe=new T.SphereGeometry(1,9,6)
  function draw(g,x,y,z,color,rx,ry,rz,sx,sy,sz,both=false,paint=false) {
    if(!g.attributes.normal)g.computeVertexNormals()
    temp.position.set(x,y,z);temp.scale.set(sx,sy,sz)
    if(rx?.isQuaternion) temp.quaternion.copy(rx)
    else temp.rotation.set(rx||0,ry||0,rz||0)
    temp.updateMatrix()
    const tag=Math.floor(x/23)+':'+Math.floor(z/23)+':'+Number(both)
    if(!batches.has(tag)) batches.set(tag,{verts:[],norms:[],rgb:[],idx:[],both})
    const batch=batches.get(tag)
    const off=batch.verts.length/3
    normal.getNormalMatrix(temp.matrix)
    c.set(color)
    const a=g.attributes.position,b=g.attributes.normal
    for(let i=0;i<a.count;i++){
      v.fromBufferAttribute(a,i).applyMatrix4(temp.matrix)
      n.fromBufferAttribute(b,i).applyNormalMatrix(normal)
      batch.verts.push(v.x,v.y,v.z);batch.norms.push(n.x,n.y,n.z)
      const shade=paint?1+Math.min(1,(v.y-y)/Math.max(.01,sy))*.19+(rand()-.5)*.11:1
      batch.rgb.push(c.r*shade,c.g*shade,c.b*shade)
    }
    const index=g.index?.array
    if(index){for(let i=0;i<index.length;i++) batch.idx.push(off+index[i])}
    else for(let i=0;i<a.count;i++)batch.idx.push(off+i)
  }
  function finish(){
    for(const [key,a] of batches) {
      const geo=new T.BufferGeometry()
      for(const [name,data] of [['position',a.verts],['normal',a.norms],['color',a.rgb]]) geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
      geo.setIndex(a.idx);geo.computeBoundingSphere()
      const m=new T.Mesh(geo,a.both?backMat:mat)
      m.name='block '+key;m.receiveShadow=true;m.castShadow=true;scene.add(m)
    }
    batches.clear();primitives.clear()
  }
  function mesh(geo,x,y,z,color,rx=0,ry=0,rz=0){draw(geo,x,y,z,color,rx,ry,rz,1,1,1,true)}
  function box(x,y,z,w,h,d,color,rx=0,ry=0,rz=0){draw(cube,x,y,z,color,rx,ry,rz,w,h,d)}
  function ball(x,y,z,rx,ry,rz,col){draw(globe,x,y,z,col,0,0,0,rx,ry,rz)}
  function cylinder(rt,rb,sides){
    const key=rt+'/'+rb+'/'+sides
    if(!primitives.has(key))primitives.set(key,new T.CylinderGeometry(rt,rb,1,sides))
    return primitives.get(key)
  }
  function cyl(x,y,z,rt,rb,h,col,sides=12,rx=0,ry=0,rz=0){draw(cylinder(rt,rb,sides),x,y,z,col,rx,ry,rz,1,h,1)}
  const up=new T.Vector3(0,1,0), q=new T.Quaternion(),bv=new T.Vector3()
  function beam(a,b,r,col,sides=8){
    bv.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    const h=bv.length()
    if(h<.0001)return
    q.setFromUnitVectors(up,bv.normalize())
    draw(cylinder(1,1,sides),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,col,q,0,0,r,h,r)
  }
  function tri(a,b,c,col){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));mesh(geo,0,0,0,col)
  }
  function block(x,z,w,d,h=3){
    blocks.push({l:x-w*.5,r:x+w*.5,t:z-d*.5,b:z+d*.5,h})
  }
  function floor(l,r,t,b,y){floors.push({l,r,t,b,y})}
  function ground(x,z){
    for(let i=floors.length-1;i>=0;i--){
      const f=floors[i]
      if(x>=f.l&&x<=f.r&&z>=f.t&&z<=f.b)return typeof f.y==='function'?f.y(x,z):f.y
    }
    return 0
  }
  const clump=new T.IcosahedronGeometry(1,1)
  const leaf=new T.IcosahedronGeometry(1,0)
  const greens=[0x559b44,0x418955,0x72b844,0x4a9b36,0x83c54e,0x409b59]
  function puff(x,y,z,sx,sy,sz,col,small=false){
    draw(small?leaf:clump,x,y,z,col,.1,rand()*6,rand()*.2,sx,sy,sz,false,true)
  }
  function bush(x,z,r=1,y=0) {
    const col=greens[Math.floor(rand()*greens.length)]
    puff(x,y+r*.48,z,r,r*.62,r*.82,col)
    for(let i=0;i<4;i++){
      const a=i*1.57
      puff(x+Math.cos(a)*r*.58,y+r*(.55+rand()*.32),z+Math.sin(a)*r*.47,r*.48,r*.45,r*.52,i%2?col:0x84bf48,true)
    }
  }
  function tree(x,z,h=5,base=ground(x,z),pink=false){
    const pick=rand(),dark=pink?0xe37797:pick<.25?0x267966:0x32794b
    const mid=pink?0xfb94ba:pick<.25?0x3c9966:pick<.6?0x579d3b:0x66ab3c
    const light=pink?0xffc4dc:pick<.25?0x68b663:pick<.6?0x87bd46:0x98ca48
    const r=.29*h
    block(x,z,h*.077,h*.077,h*.55)
    cyl(x,base+h*.292,z,.017*h,.052*h,h*.584,0x8d5c3d,9)
    for(let i=0;i<5;i++){
      const a=i*2.4+.6
      beam([x,base+h*.29,z],[x+Math.cos(a)*r*.69,base+h*.58,z+Math.sin(a)*r*.68],h*.02,0x905a3e,6)
      beam([x,base+h*.087,z],[x+Math.cos(a)*h*.1,base+.015,z+Math.sin(a)*h*.1],h*.02,0x7d5133,6)
    }
    puff(x,base+h*.625,z,r,r*.92,r,dark)
    for(let i=0;i<9;i++){
      const a=i*2.4+rand()*.53,t=i/9,dist=r*(.69-t*.38),sz=(.46+rand()*.28)*r
      const cx=x+Math.cos(a)*dist,cz=z+Math.sin(a)*dist,cy=base+h*(.55+rand()*.05+t*.27)
      puff(cx,cy,cz,sz,sz*.94,sz,i<3?mid:i%2?mid:light)
      for(let j=0;j<2;j++)puff(cx+sz*(rand()-.5)*1.24,cy+sz*.68,cz+sz*(rand()-.5)*1.24,sz*.51,sz*.4,sz*.52,i<2?mid:light,true)
    }
  }
  function flowers(x,z,length,axis='x'){
    for(let f=-length*.5;f<length*.5;f+=.28){
      const cx=x+(axis==='x'?f:0)+rand()*.14, cz=z+(axis==='x'?0:f)+rand()*.15,y=.28+rand()*.23
      puff(cx,.24,cz,.28,.25,.26,0x5eaa39,true)
      const palette=[0xff9ab8,0xff646e,0xffd64a,0xffeee3,0x9f95ef]
      puff(cx,y+.055,cz,.118,.1,.12,palette[Math.floor(rand()*palette.length)],true)
      puff(cx+.036,y+.119,cz+.03,.06,.05,.06,0xffda47,true)
    }
  }
  function sign(x,y,z,w,h,text,bg,fg,ry=0){
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=Math.max(64,Math.min(768,Math.round(512*h/w)))
    const ctx=canvas.getContext('2d')
    ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg
    const fontSize=Math.min(canvas.height*.78,455/Math.max(1,[...text].length))
    ctx.font='bold '+fontSize+'px "Noto Sans CJK JP", "Microsoft YaHei",sans-serif'
    ctx.fillText(text,256,canvas.height*.52,480)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,transparent:true,alphaTest:.45,polygonOffset:true,polygonOffsetUnits:-2}))
    panel.position.set(x,y,z);panel.rotation.y=ry;panel.receiveShadow=true;scene.add(panel)
  }
  return {blocks,floors,box,ball,mesh,cyl,beam,tri,block,floor,ground,tree,bush,flowers,sign,finish,rand,puff}
}
