import * as T from 'three'
import {paving} from './paving.js'

const PI = Math.PI, TAU = 2 * PI, sin = Math.sin, cos = Math.cos
const mix = (a,b,t) => a + (b-a)*t
const tint = (a,b,t) => new T.Color(a).lerp(new T.Color(b), Math.min(1,t))
const iron = 0x26334b, brass = 0xdda65a, light = 0xffdd91, flame = 0xffffcf
const archZ = 96, span = 39.6
// Tangent grades, joined by parabolic vertical curves at the abutments
// and the crest. Distances, offsets and elevations are in metres.
function grade(x,half,runIn,crest,slope) {
  const d=Math.max(0,half-Math.abs(x))
  const low=2.51
  if(d<runIn)return low+slope*d*d/(2*runIn)
  if(d<=half-crest)return low+slope*(d-runIn/2)
  return low+slope*(half-(runIn+crest)/2-x*x/(2*crest))
}
export const deck=x=>grade(x,102,8,14,.068)
export const foot=d=>grade(d,23.5,3,5,.08)
export const sidewalk=x=>.155*Math.min(1,Math.max(0,(102-Math.abs(x))/3))

function canvasMap(w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  let seed=924
  draw(canvas.getContext('2d',{willReadFrequently:true}),()=>((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=8
  return map
}

function stoneMap() {
  // 3.6 m repeating face. Mipmapped grain ranges from 2.3 mm to 15 cm.
  const size=1536
  return canvasMap(size,size,(ctx,random)=>{
    ctx.fillStyle='#554e48'
    ctx.fillRect(0,0,size,size)
    for (let row=0;row<8;row++) for(let col=-1;col<4;col++) {
      const x=col*384+(row%2)*192,y=row*192
      const v=204+Math.floor(random()*32)
      ctx.fillStyle='#908178'
      ctx.fillRect(x+1,y+1,382,190)
      ctx.fillStyle='#fcf8ed'
      ctx.fillRect(x+2,y+2,377,185)
      const face=ctx.createLinearGradient(x,y,x+16,y+192)
      face.addColorStop(0,'rgb('+v+','+(v-3)+','+(v-8)+')')
      face.addColorStop(.84,'rgb('+(v-7)+','+(v-10)+','+(v-16)+')')
      face.addColorStop(1,'rgb('+(v-24)+','+(v-25)+','+(v-27)+')')
      ctx.fillStyle=face
      ctx.fillRect(x+5,y+5,375,182)
      for(let k=0;k<84;k++){
        ctx.fillStyle=random()<.5?'#33201838':'#fffddb80'
        ctx.fillRect(x+random()*380,y+random()*189,random()*4,random()*3)
      }
    }
    const pixels=ctx.getImageData(0,0,size,size)
    const field=Float32Array.from({length:65536},()=>random()-.5)
    for (let i=0;i<pixels.data.length;i+=4) {
      const x=i/4%size,y=(i/4/size)|0
      const n=(random()-.5)*39+field[(((x>>1)+(y>>1)*179)&65535)]*23+
        field[(((x>>3)+(y>>3)*397)&65535)]*8+field[(((x>>5)+(y>>5)*139)&65535)]*5
      for (let j=0;j<3;j++) pixels.data[i+j]+=n
    }
    ctx.putImageData(pixels,0,0)
  })
}

// The pierced panels sit between solid steel uprights and a rounded handrail.
function ironworkMap() {
  return canvasMap(1536,768,ctx=>{
    ctx.scale(3,3)
    ctx.lineCap='round'
    ctx.lineJoin='round'
    ctx.strokeStyle='#0f1a2d'
    ctx.lineWidth=10
    for(const side of [-1,1]) {
      ctx.save()
      ctx.translate(256,128)
      ctx.scale(side,1)
      ctx.beginPath()
      ctx.moveTo(0,-122)
      ctx.bezierCurveTo(72,-106,93,25,158,55)
      ctx.bezierCurveTo(238,89,251,-90,161,-70)
      ctx.bezierCurveTo(91,-58,166,45,184,-5)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0,122)
      ctx.bezierCurveTo(107,114,130,-146,234,-106)
      ctx.bezierCurveTo(265,-94,254,81,225,103)
      ctx.bezierCurveTo(122,165,105,-71,80,-23)
      ctx.stroke()
      ctx.restore()
    }
    ctx.beginPath()
    ctx.ellipse(256,128,54,98,0,0,TAU)
    ctx.stroke()
    ctx.translate(256,128)
    const gold=ctx.createRadialGradient(-6,-12,1,0,0,67)
    gold.addColorStop(0,'#fff4b3')
    gold.addColorStop(.55,'#f5b864')
    gold.addColorStop(1,'#86581b')
    ctx.fillStyle=gold
    for(let i=0;i<6;i++){
      ctx.beginPath()
      ctx.ellipse(0,32,9,31,0,0,TAU)
      ctx.fill()
      ctx.rotate(TAU/6)
    }
    ctx.fillStyle='#fff4b2'
    ctx.beginPath()
    ctx.arc(0,0,11,0,TAU)
    ctx.fill()
  })
}

// Static spans are drawn in batches, with per-vertex baked light beneath the vaults.
function batch(masonry=false) {
  const pos=[], colors=[], uv=[],index=[]
  const color=new T.Color()
  function quad(a,b,c,d,col,coords=[0,0,1,0,1,1,0,1]) {
    const verts=[a,b,c,d]
    const k=pos.length/3
    index.push(k,k+1,k+2,k,k+2,k+3)
    for(let i=0;i<4;i++) {
      pos.push(...verts[i])
      color.set(Array.isArray(col)?col[i]:col)
      colors.push(color.r,color.g,color.b)
      uv.push(coords[i*2],coords[i*2+1])
    }
  }
  function slab(x,y,z,w,h,d,col,y2=y) {
    const left=x-w/2,right=x+w/2,front=z+d/2,back=z-d/2
    const a=[left,y-h/2,front],b=[right,y2-h/2,front],c=[right,y2+h/2,front],e=[left,y+h/2,front]
    const f=[left,y-h/2,back],g=[right,y2-h/2,back],k=[right,y2+h/2,back],l=[left,y+h/2,back]
    const face=(A,B,C,D,s,t)=>{
      const coords=masonry ? [A,B,C,D].flatMap(p=>[p[s]/3.6,p[t]/3.6]) : undefined
      quad(A,B,C,D,col,coords)
    }
    face(a,b,c,e,0,1)
    face(g,f,l,k,0,1)
    face(f,a,e,l,2,1)
    face(b,g,k,c,2,1)
    face(e,c,k,l,0,2)
    face(f,g,b,a,0,2)
  }
  function post(x,y,z,h,r1,r2,col,sides=8) {
    const point=(i,r,Y)=>[x+sin((i+.5)*TAU/sides)*r,Y,z+cos((i+.5)*TAU/sides)*r]
    for(let i=0;i<sides;i++){
      quad(point(i,r1,y),point(i+1,r1,y),point(i+1,r2,y+h),point(i,r2,y+h),col)
    }
  }
  function finish(parent, map=null, shaded=false, cutout=false) {
    const geo=new T.BufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if (shaded) geo.computeVertexNormals()
    const Material = shaded ? T.MeshLambertMaterial : T.MeshBasicMaterial
    const mesh=new T.Mesh(geo,new Material({map,vertexColors:true,side:T.DoubleSide,alphaTest:cutout ? .41 : 0}))
    parent.add(mesh)
    return mesh
  }
  return {quad,slab,post,finish}
}

function buildVaults(stone,lit,metal,glow) {
  for (let n=-2;n<=2;n++) {
    const mid=n*span
    // A continuous intrados on each span. Sample the semiellipse in angle
    // to concentrate vertices at the tight radii, and measure the true arc
    // length to keep the joints evenly spaced as they round the springing.
    const count=200, endSpan=Math.abs(n)===2
    const depth=endSpan ? .745 : 1.18
    const band=endSpan ? .458 : .748
    const profile=t=>{
      const x=mid+17.95*sin(t)
      return [x,1.12+(deck(x)-1.12-depth)*cos(t)]
    }
    let length=0
    const points=[]
    for(let i=0;i<=count;i++){
      const t=(i/count-.5)*PI
      const [x,y]=profile(t)
      const [x1,y1]=profile(t-.00001),[x2,y2]=profile(t+.00001)
      const d=Math.hypot(x2-x1,y2-y1)
      if(i)length+=Math.hypot(x-points[i-1].x,y-points[i-1].y)
      points.push({x,y,l:length,nx:(y1-y2)/d,ny:(x2-x1)/d})
    }
    const blocks=Math.round(length/.83)
    const wash=(x,z)=>tint(0x403741,0xffaf56,Math.exp(-((17.95-Math.abs(x-mid))*.275+.28*Math.abs(z-5.35))))
    const pool=x=>tint(0xa8887b,0xffdb92,Math.exp(-.28*(17.95-Math.abs(x-mid))))
    for(let k=0;k<count;k++){
      const A=points[k],B=points[k+1]
      const {x:a,y:u}=A,{x:b,y:v}=B
      for(let j=0;j<6;j++) {
        const p=-7.2+j*2.4,q=p+2.4
        stone.quad([a,u,archZ+p],[b,v,archZ+p],[b,v,archZ+q],[a,u,archZ+q],
          [wash(a,Math.abs(p)),wash(b,Math.abs(p)),wash(b,Math.abs(q)),wash(a,Math.abs(q))],
          [p/3.6,A.l/3.6,p/3.6,B.l/3.6,q/3.6,B.l/3.6,q/3.6,A.l/3.6])
      }
      for(const side of [-1,1]) {
        const z=archZ+side*7.2
        const topA=deck(a)-.244,topB=deck(b)-.244
        stone.quad([a,u,z],[b,v,z],[b,topB,z],[a,topA,z],[pool(a),pool(b),0xb1958d,0xb1958d],
          [a/3.6,u/3.6,b/3.6,v/3.6,b/3.6,topB/3.6,a/3.6,topA/3.6])
        const ring=(p,r,offset)=>[p.x+r*p.nx,p.y+r*p.ny,z+side*offset]
        const edge=(r,d,R,D,c)=>lit.quad(ring(A,r,d),ring(B,r,d),ring(B,R,D),ring(A,R,D),c)
        const start=A.l*blocks/length*.25,finish=B.l*blocks/length*.25
        stone.quad(ring(A,.05,.108),ring(B,.05,.108),ring(B,band,.108),ring(A,band,.108),
          [0xffdc94,0xffdc94,0xdbb898,0xdbb898],[start,.002,finish,.002,finish,.123,start,.123])
        // Three continuous mouldings, all offset along the same normal.
        edge(0,0,0,.105,0xe7aa63)
        edge(0,.105,.05,.108,0xffca76)
        edge(band,.108,band+.021,.142,0x946d51)
        edge(band+.021,.142,band+.064,.145,0xeed1a7)
        edge(band+.064,.145,band+.092,-.002,0xb59070)
      }
    }
    for(const s of [-1,1]){
      const y=deck(mid)-(endSpan ? .505 : .762),z=archZ+7.42*s
      lit.slab(mid,y,z,1.3,endSpan ? .805 : 1.17,.25,0xd89b57)
      stone.slab(mid,y,z+s*.14,1.14,endSpan ? .74 : 1.07,.09,0xffdb9f)
      for(let k=-3;k<=3;k++){
        const top=k*.12
        const crest=y+.328-Math.abs(top)*.542
        const root=[mid+k*.019,y-.27,z+s*.219], tip=[mid+top,crest,z+s*.251]
        for(const dir of [-1,1]){
          const l=[mid+k*.022+dir*.02,y-.271,z+s*.19]
          const v=[mid+top+dir*.059,crest-.064,z+s*.196]
          lit.quad(root,tip,v,l,dir===1?0x754320:0xdf9539)
        }
      }
      glow(mid,y,z+s*.3,0xffa226,3,.43)
    }
  }
  for (let n=0;n<6;n++) {
    const x=(n-2.5)*span,H=deck(x)-.27
    stone.slab(x,(H-.194)/2,archZ,3.708,H+.506,14.39,0xa99aa1)
    stone.slab(x,.41,archZ,4.12,1.36,14.45,0x958376)
    lit.slab(x,1.1,archZ,4.25,.19,14.58,0xeeb369)
    for(const s of [-1,1]) {
      const z = archZ+7.25*s
      const taper=(h,rad,rad2,y,col)=>{
        for(let j=0;j<64;j++){
          const pt=(i,r,Y)=>[x+r*sin(PI*(i/64-.5)),Y,z+s*r*cos(PI*(i/64-.5))]
          stone.quad(pt(j,rad,y),pt(j+1,rad,y),pt(j+1,rad2,y+h),pt(j,rad2,y+h),col,
            [j/36,y/3.6,(j+1)/36,y/3.6,(j+1)/36,(y+h)/3.6,j/36,(y+h)/3.6])
        }
      }
      taper(.36,2.1,2.08,-.25,0x353631)
      taper(.18,2.08,2.05,.11,0x736752)
      taper(.8,2.05,1.96,.29,0xc4a180)
      taper(.045,1.96,2.079,1.09,0xae6c3c)
      taper(.129,2.079,2.079,1.135,0xffda89)
      taper(.046,2.079,2,1.264,0xf8c98c)
      taper(.86,2,1.11,1.31,0xffce90)
      taper(.12,1.11,0,2.17,0xffe4bf)
      const h=H-1.47
      lit.slab(x,1.47+h/2,z,2.48,h,.75,0x9f7865)
      lit.slab(x,1.47+h/2,z+.39*s,2.28,h,.07,0xffd590)
      stone.slab(x,1.47+h/2,z+.46*s,1.91,h-.41,.085,0xeec98d)
      lit.slab(x,H-.09,z,2.69,.27,1.14,0xf1d2a9)
      if (h>2) {
        const centerY=H-1.47
        for (let j=0;j<64;j++){
          const p=(i,r)=>[x+.74*r*sin(i*PI/32),centerY+r*cos(i*PI/32),z+.54*s]
          lit.quad(p(j,.57),p(j+1,.57),p(j+1,.7),p(j,.7),j<32?0xb77b44:0xffe0ad)
          lit.quad(p(j,.02),p(j+1,.02),p(j+1,.5),p(j,.5),Math.floor(j/4)%2?0xe29944:0xffcb72)
        }
      }
      for(const dir of [-1,1]) {
        const px=x+dir*2.21,pz=z-.8*s
        metal.slab(px,1.22,pz,.31,.2,.65,iron)
        lit.slab(px,1.36,pz,.31,.12,.6,flame)
        glow(px,1.46,z+.22*s,0xff921e,7.6,.85)
        glow(px,1.41,pz,0xffb12c,3,.96)
      }
      glow(x,2.03,z+1.6*s,0xff9e28,6,.57)
    }
  }
}

// Sweep cross-sections between shared stations. Top, fascia and underside
// use the same points; no overlapping boxes along the sightline.
function section(mesh,x,y,z,b,v,profile,material) {
  for(let i=1;i<profile.length;i++){
    const [p,h]=profile[i-1],[q,k,c]=profile[i]
    mesh.quad([x,y+h,z+p],[b,v+h,z+p],[b,v+k,z+q],[x,y+k,z+q],c??material)
  }
}

function lamps(scene,glow) {
  const lit=batch(),metal=batch()
  // Turned cast-iron column with stepped bronze collars.
  const shaft=[
    [-.036,.343],[.086,.343],[.1,.322,brass],[.16,.313],[.194,.252],
    [.28,.248],[.71,.197],[.743,.213,brass],[.776,.213],[.83,.164],
    [.906,.135],[.971,.145,brass],[1.01,.108],[2.276,.081],
    [2.31,.121],[2.357,.126,brass],[2.44,.09],[2.834,.089],[2.91,.129,brass],
    [2.982,.107],[3.328,.064],[3.39,.127,brass]
  ]
  for(let j=1;j<shaft.length;j++){
    const [y,r]=shaft[j-1],[v,R,c]=shaft[j]
    const material=c?lit:metal
    material.post(0,y,0,v-y,r,R,c??iron,32)
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6
    metal.post(.208*cos(a),.278,.208*sin(a),.409,.037,.02,iron,8)
  }
  for(const i of [-1,0,1]){
    const u=i*.77,base=i?2.83:3.36
    if(i){
      metal.slab(i*.385,2.802,0,.79,.075,.078,iron)
      for(let n=0;n<20;n++){
        const arm=d=>[i*(.048+.724*d),2.296+.516*sin(d*PI*.5)]
        const [a,y]=arm(n/20),[b,v]=arm((n+1)/20)
        metal.quad([a,y,-.036],[b,v,-.036],[b,v,.036],[a,y,.036],iron)
        for(const s of [-1,1])metal.quad([a,y,s*.036],[b,v,s*.036],[b,v-.081,s*.036],[a,y-.081,s*.036],iron)
        metal.quad([a,y-.081,-.036],[b,v-.081,-.036],[b,v-.081,.036],[a,y-.081,.036],iron)
      }
      lit.post(i*.297,2.618,0,.177,.045,.021,brass,8)
    }
    metal.post(u,base,0,.16,.096,.208,iron,8)
    lit.post(u,base+.16,0,.039,.212,.212,brass,8)
    // Amber hexagonal lantern panes, with warm center and shaded rims.
    for(let n=0;n<6;n++){
      const pane=(idx,h,offset)=>{
        const a=(idx+.5)*PI/3+offset,r=.184+.19*h
        return [u+r*sin(a),base+.199+h,r*cos(a)]
      }
      lit.quad(pane(n,0,0),pane(n+1,0,0),pane(n+1,.261,0),pane(n,.261,0),
        [0xffab32,0xffcc72,flame,flame])
      lit.quad(pane(n,.261,0),pane(n+1,.261,0),pane(n+1,.562,0),pane(n,.562,0),
        [flame,flame,0xffce70,0xffbc45])
      metal.quad(pane(n,0,-.068),pane(n,0,.068),pane(n,.562,.044),pane(n,.562,-.044),iron)
    }
    lit.post(u,base+.76,0,.034,.308,.317,brass,6)
    metal.post(u,base+.794,0,.059,.336,.303,iron,6)
    metal.post(u,base+.853,0,.127,.303,.144,iron,6)
    metal.post(u,base+.98,0,.072,.144,.053,iron,6)
    lit.post(u,base+1.052,0,.041,.059,.073,brass,12)
    lit.post(u,base+1.093,0,.11,.073,0,brass,12)
  }
  const template=new T.Group()
  for(const lamp of [lit.finish(template),metal.finish(template,null,true)]){
    const inst=new T.InstancedMesh(lamp.geometry,lamp.material,22)
    const matrix=new T.Matrix4()
    let k=0
    for(let i=-5;i<=5;i++) for(const side of [-1,1]){
      const x=i*19.8,y=deck(x)+sidewalk(x),z=archZ+side*6.51
      inst.setMatrixAt(k++,matrix.makeTranslation(x,y,z))
      if(lamp.material.isMeshBasicMaterial){
        for(const j of [-1,0,1])glow(x+j*.77,y+(j?3.28:3.81),z,0xffab33,4.1,.88)
        glow(x,y+3.53,z,0xff971d,10,.43)
      }
    }
    scene.add(inst)
  }
}

function rosettes(scene) {
  // Pressed brass ornaments stand proud of the patterned iron panels on
  // both faces. Reuse one die at the midpoint of each sloping rail bay.
  const relief=batch()
  for(let n=0;n<6;n++){
    const a=n*PI/3
    const point=(r,h,z)=>[r*sin(a)+h*cos(a),r*cos(a)-h*sin(a),z]
    for(const s of [-1,1]){
      for(const dir of [-1,1])relief.quad(
        point(.011,0,s*.034),point(.171,0,s*.025),point(.125,dir*.036,s*.006),
        point(.047,dir*.021,s*.006),dir===1?0xab6526:0xffdb84)
      const rim=i=>[.047*sin(i*PI/3),.047*cos(i*PI/3),s*.03]
      relief.quad(rim(n),rim(n+1),[0,0,s*.051],[0,0,s*.051],n<3?0xffe8ad:0xd48c28)
    }
  }
  const mesh=relief.finish(new T.Group())
  const inst=new T.InstancedMesh(mesh.geometry,mesh.material,200)
  const m=new T.Matrix4()
  let k=0
  for(let i=-50;i<50;i++){
    const x=(i+.5)*1.98
    const y=(deck(x-.99)+deck(x+.99))*.5+.808
    for(const s of [-1,1])inst.setMatrixAt(k++,m.makeTranslation(x,y,archZ+s*7.2))
  }
  scene.add(inst)
}

function buildRoad(stone,lit,metal,panels,asphalt,walk) {
  const warm=(x,base,sun)=>tint(base,sun,Math.exp(-Math.pow(x-Math.round(x/19.8)*19.8,2)/16))
  const paving=x=>warm(x,0x9092a7,0xffcc83)
  const surface=x=>warm(x,0x2b3349,0x855e47)
  const strip=(mesh,x,b,left,right,h,c0,c1=c0)=>{
    const y=deck(x)+h,v=deck(b)+h
    mesh.quad([x,y,archZ+left],[b,v,archZ+left],[b,v,archZ+right],[x,y,archZ+right],
      [c0,c1,c1,c0],[x/3.6,left/3.6,b/3.6,left/3.6,b/3.6,right/3.6,x/3.6,right/3.6])
  }
  // 9 m carriageway, 3 m footways. Stations every 0.5 m limit vertical
  // interpolation error in the tightest approach curve to under 0.3 mm.
  for(let i=-204;i<204;i++){
    const x=i*.5,b=x+.5,y=deck(x),v=deck(b)
    const f=y+sidewalk(x),g=v+sidewalk(b)
    strip(asphalt,x,b,-4.5,4.5,0,surface(x),surface(b))
    strip(lit,x,b,-7.46,7.46,-.286,0x6d5955)
    const start=Math.floor((x+102)/5)*5-102
    if(x<start+2.8)strip(lit,x,Math.min(start+2.8,b),-.07,.07,.008,0xd9ccb3)
    for(const s of [-1,1]) {
      const z=archZ+7.5*s
      strip(lit,x,b,3.81*s,3.928*s,.008,0xcac4b0)
      walk.quad([x,f,archZ+4.68*s],[b,g,archZ+4.68*s],[b,g,archZ+7.29*s],[x,f,archZ+7.29*s],
        [paving(x),paving(b),paving(b),paving(x)],[x/3.6,0,b/3.6,0,b/3.6,.725,x/3.6,.725])
      // Deep curb reveal, bevel and a recessed trim line below the parapet.
      const top=(p,h,q,k,c)=>lit.quad([x,f+h,z+s*p],[b,g+h,z+s*p],[b,g+k,z+s*q],[x,f+k,z+s*q],c)
      top(-3,-.176,-3,-.022,0x635656)
      top(-3,-.022,-2.978,0,0xdeccb8)
      top(-2.978,0,-2.82,0,0xb59e8b)
      top(-.21,0,-.184,.026,0xc7af93)
      top(-.184,.026,-.023,.026,0xe3cbb6)
      top(-.023,.026,0,0,0xb49a87)
      top(0,0,0,-.086,0xd7bba0)
      top(0,-.086,-.044,-.117,0x83604a)
      lit.quad([x,f-.117,z-s*.044],[b,g-.117,z-s*.044],[b,v-.286,z-s*.044],[x,y-.286,z-s*.044],0xc39670)
      top(-.038,-.116,-.038,-.151,0xffcf72)
    }
  }
  for(const s of [-1,1]){
    // Extend only the abutment apron to meet the curved seawall.
    stone.slab(102*s,1.09,archZ,4.27,2.79,14.65,0xa49081)
    lit.slab(102.54*s,2.482,archZ,1.08,.048,9,0x303545)
    for(const side of [-1,1])stone.slab(102.54*s,2.482,archZ+side*6,1.08,.048,3,0xa69e9e)
    const z=archZ+s*7.2
    for(let i=-50;i<50;i++){
      const x=i*1.98,b=x+1.98,y=deck(x),v=deck(b)
      section(lit,x,y,z,b,v,[[-.067,.155],[-.067,.274,0x958674],[-.048,.293,0xe3c6a0],
        [.048,.293,0xe3c6a0],[.067,.274,0xd3ad80],[.067,.155,0x9c8061]])
      section(metal,x,y,z,b,v,[[-.036,.348],[-.036,.414],[.036,.414],[.036,.348],[-.036,.348]],iron)
      section(lit,x,y,z,b,v,[[-.069,1.204],[-.069,1.245,0x483223],[-.047,1.276,0xb67a39],
        [-.02,1.289,0xffdd8f],[.02,1.289,0xffdd8f],[.047,1.276,0xd48b3f],[.069,1.245,0xa97037],
        [.069,1.204,0x785132],[-.069,1.204,0x593d31]],iron)
      panels.quad([x,y+.407,z],[b,v+.407,z],[b,v+1.209,z],[x,y+1.209,z],0xffffff)
      if(i%10) {
        metal.slab(x,y+.726,z,.068,1.148,.068,iron)
        lit.slab(x,y+.426,z,.098,.07,.104,0xb18753)
        lit.slab(x,y+1.16,z,.097,.048,.104,0xc9975a)
        lit.post(x,y+1.277,z,.08,.056,.016,brass,12)
      }
    }
    for (let n=-5;n<=5;n++){
      const x=n*19.8,y=deck(x)
      stone.slab(x,y+.71,z,.79,1.2,.59,0xf4ce99)
      lit.slab(x,y+1.29,z,.924,.105,.648,0xffd594)
      lit.slab(x,y+1.371,z,.834,.059,.603,0xddbea0)
      lit.slab(x,y+.212,z,.885,.16,.648,0xc9a479)
      for(const dir of [-1,1]){
        lit.slab(x,y+.743,z+dir*.308,.61,.776,.039,0x946955)
        stone.slab(x,y+.743,z+dir*.331,.55,.711,.018,0xdebb91)
      }
      // Narrow iron drainage grates just inside each curb.
      const drain=x+.45
      strip(lit,drain,drain+.65,4.14*s,4.48*s,.012,0x141822)
      for(let j=0;j<10;j++) {
        const u=drain+.065*j+.013
        strip(lit,u,u+.024,4.14*s,4.48*s,.016,0x786f66)
      }
    }
  }
}

function buildFootbridge(mid,stone,lit,metal,glow,walk) {
  // A thin deck carried by arch ribs. Vertical hangers span to the deck.
  const bow=d=>foot(d)+1.106+2.62*(1-(d/14)**2)
  for(const d of [-1,1]){
    stone.slab(mid+23.91*d,2.27,0,.86,.466,5,0xbbb0ae)
    for(const s of [-1,1]) {
      const x=mid+d*23.5,z=s*2.318
      stone.slab(x,3.03,z,.34,1.064,.34,0xc1bfc4)
      lit.slab(x,3.591,z,.41,.1,.355,brass)
      lit.post(x,3.641,z,.18,.111,.091,light,16)
      glow(x,3.71,z,0xffbf61,2.45,.64)
    }
  }
  for(let i=-94;i<94;i++) {
    const a=i*.25,b=a+.25,x=mid+a,end=mid+b
    const y=foot(a),v=foot(b)
    walk.quad([x,y-.005,-2.245],[end,v-.005,-2.245],[end,v-.005,2.245],[x,y-.005,2.245],
      0xd9ced0,[x/3.6,0,end/3.6,0,end/3.6,1.25,x/3.6,1.25])
    lit.quad([x,y-.318,-2.47],[end,v-.318,-2.47],[end,v-.318,2.47],[x,y-.318,2.47],0x927557)
    for(const s of [-1,1]) {
      const z=s*2.36
      section(lit,x,y,z,end,v,[[-.117*s,-.005],[-.117*s,.04,0x786c62],[.117*s,.04,0xf3dcbe],
        [.14*s,-.034,0xc4a88d],[.14*s,-.188,0xffde99],[.123*s,-.408,0xb1783d],[-.086*s,-.408,0x765437],
        [-.086*s,-.318,0xb2885e]])
      section(lit,x,y,z,end,v,[[-.055,1.105],[-.055,1.184,0xcda685],[0,1.2,0xffe2b2],[.055,1.184,0xf8d4a1],[.055,1.105,0xbd9a77],[-.055,1.105,0x7c6853]])
      if(i%4===0)metal.slab(x,y+.547,z,.055,1.144,.061,iron)
      if(i%2===0) for(const h of [.31,.61,.91])metal.quad([x,y+h,z],[x+.5,foot(a+.5)+h,z],[x+.5,foot(a+.5)+h+.018,z],[x,y+h+.018,z],iron)
      if(a>=-14&&b<=14){
        const h=bow(a),k=bow(b)
        section(lit,x,h,z,end,k,[[-.095,-.119],[-.095,.089,0xa6c2dd],[-.064,.143,0xf3f7ff],[.064,.143,0xe2edff],
          [.095,.089,0xd2e2ff],[.095,-.119,0xa6c2dd],[-.095,-.119,0x6e9bca]])
        if(i%4===0&&a!==-14) metal.slab(x,(h+y+1.068)/2,z,.043,h-y-1.068,.04,0xe1f1fc)
      }
      if(i%24===0) {
        lit.post(x,y+1.2,z,.15,.087,.089,light,12)
        glow(x,y+1.29,z,0xffb333,2.32,.7)
      }
    }
  }
  for(const d of [-14,14]){
    const height=foot(d)
    for(const s of [-1,1]){
      const x=mid+d,z=s*2.05
      stone.post(x,-.25,z,height,.481,.326,0xffbd6c,32)
      lit.post(x,.2,z,.32,.57,.57,0x966644,32)
      lit.post(x,height-.77,z,.45,.341,.59,0xffdc97,32)
      lit.slab(x,height-.61,z,.88,.13,1.08,flame)
      glow(x,height-.54,z+s*.46,0xff9d20,5.3,.94)
      glow(x,.72,z+s*.58,0xffaa35,3.5,.76)
    }
  }
}

// One draw per car, including wheel rims, rocker mouldings, side glass and lights.
function saloon(parent,paint){
  const g=batch(), shade=tint(paint,0x080d17,.56), upper=tint(paint,0xa8c6f4,.21)
  // Front is +X. Sections specify station, roof height and half breadth.
  const stations=[[-2.214,.621,.68],[-2.151,.743,.795],[-2.047,.817,.886],[-1.86,.849,.921],
    [-1.34,.89,.94],[1.17,.89,.94],[1.733,.821,.915],[1.975,.774,.881],[2.137,.704,.826],[2.238,.612,.695]]
  const sheen=tint(paint,0xffddb5,.344)
  for(let i=1;i<stations.length;i++) {
    const [x,y,d]=stations[i-1],[b,v,e]=stations[i]
    for (const s of [-1,1]){
      const profile=(u,h,r)=>[
        [u,.184,s*r*.875],[u,.23,s*r*.955],[u,.397,s*r*.983],[u,h-.155,s*r],
        [u,h-.085,s*r*.988],[u,h-.027,s*r*.95],[u,h,s*r*.865],[u,h+.035,0]]
      const left=profile(x,y,d),right=profile(b,v,e)
      const colors=[0x161b21,shade,shade,paint,sheen,paint,upper,upper]
      for(let j=1;j<left.length;j++){
        const lo=colors[j-1],hi=colors[j]
        g.quad(left[j-1],right[j-1],right[j],left[j],[lo,lo,hi,hi])
      }
      g.quad([x,.353,d*.99*s],[b,.353,e*.99*s],[b,.385,e*.99*s],[x,.385,d*.99*s],0x8393a9)
    }
  }
  g.slab(0,.401,0,4.415,.361,1.367,shade)
  for(const [x,y,r] of [stations[0],stations.at(-1)]) {
    g.quad([x,.2,-r*.88],[x,.2,r*.88],[x,y,r],[x,y,-r],[shade,shade,paint,paint])
  }
  for(let j=0;j<4;j++){
    g.slab(2.241,.283+j*.067,0,.012,.048,1.02-j*.058,0x08111c)
  }
  g.slab(2.236,.544,0,.015,.034,.811,0xb3bbc9)
  g.slab(2.246,.479,0,.008,.107,.092,0xded6bd)
  const glass=0x243d62
  g.slab(.04,.886,0,2.66,.049,1.77,0xabbad4)
  section(g,-.86,1.411,0,.51,1.411,[[-.71,0],[-.647,.038,paint],[-.529,.055,sheen],
    [0,.06,upper],[.529,.055,upper],[.647,.038,sheen],[.71,0,paint]])
  for(const s of [-1,1]){
    g.quad([-1.36,.898,.869*s],[1.29,.898,.869*s],[.51,1.44,.69*s],[-.855,1.44,.69*s],[0x111e32,glass,0x5e80ad,0x344f72])
    g.quad([-.26,.9,.876*s],[-.156,.9,.876*s],[-.156,1.43,.707*s],[-.26,1.43,.707*s],iron)
    g.slab(.9,.937,.939*s,.173,.1,.204,paint)
    g.slab(.81,.937,.939*s,.013,.079,.164,0x6b86a3)
    for(const x of [-.99,-.021]) g.slab(x,.784,s*.935,.213,.034,.037,0x9faab5)
    for(const x of [-1.4,1.43]){
      const p=(k,r,w)=>[x+r*sin(k*PI/20),.35+r*cos(k*PI/20),s*w]
      for (let k=0;k<40;k++) {
        g.quad(p(k,.346,.7),p(k+1,.346,.7),p(k+1,.346,.962),p(k,.346,.962),0x0b1018)
        g.quad(p(k,.346,.962),p(k+1,.346,.962),p(k+1,.21,.962),p(k,.21,.962),0x14171d)
        g.quad(p(k,.21,.962),p(k+1,.21,.962),p(k+1,.005,.97),p(k,.005,.97),Math.floor(k/2)%2?0x47566b:0xa6b9ce)
      }
    }
    // Recessed chrome headlight surrounds wrap into the front fenders.
    const lens=(t,h,off)=>[2.253-.181*t*t+off,h+t*.065,(.44+.395*t)*s]
    for(let n=0;n<5;n++){
      const a=n/5,b=a+.2
      const ribbon=(h,v,off,c)=>g.quad(lens(a,h,off),lens(b,h,off),lens(b,v,off),lens(a,v,off),c)
      ribbon(.417,.582,0,0x27313d)
      ribbon(.444,.551,.005,0xffefd1)
      ribbon(.542,.557,.005,0xffbd67)
    }
    g.slab(-2.18,.546,.57*s,.079,.14,.33,0xff381a)
    g.slab(s*2.174,.316,0,.11,.067,1.57,0x8e9aa8)
    g.slab(s*2.2,.356,0,.114,.123,.423,0xc5c3bd)
    for(const dx of [-.237,1.039]){
      g.quad([dx,.378,s*.932],[dx+.016,.378,s*.932],[dx+.016,.827,s*.939],[dx,.827,s*.939],shade)
    }
  }
  for(const [a,b] of [[-1.36,-.855],[1.29,.51]]) {
    g.quad([a,.896,-.87],[a,.896,.87],[b,1.45,.7],[b,1.45,-.7],[0x152943,0x304561,0x688cb5,0x547193])
    for(const s of [-1,1]) g.quad([a,.896,-.875*s],[a,.896,-.794*s],[b,1.45,-.634*s],[b,1.45,-.705*s],upper)
  }
  return g.finish(parent)
}

function streetReflections(count) {
  // One instanced road decal combines the tyre shadow and two low beams.
  const map=canvasMap(512,256,ctx=>{
    const pool=(x,z,w,h,rgb,alpha)=>{
      ctx.save()
      ctx.translate(x,z)
      ctx.scale(w,h)
      const gradient=ctx.createRadialGradient(0,0,0,0,0,1)
      for(const [t,a] of [[0,alpha],[.56,.46*alpha],[1,0]]) {
        gradient.addColorStop(t,'rgba('+rgb+','+a+')')
      }
      ctx.fillStyle=gradient
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
    pool(160,128,139,79,'4,6,15',.94)
    for(const s of [-1,1]){
      pool(42,128+s*29,36,15,'250,56,13',.27)
      pool(345,128+s*31,145,53,'255,227,171',.3)
      pool(299,128+s*29,58,23,'255,237,198',.53)
    }
  })
  const geo=new T.PlaneGeometry(10,5)
  geo.rotateX(-PI/2)
  geo.translate(1.875,.014,0)
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  const strips=new T.InstancedMesh(geo,material,count)
  strips.instanceMatrix.setUsage(T.DynamicDrawUsage)
  strips.frustumCulled=false
  return strips
}

function launch(parent,color) {
  const g=batch(), wood=0xad633a
  // Flared bow, inset varnished deck and a brass rubbing strake.
  const stations=[[-4.9,1.3],[-4.36,1.5],[-2.75,1.62],[1.97,1.62],[3.38,1.43],[4.5,1.04],[5.36,.53],[5.93,.039]]
  for(let i=1;i<stations.length;i++){
    const [a,w]=stations[i-1],[b,v]=stations[i]
    g.quad([-w,.94,a],[w,.94,a],[v,.94,b],[-v,.94,b],wood)
    for (const s of [-1,1]){
      const pt=(x,w,y,r)=>[s*w*r,y,x]
      for (const [u,r,h,R,paint] of [[-.16,.79,.494,.955,color],[.494,.955,.624,.98,0xdec6a1],[.624,.98,.848,1,0x7d391f],[.848,1,.943,1,0xffdda0]]){
        g.quad(pt(a,w,u,r),pt(a,w,h,R),pt(b,v,h,R),pt(b,v,u,r),paint)
      }
      g.quad(pt(a,w,.944,.88),pt(a,w,.944,.96),pt(b,v,.944,.96),pt(b,v,.944,.88),0xffd6a0)
      if(i>=4) {
        g.quad(pt(a,w,1.34,.91),pt(a,w,1.39,.91),pt(b,v,1.39,.91),pt(b,v,1.34,.91),0xf7be78)
        g.post(w*s*.91,.93,a,.445,.034,.034,0xf7be78,6)
      }
    }
  }
  g.slab(0,.431,-4.88,2.62,.99,.13,color)
  g.slab(0,1.166,-.21,2.54,.51,6.49,color)
  g.slab(0,1.39,-.21,2.72,.108,6.62,0xf7ba78)
  g.slab(0,1.83,-.21,2.54,.87,6.46,0xffb545)
  g.slab(0,2.29,-.21,2.87,.158,6.97,0x65351d)
  g.slab(0,2.387,-.21,2.81,.097,6.92,0xf5daa8)
  g.slab(0,2.45,-.21,2.61,.057,6.68,0xd9d5c4)
  for(const s of [-1,1]){
    for(let j=0;j<=6;j++){
      const z=-3.39+j*1.06
      g.slab(s*1.283,1.804,z,.102,.79,.115,0x582a1b)
      if(j<6){
        const c=[0xffdc68,0xf69b42,0xffc052,0xffb554][(j+(s===1?2:0))%4]
        g.quad([s*1.276,1.45,z],[s*1.276,1.45,z+1.06],[s*1.276,2.21,z+1.06],[s*1.276,2.21,z],[0xac501a,c,c,0xffeb94])
      }
    }
    g.slab(s*.715,2.50,-.4,.88,.056,2.46,0x82432d)
    g.slab(s*.715,2.536,-.4,.76,.043,2.3,0x9c684f)
    for(let j=-1;j<=1;j++) g.slab(s*.715,2.562,-.4+j*.59,.84,.024,.085,0xbda480)
    g.slab(s*1.419,2.4,2.745,.176,.098,.227,s>0?0x4bffab:0xff3324)
    for(const x of [-.61,.61]) g.slab(x,1.82,-.21+s*3.243,.092,.87,.09,0x582a1b)
  }
  g.post(0,2.47,1.55,.31,.073,.056,iron)
  g.slab(0,2.78,1.55,.21,.171,.21,flame)
  g.slab(0,1.071,4.42,.22,.254,.41,light)
  return g.finish(parent)
}

function wakeMap() {
  return canvasMap(512,1024,(ctx,rng)=>{
    for(let n=0;n<4800;n++) {
      const t=rng(),z=t*1007,side=n%2?1:-1
      const x=(Math.min(t*344,52)+t*182)*(1+(rng()-.5)*.21)
      ctx.fillStyle='rgba(205,233,255,'+(1-t)*(.12+rng()*.79)+')'
      ctx.beginPath()
      ctx.ellipse(256+side*x,z,1+rng()*2.5,1+rng()*12,-side*.225,0,TAU)
      ctx.fill()
      if(t>.298){
        ctx.fillStyle='rgba(124,198,240,'+(1-t)*.39+')'
        ctx.beginPath()
        ctx.ellipse(256+(rng()-.5)*(49+t*165),z,1+rng()*4,2+rng()*14,0,0,TAU)
        ctx.fill()
      }
    }
  })
}

// Keep vehicles grouped apart from the static city when the caller batches it.
export function bridges(scene,glow) {
  const stone=batch(true),lit=batch(),metal=batch(),panels=batch(),asphalt=batch(),walk=batch()
  buildVaults(stone,lit,metal,glow)
  buildRoad(stone,lit,metal,panels,asphalt,walk)
  lamps(scene,glow)
  rosettes(scene)
  for (const x of [-67.5,67.5]) buildFootbridge(x,stone,lit,metal,glow,walk)
  const texture=stoneMap()
  stone.finish(scene,texture)
  paving(asphalt.finish(scene).material,null,'asphalt')
  paving(walk.finish(scene).material)
  lit.finish(scene)
  metal.finish(scene,null,true)
  panels.finish(scene,ironworkMap(),false,true)

  const moving=new T.Group()
  moving.userData.dynamic=true
  scene.add(moving)
  const paints=[0xf3e5dc,0x385d94,0x1a1f2e,0x9e2e24,0x506783,0xdbdfe8,0x1b3144,0x98928a]
  const cars=[],boats=[]
  for(let i=0;i<18;i++){
    const car=saloon(moving,paints[i%paints.length])
    const dir=i%2?1:-1
    car.rotation.y=dir>0?0:PI
    car.position.z=archZ+dir*2.15
    const phase=Math.floor(i/2)*392/9+Math.sin(i*3.801)*11+dir*11
    cars.push({car,dir,phase})
  }
  const beams=streetReflections(cars.length)
  moving.add(beams)
  const trail=new T.PlaneGeometry(12.3,31)
  trail.rotateX(-PI/2)
  trail.rotateY(PI)
  const foam=new T.MeshBasicMaterial({map:wakeMap(),transparent:true,depthWrite:false,opacity:.82})
  for(let n=0;n<4;n++){
    const dir=n%2?1:-1
    const vessel=new T.Group()
    vessel.rotation.y=dir>0?0:PI
    vessel.position.x=dir*72
    const boat=launch(vessel,[0x3a231f,0x243351,0x624028,0x15434a][n])
    const wake=new T.Mesh(trail,foam)
    wake.position.set(0,.044,-10.4)
    vessel.add(wake)
    moving.add(vessel)
    boats.push({dir,vessel,wake,boat,phase:(n<2?0:230)+(dir>0?291:14)})
  }
  const update=t=>{
    let index=0
    for(const {car,dir,phase} of cars) {
      const x=dir*((phase+392+t*(dir>0?8.6:7.7))%392-196)
      car.position.x=x
      car.position.y=deck(x)+.003
      car.rotation.z=dir*Math.atan((deck(x+1)-deck(x-1))*.5)
      car.updateMatrix()
      beams.setMatrixAt(index++,car.matrix)
    }
    beams.instanceMatrix.needsUpdate=true
    for(const {dir,vessel,wake,boat,phase} of boats) {
      vessel.position.z=dir*((phase+t*(dir>0?4.22:3.7))%460-230)-10
      boat.position.y=.046*sin(t*2.51+phase)
      boat.rotation.z=.02*cos(t*1.46+phase)
      boat.rotation.x=.012*cos(t*1.81+phase)
      wake.scale.x=1+.026*sin(t*3.5+phase)
      wake.scale.z=1+.021*cos(t*3.99+phase)
    }
  }
  update(0)
  return update
}
