import * as T from 'three'
import {finish as M} from './landmarkFinish.js'

const {cos,sin,PI,min,max,pow}=Math
const point=(x,y,z)=>new T.Vector3(x,y,z)
const shift=(p,y)=>point(p.x,p.y+y,p.z)
const tint=(c,amount)=>new T.Color(c).multiplyScalar(amount)
const tau=PI*2
const bone=0xffd9a3,brass=0xb78a4d,dark=0x281e25,oak=0x7c4532,ivory=0xfff8d9

export const towers=[
  {x:-159,z:-45,h:100,r:12},
  {x:-136,z:-61,h:148,r:13},
  {x:-115,z:-42,h:84,r:10},
]
export const storeyHeight=3.25
export const radiusAt=(tower,y)=>{
  const t=y/tower.h
  return tower.r*(.895+.035*sin(t*PI)-.225*pow(t,4))
}
export function towerLevel(index,f=0) {
  const spec=towers[index]
  const {x,z,h,r}=spec
  const maxFloor=Math.floor((.70*h-4)/storeyHeight)
  const floor=max(0,min(maxFloor,Math.round(f)))
  const base=floor===0?0:4+(floor-1)*storeyHeight
  const rz=floor===0?.95*r:radiusAt(spec,base)
  return {x,z,y:2.5+base,rx:floor===0?rz:rz*.9,rz,floor,maxFloor}
}
export const galleryEntry={x:18.57,z:19.45,y:4,yaw:.534,width:10,depth:6}
export function galleryFloor(x,z){
  if (Math.abs(x)>36.61||Math.abs(z)>28.46)return null
  for(let i=0;i<=8;i++) {
    if((x/(34+i*.325))**2+(z/(25.25+i*.4))**2<=1)return 4-i/6
  }
  return null
}

// Keep furniture and navigation in sync. Rectangles are tower-local metres.
export function roomSolids(index,f=0) {
  const {rx,rz}=towerLevel(index,f)
  const items=[]
  for(const sign of [-1,1]) {
    items.push({x:sign*rx*.65,z:0,w:rx*.49,d:3.82,kind:'seating'})
    items.push({x:sign*rx*.51,z:rz*.58,w:1.02,d:1.02,kind:'palm'})
    items.push({x:sign*rx*.51,z:-rz*.58,w:1.02,d:1.02,kind:'palm'})
  }
  items.push({x:0,z:-rz*.61,w:3.18,d:1.02,kind:'desk'})
  return items
}
export function obstacle(index,f,x,z) {
  return roomSolids(index,f).some(a=>Math.abs(x-a.x)<a.w*.5+.18&&Math.abs(z-a.z)<a.d*.5+.18)
}

