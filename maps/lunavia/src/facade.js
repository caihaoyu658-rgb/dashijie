import {address} from './houseLights.js'
import * as T from 'three'
import {facadeMaterial,glassMaterial,finish as F} from './facade-material.js'

const stone=0xe1bd93, deepStone=0x947363, lime=0xf3d8b4, brass=0xd38b41
const dark=0x27202a, bronze=0x81432b, iron=0x242736, warm=0xffcb83
const palettes=[
  [0xab8874,0x183743,0xe5b789], [0x697b72,0x1d403e,0xdbc09b],
  [0xb1634a,0x72342c,0xf4c390], [0xa77768,0x523737,0xe4b492],
  [0x8d6962,0x294057,0xd1b591], [0x955444,0x482c29,0xe4ba91]
]
const shades=new Map()
function tone(c){
  if(!shades.has(c))shades.set(c,new T.Color(c))
  return shades.get(c)
}
function shade(c,k) {
  const t=tone(c)
  return t.clone().multiplyScalar(k).getHex()
}
const data=()=>({pos:[],rgb:[],uv:[],idx:[],kind:[]})
function mesh(batch,mat,name){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(batch.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(batch.rgb,3))
  g.setAttribute('finish',new T.Float32BufferAttribute(batch.kind,1))
  g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
  g.setIndex(batch.idx)
  g.computeBoundingSphere()
  const obj=new T.Mesh(g,mat)
  obj.name=name
  return obj
}

