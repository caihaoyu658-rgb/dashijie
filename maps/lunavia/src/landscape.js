import {paving} from './paving.js'
import {beacon} from './beacon.js'
import {pavilion} from './pavilion.js'
import {skyline} from './skyline.js'
import {leaves} from './foliage.js'
import {marina} from './marina.js'
import * as T from 'three'
import {seed,canvasMap,primitives} from './graphics.js'

const {sin,cos,PI,max,min,abs,sqrt,hypot}=Math, tau=PI*2
const ground=2.5
export const islandWidth=z=>44*max(0,1-(z/78)**2)**.77
export const islandAxis=z=>-.214*z
export function coast(z,side){
  return side*(91+11*(min(abs(z),96)/96)**2+(side>0?3:-4)*sin(z*PI/96)**2+min(38,max(0,z-99))*.13-18*sin(min(1,max(0,abs(z)-106)/74)*PI*.5)**2+max(0,abs(z)-172)**1.2*.058)
}
export function height(x,z){
  const hill=max(0,1-((x-154)/63)**2-((z+61)/63)**2)
  const outer=min(1,max(0,(abs(x)-198)/96,(abs(z)-156)/96))
  return ground+min(31,hill**1.62*32.5)+min(1,max(0,(abs(x)-100)/110))*outer**2*(17+10*sin(x*.043+z*.035)+4*cos(z*.103)+2*sin(x*.21))
}

