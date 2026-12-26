import * as T from 'three'

import {facadeWorkshop} from './facade.js'

// Auxiliary motifs for signs, café shelves, tiles and slate roofing.
// Every window and door in this scene is a through-opening.
function paintAtlas(random) {
  const atlas = document.createElement('canvas')
  const side = 384
  atlas.width = atlas.height = 8*side
  const c = atlas.getContext('2d',{willReadFrequently:true})
  function rect(x,y,w,h,color) {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function gradient(x,y,w,h,colors,across=false) {
    const g = c.createLinearGradient(x,y,x+(across?w:0),y+(across?0:h))
    colors.forEach((tone,i)=>g.addColorStop(i/(colors.length-1),tone))
    rect(x,y,w,h,g)
  }
  function lit(x,y,r,intensity) {
    const g = c.createRadialGradient(x,y,1,x,y,r)
    g.addColorStop(0,'rgba(255,185,85,'+intensity+')')
    g.addColorStop(1,'rgba(235,119,32,0)')
    rect(x-r,y-r,r*2,r*2,g)
  }
  function ellipse(x,y,rx,ry,tone) {
    c.beginPath()
    c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
    c.fillStyle=tone
    c.fill()
  }
  function shelf(x,y,w,h,books) {
    gradient(x,y,w,h,['#280f12','#8e4925','#542219'])
    lit(x+w/2,y+h*.25,w*.8,.26)
    if (books) {
      for(let j=x+5;j<x+w-10;) {
        const sw=4+random()*9, sh=h*(.45+random()*.42)
        rect(j,y+h-sh,sw-1,sh,['#bc6937','#b49351','#32464d','#6a3421','#844432'][Math.floor(random()*5)])
        rect(j,y+h-sh+6,sw-1,1.5,'#f6b466')
        rect(j,y+h-10,sw-1,2,'#e3a051')
        rect(j+sw-2,y+h-sh,1,sh,'#3f1a14')
        j+=sw
      }
    } else {
      for(let j=x+14;j<x+w-8;j+=24) {
        const sh=h*(.34+random()*.35)
        gradient(j-8,y+h-sh,16,sh,['#7d3923','#ffd581','#fff2b8','#9c5432','#62341d'],true)
        rect(j-7,y+h-sh-3,14,4,'#e7923f')
        rect(j-6,y+h-sh/2-3,12,6,'#ffe5b0')
      }
    }
    rect(x,y+h-5,w,5,'#ba6c33')
    rect(x,y+h-1,w,4,'#42180f')
  }
  function sign(title,symbol,bg){
    gradient(0,0,400,400,[bg,'#121d24',bg])
    for(const edge of [13,28]){
      c.lineWidth=edge===13?5:2
      c.strokeStyle='#e5a564'
      c.strokeRect(edge,edge,400-edge*2,400-edge*2)
    }
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ffdc93'
    c.font='italic 52px Georgia,serif'
    c.fillText(symbol,200,89,290)
    c.font='bold 96px Georgia,serif'
    c.fillText(title,200,196,311)
    c.font='36px Georgia,serif'
    c.fillText('L U N A V I A',200,309)
    for(const y of [127,264])rect(89,y,222,2,'#ae794a')
  }
  for(let tile=0;tile<64;tile++) {
    c.save()
    c.translate((tile%8)*side,Math.floor(tile/8)*side)
    c.scale(side/400,side/400)
    c.beginPath();c.rect(0,0,400,400);c.clip()
    if(tile===0)sign('CAFÉ','La Rive','#1d4342')
    if(tile===1)sign('LIBRAIRIE','de la Lune','#264341')
    if(tile===2)sign('PÂTISSERIE','Belle Nuit','#66312e')
    if(tile===3)sign('FLEURISTE','Les Jardins','#325444')
    if(tile>=4&&tile<40){
      gradient(0,0,400,400,['#d1a369','#956036','#e9c891'])
      rect(12,12,376,376,'#172c40')
      rect(22,22,356,356,'#ffdb91')
      rect(25,25,350,350,'#142836')
      c.fillStyle='#ffecca';c.textAlign='center';c.textBaseline='middle'
      c.font='42px Georgia,serif'; c.fillText('L U N A V I A',200,93)
      c.font='bold 161px Georgia,serif'; c.fillText(String(tile),200,241)
      for(const x of [45,355])for(const y of [45,355])ellipse(x,y,7,7,'#dfbb7b')
    }
    if(tile===40||tile===41) {
      rect(0,0,400,400,'#152035')
      for(let row=0;row<14;row++)for(let col=-1;col<11;col++) {
        const x=40*col+(row%2)*20,y=28.57*row
        gradient(x,y,38.9,26.5,tile===40?['#1c2944','#405779','#516483']:['#272d46','#575367','#776779'])
        rect(x,y+25,38,1.7,'#73809b')
        if(random()<.33)rect(x,y,39,27,'#07153039')
      }
    }else if(tile===42) {
      rect(0,0,400,400,'#844c2d')
      for(let i=0;i<5;i++)for(let j=0;j<5;j++) {
        let x=i*80+40,y=j*80+40
        rect(x-39,y-39,78,78,'#cb9e78')
        for(let k=0;k<4;k++) {
          c.save();c.translate(x,y);c.rotate(k*Math.PI/2)
          ellipse(0,17,7,15,'#6b4f42')
          ellipse(0,13,3,7,'#cfac7b')
          ellipse(28,28,6,6,'#725137')
          c.restore()
        }
        ellipse(x,y,8,8,'#d69055')
      }
    }else if(tile===43||tile===44) {
      rect(0,0,400,400,'#3f1e19')
      for(let j=0;j<3;j++)for(let i=0;i<5;i++)shelf(4+j*133,3+i*79,124,76,tile===44 || i%3===0)
      lit(200,135,250,.34)
    }else if(tile===45) {
      rect(0,0,400,400,'#794525')
      for(let i=0;i<5;i++) {
        gradient(i*80+2,0,77,400,['#481f13','#82492b','#412114','#743c22'])
        for(let j=0;j<90;j++) {
          rect(i*80+random()*76,random()*390,1,random()*92,'#efaf6821')
        }
      }
    }else if(tile===46) {
      gradient(0,0,400,400,['#143242','#332d2b','#cca368','#203445','#b1885b','#101d26'])
    }else if(tile===47) {
      rect(0,0,400,400,'#fff')
    }else if(tile===48||tile===49){
      const g=c.createRadialGradient(200,200,0,200,200,198)
      const tint=tile===48?'25,10,19':'255,161,66'
      g.addColorStop(0,'rgba('+tint+',.69)')
      g.addColorStop(.41,'rgba('+tint+',.37)')
      g.addColorStop(1,'rgba('+tint+',0)')
      rect(0,0,400,400,g)
    }else if(tile===50){
      gradient(0,0,400,400,['#050416bc','#4b171332','#230c1000'])
    }else if(tile===51){
      gradient(0,0,400,400,['#08132034','#ffebbd21','#ebeef71c','#ffbe4218','#4f315419'])
      c.fillStyle='#ffffeb10'
      for(const x of [-82,2,232,347]) {
        c.beginPath()
        c.moveTo(x,0);c.lineTo(x+45,0);c.lineTo(x+232,400);c.lineTo(x+187,400);c.fill()
      }
    }else if(tile===52){
      rect(0,0,400,400,'#4a2117')
      for(let j=0;j<6;j++) {
        gradient(67*j+1,0,65,400,['#371811','#674029','#41241d','#35181c'])
      }
      for(let i=0;i<400;i++)rect(random()*400,random()*400,random()*1.4,random()*80,'#f7ac4621')
      lit(200,200,204,.66)
    }else if(tile===53){
      rect(0,0,400,400,'#221b25')
      for(let j=0;j<20;j++)for(let i=0;i<20;i++) {
        const x=20*i+((j%2)*10),y=j*20
        rect(x-2,y-2,5,27,'#c3945c')
        rect(x-1,y-1,3,21,'#f2cd84')
        rect(x-3,y+8,26,5,'#855120')
        rect(x-4,y+9,26,2,'#d6a063')
      }
    }
    if((tile<4||tile>=40&&tile<=45))for(let n=0;n<6500;n++)rect(random()*400,random()*400,1.4,1.2,n%2?'#ffedd616':'#31140a1a')
    c.restore()
  }
  const texture=new T.CanvasTexture(atlas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

const TAU=Math.PI*2
const white=0xffffff, trim=0xdac1a2, gold=0xc1884b, black=0x152337, ink=0x182131
const wood=0x6a3523, oak=0x9c522a, linen=0xffdeb5, lamp=0xffe992
const pine=0x133744, brass=0xc5894e, copper=0x9d5832

// Build indexed faces in spatial batches. Vertex color supplies night shading
// so the warmed shop fronts don't require hundreds of WebGL point lights.
export function houses(scene, plots, glow) {
  let seed=45678
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const facade=facadeWorkshop(scene,glow)
  const atlas=paintAtlas(random)
  const material=new T.MeshBasicMaterial({vertexColors:true,map:atlas,side:T.DoubleSide})
  const decals=material.clone()
  decals.transparent=true
  decals.depthWrite=false
  const overlays={pos:[],rgb:[],uv:[],idx:[]}
  const batches=new Map(), tones=new Map()
  const color=t=>{if(!tones.has(t))tones.set(t,new T.Color(t));return tones.get(t)}
  let batch,sin,cos,ox,oz
  function world(x,y,z){return [ox+cos*x+sin*z,2.5+y,oz+cos*z-sin*x]}
  function lampGlow(x,y,z,size,power=.5,tint='#ffad4c') {
    glow(...world(x,y,z),tint,size,power)
  }
  function quad(a,b,c,d,t=white,tile=47,k=1,u0=0,u1=1,v0=0,v1=1) {
    const {pos,idx,rgb,uv}=batch
    const offset=pos.length/3
    const x0=tile%8,y0=7-Math.floor(tile/8)
    const tone=color(t)
    for(const v of [a,b,c,d]) {
      pos.push(ox+cos*v[0]+sin*v[2],v[1]+2.5,oz+cos*v[2]-sin*v[0])
      rgb.push(tone.r*k,tone.g*k,tone.b*k)
    }
    const x=(x0+.007+.986*u0)/8,y=(y0+.007+.986*v0)/8
    const X=(x0+.007+.986*u1)/8,Y=(y0+.007+.986*v1)/8
    uv.push(x,y,X,y,X,Y,x,Y)
    idx.push(offset,offset+1,offset+2)
    if(c!==d)idx.push(offset,offset+2,offset+3)
  }
  function panel(x,y,z,w,h,t=white,tile=47,k=1) {
    quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],t,tile,k)
  }
  function overlay(x,y,z,w,h,tile=48,vertical=false) {
    const target=batch
    batch=overlays
    if(vertical) panel(x,y,z,w,h,white,tile)
    else horizontal(x,y,z,w,h,white,tile)
    batch=target
  }
  function horizontal(x,y,z,w,d,t=white,tile=47,k=1) {
    quad([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],t,tile,k)
  }
  function block(x,y,z,w,h,d,t,top=t) {
    const X=x+w/2,Y=y+h/2,Z=z+d/2
    x-=w/2;y-=h/2;z-=d/2
    const a=[x,y,Z],b=[X,y,Z],c=[X,Y,Z],D=[x,Y,Z]
    const e=[x,y,z],f=[X,y,z],g=[X,Y,z],i=[x,Y,z]
    quad(a,b,c,D,t,47,.91)
    quad(b,f,g,c,t,47,.53)
    quad(f,e,i,g,t,47,.53)
    quad(e,a,D,i,t,47,.71)
    quad(D,c,g,i,top)
    quad(e,f,b,a,t,47,.27)
  }
  function round(x,y,z,r,h,t,rt=r,n=9,top=t) {
    const center=[x,y+h/2,z],lo=y-h/2,hi=center[1]
    let a=[x,lo,z+r],d=[x,hi,z+rt]
    for(let i=1;i<=n;i++) {
      const angle=i*TAU/n,s=Math.sin(angle),c=Math.cos(angle)
      const b=[x+s*r,lo,z+c*r],C=[x+s*rt,hi,z+c*rt]
      quad(a,b,C,d,t,47,.72+.22*c-.22*s)
      quad(center,d,C,C,top)
      a=b;d=C
    }
  }
  // A small pottery planter with leaf clusters and bright geraniums.
  function pot(x,y,z,r,flowers=0xf46855,detail=true) {
    overlay(x,y+.011,z,r*4.5,r*3.67)
    round(x,y+r*.56,z,r*.74,r*1.12,0x995438,r,16)
    round(x,y+r*.151,z,r*.83,r*.157,0x9f5b3d,r*.81,16)
    round(x,y+r*1.06,z,r*1.06,r*.22,0xc87c53,r*1.06,16,0x532f24)
    if(!detail) {
      round(x,y+r*1.74,z,r*1.31,r,0x2b6649,r*.7,6)
      round(x,y+r*2.2,z,r*.83,.5*r,flowers,r*.31,6)
      return
    }
    for(let i=0;i<54;i++) {
      const a=2.4*i,dx=Math.sin(a),dz=Math.cos(a)
      const high=r*(1.42+.85*random()),R=r*(.66+random()*.71)
      const tip=[x+R*dx,y+high-r*.153,z+R*dz],root=[x+r*.235*dx,y+r*1.14,z+r*.235*dz]
      const edge=dir=>[x+R*.8*dx+dir*r*.236*dz,y+high,z+R*.8*dz-dir*r*.236*dx]
      const ridge=[x+R*.781*dx,y+high+r*.117,z+R*.781*dz]
      const shade=[0x315333,0x557f40,0x2f5639,0x678343][i%4]
      quad(root,edge(1),tip,ridge,shade)
      quad(root,edge(-1),tip,ridge,shade,47,.68)
    }
    for(let i=0;i<23;i++) {
      const a=i*2.4,R=r*Math.sqrt(i/23)*1.08
      const X=x+Math.sin(a)*R,Y=y+r*(2.53+random()*.369)-R*.629,Z=z+Math.cos(a)*R
      for(let j=0;j<6;j++){
        const theta=j*TAU/6,dx=Math.cos(theta)*r*.192,dz=Math.sin(theta)*r*.192
        quad([X,Y,Z],[X+dx*.5-dz*.64,Y+r*.116,Z+dz*.5+dx*.64],
          [X+dx,Y+r*(.102+random()*.155),Z+dz],
          [X+dx*.5+dz*.64,Y+r*.121,Z+dz*.5-dx*.64],
          i%3?flowers:0xe95e53,47,.64+.58*random())
      }
      const u=r*.057
      horizontal(X,Y+.124*r,Z,u*2,u*2,0xffb437)
    }
  }
  function bistroTable(x,z,indoor) {
    const y=indoor?.05:0
    overlay(x,y+.013,z,3.4,1.9)
    overlay(x,y+.016,z,1.39,1.39)
    // Table with a pedestal foot and brass lip.
    round(x,y+.045,z,.29,.09,0x211c20,.23)
    round(x,y+.41,z,.053,.68,0x393039,.048)
    round(x,y+.744,z,.5,.071,0xad753e,.5,18,0xe3c4a7)
    round(x,y+.788,z,.48,.022,0xead2b7,.48,18)
    for(const side of [-1,1]) {
      const cx=x+.87*side
      overlay(cx,y+.012,z,.89,.79)
      for(const i of [-1,1])for(const j of [-1,1]) {
        block(cx+i*.188,y+.22,z+j*.188,.032,.43,.032,0xab6f40)
      }
      round(cx,y+.45,z,.278,.068,0x995a31,.26,10,0xc9996b)
      // Woven backs.
      for(const i of [-1,1])block(cx+.2*side,y+.695,z+i*.214,.034,.54,.034,oak)
      block(cx+.23*side,y+.953,z,.064,.064,.48,0xaf6734)
      const u=cx+.216*side
      quad([u,y+.628,z-.201],[u,y+.628,z+.201],[u,y+.936,z+.201],[u,y+.936,z-.201],white,53)
      block(u,y+.615,z,.046,.051,.468,oak)
      round(x+.28*side,y+.82,z-.03,.126,.014,0xa57950,.126,10,linen)
      round(x+.28*side,y+.877,z-.03,.057,.109,0xffe8c9,.089,10,0x72391e)
    }
    round(x,y+.845,z+.15,.068,.09,brass,.039)
    round(x,y+.941,z+.15,.089,.138,0xffd27a,.071,10,lamp)
    if(indoor)pot(x,y+.81,z-.16,.089,0xf68452)
    lampGlow(x,y+.95,z+.15,.94,.47)
  }
  function pendant(x,y,z) {
    round(x,(y+4.12)/2,z,.015,4.12-y,0x2c1c1b,.016,6)
    round(x,y+.08,z,.088,.15,brass,.053,10)
    round(x,y-.07,z,.268,.2,brass,.103,16)
    round(x,y-.168,z,.274,.032,0xf1bf70,.266,16)
    round(x,y-.209,z,.127,.071,lamp,.174,12)
    lampGlow(x,y-.25,z,2.53,.85)
  }
  function interior(w,d) {
    const front=d/2,W=w/2
    // Tile floor, ceiling beams, brass lamps and walnut bookcases.
    for(let x=0;x<8;x++)for(let z=0;z<6;z++) {
      const cx=(x+.5)*w/8-W,cz=(z+.5)*d/6-front
      horizontal(cx,.041,cz,w/8,d/6,0xe8b89a,42,.63)
    }
    // Keep the full-width stairwell and landing clear at the rear.
    // A pair of short, freestanding walnut bookcases between the side windows.
    for(const side of [-1,1])for(const k of [-1,1]){
      const x=side*(W-.458),z=k*1.96
      block(x+.138*side,1.55,z,.205,3.03,1.53,0x48211a)
      quad([x,.4,z-.718],[x,.4,z+.718],[x,2.942,z+.718],[x,2.942,z-.718],white,k===1?43:44)
      block(x,3.011,z,.407,.141,1.662,oak)
      block(x,.233,z,.423,.371,1.644,pine)
      for(let j=0;j<=5;j++)block(x, .391+.511*j,z,.263,.029,1.51,gold)
      for(const u of [-1,1])block(x,1.522,z+.789*u,.321,3.04,.119,wood)
    }
    block(3.87,.56,.851,1.18,1.05,6.06,0x613122)
    block(3.87,1.097,.851,1.34,.116,6.22,0xa96a42,0xd2935d)
    for(let z=-1.747;z<3.69;z+=.863){
      overlay(3.34,.046,z,1.82,2.42)
      block(3.267,.58,z,.022,.81,.79,0xb06f3e)
      block(3.247,.58,z,.024,.74,.71,0x622e1e)
    }
    // Polished coffee machine, groups, handles and cup rail.
    block(4.02,1.23,1.5,.84,.12,1.69,0xb48860)
    block(4.3,1.58,1.5,.25,.69,1.65,0x5b493e)
    block(4.03,1.88,1.5,.81,.32,1.72,0xd6af8a)
    quad([3.619,1.733,.64],[3.619,1.733,2.36],[3.619,2.036,2.36],[3.619,2.036,.64],white,46)
    for(let i=0;i<3;i++) {
      const z=1+i*.5
      round(3.86,1.67,z,.115,.097,0x654733)
      block(3.73,1.67,z,.35,.06,.061,0x302124)
      round(3.92,1.376,z,.094,.154,linen,.137)
      round(3.94,2.14,z,.091,.183,0xffe2bd,.131)
      round(4.22,2.14,z,.091,.183,0xffe2bd,.131)
    }
    // Patisserie vitrine.
    for(let i=0;i<2;i++){
      const level=1.19+i*.364
      block(3.87,level,-.557,1.025,.042,1.99,brass,0xebcca2)
      for(let j=-2;j<3;j++) {
        for(let k=-1;k<2;k++) {
          const x=3.87+k*.305,z=-.55+j*.364
          round(x,level+.063,z,.132,.08,0xd67b2d,.113,10,0xffd476)
          round(x,level+.124,z,.092,.046,0xffedd0,.069)
          round(x,level+.164,z,.046,.06,i?0xb8242f:0x432535,.032,6)
        }
      }
    }
    for(const x of [3.36,4.38])for(const z of [-1.55,.44])block(x,1.55,z,.027,.77,.028,brass)
    block(3.88,1.92,-.555,1.08,.07,2.06,oak,wood)
    for(let x=-5;x<6;x+=4.2)for(let z=-2.5;z<5;z+=3.27) {
      pendant(x,2.94,z)
      overlay(x,.043,z,4.15,4.05,49)
    }
    for(let j=-3;j<=3;j++)overlay(j*2,.049,front-.08,3.8,1.21)
    bistroTable(-4.78,4.02,true)
    bistroTable(-3.15,.45,true)
    bistroTable(-5.87,-1.57,true)
    pot(-6.81,.052,4.9,.45)
    pot(3.91,1.17,3.01,.164)
    // Counter return, behind the entry windows.
    block(5.74,.59,3.44,2.51,1.1,.82,wood,brass)
  }
  function awning(z,w,tint,stripes) {
    const a=w/2, run=1.76
    const count=stripes?17:7
    for(let j=0;j<count;j++) {
      const l=j*w/count-a,r=l+w/count,t=stripes&&j%2?0xecd4a7:tint
      quad([l,3.1,z+run],[r,3.1,z+run],[r,3.94,z],[l,3.94,z],t,47,j%2?1:.91)
      panel((l+r)/2,2.98,z+run,w/count,.25,t,47,.72)
    }
    block(0,3.1,z+run,w+.04,.044,.045,brass)
    block(0,3.91,z,w+.04,.078,.093,gold)
    for(const x of [-a,a]) {
      quad([x,2.42,z],[x,2.49,z],[x,3.125,z+run],[x,3.044,z+run],brass)
      quad([x,3.06,z+run],[x,3.12,z+run],[x,3.99,z],[x,3.92,z],gold)
    }
  }
  function sconce(x,z) {
    overlay(x,2.22,z+.233,2.12,3.91,49,true)
    block(x,2.88,z+.21,.073,.075,.44,black)
    round(x,2.71,z+.43,.09,.295,black,.03,6)
    round(x,2.53,z+.43,.247,.145,0x382521,.077,6)
    round(x,2.217,z+.43,.144,.48,lamp,.206,6,0xffc154)
    round(x,1.94,z+.43,.072,.117,0x815937,.168,6)
    lampGlow(x,2.271,z+.6,3.6,.82)
  }
  function bicycle(x,z) {
    // Side-on bicycle, against the wall between the pots and the bistro tables.
    const steel=0x9c9786,enamel=0x114449
    const point=(sx,y,depth=0)=>[x+sx,y,z+depth]
    function rod(a,b,r,tone,depth=0) {
      const len=Math.hypot(a[1]-b[1],a[0]-b[0])
      const dx=(a[1]-b[1])*r/len,dy=(b[0]-a[0])*r/len
      quad(point(a[0]-dx,a[1]-dy,depth),point(b[0]-dx,b[1]-dy,depth),
        point(b[0]+dx,b[1]+dy,depth),point(a[0]+dx,a[1]+dy,depth),tone)
    }
    for(const hub of [-.587,.587]) {
      const xy=(j,r)=>[hub+r*Math.sin(TAU*j/36),.37+r*Math.cos(TAU*j/36)]
      for(let i=0;i<36;i++) {
        rod(xy(i,.34),xy(i+1,.34),.022,0x151921)
        rod(xy(i,.313),xy(i+1,.313),.011,steel)
        if(i%2)rod([hub,.37],xy(i,.307),.0037,steel)
      }
      block(x+hub,.37,z,.061,.061,.087,gold)
      overlay(x+hub,.012,z,.45,.21)
    }
    const front=[-.587,.37],back=[.587,.37],saddle=[.183,1.058],chain=[.07,.33]
    const head=[-.46,.951]
    for(const [a,b] of [[front,head],[head,saddle],[saddle,chain],[chain,back],[saddle,back],[head,chain]]){
      rod(a,b,.027,enamel,.047)
    }
    rod(head,[-.406,1.188],.019,steel,.05)
    rod([-.406,1.188],[-.269,1.231],.014,steel,.05)
    block(x-.269,1.231,z,.043,.038,.553,0xb48863)
    for(const i of [-1,1])block(x-.269,1.231,z+i*.245,.052,.05,.099,wood)
    block(x+.203,1.081,z,.267,.077,.19,wood,oak)
    block(x+.02,.273,z+.075,.086,.033,.151,ink)
    block(x+.134,.451,z-.075,.088,.032,.151,ink)
    block(x-.697,.931,z,.367,.282,.286,0x784825)
    panel(x-.697,.931,z+.144,.361,.276,white,53)
    block(x-.697,1.084,z,.388,.034,.302,0xc0864e,0x53301c)
    round(x-.797,.823,z,.066,.123,lamp,.066,8)
    lampGlow(x-.8,.817,z+.063,.345,.29)
  }
  function bayWindow(z) {
    // Curved French iron balcony below a copper half-dome. The full glazed
    // door behind it is part of the standard room's opening geometry.
    const radius=1.536, base=4.512, high=7.323, edges=17
    const p=(j,h,r=radius)=>[r*Math.sin(Math.PI*(j/edges-.5)),h,z+r*Math.cos(Math.PI*(j/edges-.5))]
    for(let j=0;j<edges;j++){
      const a=p(j,base),b=p(j+1,base)
      block(a[0],base+.579,a[2],.046,1.087,.041,ink)
      for(const h of [base+.172,base+1.066]){
        quad(p(j,h-.041,radius+.016),p(j+1,h-.041,radius+.016),
          p(j+1,h+.036,radius+.016),p(j,h+.036,radius+.016),h>base+.24?brass:ink)
      }
      quad(p(j,high,1.701),p(j+1,high,1.701),p(j+1,high+.43,1.23),p(j,high+.43,1.23),copper,47,.51+.051*j)
      const apex=[0,high+.714,z]
      quad(p(j,high+.43,1.23),p(j+1,high+.43,1.23),apex,apex,brass,47,.54+.04*j)
      quad(p(j,high+.43,1.265),p(j+1,high+.43,1.265),p(j+1,high+.47,1.225),p(j,high+.47,1.225),gold)
      quad(a,b,p(j+1,base+.116),p(j,base+.116),trim)
      const o=[0,base+.116,z]
      quad(p(j,base+.116),p(j+1,base+.116),o,o,0x6d4437)
    }
    for(const dir of [-1,1])round(dir*radius,(base+high)/2,z,.053,high-base,brass,.055,9)
  }
  function cafeFront(w,d) {
    const z=d/2
    interior(w,d)
    bicycle(w*.338,z+.437)
    for(const side of [-1,1]) {
      block(side*(w/2-.53),2.14,z-.09,1.06,4.27,.23,trim)
      sconce(side*(w/2-.57),z)
      pot(side*(w/2-.92),.05,z+.94,.39,0xf3876e)
      const span=(w/2-2.26)
      for(let i=0;i<=4;i++) {
        block(side*(1.19+i*span/4),1.91,z,.115,3.8,.204,pine)
      }
      const xc=side*(1.19+span/2)
      block(xc,.32,z,span,.61,.19,pine)
      block(xc,.64,z,span+.09,.09,.28,gold)
      block(xc,2.72,z,span,.126,.21,pine)
      overlay(xc,1.689,z,span,1.94,51,true)
      block(xc,3.2,z,span,.84,.13,0x294958)
      for(let i=0;i<4;i++) {
        const x=side*(1.19+(i+.5)*span/4)
        panel(x,.33,z+.105,span/4-.19,.37,0x0a2633)
        panel(x,.33,z+.11,span/4-.27,.29,0x1a3840)
      }
      block(side*1.17,1.92,z,.204,3.84,.37,pine)
      // Open doors on both sides, parallel to the entrance path.
      block(side*1.08,.32,z-.573,.085,.625,1.15,pine)
      block(side*1.08,2.641,z-.573,.089,.116,1.15,pine)
      block(side*1.08,1.392,z-1.13,.12,2.625,.064,pine)
      block(side*1.012,1.16,z-1.017,.048,.493,.056,brass)
      bistroTable(side*3.77,z+1.658,false)
      pot(side*1.83,.03,z+.58,.224,0xff9166)
    }
    block(0,3.77,z,w-1.89,1.071,.218,pine)
    block(0,2.76,z,2.32,.188,.261,pine)
    awning(z+.168,w-2.78,0x21434f,false)
  }
  function balcony(x,y,z,width,rich) {
    block(x,y+.21,z+.305,width+.24,.162,.713,0x876e62,0xc59d7a)
    const bars=rich?12:6
    for(let i=0;i<=bars;i++) {
      const bx=x+width*(i/bars-.5)
      block(bx,y+.736,z+.569,.04,.914,.043,ink)
    }
    block(x,y+1.2,z+.569,width+.13,.069,.073,black,0xbf8956)
    if(!rich)return
    for(const side of [-1,1]) {
      block(x+side*width/2,y+1.2,z+.29,.077,.074,.556,black,gold)
      for(let i=0;i<2;i++)block(x+side*width/2,y+.735,z+.24*i+.104,.04,.92,.04,ink)
    }
    block(x,y+.824,z+.535,width*.61,.261,.391,0x2e3031,0x49352c)
    for(let i=0;i<8;i++) {
      const px=x+(i-3.5)*width*.077
      const Y=y+1.043+random()*.105
      round(px,Y,z+.55,.186,.211,0x325137,.169,5)
      round(px,Y+.156,z+.536,.143,.132,i%2?0x9d2637:0xe4544c,.107,5,0xff795f)
    }
  }
  function controlsAndSign(w,z,store) {
    const code=['cafe','book','bakery','flower'].indexOf(store)
    const x=w*.5-.324
    const arm=z+1.002
    block(x,3.593,arm,.053,.053,2.061,ink,brass)
    block(x,3.529,z+.061,.147,.309,.124,brass)
    for(const side of [-1,1]) {
      const q=arm+side*.413
      block(x,3.376,q,.026,.411,.025,brass)
    }
    block(x,2.839,arm,.078,.889,1.185,0x835531,brass)
    for(const side of [-1,1]){
      const X=x+.041*side
      const a=arm+.564*side,b=arm-.564*side
      quad([X,2.417,a],[X,2.417,b],[X,3.249,b],[X,3.249,a],white,code)
    }
    for(const side of [-1,1]) {
      const X=side*2.24
      block(X,3.033,z+.362,.048,.413,.043,brass)
      round(X,2.838,z+.362,.211,.152,brass,.063,14)
      round(X,2.743,z+.362,.127,.058,lamp,.169,12)
      lampGlow(X,2.69,z+.435,2.31,.612)
    }
  }
  function display(w,z,store) {
    // Keep the first metre behind the street glass for real shop displays.
    // This layout intentionally leaves gaps and a view into the rooms.
    const width=w*.5-2.235
    const depth=z-.588
    for(const side of [-1,1]){
      const x=side*(1.479+width*.5)
      block(x,.345,depth,width,.581,.691,pine)
      block(x,.651,depth,width+.066,.059,.768,brass,0xbd8056)
      for(const edge of [-1,1]){
        block(x+edge*width*.491,1.152,depth,.046,1.019,.471,oak)
      }
      if(store==='book') {
        const covers=[0x7d3021,0xb57436,0x387378,0x294554,0x803b2b,0x55633d,0xac774c,0x6b3832,0x872c3b]
        for(let row=0;row<3;row++){
          const y=.71+row*.343
          block(x,y-.025,depth,width,.046,.509,oak,0xe1a36e)
          for(let i=-width*.48;i<width*.46;){
            const sw=.039+random()*.076,sh=.182+.127*random()
            const cover=covers[Math.floor(random()*covers.length)]
            const spine=depth+.148+.054*random()
            block(x+i+sw*.5,y+sh*.5,spine-.121,sw-.005,sh,.239,cover,0xe8d4a3)
            for(const j of [.03,sh-.036])panel(x+i+sw*.5,y+j,spine+.001,sw-.011,.007,0xdfb97e)
            panel(x+i+sw*.5,y+sh*.565,spine+.001,sw*.54,.032,0xd9ae69)
            i+=sw+.003
          }
        }
        block(x,1.718,depth,width,.041,.498,wood,brass)
      }else if(store==='bakery'){
        for(let row=0;row<3;row++) {
          const y=.717+.306*row
          block(x,y-.013,depth,width,.026,.548,brass,0xf9e3be)
          for(let i=0;i<9;i++) {
            const X=x+width*(i-4)*.108
            const sauce=(i+row)%3
            round(X,y+.059,depth,.135,.096,0xb76c2d,.119,11,sauce?0xf8ae4e:0x773424)
            round(X,y+.123,depth,.098,.041,sauce?0xf2bc79:0x502015,.085,12,sauce?0xffedbd:0x78361f)
            for(let berry=0;berry<3;berry++){
              round(X+.056*Math.sin(berry*TAU/3),y+.164,depth+.054*Math.cos(berry*TAU/3),
                .037,.052,sauce===2?0x464374:0xcc2937,.024,7,sauce===2?0x736da1:0xff7656)
            }
          }
        }
      }else{
        for(let i=0;i<6;i++) {
          const X=x+width*(i-2.5)/6
          const y=.689+.14*(i%2)
          if(i%2)round(X,y-.071,depth,.246,.142,wood,.247,12,oak)
          pot(X,y,depth,.193+random()*.043,i%3===0?0xffb395:i%3===1?0xff7294:0xffde74)
        }
      }
      for(const j of [-1,0,1]){
        const X=x+j*width*.339
        pendant(X,2.418,depth)
        lampGlow(X,1.413,depth+.318,2.28,.31)
        overlay(X,1.26,z-.154,width*.886,1.43,49,true)
      }
    }
  }
  function face(w,z,h,store) {
    if(store==='home'){
      const x=1.491
      const code=4+Math.abs(Math.round(oz*3+ox))%36
      block(x,1.537,z+.038,.319,.264,.067,brass)
      panel(x,1.537,z+.074,.312,.258,white,code)
      for(const side of [-1,1]){
        overlay(side*1.452,2.219,z+.028,1.9,3.17,49,true)
        overlay(side*1.281,.042,z+.512,.947,1.406)
      }
      return
    }
    const cafe=store==='cafe'
    controlsAndSign(w,z,store)
    if(cafe)cafeFront(w,z*2)
    else {
      display(w,z,store)
      overlay(0,3.67,z+.282,w,1.26,50,true)
      if(store==='book')bayWindow(z)
      const tint=store==='book'?0x274749:store==='bakery'?0x9a3d31:0x426950
      awning(z+.296,w-1.156,tint,store==='flower')
      for(const side of [-1,1]){
        sconce(side*(w/2-.44),z)
        pot(side*(w/2-.94),.05,z+.896,.42,side===1?0xff9980:0xdf5343)
        if(store==='flower') {
          for(let i=1;i<=3;i++)pot(side*(w/2-.94-i*.79),.04,z+.79,.281,i%2?0xe55e79:0xeaac57,true)
        }
      }
    }
    if(h>4.4)for(let j=-1;j<=1;j++){
      if(!j&&store==='book')continue
      balcony(j*w/3,4.3,z,2.154,cafe)
    }
    for(const side of [-1,1]) {
      const x=side*(w*.5-.247)
      block(x,h*.5,z+.076,.282,h,.114,0xb09274,trim)
      block(x*.961,h*.5,z+.155,.081,h,.079,copper,gold)
      for(let j=1;j<h;j+=1.53)block(x*.961,j,z+.152,.122,.068,.093,brass)
    }
    for(let j=0;j<Math.floor(w*1.58);j++)block(-w*.5+.371+j*.627,h-.313,z+.13,.183,.208,.244,0xb89e88)
  }
  // The mansard skin is split around each dormer, including the two cheek
  // returns; no solid roof or cornice spans the glass or the rear stair.
  function dormer(x,base,z,rich,rise,inset) {
    const w=2.06,h=2.502,cap=rich?trim:0x998d86
    const plane=z+.071
    const lip=(y)=>z+.215-inset*y/rise
    const left=x-w*.5,right=x+w*.5
    panel(x,base+.249,plane,w,.498,cap)
    panel(x,base+h-.114,plane,w,.228,cap)
    for(const dir of [-1,1]){
      const X=x+dir*w*.5
      quad([X,base,plane],[X,base,lip(0)],[X,base+h,lip(h)],[X,base+h,plane],cap,47,dir>0?.47:.72)
      block(x+dir*.911,base+1.253,plane-.021,.244,h,.149,cap,trim)
      block(x+dir*.873,base+2.137,plane+.062,.244,.127,.182,trim)
    }
    facade.atticWindow(x,base+1.383,plane,1.578,1.769)
    block(x,base+.448,plane,w+.188,.125,.287,cap)
    block(x,base+h,plane-.067,w+.156,.134,.289,cap)
    const a=[left-.109,base+h,plane+.127],b=[right+.109,base+h,plane+.127],q=[x,base+h+.506,plane+.127]
    quad(a,b,q,q,cap)
    const top=[x,base+h+.548,plane+.166],back=[x,base+h+.541,z-1.86]
    quad([left-.139,base+h+.026,plane+.166],top,back,[left-.139,base+h+.026,z-1.86],white,40,.8)
    quad(top,[right+.139,base+h+.026,plane+.166],[right+.139,base+h+.026,z-1.86],back,white,40)
    horizontal(x,base+h-.027,(lip(h)+plane)*.5,w,plane-lip(h),0x87664c)
    if(rich)round(x,base+h+.717,plane+.117,.091,.314,brass,.024,6)
  }
  function roofFace(w,z,base,rise,inset,tile,brightness,showDormers,rich){
    const edge=w*.5+.215
    const cut=showDormers?w*.245:0
    const edges=showDormers?[-edge,-cut-1.03,-cut+1.03,0,cut-1.03,cut+1.03,edge]:[-edge,-edge/3,edge/3,edge]
    const point=(x,f)=>[Math.sign(x)*Math.min(Math.abs(x),edge-f*inset),base+rise*f,z+.215-inset*f]
    for(let j=0;j<edges.length-1;j++){
      const a=edges[j],b=edges[j+1]
      const lower=showDormers&&(j===1||j===4)?2.502/rise:0
      quad(point(a,lower),point(b,lower),point(b,1),point(a,1),white,tile,brightness,0,Math.min(1,(b-a)/3.86),lower,1)
    }
    if(showDormers)for(const dir of [-1,1])dormer(cut*dir,base,z,rich,rise,inset)
  }
  for(const plot of plots) {
    const {x,z,yaw,w,d,floors,style='home'}=plot
    const key=style==='cafe'?'interior':Math.floor(x/72)+':'+Math.floor(z/72)
    if(!batches.has(key))batches.set(key,{pos:[],rgb:[],uv:[],idx:[]})
    batch=batches.get(key)
    ox=x;oz=z
    sin=Math.sin(yaw);cos=Math.cos(yaw)
    const shop=style!=='home',isCafe=style==='cafe'
    const p=isCafe?0:style==='flower'?3:style==='book'?1:style==='bakery'?2:Math.floor(random()*5)
    facade.begin(plot,p)
    const n=isCafe?1:Math.max((floors||3)-2,0)
    const h=4.3+n*3.45
    const tile=shop||random()<.83?40:41
    const profile=shop?0:Math.floor(random()*4)
    const base=h+.33,rise=3.532,inset=2
    const t=shop?trim:0x9d9080
    for(let i=0;i<4;i++) {
      const angle=yaw+Math.PI*i*.5
      sin=Math.sin(angle);cos=Math.cos(angle)
      const width=i%2?d:w,dist=i%2?w/2:d/2
      const light=i===0&&shop?1:.68-.139*sin+.093*cos
      facade.wall(width,dist,h,i,angle,light)
      if(i===0)face(width,dist,h,style)
      roofFace(width,dist,base,rise,inset,tile,.89-.204*sin+.096*cos,i===0||i===2,i===0&&shop)
    }
    sin=Math.sin(yaw);cos=Math.cos(yaw)
    // Perimeter only. Floor slabs, their stair openings and ceilings
    // are provided by apartments.js.
    for(const dir of [-1,1]){
      block(0,h+.089,dir*d*.5,w+.596,.213,.627,t)
      block(dir*w*.5,h+.089,0,.627,.213,d-.46,t)
      block(0,h+.249,dir*d*.5,w+.544,.177,.561,shop?copper:0x64585d,gold)
      block(dir*w*.5,h+.249,0,.561,.177,d-.436,shop?copper:0x64585d,gold)
    }
    const top=base+rise
    const aw=w+2*(.215-inset),ad=d+2*(.215-inset)
    block(0,top,0,aw+.155,.12,ad+.155,shop?brass:0x46506a,ink)
    const cols=Math.ceil(aw/4),rows=Math.ceil(ad/4)
    if(profile===2||profile===3) {
      const ridge=top+(profile===2?1.12:1.71)
      block(0,ridge,0,aw+.04,.101,.125,0x7a736f)
      for(let j=0;j<cols;j++) {
        const left=(j-cols*.5)*aw/cols, right=left+aw/cols
        for(const dir of [-1,1]) {
          quad([left,top+.07,dir*ad*.5],[right,top+.07,dir*ad*.5],[right,ridge,0],[left,ridge,0],white,tile,.65+dir*.22)
        }
      }
      for(const dir of [-1,1]){
        const px=dir*aw*.5,p=[px,ridge,0]
        quad([px,top+.05,-ad*.5],[px,top+.05,ad*.5],p,p,0x606277)
      }
    }else {
      for(let j=0;j<cols;j++)for(let k=0;k<rows;k++) {
        horizontal((j+.5-cols/2)*aw/cols,top+.065,(k+.5-rows/2)*ad/rows,aw/cols,ad/rows,white,tile,.635)
      }
    }
    for(const i of [-1,1]) {
      const px=i*(aw*.5-.879),pz=ad*(i===-1?-.28:.23)
      const ch=top+.92+random()*.557+(profile>=2?.93:0)
      block(px,top+.059,pz,1.396,.221,1.033,0x3d465e)
      block(px,(ch+top)*.5,pz,1.086,ch-top,.747,0x998379)
      block(px,ch,pz,1.327,.161,.934,t)
      for(const s of [-1,1])round(px+.236*s,ch+.291,pz,.145,.438,0x99513a,.15,6,0x2b2632)
    }
  }

  const updateFacades=facade.commit()
  batches.set('Contact shading',overlays)
  for(const [key,{pos,idx,uv,rgb}] of batches) {
    if(!pos.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,pos===overlays.pos?decals:material)
    mesh.name='Lunavia / Quay '+key
    scene.add(mesh)
  }
  return updateFacades
}
