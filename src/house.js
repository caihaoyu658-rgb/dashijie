import * as T from 'three'

// Local y is the base of a piece. Positive z points out towards the street.
const wood = 0x79462f, edge = 0x51332b, cedar = 0xb16c39, ecru = 0xffefcf
const tile = 0x245699, tileCap = 0x376dbc, navy = 0x173356
const cube = new T.BoxGeometry()
const pole = new T.CylinderGeometry(1,1,1,8)
const finishes = new Map()
function mesh(g, shape, color, x=0, y=0, z=0) {
  if (!finishes.has(color)) finishes.set(color, new T.MeshStandardMaterial({color}))
  const m = new T.Mesh(shape, finishes.get(color))
  m.position.set(x,y,z)
  g.add(m)
  return m
}
function box(g,c,w,h,d,x=0,y=0,z=0) {
  const m = mesh(g,cube,c,x,y,z)
  m.scale.set(w,h,d)
  return m
}
function beam(g,c,r,a,b) {
  const start = new T.Vector3(...a), end = new T.Vector3(...b)
  const mid = start.clone().lerp(end, .5)
  const m = mesh(g,pole,c,mid.x,mid.y,mid.z)
  m.scale.set(r,start.distanceTo(end),r)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
}
function profile(g,c,points,depth,z) {
  const outline = new T.Shape(points.map(p=>new T.Vector2(...p)))
  const shape = new T.ExtrudeGeometry(outline, {depth, bevelEnabled:false})
  return mesh(g,shape,c,0,0,z-depth/2)
}
function group(g,x,y,z,ry=0) {
  const layer = new T.Group()
  layer.position.set(x,y,z)
  layer.rotation.y = ry
  g.add(layer)
  return layer
}

// Measure once so scaled and rotated copies also sit flush when placed in the editor.
export const houseParts = []
const offsets = new Map()
function part(key,name,cat,build) {
  const id = 'h-'+key
  const template = new T.Group()
  const body = group(template,0,0,0)
  build(body)
  const bounds = new T.Box3().setFromObject(body,true)
  const offset = bounds.getCenter(new T.Vector3())
  offset.y = bounds.min.y
  body.position.copy(offset).negate()
  offsets.set(key,offset)
  const size = bounds.getSize(new T.Vector3()).toArray().map(n=>Math.round(n*1000)/1000)
  houseParts.push({id,name,cat,size, make:()=>template.clone()})
}

part('plaster','暖白灰泥墙','结构',g=>box(g,0xffedcb,1,1,1,0,.5))
part('stone','青石基座','结构',g=>box(g,0xafa59a,1,1,1,0,.5))
part('timber','深棕木梁','结构',g=>box(g,wood,1,1,1,0,.5))