// Slabs are built separately by the room module. The façade is open
// wherever a window or door sits. Recesses extend 16 cm into the rooms.
export function facadeWorkshop(scene,glow) {
  const surface=facadeMaterial(),glass=glassMaterial()
  const blocks=new Map(),homes=[]
  let detailed=false
  let ox,oz,s,c,batch,unit,style,tint,paint,trim,bond
  let y0=0,shiftX=0,house=null,storey=0
  function begin(plot,p){
    house=plot;storey=0
    ox=plot.x;oz=plot.z;style=plot.style
    if(!detailed) {
      homes.push({plot,p,mesh:null})
      const key=Math.floor(ox/52)+':'+Math.floor(oz/52)
      if(!blocks.has(key))blocks.set(key,{core:data(),detail:null,glass:data()})
      unit=blocks.get(key)
    }
    batch=unit.core
    const waterfront=ox===116&&oz===75
    const index=waterfront?5:p
    ;[tint,paint,trim]=palettes[index]
    const type=[F.ashlar,F.block,F.brick,F.stucco,F.block,F.brick]
    bond=type[index]
  }
  function turn(angle){s=Math.sin(angle);c=Math.cos(angle)}
  function shine(x,y,z,size,strength=.55){
    if(detailed)return
    glow(ox+c*x+s*z,y+2.5,oz+c*z-s*x,0xff9e4c,size,strength)
  }
  function draw(a,b,d,e,color,k=1,kind=F.flat,p,q,r,t){
    if(!batch)return
    const {pos,idx,rgb,uv}=batch,offset=pos.length/3
    const col=tone(color)
    for(const v of [a,b,d,e]){
      pos.push(ox+c*v[0]+s*v[2],v[1]+2.5,oz+c*v[2]-s*v[0])
      rgb.push(col.r*k,col.g*k,col.b*k)
    }
    const code=kind+16*address(house,storey)
    batch.kind.push(code,code,code,code)
    uv.push(p??0,q??0,r??1,q??0,r??1,t??1,p??0,t??1)
    idx.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }
  function panel(l,b,r,t,z,color,k=1,kind=F.flat){
    if(!batch||t<=b+.00001||r<=l+.00001)return
    if(kind>=1&&kind<=4) {
      draw([l,b,z],[r,b,z],[r,t,z],[l,t,z],color,k,kind,l-shiftX,b-y0,r-shiftX,t-y0)
    }else draw([l,b,z],[r,b,z],[r,t,z],[l,t,z],color,k,kind)
  }
  function pane(l,b,r,t,z){
    const before=batch
    batch=unit.glass
    panel(l,b,r,t,z,0xffffff)
    batch=before
  }
  // Rectangular extrusion with optional 4-sided bevels on the visible face.
  function box(x,y,z,w,h,d,color,kind=F.flat,bevel=0,closed=true){
    if(!batch)return
    const X=x+w*.5,Y=y+h*.5,Z=z+d*.5
    x-=w*.5;y-=h*.5;z-=d*.5
    const front=Z-bevel
    const a=[x,y,front],b=[X,y,front],q=[X,Y,front],r=[x,Y,front]
    const e=[x,y,z],f=[X,y,z],g=[X,Y,z],i=[x,Y,z]
    if(bevel>0){
      const A=[x+bevel,y+bevel,Z],B=[X-bevel,y+bevel,Z],C=[X-bevel,Y-bevel,Z],D=[x+bevel,Y-bevel,Z]
      draw(A,B,C,D,color,1,kind)
      draw(a,b,B,A,color,.57,kind)
      draw(b,q,C,B,color,.79,kind)
      draw(r,D,C,q,color,1.44,kind)
      draw(a,A,D,r,color,1.23,kind)
    }else draw(a,b,q,r,color,.95,kind)
    draw(b,f,g,q,color,.49,kind)
    draw(e,a,r,i,color,.76,kind)
    draw(r,q,g,i,color,1.14,kind)
    draw(e,f,b,a,color,.37,kind)
    if(closed)draw(f,e,i,g,color,.58,kind)
  }
  function sill(x,y,z,w,bright=1){
    box(x,y-.091,z+.091,w+.424,.163,.45,shade(trim,bright),F.lime,.021,false)
    box(x,y-.201,z+.058,w+.297,.052,.234,deepStone,F.lime,.012,false)
    for(const u of [-1,1]) {
      const cx=x+u*w*.422
      box(cx,y-.279,z+.077,.154,.157,.149,shade(trim,.81),F.lime,.018,false)
      box(cx,y-.258,z+.12,.193,.079,.173,stone,F.lime,.013,false)
    }
  }
  // Four sloped sides produce a real shadow line behind the stone casing.
  function opening(l,b,r,t,z,door=false){
    const back=z-.16
    const color=shade(trim,.66)
    for(const x of [l,r]){
      draw([x,b,z],[x,b,back],[x,t,back],[x,t,z],color,x===r?.68:.81,F.lime)
    }
    draw([l,t,back],[r,t,back],[r,t,z],[l,t,z],deepStone,.48,F.lime)
    if(!door)draw([l,b,z],[r,b,z],[r,b,back],[l,b,back],color,1.31,F.lime)
  }
  function glazing(l,b,r,t,z,ground,front,wide=false){
    const x=(l+r)*.5,y=(b+t)*.5,h=t-b,w=r-l,rz=z-.107
    const timber=front?paint:0x432c29
    // Through-glass and permanent main sash silhouette.
    pane(l,b,r,t,rz-.008)
    const split=t-(ground?.594:.52)
    panel(x-.034,b,x+.034,t,rz,timber,.85,F.timber)
    panel(l,split-.035,r,split+.035,rz,timber,1,F.timber)
    if(!detailed)return
    const main=batch
    batch=unit.detail
    for(const u of [-1,1]) {
      const X=x+u*(w*.5-.043)
      box(X,y,rz,.089,h,.101,timber,F.timber,.012)
      box(X-.042*u,y,rz+.052,.019,h,.016,brass,F.brass,.003)
      const Y=y+u*(h*.5-.047)
      box(x,Y,rz,w,.09,.105,timber,F.timber,.012)
    }
    box(x,y,rz+.014,.071,h,.094,timber,F.timber,.011)
    box(x,split,rz+.031,w,.079,.097,timber,F.timber,.012)
    if(ground&&!wide) {
      box(x,b+.43,rz+.03,w,.032,.035,timber,F.timber)
      for(const u of [-1,1]) {
        box(x+u*w*.24,(split+t)*.5,rz+.02,.021,t-split,.049,brass,F.brass)
      }
      box(x-.056,y,rz+.07,.024,.154,.044,brass,F.brass,.004)
    }
    if(!wide){
      const lintel=shade(trim,front?1:.74)
      for(const u of [-1,1]) {
        const X=x+u*(w*.5+.078)
        box(X,y,z+.031,.159,h,.094,lintel,F.lime,.017,false)
        box(X-.063*u,y,z+.076,.038,h,.049,stone,F.lime,.006,false)
      }
      sill(x,b,z,w,front?.99:.74)
      box(x,t+.08,z+.075,w+.47,.173,.229,lintel,F.lime,.024,false)
      box(x,t+.201,z+.095,w+.596,.078,.256,trim,F.lime,.012,false)
      box(x,t+.11,z+.197,.235,.264,.094,trim,F.lime,.022,false)
        if(front&&ground) {
        // Lower-level French window guard with forged diamond collars.
        const ir=inkColor(),f=z+.241
        box(x,b+.479,f,w+.112,.049,.062,ir,F.brass)
        box(x,b+.046,f,w+.06,.038,.038,ir,F.flat)
        for(let j=0;j<=10;j++){
          const px=l+j*w/10
          box(px,b+.269,f,.019,.454,.022,ir)
          if(j%2===0)box(px,b+.239,f,.044,.076,.047,brass,F.brass,.007)
        }
      }
    }
    batch=main
  }
  function inkColor(){return 0x262833}
  function door(x,z,store){
    const darkWood=shade(paint,.61),frame=shade(paint,1.32),h=2.56
    // Doorway has a fanlight at the head, distinct from the 1.80 m clear opening.
    pane(x-.9,h,x+.9,3.139,z-.091)
    box(x,h+.053,z-.057,1.80,.105,.19,frame,F.timber)
    for(let i=-2;i<=2;i++)box(x+i*.30,2.898,z-.066,.024,.467,.042,brass,F.brass)
    for(const dir of [-1,1]){
      box(x+dir*.94,1.566,z-.01,.112,3.132,.29,paint,F.timber)
      box(x+dir*1.108,1.56,z+.061,.235,3.15,.161,trim,F.lime,.026)
    }
    box(x,3.24,z+.081,2.59,.213,.264,trim,F.lime,.018,false)
    box(x,3.417,z+.113,2.744,.119,.341,lime,F.lime,.018,false)
    const main=batch
    batch=unit.detail
    for(const dir of [-1,1]){
      const X=x+dir*1.108
      box(X,.243,z+.104,.296,.493,.242,deepStone,F.lime,.026,false)
      box(X,.521,z+.111,.348,.084,.263,trim,F.lime,.016,false)
      box(X,3.007,z+.089,.334,.147,.287,trim,F.lime,.016,false)
      box(X,2.903,z+.089,.257,.062,.236,deepStone,F.lime,.009,false)
      for(let n=-1;n<=1;n++)box(X+.054*n,1.728,z+.149,.022,2.246,.026,deepStone,F.lime,.008,false)
    }
    box(x,3.209,z+.222,.256,.325,.106,stone,F.lime,.023,false)
    box(x,3.238,z+.296,.136,.166,.066,brass,F.brass,.018,false)
    // Solid open leaves on each hinge. Visitors can walk straight between them.
    for(const dir of [-1,1]){
      const X=x+dir*.972,Z=z+.439
      const width=.913
      box(X,.358,Z,.098,.68,width,paint,F.timber,.014)
      box(X,2.462,Z,.102,.155,width,paint,F.timber,.013)
      for(const side of [-1,1]){
        box(X,1.299,Z+side*.403,.095,2.423,.11,frame,F.timber,.014)
        box(X+side*.054,.366,Z,.027,.512,.724,darkWood,F.timber)
        box(X+side*.071,.366,Z,.013,.448,.658,brass,F.brass)
        box(X+side*.082,.366,Z,.021,.421,.639,paint,F.timber)
      }
      box(X,2.02,Z,.074,.061,.779,paint,F.timber)
      box(X,1.553,Z,.064,1.692,.052,paint,F.timber)
      const previous=batch
      batch=unit.detail
      // Slim side rails surround the open leaves; no pane blocks the passage.
      batch=previous
      for(const sign of [-1,1]){
        box(X+sign*.063,1.156,Z+.395,.041,.262,.069,bronze,F.brass)
        for(const dh of [-1,1])box(X+sign*.085,1.156+dh*.092,Z+.395,.105,.028,.025,goldTone(),F.brass)
        box(X+sign*.141,1.156,Z+.395,.029,.234,.032,brass,F.brass)
      }
    }
    if(!store){
      for(const dir of [-1,1]){
        const px=x+dir*1.453
        box(px,2.263,z+.043,.154,.289,.134,bronze,F.brass)
        box(px,2.386,z+.159,.059,.051,.259,iron)
        box(px,2.249,z+.288,.179,.307,.17,0xffdf99)
        box(px,2.446,z+.288,.252,.101,.236,brass,F.brass,.029)
        box(px,2.061,z+.288,.214,.061,.214,bronze,F.brass,.021)
        for(const dx of [-1,1])box(px+.088*dx,2.25,z+.366,.016,.317,.017,bronze,F.brass)
      }
    }
    batch=main
    if(!store)for(const dir of [-1,1])shine(x+dir*1.453,2.248,z+.402,2.69,.91)
  }
  function goldTone(){return 0xe8af67}
  function wall(w,z,h,side,az,shadeK) {
    turn(az)
    const front=side===0,store=front&&style!=='home',cafe=front&&style==='cafe'
    const end=w*.5,unitW=w/3,levels=1+Math.round((h-4.3)/3.45)
    const main=batch
    for(let level=0;level<levels;level++){
      storey=level
      const ground=level===0
      if(cafe&&ground)continue
      const floor=ground?0:4.3+(level-1)*3.45
      const top=floor+(ground?4.3:3.45)
      const storefront=ground&&store
      for(let slot=-1;slot<=1;slot++){
        const entry=front&&ground&&slot===0
        const wide=storefront&&slot!==0
        const L=storefront?(slot===-1?-end:slot===0?-1.277:1.277):(slot-.5)*unitW
        const R=storefront?(slot===1?end:slot===0?1.277:-1.277):(slot+.5)*unitW
        const width=wide?(end-1.327-.693):entry?1.8:Math.min(1.672,.436*unitW)
        const x=wide?slot*(1.327+.5*width):slot*unitW
        const b=entry?0:floor+(wide?.519:ground?.84:front&&level===1?.466:.734)
        const t=floor+(entry?3.145:wide?2.789:ground?3.056:2.817)
        const l=x-width*.5,r=x+width*.5
        shiftX=x;y0=(b+t)*.5
        const brick=tint
        function part(a,i,d,j){
          panel(a,i,d,j,z,brick,shadeK,bond)
          panel(a,i,d,j,z-.16,0xcd9862,.83,F.plaster)
        }
        part(L,floor,l,top)
        part(r,floor,R,top)
        part(l,floor,r,b)
        part(l,t,r,top)
        opening(l,b,r,t,z,entry)
        if(entry)door(x,z,storefront)
        else {
          glazing(l,b,r,t,z,ground,front,wide)
          if(wide){
            box(x,b-.072,z+.081,width+.12,.118,.223,paint,F.timber,.012)
            box(x,b-.002,z+.116,width+.15,.042,.274,brass,F.brass)
            box(x,t+.196,z+.047,width+.09,.399,.192,paint,F.timber,.026)
            for(const dir of [-1,1]){
              box(x+dir*(width*.5+.012),1.569,z+.062,.116,2.981,.199,paint,F.timber,.016)
              box(x+dir*width*.25,(t+b)*.5,z-.05,.078,t-b,.093,paint,F.timber,.013)
            }
            batch=unit.detail
            for(let j=0;j<4;j++) {
              const q=l+width*(j+.5)/4
              box(q,.268,z+.028,width/4-.025,.49,.172,paint,F.timber,.02,false)
              box(q,.268,z+.122,width/4-.147,.274,.03,brass,F.brass,.009,false)
              box(q,.268,z+.144,width/4-.186,.238,.024,paint,F.timber,.008,false)
            }
            batch=main
          }
        }
      }
      const corn=front?trim:shade(trim,.716)
      box(0,top-.138,z+.046,w+.173,.116,.171,corn,F.lime)
      box(0,top-.036,z+.097,w+.318,.083,.139,deepStone,F.lime)
      batch=unit.detail
      box(0,top-.265,z+.043,w+.099,.094,.117,deepStone,F.lime,.013,false)
      box(0,top-.183,z+.077,w+.191,.039,.153,stone,F.lime,.009,false)
      // Staggered corner quoins cast narrow horizontal shadow lines.
      const courses=ground?12:10
      for(const dir of [-1,1]) {
        const sh=(top-floor-.273)/courses
        for(let j=0;j<courses;j++){
          const width=(j+side)%2?.494:.343
          box(dir*(end-width*.5+.014),floor+sh*(j+.5),z+.031,width,sh-.011,.072,
            shade(trim,.66+.046*((j+side)%3)),F.lime,.011,false)
        }
      }
      batch=main
    }
    // Drainpipe and brass retaining clips on one return.
    for(const dir of [-1,1]) {
      const len=end-(front?.916:0)
      if(cafe)continue
      box((front?.916:0)*dir+dir*len*.5,.144,z+.034,len,.24,.086,deepStone,F.lime)
      box((front?.916:0)*dir+dir*len*.5,.293,z+.066,len,.071,.121,trim,F.lime)
    }
    if(front&&!store){
      batch=unit.detail
      box(end-.586,h*.5,z+.135,.099,h-.108,.104,bronze,F.brass,.021)
      for(let i=.605;i<h-.294;i+=1.347)box(end-.586,i,z+.115,.186,.051,.197,brass,F.brass,.012)
      batch=main
    }
  }
  function atticWindow(x,y,z,width,height){
    const h=height*.5,w=width*.5
    pane(x-w,y-h,x+w,y+h,z-.072)
    const beam=paint
    box(x,y,z-.051,.059,height,.041,beam,F.timber)
    box(x,y+h*.44,z-.042,width,.064,.055,beam,F.timber)
    for(const dir of [-1,1]){
      box(x+dir*(w+.027),y,z-.028,.059,height+.081,.125,beam,F.timber)
      box(x,y+dir*(h+.024),z-.024,width,.053,.116,beam,F.timber)
    }
  }
  // Stream the 3D mouldings and hardware near the camera, retaining the
  // through-openings, interior walls, main sash and room geometry at any range.
  function localTrim({plot,p}){
    unit={core:null,detail:data(),glass:null}
    begin(plot,p)
    const {w,d,yaw,floors}=plot
    const h=4.3+3.45*Math.max(0,floors-2)
    for(let i=0;i<4;i++){
      const angle=yaw+Math.PI*i*.5
      const light=i===0&&plot.style!=='home'?1:.68-.139*Math.sin(angle)+.093*Math.cos(angle)
      wall(i%2?d:w,(i%2?w:d)*.5,h,i,angle,light)
    }
    const obj=mesh(unit.detail,surface,'Lunavia / Carved trim '+plot.index)
    unit=null
    batch=null
    scene.add(obj)
    return obj
  }
  function commit() {
    for(const [key,b] of blocks){
      const title='Lunavia / Building '+key
      if(b.core.pos.length)scene.add(mesh(b.core,surface,title))
      if(b.glass.pos.length)scene.add(mesh(b.glass,glass,title+' panes'))
      blocks.delete(key)
    }
    unit=null;batch=null
    detailed=true
    return camera=>{
      const {x,y,z}=camera.position
      for(const h of homes){
        const dist=Math.hypot(x-h.plot.x,z-h.plot.z,Math.max(0,y-11))
        if(!h.mesh&&dist<35)h.mesh=localTrim(h)
        if(!h.mesh)continue
        h.mesh.visible=dist<44
        if(dist>59){
          h.mesh.removeFromParent()
          h.mesh.geometry.dispose()
          h.mesh=null
        }
      }
    }
  }
  return {begin,turn,wall,atticWindow,commit}
}