function furniture(build) {
  const {quad,tube,coat}=build
  // Bevels, shelves and the furniture share the room's batched material.
  function box(x,y,z,w,h,d,col,kind=M.solid,yaw=0,detail=-1) {
    coat(kind,detail)
    const v=(i,j)=>point(x+.5*(i*w*cos(yaw)+j*d*sin(yaw)),y-h/2,z+.5*(-i*w*sin(yaw)+j*d*cos(yaw)))
    const p=[v(-1,-1),v(1,-1),v(1,1),v(-1,1),v(-1,-1)]
    const q=p.map(a=>shift(a,h))
    for(let i=0;i<4;i++) {
      const fill=tint(col,i%2?.66:.86)
      quad(p[i],p[i+1],q[i+1],q[i],tint(fill,.68),tint(fill,.68),fill,fill)
    }
    quad(...q.slice(0,4),col)
    quad(...p.slice(0,4),tint(col,.41))
    coat(M.solid)
  }
  function column(x,y,z,r,h,col,rt=r,n=12,kind=M.solid) {
    coat(kind)
    const edge=(i,j)=>point(x+j*cos(i*tau/n),y,z+j*sin(i*tau/n))
    const center=point(x,y+h,z)
    for(let i=0;i<n;i++) {
      const a=shift(edge(i,rt),h), b=shift(edge(i+1,rt),h)
      const c=tint(col,.52+.42*max(0,cos(i*tau/n-1)))
      quad(edge(i,r),edge(i+1,r),b,a,tint(c,.75),tint(c,.75),c,c)
      quad(a,b,center,center,col)
    }
    coat(M.solid)
  }
  function ring(x,y,z,r,thick,col,n=40) {
    tube(t=>point(x+cos(t*tau)*r,y,z+sin(t*tau)*r),col,thick,n,5)
  }
  function plant(x,z,base,size=1) {
    // Turned ceramic planter with a raised lip, brass shoe and dark soil.
    const profile=[[0,.225,0x806549],[.048,.231,0xd59149],[.076,.249,0xeee6cd],[.12,.29,0xe8dec6],[.45,.343,0xe8dfce],[.52,.351,0xd1b28b],[.54,.356,0xc58c44],[.558,.356,0x95632d]]
    for(let i=1;i<profile.length;i++) {
      const [y,r,c]=profile[i], [a,b]=profile[i-1]
      column(x,base+a*size,z,b*size,(y-a)*size,c,r*size,14,i===2?M.metal:M.stone)
    }
    column(x,base+.558*size,z,.329*size,.01*size,0x281c1b,.328*size,14)
    // Each curved blade folds along a raised centre rib. Short, arcing
    // fronds alternate with upright new growth above a fine separate stem.
    for(let i=0;i<17;i++) {
      const a=i*2.3999+x*.5+z*.3
      const ratio=i/16, spread=.67-.37*ratio+.075*sin(i*.81)
      const reach=.51+.94*ratio
      const drop=.64-.35*ratio
      const mid=t=>point(x+sin(a)*size*spread*(.09+.91*t**1.28),
        base+size*(.566+reach*(1.52*t-.45*t*t)-drop*t**4),z+cos(a)*size*spread*(.09+.91*t**1.28))
      const side=point(cos(a)*size,0,-sin(a)*size)
      const edge=(t,d)=> {
        const progress=(t-.26)/.74
        const width=.083*max(0,sin(PI*progress))**.74
        return shift(mid(t).addScaledVector(side,d*width),-size*width*.39)
      }
      const c=[0x217055,0x437b53,0x6a984d,0x498764][i%4]
      const stem=side.clone().multiplyScalar(.008)
      quad(mid(0).add(stem),mid(0).sub(stem),mid(.38).sub(stem),mid(.38).add(stem),0x4b612e)
      for(let j=0;j<6;j++) {
        const u=.26+.74*j/6,v=.26+.74*(j+1)/6
        const shadow=.21+.65*u+.31*ratio
        const highlight=tint(c,shadow*1.15)
        for(const d of [-1,1]) {
          const rim=tint(c,shadow*(.64+.29*d))
          quad(mid(u),edge(u,d),edge(v,d),mid(v),highlight,rim,rim,highlight)
        }
      }
    }
  }
  function art(x,y,z,w,h,theme=0,yaw=0) {
    const rect=(a,b,off,width,height,color,type)=>box(x+a*cos(yaw)+off*sin(yaw),y+b,z-a*sin(yaw)+off*cos(yaw),width,height,.012,color,type,yaw)
    rect(0,0,.01,w,h,0x8b5632,M.metal)
    for(const d of [-1,1]) {
      rect(d*w*.5,0,.041,.037,h+.036,brass,M.metal)
      rect(0,d*h*.5,.041,w,.037,brass,M.metal)
      rect(d*(w*.5-.025),0,.038,.009,h,0xffe5ae,M.solid)
      rect(0,d*(h*.5-.025),.038,w,.009,0xffe5ae,M.solid)
    }
    rect(0,0,.023,w-.052,h-.052,0xffead2,M.textile)
    const corner=(s,t)=>point(x+s*w*.414*cos(yaw)+.036*sin(yaw),y+t*h*.414,z-s*w*.414*sin(yaw)+.036*cos(yaw))
    coat(M.print,theme)
    quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),0xffffff)
    coat(M.solid)
  }
  function books(x,y,z,count) {
    const tones=[0x8a3932,0x56828a,0xc28d4a,0xc0ac80,0x334e54,0x945b51]
    for(let i=0;i<count;i++) {
      const h=.21+.072*(1+cos(i*1.91))
      box(x+i*.067,y+h/2,z,.061,h,.21,tones[i%tones.length],M.textile)
      box(x+i*.067,y+.071,z+.106,.043,.013,.008,bone)
    }
  }
  function lamp(x,y,z) {
    column(x,y,z,.1,.025,brass)
    column(x,y,z,.016,.37,brass)
    column(x,y+.28,z,.172,.19,0xffdfa1,.11,16,M.lantern)
    column(x,y+.463,z,.114,.012,brass,.112,16)
    column(x,y+.257,z,.178,.011,brass,.178,16)
    column(x,y+.473,z,.021,.026,brass,.014,8)
    column(x,y+.274,z,.175,.012,ivory)
  }
  function espresso(x,y,z) {
    column(x,y,z,.076,.009,0xf3e3d7,.081,14)
    column(x,y+.009,z,.031,.063,0xe8dace,.048,14,M.stone)
    column(x,y+.072,z,.049,.004,0xdda659,.049,14)
    column(x,y+.076,z,.043,.002,0x783f24,.043,14)
    tube(t=>point(x+.038+.029*sin(t*PI),y+.047+.019*cos(t*PI),z),ivory,.005,6,4)
  }
  function sofa(x,z,sign,col) {
    for(const t of [-1,1])for(const j of [-1,1])column(x+.34*j,0,z+.985*t,.04,.18,brass,.035,6)
    box(x,.238,z,.92,.22,2.27,tint(col,.79),M.textile)
    box(x+sign*.39,.61,z,.17,.68,2.28,col,M.textile)
    for(const t of [-1,1]) {
      box(x,.53,z+t*1.04,.91,.41,.18,col,M.textile)
      box(x-sign*.078,.421,z+t*.477,.74,.18,.938,tint(col,1.17),M.textile)
      box(x+sign*.24,.739,z+t*.47,.14,.443,.93,tint(col,1.21),M.textile)
      box(x+sign*.12,.68,z+t*.71,.17,.34,.35,t>0?0xd78149:0xecd5a7,M.textile,.18*sign*t)
    }
  }
  function workstation(x,sign,col,top) {
    const at=(dx,y,z,w,h,d,color,kind)=>box(x+dx*sign,y,z,w,h,d,color,kind)
    at(.34,.763,0,.83,.08,2.86,0xbc804c,M.oak)
    for(const t of [-1,1]) {
      at(.37,.38,t*1.14,.69,.72,.45,oak,M.oak)
      for(let i=0;i<3;i++) {
        at(.016,.166+.223*i,t*1.14,.016,.20,.41,0xad6842,M.oak)
        at(-.012,.202+.223*i,t*1.14,.044,.016,.12,brass,M.metal)
      }
      lamp(x+.46*sign,.81,t*1.196)
    }
    // The display faces into the room, with an aluminium foot and keyboard.
    at(.47,.825,0,.205,.026,.39,dark)
    at(.54,.945,0,.056,.22,.063,brass)
    at(.53,1.236,0,.057,.495,.9,0x10131f)
    at(.499,1.236,0,.01,.456,.868,0x244963)
    for(let j=0;j<6;j++)at(.491,1.35-.039*j,-j*.023,.008,.016,.52-j*.046,j%2?0x5887ae:0x4c93ae)
    at(.15,.825,0,.168,.025,.43,0x2c2930)
    at(.17,.84,.61,.28,.077,.31,col,M.textile)
    espresso(x+.16*sign,.806,-.663)
    column(x-.69*sign,.057,0,.281,.062,brass)
    column(x-.69*sign,.11,0,.039,.36,dark)
    at(-.69,.482,0,.52,.102,.52,col,M.textile)
    at(-.94,.772,0,.074,.612,.52,col,M.textile)
    for (const z of [-1.181,1.181]) {
      column(x,top-.63,z,.011,.63,brass,.011,5)
      column(x,top-.74,z,.146,.23,0xffe1a0,.12)
    }
  }
  function readingNook(x,sign,col) {
    // Two facing armchairs and a shared table beside the panoramic glass.
    for(const d of [-1,1]) {
      const z=d*1.046
      box(x,.243,z,.98,.32,.91,oak,M.oak)
      box(x,.424,z-.061*d,.879,.185,.764,col,M.textile)
      box(x,.704,z+.35*d,.99,.78,.206,col,M.textile)
      for(const i of [-1,1])box(x+i*.45,.571,z,.117,.311,.77,tint(col,.83),M.textile)
      box(x+.11*sign,.69,z+d*.153,.414,.325,.22,d>0?0xf1c792:0xc96533,M.textile,.235)
    }
    column(x,.058,0,.31,.038,brass)
    column(x,.084,0,.052,.386,dark)
    column(x,.47,0,.437,.065,0xe4c398,.437,16,M.stone)
    box(x,.572,0,.336,.062,.262,0x84423a,M.oak,.3)
    box(x,.617,.041,.366,.045,.277,0xffefd8,M.textile,.12)
    espresso(x-.23*sign,.537,-.181)
    const stand=x+.89*sign
    column(stand,.052,0,.24,.048,brass)
    column(stand,.100,0,.016,1.65,brass)
    column(stand,1.47,0,.29,.383,0xffd99b,.189,20,M.lantern)
    column(stand,1.46,0,.30,.021,ivory,.30,16)
  }
  return {box,column,ring,plant,art,books,lamp,sofa,workstation,readingNook,tube,espresso}
}