// Any trapezoid on a roof is a stack of lapped glazed courses with half-round seams.
function tiles(root,x,y,z,angle,top,width,run,rise) {
  const plane = group(root,x,y+rise,z,angle)
  plane.rotation.order = 'YXZ'
  plane.rotation.x = Math.atan2(rise,run)
  const length = Math.hypot(run,rise)
  const half = s=>(top+(width-top)*s/length)*.5
  function course(start,end,height,thickness,color) {
    const layer = profile(plane,color,[[-half(start),-start],[half(start),-start],
      [half(end),-end],[-half(end),-end]], thickness,thickness/2)
    layer.rotation.x = -Math.PI/2
    layer.position.y = height-thickness
  }
  course(0,length,-.01,.18,edge)
  const rows = Math.max(2,Math.round(length/.34))
  const row = length/rows
  for (let i=0;i<rows;i++) {
    const from = i*row, to = (i+1)*row
    course(from,to,.024,.05,[0x285da6,tile,0x265aa1][i%3])
    course(to-.036,to,.049,.055,0x224f8e)
  }
  const cols = Math.round(width/.288)
  for (let i=0;i<=cols;i++) {
    const dx = width*(i/cols-.5)
    const start = top===width ? 0 : Math.max(0,(Math.abs(dx)*2-top)/(width-top)*length)
    if (start+.03<length)
      beam(plane,tileCap,.054,[dx,.038,start],[dx,.038,length+.04])
  }
  box(plane,navy,width+.09,.13,.14,0,-.047,length+.025)
  box(plane,ecru,width+.016,.085,.095,0,-.147,length-.02)
  if (width===top) for (const sign of [-1,1]) {
    const dx = sign*(width/2+.025)
    box(plane,ecru,.095,.195,length+.035,dx,-.099,length/2)
    box(plane,navy,.12,.127,length+.13,dx,.018,length/2)
    beam(plane,tileCap,.072,[dx,.056,0],[dx,.056,length+.105])
  }
}
function ridge(g,width,y) {
  box(g,navy,width+.23,.165,.275,0,y+.045)
  beam(g,0x295693,.154,[-width/2-.19,y+.14,0],[width/2+.19,y+.14,0])
  const count = Math.ceil(width/.47)
  for (let i=0;i<=count;i++) {
    const x = (width+.31)*(i/count-.5)
    beam(g,tileCap,.163,[x-.019,y+.14,0],[x+.019,y+.14,0])
  }
}
part('roof','青蓝瓦双坡顶','屋顶',g=>{
  for (const a of [0,Math.PI]) tiles(g,0,.12,0,a,9.6,9.6,3.45,1.96)
  ridge(g,9.6,2.08)
})
part('gable','百叶山墙','屋顶',g=>{
  profile(g,0xffedcb,[[-2.75,0],[2.75,0],[0,1.59]],8.4,0)
  for(const s of [-1,1]){
    const face = group(g,0,0,s*4.2,s<0?Math.PI:0)
    box(face,wood,5.58,.135,.105,0,-.04,.04)
    box(face,edge,1.02,.58,.07,0,.53,.04)
    for(let i=0;i<5;i++) box(face,wood,1.06,.055,.115,0,.31+.11*i,.09)
    box(face,cedar,1.18,.064,.145,0,.84,.08)
  }
})
part('hip','蓝瓦四面披檐','屋顶',g=>{
  for(const s of [-1,1]) {
    tiles(g,0,0,s*2.54,s<0?Math.PI:0,8.4,11.2,1.4,.72)
    tiles(g,s*4.2,0,0,s*Math.PI/2,5.08,7.88,1.4,.72)
    for(const t of [-1,1]) {
      beam(g,navy,.142,[s*4.2,.72,t*2.54],[s*5.64,0,t*3.98])
      beam(g,tileCap,.111,[s*4.2,.815,t*2.54],[s*5.65,.082,t*3.99])
    }
  }
})
part('porch','切妻门廊屋顶','屋顶',g=>{
  const canopy = group(g,0,0,0,Math.PI/2)
  for (const a of [0,Math.PI]) tiles(canopy,0,.06,0,a,2.54,2.54,2.18,1.02)
  ridge(canopy,2.54,1.08)
  profile(g,0xffefcf,[[-1.91,0],[1.91,0],[0,.926]],2.12,0)
  box(g,wood,3.89,.18,2.19,0,-.06)
  box(g,wood,.1,.85,.12,0,.395,1.07)
  for (const sign of [-1,1]) box(g,wood,.078,.46,.105,sign*.89,.224,1.07)
})
part('shade','蓝瓦窗檐','屋顶',g=>{
  tiles(g,0,0,-.28,0,3,3,.56,.21)
  for(const s of [-1,1]) box(g,edge,.115,.115,.53,s*1.18,-.17,0)
})