// UVs follow real-world coordinates. Paths, pools of light and soft contact
// shadows are baked once into ground albedo, including on curved park slopes.
function surface(scene,side){
  const island=!side, n=island?144:256, cols=island?2:96
  const range=island?78:320, span=island?170:400, start=side<0?-360:side>0?30:-85
  const texSize=island?1536:3072, depth=island?170:404
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=texSize
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.scale(texSize/span,texSize/depth)
  ctx.translate(-start,depth/2)
  const aux=document.createElement('canvas')
  aux.width=aux.height=island?1024:2048
  const mask=aux.getContext('2d',{willReadFrequently:true})
  mask.scale(aux.width/span,aux.height/depth)
  mask.translate(-start,depth/2)
  mask.fillStyle='#000'
  mask.fillRect(start,-depth/2,span,depth)
  mask.lineCap=mask.lineJoin='round'
  ctx.fillStyle='#163d38';ctx.fillRect(start,-depth/2,span,depth)
  ctx.lineCap=ctx.lineJoin='round'
  function line(path,width,color,dash=[]){
    if(!dash.length){
      mask.beginPath()
      for(const [x,z] of path)mask.lineTo(x,z)
      mask.lineWidth=width;mask.strokeStyle=color==='#303545'?'#0f0':'#f00';mask.stroke()
    }
    ctx.beginPath();ctx.setLineDash(dash)
    for(const [x,z] of path)ctx.lineTo(x,z)
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([])
  }
  function disk(x,z,r,color){
    if(typeof color==='string'){mask.beginPath();mask.arc(x,z,r,0,tau);mask.fillStyle='#f00';mask.fill()}
    ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fillStyle=color;ctx.fill()
  }
  function pool(x,z,r,lit=true,alpha=1){
    const g=ctx.createRadialGradient(x,z,0,x,z,r)
    const rgb=lit?'255,165,58':'3,8,19'
    g.addColorStop(0,'rgba('+rgb+','+alpha+')')
    g.addColorStop(.39,'rgba('+rgb+','+alpha*.57+')')
    g.addColorStop(1,'rgba('+rgb+',0)')
    disk(x,z,r,g)
  }
  const tex=canvasMap(canvas),p=[],uv=[],idx=[],edges=[[],[]]
  for(let i=0;i<=n;i++){
    const z=(i/n*2-1)*range
    const a=island?islandAxis(z)-islandWidth(z):coast(z,side)
    const b=island?islandAxis(z)+islandWidth(z):side*max(500,abs(a)+10)
    edges[0].push([a,z]);edges[1].push([b,z])
    for(let j=0;j<=cols;j++){
      const x=a+(b-a)*j/cols
      p.push(x,island?ground:height(x,z),z)
      uv.push((x-start)/span,.5-z/depth)
      let k=i*(cols+1)+j
      if(i<n&&j<cols)idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(idx)
  const material=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})
  const zones=new T.CanvasTexture(aux)
  zones.anisotropy=8
  paving(material,zones)
  scene.add(new T.Mesh(geometry,material))
  const edge=island?[...edges[0],...edges[1].reverse()]:edges[0]
  const wall=[],color=[]
  let length=0
  for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1],[xx,zz]=edge[i]
    const len=hypot(xx-x,zz-z)
    const add=(a,b,c,u)=>{wall.push(a,b,c);color.push(u,b)}
    const y1=height(x,z),y2=height(xx,zz)
    add(x,-.15,z,length);add(xx,-.15,zz,length+len);add(x,y1,z,length)
    add(xx,y2,zz,length+len);add(x,y1,z,length);add(xx,-.15,zz,length+len)
    length+=len
  }
  const gw=new T.BufferGeometry()
  gw.setAttribute('position',new T.Float32BufferAttribute(wall,3))
  gw.setAttribute('uv',new T.Float32BufferAttribute(color,2))
  const wm=new T.MeshBasicMaterial({side:T.DoubleSide})
  wm.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 stone;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stone=uv;')
    s.fragmentShader='varying vec2 stone;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    vec2 st=stone*vec2(.72,2.);
    st.x+=mod(floor(st.y),2.)*.5;
    float h=fract(sin(dot(floor(st),vec2(32.53,13.83)))*2342.413);
    vec2 m=smoothstep(vec2(.01),vec2(.065),fract(st));
    float lamp=pow(.5+.5*cos(6.28318*stone.x/12.),5.)*smoothstep(.2,2.6,stone.y);
    diffuseColor.rgb=(vec3(.048,.062,.098)*(.8+h*.42)+vec3(.48,.2,.039)*lamp)*(.62+.38*m.x*m.y)*smoothstep(-.45,2.,stone.y);
    if(stone.y>2.27)diffuseColor.rgb+=vec3(.15,.16,.19);
    `)
  }
  scene.add(new T.Mesh(gw,wm))
  return {ctx,line,disk,edge,pool,mask}
}

export const cafe={x:114,z:57,w:16,d:12,yaw:-PI/2,style:'cafe',floors:3}

export function landscape(scene,glow,props=[]){
  const rng=seed(866),{box,cyl,ball}=primitives(scene)
  const {crown,draw}=leaves(scene,rng)
  const plots=[]
  let land
  const sand='#80756e',pale='#bbb0a1',road='#303545'
  const gold=0xff9223, ivory=0xffeec2, bronze=0x705440
  const grass=[0x187357,0x1d725a,0x2a8660,0x337d4b,0x22624b,0x4d8543,0x206154]
  function tree(x,z,r=2.5,flower=false){
    const y=height(x,z)
    props.push({x,z,r:.09*r+.04})
    land.pool(x+.55,z,r*1.85,false,.9)
    const c=flower?0xcf7a9a:grass[Math.floor(rng()*grass.length)]
    cyl(x,y+.54*r,z,.09*r,1.42*r,0x644034,true,.55,6)
    crown(x,y+1.7*r,z,r,c,.94+rng()*.41)
  }
  function shrub(x,z,r=1,flowers=false){
    land.pool(x,z,r*1.48,false,.7)
    crown(x,height(x,z)+r*.51,z,r,flowers?0xe491a7:0x408346,.72)
  }
  function lamp(x,z,small=false){
    const y=height(x,z),h=small?1.04:4.25,r=small?.18:.32
    props.push({x,z,r:small?.18:.28})
    land.pool(x,z,small?3.8:7,true,.86)
    cyl(x,y+.13,z,r,.34,bronze,true,.86,8)
    cyl(x,y+h*.48,z,.11,h*.9,0x2f292a,true,.69,8)
    cyl(x,y+h-.42,z,r*1.14,.2,bronze,true,1.25,6)
    cyl(x,y+h,z,r,small?.42:.73,ivory,false,1.26,6)
    cyl(x,y+h+(small?.33:.55),z,r*1.65,small?.19:.39,bronze,true,.14,6)
    if(!small){
      for(const s of [-1,1]) for(const t of [-1,1])box(x+s*.231,y+h,z+t*.231,.038,.8,.038,bronze)
      const gilded=0xc79342
      cyl(x,y+h+.83,z,.075,.22,bronze)
      cyl(x,y+h+.37,z,.438,.065,gilded,true,1.04,8)
      cyl(x,y+.443,z,.225,.42,bronze,true,.82,12)
      cyl(x,y+.695,z,.199,.148,bronze,true,.68,12)
      for(const [level,radius] of [[.091,.324],[.34,.255],[.62,.212],[.78,.157],[3.29,.148],[3.76,.28]]){
        cyl(x,y+level,z,radius,.042,gilded,true,1,12)
      }
      cyl(x,y+3.598,z,.105,.28,bronze,true,2.75,12)
      ball(x,y+h+.93,z,.091,.122,.091,gilded)
    }
    glow(x,y+h,z,gold,small?4:11,small?1.28:1.35)
    glow(x,y+h,z,0xffcb6a,small?1.4:2.3,1)
  }
  function path(points,w=3){
    land.line(points,w+.6,'#192832')
    land.line(points,w+.34,pale)
    land.line(points,w,sand)
  }
  function street(points,w=9){
    land.line(points,w+5.5,sand)
    land.line(points,w+.52,pale)
    land.line(points,w,road)
    land.line(points,.14,'#beb8a5',[2.8,2.2])
  }
  function home(h){
    h.index=plots.length
    plots.push(h)
    const {x,z,w,d,yaw}=h
    const g=land.ctx
    const mask=land.mask
    mask.save();mask.translate(x,z);mask.rotate(-yaw)
    mask.fillStyle='#f00';mask.fillRect(-w/2-1.9,-d/2-2.25,w+3.8,d+5.8)
    mask.restore()
    g.save()
    g.translate(x,z)
    g.rotate(-yaw)
    g.fillStyle='#827571';g.fillRect(-w/2-1.9,-d/2-2.25,w+3.8,d+5.8)
    g.fillStyle='#222038';g.shadowColor='#030a1b';g.shadowBlur=17
    g.fillRect(-w/2,-d/2,w,d)
    g.shadowBlur=0
    for(let i=-w/2+2;i<w/2;i+=3.3)land.pool(i,d/2,5.3,true,.64)
    g.restore()
  }
  function gardenLights(points,spacing){
    let last=null
    points.forEach(([x,z])=>{
      if(!last||hypot(x-last[0],z-last[1])>spacing){
        lamp(x,z,true)
        last=[x,z]
      }
    })
  }
  function sittingAtDock(x,z){return x>80&&(abs(z-35)<5||abs(z-65)<5)}
  function quay(points){
    land.line(points,1.1,pale)
    let d=0,prev=null,post=null
    for(const [x,z] of points){
      if(!prev){prev=[x,z];continue}
      d+=hypot(x-prev[0],z-prev[1])
      prev=[x,z]
      if(d<4||abs(z)<3.1||abs(z-96)<9||abs(z)>151) continue
      d=0
      if(post&&hypot(post[0]-x,post[1]-z)<6.5&&!(sittingAtDock(x,z))){
        const p=new T.Vector3(post[0],ground+.775,post[1]),tip=new T.Vector3(x,ground+.775,z)
        for(let i=1;i<=6;i++){
          const end=new T.Vector3(post[0],ground+.775,post[1]).lerp(tip,i/6)
          end.y-=.38*sin(i/6*PI)
          const v=end.clone().sub(p)
          const mid=p.clone().lerp(end,.5)
          const rail=box(mid.x,mid.y,mid.z,.044,v.length+.019,.044,0x17161b)
          rail.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
          p.copy(end)
        }
      }
      post=[x,z]
      cyl(x,ground+.44,z,.133,.93,0x202132,true,.9,8)
      cyl(x,ground+.93,z,.144,.081,0xfbb053,false,1,8)
    }
  }
  land=surface(scene,0)
  land.line(land.edge,12,sand)
  land.line(land.edge,1.1,pale)
  for(let i=-32;i<=32;i++){
    const len=37.55*sqrt(1-(i/33)**2)
    land.line([[-len,i],[len,i]],2.1,'#a0958b')
  }
  land.line([[-44,0],[44,0]],7,'#988779')
  land.ctx.fillStyle='#a0958b';land.ctx.beginPath();land.ctx.ellipse(0,0,37.8,33.45,0,0,tau);land.ctx.fill()
  for(const s of [-1,1]){
    const z0=45*s
    const walk=[]
    for(let i=0;i<=80;i++){
      const a=i*tau/80
      const z=z0+12*sin(a)
      walk.push([islandAxis(z)+17*cos(a),z])
    }
    path(walk,3.5)
    path([[0,0],[0,29*s],[islandAxis(z0),z0],[islandAxis(s*73),s*73]],4.5)
    path([[islandAxis(z0)-30,z0],[islandAxis(z0)+30,z0]],3)
    land.disk(islandAxis(z0),z0,7.2,pale)
    gardenLights(walk.filter((_,i)=>i%10===0).slice(0,-1),6.1)
    for(const lr of [-1,1])for(const z of [7,16,26,35,47,59,68]){
      const ww=islandWidth(z)-3
      const x=islandAxis(z*s)+ww*lr
      lamp(x,s*z,z!==26&&z!==47)
      glow(islandAxis(z*s)+(ww+3.14)*lr,2.16,z*s,0xff8717,10,1.38)
      if(z!==7)tree(x-lr*3.6,z*s-3,1.8+rng(),z===47)
    }
    for(const lr of [-1,1]){
      for(const z of [39,51,61]){
        const x=islandAxis(s*z)+lr*(z===61?6:8)
        tree(x,z*s,2.8+rng(),s===1&&z===39)
        for(let i=0;i<5;i++)shrub(x+3*rng()-1,z*s+2*rng(),1.4,rng()>.78)
      }
    }
    for(let i=0;i<14;i++){
      const a=i*tau/14
      land.pool(cos(a)*30,sin(a)*21,10,true,.88)
    }
    lamp(s*39,4);lamp(s*39,-4)
  }
  function fountain(x,z){
    props.push({x,z,r:5})
    const y=height(x,z)
    cyl(x,y+.15,z,5,.38,0xa9a298,true,1,40)
    cyl(x,y+.35,z,4.45,.16,0x477fb1,false,1,40)
    cyl(x,y+1,z,1,1.8,0xc8b184,true,.5,20)
    cyl(x,y+1.91,z,.72,.48,0xd0b998,true,2.7,24)
    glow(x,y+2,z,0x85dffa,6,.7)
    for(let i=0;i<20;i++){
      const a=i*tau/20
      cyl(x+cos(a)*4.76,y+.36,z+sin(a)*4.76,.14,.18,ivory,false)
      const stream=ball(x+cos(a)*1.29,y+2.37,z+sin(a)*1.29,.052,1.37,.052,0xb8e7ff,0,false)
      stream.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-cos(a),1.08,-sin(a)).normalize())
    }
  }
  fountain(islandAxis(45),45)
  fountain(islandAxis(-45),-45)
  quay(land.edge)

  for(const s of [-1,1]){
    land=surface(scene,s)
    const near=[]
    for(let i=-190;i<=172;i+=2)near.push([coast(i,s)+4*s,i])
    land.line(near,11,sand)
    land.line(near,.22,'#c99f77')
    street([[s*102,96],[s*213,96]])
    const roadX=s>0?130:-125
    street([[roadX,148],[roadX,s===1?6:-16]])
    street([[s*186,151],[s*186,s===1?8:-119]])
    street([[s*112,132],[s*186,132]],7)
    if(s===-1){
      street([[-97,-17],[-198,-17]],7)
      street([[-98,31],[-194,31]],7)
      street([[-96,65],[-186,65]],7)
      street([[-93,-89],[-189,-89]],7)
      path([[-93,-4],[-93,-49],[-103,-94]],5)
      land.line([[-166,-53],[-119,-53]],21,'#5a6271')
      for(const [x,z,r] of [[-159,-45,15],[-136,-61,16],[-115,-42,13]]){
        land.disk(x,z,r+2,sand)
        land.disk(x,z,r+1,'#797789')
        land.pool(x,z,r+11,true,.94)
        for(let i=0;i<10;i++)lamp(x+cos(i*tau/10)*r,z+sin(i*tau/10)*r,true)
      }
      for(let i=0;i<15;i++)tree(-106-i*4.8,-80,2.4+rng())
      for(let i=0;i<7;i++)tree(-102-i*11,-26,2.3)
      fountain(-135,-37)
      for(let i=0;i<10;i++){
        tree(-198,-87+i*9,3.2)
        lamp(-179,-85+i*9,true)
      }
      for(const z of [-102,5,18,47,80,115,146]){
        const xs=z===-102?[123,142,161,179]:z===5?[109,148,166]:[109,142,158,174]
        for(const x of xs){
          if(x<120&&z>97)continue
          if(x===109&&z===5)continue
          home({x:-x,z,w:12.4+rng()*1.2,d:10.9,yaw:x===109?PI/2:z===5?-PI:0,style:'home',floors:3+Math.floor(3*rng())})
        }
      }
      for(const z of [25,38,57,73,88,107,124]){
        lamp(-132,z)
        if(z!==25)tree(-118,z,2.46)
      }
    }else{
      street([[126,5],[194,5]],7)
      street([[130,48],[186,48]],7)
      path([[91,0],[121,0],[138,6]],5)
      land.line([[106,4],[113,83]],16,sand)
      for(const [z,w,style] of [[13,12,'flower'],[26.5,14,'book'],[40,12,'bakery'],[75,14,'home']]){
        home({x:z===75?116:111,z,w,d:12,yaw:-PI/2,style,floors:3})
      }
      home(cafe)
      for(const z of [20,34,63,78,115,146]){
        for(const x of [144,160,175]){
          home({x,z,w:12.8,d:11.8,yaw:z===20||z===63||z===146?PI:0,style:'home',floors:2+Math.ceil(rng()*2)})
        }
      }
      // Terraced hill, path spiraling from the quay to a lantern-lit folly.
      const walk=[]
      for(let i=0;i<=230;i++){
        const t=i/230,a=PI+t*PI*3.4,r=57*(1-t)+2
        walk.push([154+r*cos(a),-61+r*sin(a)])
      }
      path(walk,3.9)
      for(let i=0;i<220;i+=6){
        const [x,z]=walk[i]
        lamp(x,z,true)
      }
      for(let i=0;i<375;i++){
        const x=101+rng()*106,z=-120+rng()*114
        const r=1.65+3.15*rng()
        if(hypot(x-154,z+61)<11||x<coast(z,1)+7||walk.some(([a,b])=>hypot(x-a,z-b)<r+1.95))continue
        const flower=rng()>.947
        if(!(x<154&&x>115&&z>-65&&z<-29&&abs((z+61)+(x-154)*.44)<18))tree(x,z,r,flower)
        else shrub(x,z,1.35,flower)
      }
      const y=height(154,-61)
      land.disk(154,-61,10,sand)
      land.pool(154,-61,13,true,1)
      pavilion(scene,glow,y)
    }
    for(let i=-178;i<=155;i+=11.5){
      if(abs(i)<5||abs(i-96)<10)continue
      const x=coast(i,s)
      lamp(x+s*1.65,i)
      glow(x-s*.22,2.38,i,0xff911e,9,1.2)
      box(x-s*.12,2.18,i,.16,.26,.76,0xffd784,0,false)
      const z=i-4
      if(abs(z)>6&&abs(z-96)>12&&!(s===-1&&z<-20&&z>-86)){
        const r=2.05+rng()*.9,bloom=rng()>.9
        if(s<0||abs(z-59.5)>4)tree(coast(z,s)+s*5.1,z,r,bloom)
      }
      if(abs(i)<85){
        const px=x+2.72*s
        props.push({x:px,z:i,r:.69})
        cyl(px,ground+.32,i,.63,.68,0x988881,true,1.16,8)
        cyl(px,ground+.65,i,.77,.13,0xeadac4,true,1,8)
        crown(px,ground+1.09,i,.75,i>0?0xde6995:0x5c9a52,.77)
      }
    }
    for(const z of [89.7,102.3]){
      for(let x=111;x<201;x+=14.8){
        lamp(s*x,z)
        tree(s*(x+6),z+(z<96?-2:2),2.2)
      }
    }
    for(let i=0;i<100;i++){
      const x=96+rng()*159,z=rng()*386-193
      if(x<abs(coast(z,s))+7||(x<206&&abs(z)<155)||abs(z-96)<10)continue
      tree(x*s,z,3.6+rng()*4)
    }
    // The north and south streets continue out to the tree line.
    for(const end of [-1,1]){
      if(end<0){
        for(let i=0;i<6;i++){
          const x=108+i*15.9
          if(s===-1||i>2)home({x:x*s,z:-142,d:12,w:13.6,yaw:0,style:'home',floors:2+i%4})
          if(s===-1)home({x:x*s,z:-119,d:12,w:13.2,yaw:PI,style:'home',floors:3+(i+2)%3})
        }
        street([[s*99,-131],[s*196,-131]],7)
      }
      for(let j=0;j<8;j++){
        const z=end*(111+j*6)
        tree(coast(z,s)+s*7,z,2.65+(j%3)*.3)
      }
    }
    for(const x of [135,151,168,183]){
      for(const z of (s>0?[11,41,54,88,104,125,139]:[-11,25,37,59,71,88,104,125,139])){
        if(x===151||x===183)lamp(x*s,z,true)
        else tree(s*x,z,1.7)
      }
    }
    // A few small paved squares at road junctions.
    if(s===-1){
      land.disk(-108,0,9,pale)
      land.disk(-108,0,8.6,sand)
      path([[-116,0],[-91,0]],5.6)
      fountain(-108,0)
      for(let i=0;i<6;i++)lamp(-109+(i%3-1)*6,i<3?-7:7,true)
    }
    const zs=s<0?[-17,31,65,96,132]:[5,48,96,132]
    for(const z of zs){
      for(const x of [roadX,s*186]){
        land.mask.fillStyle='#0f0'
        land.mask.fillRect(x-6.85,z-3.39,13.7,6.78)
        land.mask.fillRect(x-4.5,z-6.4,9,12.8)
        land.ctx.fillStyle=road
        land.ctx.fillRect(x-6.85,z-3.39,13.7,6.78)
        land.ctx.fillRect(x-4.5,z-6.4,9,12.8)
        if(z===96)for(const side of [-1,1]){
          land.line([[x+side*7.2,z-3.84],[x+side*7.2,z+3.84]],2.1,'#cebd9faa',[.55,.55])
        }
      }
    }
    street([[s*203,-154],[s*203,157]],6)
    for(let z=-130;z<139;z+=16){
      if(abs(z-96)<9)continue
      lamp(s*199,z)
    }
    for(const z of [-154,157]){
      street([[s*102,z],[s*208,z]],6)
      for(let j=0;j<8;j++)lamp(s*(101+14*j),z+(z>0?4:-4),true)
    }
    quay(land.edge)
  }

  for(const dz of [-3.77,3.77])props.push({x:106.35,z:cafe.z+dz,r:1.15})
  marina(scene,glow,coast)
  beacon(scene,glow)
  // Layered far hills keep street-height cameras on the same shoreline.
  for(let j=0;j<66;j++){
    const a=tau*j/66,r=700+150*rng()
    ball(r*sin(a),-50,r*cos(a),180+rng()*120,83+48*rng(),120,0x345680,a)
  }
  skyline(scene,height,coast,glow)
  draw()
  return plots
}