// Lift panel numerals made from brass and opal glass strips.
function number(box,x,y,z,value) {
  const glyphs=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
  const offsets=[[0,.068],[.046,.034],[.046,-.034],[0,-.068],[-.046,-.034],[-.046,.034],[0,0]]
  const code=String(value).padStart(2,'0')
  for(let i=0;i<code.length;i++) {
    for(const c of glyphs[Number(code[i])]){
      const k=c.charCodeAt(0)-97
      const [dx,dy]=offsets[k],horizontal=dx===0
      box(x+(i-.5)*.136+dx,y+dy,z,horizontal?.085:.012,horizontal?.012:.061,.009,0xffefbf)
    }
  }
}

function lift(f,top,styles,company) {
  const {box,art,books,tube}=styles
  box(0,top*.5,0,3.15,top,3.15,0x8a5338,M.atrium)
  for(const d of [-1,1]) {
    box(1.57*d,top*.5,0,.025,top,3.18,0x493631,M.oak)
    for(let i=-9;i<=9;i++)box(1.586*d,top*.5,i*.16,.037,top,.048,0x9f7052,M.oak)
    box(0,d===1?.089:top-.1,0,3.24,.16,3.24,brass,M.metal)
    box(d*1.05,1.25,1.606,.123,2.5,.102,0xad8255,M.metal)
    box(d*.484,1.2,1.59,.957,2.4,.04,0xc4a282,M.elevator)
    box(d*.87,1.2,1.618,.018,2.4,.006,brass,M.metal)
    box(d*1.538,top*.5,1.592,.047,top-.31,.015,0xc99969,M.metal)
    box(d*1.305,1.91,1.591,.116,.59,.033,0xc99653,M.metal)
    box(d*1.305,1.91,1.62,.078,.515,.034,ivory)
    box(d*1.305,1.91,1.641,.043,.46,.011,0xfff1b7)
    for (const side of [-1,1]) {
      box(d*1.305,1.91+side*.306,1.613,.149,.026,.066,brass,M.metal)
      box(d*1.305,1.91+side*.376,1.59,.017,.143,.026,brass,M.metal)
    }
    box(.977*d,1.245,1.634,.021,2.36,.012,0xfce1ab)
    box(d*1.05,1.284,1.662,.041,2.12,.013,0x66411f,M.metal)
    box(d*1.05,2.314,1.672,.146,.124,.044,brass,M.metal)
    box(d*1.05,.31,1.671,.142,.226,.044,brass,M.metal)
    // Thin inlaid sunburst and the illuminated side rails.
    for(let k=0;k<5;k++) {
      const a=(.18+k*.15)*PI
      tube(t=>point(d*(.484+(.09+.19*t)*cos(a)),1.89+(.09+.19*t)*sin(a),1.616),0xe7bc6c,.008,1,4)
    }
    tube(t=>point(d*(.484+.078*cos(t*PI)),1.89+.078*sin(t*PI),1.616),0xefcb80,.012,12,4)
    box(.484*d,1.888,1.615,.461,.011,.01,0xf0ca82)
    box(d*1.566,top-.205,0,.099,.038,3.16,0xffd88c)
  }
  box(0,2.482,1.605,2.24,.144,.116,brass,M.metal)
  box(0,2.398,1.643,1.96,.021,.022,ivory)
  box(0,2.564,1.611,2.35,.043,.131,0xc99653,M.metal)
  box(0,2.747,1.585,.643,.288,.034,brass,M.metal)
  box(0,2.747,1.6,.58,.237,.027,0x101d24)
  box(0,.177,1.628,2.01,.021,.057,0xffda89)
  number(box,0,2.747,1.618,f+1)
  box(1.32,1.19,1.6,.15,.433,.053,0x282329)
  for(const d of [-1,1]) {
    const y=1.19+d*.081
    box(1.32,y,1.63,.088,.088,.012,brass,M.metal)
    box(1.32,y,1.637,.077,.077,.01,d===1?0x58514a:0x373847)
    for(const j of [-1,1])tube(t=>point(1.32+j*t*.024,y+d*(.014-t*.025),1.644),0xffe39f,.006,1,4)
  }
  if(company===1 || f%3===0) {
    for(let i=0;i<5;i++) {
      const y=.25+i*.452
      box(0,y,-1.719,2.94,.042,.28,0xb2744a,M.oak)
      books(-1.32,y+.02,-1.735,9+i)
      books(.42,y+.02,-1.735,8)
    }
  } else {
    art(0,1.54,-1.59,2.16,1.42,company,PI)
  }
}