function panes(g,w,h,count,shutters,curtains) {
  const sky = [0x79b1ce,0x87bdd5,0x80b4d1,0x75aaca]
  box(g,edge,w+.2,h+.2,.135,0,h/2)
  const step = w/count
  for (let i=0;i<count;i++) {
    const mid = (i+.5)*step-w/2
    box(g,sky[i],step-.016,h,.046,mid,h/2,.09)
    box(g,0x58859c,step-.016,h*.345,.055,mid,h*.172,.09)
    const glint = group(g,mid,h*.66,.123)
    profile(glint,0xa1d2df,[[-.48*step,-.18*h],[-.48*step,-.055*h],
      [.48*step,.227*h],[.48*step,.102*h]],.006,0)
    if (i) box(g,wood,.064,h,.093,i*step-w/2,h/2,.127)
  }
  box(g,wood,w,.062,.087,0,h*.35,.119)
  for(const s of [-1,1]) {
    if(curtains) {
      const curtain = group(g,s*w*.5,h,.132)
      profile(curtain,0xffefce,[[0,0],[-s*.335,0],[-s*.175,-h*.55],[-s*.294,-h],[0,-h]],.02,0)
      box(curtain,0xdfbd91,.21,.07,.04,-s*.1,-h*.555,.019)
    }
    box(g,wood,.098,h+.21,.128,s*(w/2+.045),h/2,.118)
    if(shutters) {
      const panel = group(g,s*(w*.5+.39),0,0)
      box(panel,edge,.566,h+.15,.116,0,h/2)
      for(let i=0;i<12;i++) box(panel,0xa16540,.49,h/15,.094,0,h*(i+.5)/12,.044)
    }
  }
  const ledge = w+(shutters?1.55:.38)
  box(g,wood,ledge,.1,.255,0,h+.063,.094)
  box(g,edge,ledge,.115,.285,0,-.064,.088)
}
part('sash','木框双扇窗','门窗',g=>panes(g,2.25,1.48,2,false,true))
part('shutter','柚木百叶窗','门窗',g=>panes(g,2.15,1.6,3,true,false))
part('sliding','和式推拉窗','门窗',g=>panes(g,3.65,2.02,4,true,true))
part('french','落地推拉门','门窗',g=>panes(g,3.23,2.05,4,false,true))
part('entry','格栅玄关门','门窗',g=>{
  box(g,edge,2.17,2.52,.16,0,1.26)
  box(g,0xc2d5d0,1.97,.34,.05,0,2.26,.09)
  box(g,0xbad3d2,.51,1.9,.05,.726,1.03,.091)
  for(let i=0;i<6;i++) box(g,wood,.055,.4,.063,-.85+i*.34,2.26,.143)
  for(let i=0;i<3;i++) box(g,wood,.058,1.98,.063,.56+i*.16,.995,.14)
  for(let i=0;i<9;i++) box(g,i%3===1?0xb56832:cedar,.142,1.935,.085,-.9+.15*i,1,.103)
  for(const s of [-1,1]) box(g,wood,.11,2.58,.096,s*1.095,1.29,.119)
  box(g,wood,2.33,.102,.23,0,2.534,.066)
  box(g,edge,.102,.42,.071,.268,.927,.163)
  beam(g,0xf9c56a,.04,[.267,.79,.222],[.267,1.11,.222])
})
part('light','铜框壁灯','装饰',g=>{
  box(g,edge,.145,.32,.13,0,.185,0)
  box(g,0xffdc75,.201,.32,.196,0,.19,.15)
  for(const y of [0,.38]) box(g,edge,.286,.065,.264,0,y,.15)
  for(const x of [-.093,.093]) box(g,wood,.017,.31,.018,x,.19,.243)
})
part('steps','石砖台阶','结构',g=>{
  for(let i=0;i<3;i++) {
    const front = 1.39-i*.29
    const w = 3.22-i*.12
    const y = i*.136
    box(g,0x9b9085,w-.035,.098,front-.025,0,y+.049,front/2-.01)
    for(let j=0;j<5;j++) box(g,0xdacabc,w/5-.013,.038,front,(j-2)*w/5,y+.117,front/2)
  }
})
part('rail','木栏阳台','结构',g=>{
  box(g,edge,4.54,.16,1.41,0,.08,0)
  box(g,0xd6aa73,4.51,.063,1.37,0,.185,0)
  for(const s of [-1,1]) {
    for (let i=0;i<6;i++) box(g,wood,.07,.855,.062,s*2.18,.71,(i/5-.5)*1.23)
    box(g,edge,.133,.101,1.38,s*2.18,1.14,0)
    box(g,wood,.103,.124,1.38,s*2.18,.275,0)
    box(g,edge,.117,1,.117,s*2.18,.664,.632)
  }
  for(let i=1;i<19;i++) box(g,wood,.071,.87,.07,(i-9.5)*4.36/19,.709,.63)
  box(g,edge,4.57,.116,.157,0,1.15,.631)
  box(g,wood,4.5,.124,.103,0,.275,.631)
})
part('laundry','晴日晾衣架','装饰',g=>{
  const pipe = 0x7c878a
  for(const s of [-1,1]){
    beam(g,pipe,.034,[s*1.9,0,.08],[s*1.9,1.05,-.08])
    box(g,pipe,.083,.105,.181,s*1.9,1.054,-.08)
  }
  beam(g,0xc0c7c0,.027,[-2.02,1.065,-.08],[2.02,1.065,-.08])
  const shirt = [[-.33,.75],[-.16,.824],[0,.747],[.16,.824],[.33,.75],[.477,.54],[.32,.437],[.264,.522],[.284,.092],[-.27,.077],[-.257,.522],[-.323,.422],[-.48,.529]]
  for (let i=0;i<3;i++) {
    const shirtGroup = group(g,-1.21+i*1.025,0,-.082,[-.18,.19,-.14][i])
    shirtGroup.rotation.x = [-.103,.077,-.045][i]
    for (const s of [-1,1]) beam(shirtGroup,wood,.014,[0,.941,0],[s*.281,.751,0])
    beam(shirtGroup,wood,.014,[0,.94,0],[0,1.09,0])
    profile(shirtGroup,[0xfffaec,0xffb840,0xe2fcff][i],shirt,.071,0)
    if (i===2) for (let j=0;j<4;j++) box(shirtGroup,0x6ea1da,.512,.048,.076,0,.2+j*.105,0)
  }
  box(g,0xf08570,.495,.846,.084,1.523,.682,-.053)
  box(g,0xffecde,.497,.044,.088,1.523,.339,-.053)
})
part('aerial','屋顶天线','装饰',g=>{
  const steel = 0x56657a
  beam(g,steel,.034,[0,0,0],[0,2.06,0])
  for (const s of [-1,1]) beam(g,steel,.018,[0,.58,0],[s*.37,0,0])
  beam(g,steel,.025,[-.58,1.85,0],[1.03,1.85,0])
  for(let i=0;i<6;i++){
    const d = .54-.052*i
    beam(g,steel,.022,[-.53+.286*i,1.856,-d],[-.53+.286*i,1.856,d])
  }
  beam(g,steel,.018,[0,1.48,0],[.45,1.85,0])
})
part('pipe','檐口雨管','装饰',g=>{
  const gray = 0x80685b
  beam(g,gray,.066,[0,0,0],[0,2.32,0])
  beam(g,gray,.066,[0,2.31,0],[0,2.69,.437])
  beam(g,gray,.066,[0,2.68,.437],[0,2.91,.437])
  for(const y of [.27,1.88]) box(g,edge,.15,.06,.163,0,y,-.014)
})

