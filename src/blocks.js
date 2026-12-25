import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Each texture covers one module. Keeping the grain deterministic also keeps
// material thumbnails, saved models and exports consistent.
function tile(paint) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  let seed = 1989
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const box = (color,x=0,y=0,w=256,h=256) => {
    ctx.fillStyle = color
    ctx.fillRect(x,y,w,h)
  }
  paint(box,rand,ctx)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
function noise(box,rand,count=800,len=5,ht=4) {
  for(let i=0;i<count;i++){
    box(rand()<.5?'#fff8df15':'#32271b10',rand()*256,rand()*256,rand()*len+1,rand()*ht+1)
  }
}
function plank(base,seam,vertical=false) {
  return tile((b,r,c)=>{
    if(vertical){ c.translate(256,0); c.rotate(Math.PI/2) }
    b(seam)
    for(let i=0;i<4;i++){
      const y=i*64
      b(base,0,y+2,256,60)
      b(i%2?'#4f200719':'#ffefd717',0,y+2,256,60)
      b('#ffeece75',0,y+2,256,3)
      for(let j=0;j<36;j++) b(r()<.5?'#86441222':'#fff4df28',r()*256,y+6+r()*52,5+r()*118,1.5)
      b(seam,(i*107+48)%256,y,3,64)
    }
  })
}
function bond(colors,mortar,rows=5,cols=2,space=4) {
  return tile((b,r)=>{
    b(mortar)
    const h=256/rows,w=256/cols
    for(let i=0;i<rows;i++){
      for(let j=0;j<=cols;j++) {
        const x=w*(j-(i%2)*.5)+space*.5,y=i*h+space*.5
        b(colors[Math.floor(r()*colors.length)],x,y,w-space,h-space)
        b('#fff7ce2c',x,y,w-space,3)
        b('#3b230e18',x,y+h-space-4,w-space,4)
      }
    }
    noise(b,r,1300)
  })
}
function grass(top) {
  return tile((b,r)=>{
    b(top?'#8ec751':'#a16c46')
    if(!top) {
      b('#79b936',0,0,256,47)
      for(let i=0;i<16;i++){
        const h=13+Math.floor(r()*3)*11
        b('#794a2c64',i*16,45,16,h+7)
        b('#79b936',i*16,45,16,h)
      }
    }
    noise(b,r,450,14,10)
    for(let i=0;i<64;i++) b(r()<.5?'#fff6a62e':'#413a1b21',r()*256,r()*256,r()*18+5,r()*10+3)
  })
}
function glass() {
  return tile((b,r,c)=>{
    const gradient=c.createLinearGradient(0,0,140,256)
    gradient.addColorStop(0,'#60b4dc')
    gradient.addColorStop(1,'#c4f3ff')
    b('#5293a8')
    b('#ebfcff',5,5,246,246)
    b(gradient,10,10,236,236)
    c.beginPath()
    c.rect(10,10,236,236)
    c.clip()
    c.rotate(-.72)
    b('#ffffff88',-160,110,360,31)
    b('#ffffff88',-160,152,360,10)
    b('#ffffff55',-160,247,360,22)
  })
}
function log(end) {
  return tile((b,r,c)=>{
    b(end?'#e1ac66':'#945830')
    if(end){
      for(let i=1;i<=7;i++){
        c.strokeStyle='#9e5b3399'
        c.lineWidth=6
        c.beginPath()
        c.arc(128,128,i*16,0,Math.PI*2)
        c.stroke()
      }
    }
    noise(b,r,650,11,end?10:96)
  })
}
const solid = (color,opts={}) => new T.MeshStandardMaterial({color,roughness:.84,...opts})
const textured = (map,opts={}) => solid(0xffffff,{map,...opts})
function capped(side,end) {
  return [side,side,end,end,side,side]
}
function mesh(geo,mat,y) {
  const o = new T.Mesh(geo,mat)
  o.position.y=y
  return o
}
function cube([w,h,d],mat) {
  return mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(.016,w/40,h/40,d/40)),mat,h/2)
}
const basics = [
  ['grass','草方块',()=>capped(textured(grass(false)),textured(grass(true)))],
  ['oak','橡木板',()=>textured(plank('#daa062','#815131'))],
  ['red','红砖',()=>textured(bond(['#c86747','#cb7756','#b65336','#b95e42'],'#fae4cb'))],
  ['white','白石英',()=>solid('#f1ede6')],
  ['stone','石砖',()=>textured(bond(['#a2abb1','#939ea4','#acb4b7','#889499'],'#5a636c',3,2,5))],
  ['glass','蓝玻璃',()=>textured(glass(),{transparent:true,opacity:.68,roughness:.22,side:T.DoubleSide})],
  ['log','原木',()=>capped(textured(log(false)),textured(log(true)))],
  ['walnut','胡桃木',()=>textured(plank('#97532d','#533826',true))],
  ['pine','松木板',()=>textured(plank('#e9c995','#ae7b47'))],
  ['cement','混凝土',()=>textured(tile((b,r)=>{b('#abb1b7');noise(b,r,3500)}))],
  ['slate','青石砖',()=>textured(bond(['#566879','#475d72','#5b7183'],'#2e4256',4,2))],
  ['sand','砂岩',()=>textured(bond(['#e9c292','#e7b987','#efd09d'],'#bd956f',3,2,3))],
  ['iron','钢板',()=>textured(tile(b=>{
    b('#6c8092');b('#a7b8c7',5,5,246,246)
    for(const x of [16,226])for(const y of [16,226]){b('#687587',x,y,13,13);b('#d1dbe1',x,y,11,9)}
  }),{roughness:.32,metalness:.18})],
  ['dark','黑曜石',()=>solid('#313348')],
  ['ochre','陶土',()=>solid('#d98960')],
  ['earth','泥土',()=>textured(tile((b,r)=>{b('#a16c46');noise(b,r,1150,17,12)}))],
  ['blue','靛青砖',()=>textured(bond(['#256399','#4085b7','#28649a'],'#184779',5,1,4))],
  ['light','发光石',()=>solid('#ffcf70',{emissive:0xffc157,emissiveIntensity:1.2})],
]
function part(id,name,size,make){return {id,name,size,make,cat:'结构'}}
function stair() {
  const o=new T.Group()
  const mat=solid('#c0bfbb')
  for(let i=0;i<6;i++){
    const step=cube([2,(i+1)/3,.5],mat)
    step.position.z=1.25-.5*i
    o.add(step)
  }
  return o
}
function arch(){
  const s=new T.Shape()
  s.moveTo(-1.5,0);s.lineTo(-1.5,3);s.lineTo(1.5,3);s.lineTo(1.5,0)
  s.lineTo(1.05,0);s.lineTo(1.05,1.6);s.absarc(0,1.6,1.05,0,Math.PI,false);s.lineTo(-1.05,0)
  const g=new T.ExtrudeGeometry(s,{depth:.48,bevelSize:.01,bevelThickness:.01,bevelSegments:1})
  g.translate(0,0,-.24)
  return mesh(g,solid('#e9d7b4'),0)
}
export const blocks=[
  ...basics.map(([id,name,mat])=>({id,name,size:[1,1,1],cat:'方块',make:()=>cube([1,1,1],mat())})),
  ...[
    ['wall','雪白墙板',[3,3,.25],'#fff8e7'],
    ['base','混凝土板',[3,.25,3],'#b3b9be'],
    ['floor','木地板',[2,.15,2],()=>textured(plank('#dc9c57','#925433'))],
    ['beam','木横梁',[3,.25,.25],'#935f39'],
    ['column','木立柱',[.35,3,.35],'#965936'],
    ['half','半高墙',[2,1,.3],'#efdcb9'],
    ['steel','钢梁',[4,.18,.25],'#70879a'],
    ['curtain','玻璃幕墙',[2,3,.12],()=>textured(glass(),{transparent:true,opacity:.64,side:T.DoubleSide})],
  ].map(([id,name,d,mat])=>part(id,name,d,()=>cube(d,typeof mat==='function'?mat():solid(mat)))),
  part('arch','石拱门',[3,3,.5],arch),
  part('step','石阶',[2,2,3],stair),
  part('pillar','圆柱',[.6,3,.6],()=>mesh(new T.CylinderGeometry(.3,.3,3,24),solid('#e7e5df'),1.5)),
  part('disk','圆台',[3,.25,3],()=>mesh(new T.CylinderGeometry(1.5,1.5,.25,32),solid('#c3ccd1'),.125))
]