export function towerRoom(build,index,f) {
  const {rx,rz}=towerLevel(index,f)
  const top=f?3.08:3.68
  const {quad,coat}=build
  const styles=furniture(build)
  const {box,ring,column,plant,lamp,sofa,books,workstation,readingNook,espresso}=styles
  const company=(index+f)%3
  const material=[0x205c61,0x834539,0x3f507a][company]
  const stone=[0xb7a48f,0x998f85,0xaca8aa][company]
  // Rounded stone floor and timber soffit beneath the slab.
  const curve=(a,y,k)=>point(cos(a)*rx*k,y,sin(a)*rz*k)
  for(let i=0;i<64;i++) {
    const a=i*tau/64,b=(i+1)*tau/64
    const span=(y,k0,k1,c,d=c)=>quad(curve(a,y,k0),curve(b,y,k0),curve(b,y,k1),curve(a,y,k1),c,c,d,d)
    coat(M.tile,f?-rx:rx)
    span(.016,0,.36,0x48372d,stone)
    span(.016,.36,.68,stone,0xe6c59c)
    span(.016,.68,.9,0xe6c59c,stone)
    span(.016,.9,1.006,stone,0x4b4250)
    coat(M.metal)
    span(.019,.865,.875,brass)
    coat(M.oak)
    span(top,0,.86,0x4b342f,0x825233)
    span(top,.86,1.006,0xd59658,0x66493c)
    coat(M.solid)
    span(top-.005,.86,.87,0xffebbd)
    span(top-.005,.48,.489,0xffebbd)
    if(i%4===0){
      const p=curve(a,0,.7)
      column(p.x,top-.047,p.z,.159,.044,brass,.136,12,M.metal)
      column(p.x,top-.052,p.z,.122,.014,ivory)
    }
    // The active storey has a physical sill and narrow inboard lighting
    // channels below the structural rails of the exterior curtain wall.
    if(f) {
      coat(M.metal)
      const edge=(y,h,k,c)=>quad(curve(a,y,k),curve(b,y,k),curve(b,y+h,k),curve(a,y+h,k),c)
      span(.67,.975,.999,brass)
      edge(.621,.049,.975,0x795956)
      edge(top-.123,.122,.973,brass)
      coat(M.solid)
      edge(.606,.018,.978,0xffdda6)
      edge(top-.138,.014,.975,0xffdda6)
      if(i%4===0) {
        const p=curve(a,.72,.968)
        column(p.x,.669,p.z,.032,top-.78,brass,.032,6,M.metal)
      }
    }
  }
  lift(f,top,styles,company)
  for(const item of roomSolids(index,f)) {
    const {x,z,kind,w}=item
    if(kind==='palm')plant(x,z,0,1.14)
    else if(kind==='desk') {
      box(x,.874,z,3.16,.11,.84,0x9c6541,M.oak)
      for(const side of [-1,1])box(x+side*1.214,.427,z,.58,.854,.78,0x744331,M.oak)
      books(x-.126,.93,z,8)
      lamp(x-1.19,.93,z)
      box(x+.77,.955,z+.14,.41,.05,.28,0x235b60)
      box(x+.8,1.003,z+.14,.35,.04,.26,0xb89465)
      espresso(x-.61,.934,z+.13)
    } else {
      const sign=Math.sign(x), pos=x+sign*(w*.45-.45)
      box(x,.034,0,w,.018,3.54,tint(material,.57),M.rug)
      box(x,.047,0,w-.17,.015,3.37,material,M.rug,0,Math.abs(pos))
      const layout=f===0?0:(index+f+(sign>0?1:0))%3
      if(layout===1){
        workstation(x,sign,tint(material,1.57),top)
        continue
      }
      if(layout===2){
        readingNook(x,sign,tint(material,1.65))
        continue
      }
      sofa(pos,0,sign,material)
      const tx=pos-sign*1.37
      column(tx,.045,0,.24,.064,brass)
      column(tx,.102,0,.049,.31,brass)
      column(tx,.409,0,.45,.057,0xead7b8,.45,20,M.stone)
      box(tx,.49,.04,.32,.041,.24,0x8d502b,M.oak,.31)
      box(tx,.52,.04,.31,.017,.23,bone,M.textile,.31)
      espresso(tx-.219*sign,.468,-.197)
      for(const d of [-1,1]) {
        column(pos,.038,d*1.469,.24,.52,0x78523c,.23,10,M.oak)
        lamp(pos,.56,d*1.469)
      }
      for(let i=-1;i<=1;i++){
        const h=top-.63-.19*(i+1)
        column(tx,h,i*.61,.013,top-h,brass,.013,5)
        column(tx,h-.06,i*.61,.19,.21,brass,.051)
        column(tx,h-.074,i*.61,.184,.02,ivory)
      }
    }
  }
  ring(0,top-.195,0,2.577,.033,brass)
  ring(0,top-.233,0,2.577,.027,ivory)
  for (let i=0;i<8;i++)column(2.577*cos(i*PI/4),top-.196,2.577*sin(i*PI/4),.009,.196,brass,.009,5)
  return build.finish()
}