export function house() {
  const result = []
  function at(key,x,y,z,ry=0,sx=1,sy=1,sz=1) {
    const offset = offsets.get(key)
    const dx = offset.x*sx, dz = offset.z*sz
    result.push({
      id:'h-'+key, x:x+dx*Math.cos(ry)+dz*Math.sin(ry), y:y+offset.y*sy,
      z:z+dz*Math.cos(ry)-dx*Math.sin(ry), ry,sx,sy,sz
    })
  }
  const side = Math.PI/2
  at('stone',0,0,-1.2,0,10.11,.41,6.91)
  at('plaster',0,.41,-1.2,0,10,2.88,6.8)
  at('timber',0,2.934,-1.2,0,10.1,.117,6.91)
  at('hip',0,3.216,-1.2)
  at('plaster',0,3.26,-1.3,0,8.4,3.41,5.5)
  at('gable',0,6.67,-1.3,side)
  at('roof',0,6.34,-1.3)
  at('aerial',2.76,8.63,-1.3)

  at('stone',2.4,0,2.67,0,3.7,.399,1.003)
  at('plaster',2.4,.399,2.65,0,3.6,2.886,1)
  at('steps',2.4,0,3.123)
  at('entry',2.4,.419,3.2)
  at('light',1.021,1.96,3.215)
  for(const x of [1.032,3.768]) {
    at('timber',x,.408,3.874,0,.169,2.68,.169)
    at('stone',x,.408,3.874,0,.222,.19,.222)
  }
  at('porch',2.4,3.2,2.927)
  at('sliding',-2.114,.618,2.26)
  at('french',-1.96,4.068,1.494)
  at('shutter',2.11,4.415,1.509)
  at('rail',-1.94,3.779,2.155)
  at('laundry',-1.94,4.91,2.698)
  for(const s of [-1,1]){
    at('shutter',4.25*s,4.356,-1.256,side*s)
    at('shade',4.44*s,6.153,-1.256,side*s,1.24)
    for(const z of [-2.85,.473]) at('sash',5.051*s,1.106,z,side*s)
    at('pipe',5.077*s,.123,-4.34,s*side)
    at('pipe',4.28*s,3.644,-3.9,s*side,1,1.1,1)
    at('shutter',s*2.23,1.098,-4.657,Math.PI)
    at('sash',s*1.98,4.414,-4.112,Math.PI)
  }
  return result
}

// Share the window materials between instances, separate from the timber frames.
const glow=new Map([
  [0x79b1ce,.73],[0x87bdd5,.66],[0x80b4d1,.7],[0x75aaca,.74],[0x58859c,.44],
  [0xa1d2df,.83],[0xbad3d2,.66],[0xc2d5d0,.65],[0xffdc75,1.45]
])
for(const [color] of glow) {
  const mat=finishes.get(color)
  mat.emissive.set(0xffac4b)
  mat.emissiveIntensity=0
}
export function houseLighting(night){
  for(const [color,intensity] of glow)finishes.get(color).emissiveIntensity=night?intensity:0
}