export function foyer(build) {
  const {box,art,column,ring,plant}=furniture(build)
  const plaster=0xcca985
  const top=4.8
  box(0,2.38,-6.12,10.44,4.76,.24,plaster,M.salon)
  box(0,4.82,-3.01,10.44,.11,6.15,0x7e5340,M.oak)
  box(0,.09,-5.96,10.35,.18,.11,brass,M.metal)
  for (let i=-1;i<=1;i++) {
    art(i*3.22,2.19,-5.985,2.28,2.68,i+1)
    box(i*3.22,3.854,-5.85,1.85,.062,.13,brass,M.metal)
    box(i*3.22,3.819,-5.84,1.79,.018,.122,ivory)
    for(const d of [-1,1])box(i*3.22+d*.67,3.854,-5.932,.032,.023,.155,brass,M.metal)
    column(i*3.22,top-.11,-4.65,.09,.063,ivory)
  }
  for(const d of [-1,1]){
    box(5.15*d,2.38,-3.245,.3,4.76,5.56,0x674537,M.oak)
    box(4.978*d,2.19,-3.21,.065,4.24,3.83,plaster,M.salon)
    art(4.94*d,2.18,-3.21,2.27,2.64,d+1,-PI*.5*d)
    plant(d*4.61,-5.62,0,.97)
    box(d*3.29,top-.28,-3.23,.051,.052,4.77,0xffe6aa)
  }
  // Concentric light sculpture over an open circulation path.
  for(let i=0;i<3;i++) {
    const radius=1.27-i*.28, y=4.28-.39*i
    ring(0,y,-3.25,radius,.048,brass)
    ring(0,y-.045,-3.25,radius,.036,ivory)
    for (let j=0;j<3;j++)column(radius*cos(j*tau/3),y,-3.25+radius*sin(j*tau/3),.011,top-y,brass,.011,4)
  }
  return build.finish()
}
