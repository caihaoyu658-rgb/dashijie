import * as T from 'three'
import {canvasMap,seed} from './graphics.js'

// The atlas repeats on whole bays only. Shadows sit under the sills, and
// only some of the windows in a lit apartment have their blinds open.
function windows(rng) {
  const map=document.createElement('canvas')
  map.width=map.height=1024
  const ctx=map.getContext('2d')
  function rect(x,y,w,h,c) {
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
  for(let j=0;j<16;j++)for(let i=0;i<16;i++) {
    const x=64*i,y=64*j
    const floor=j%4,wide=i%4===1||i%4===2
    const inset=wide?8:14,w=64-inset*2,left=x+inset
    const lit=rng()<(floor===1 ? .33 : .27)
    const tint=rng()
    rect(x,y,64,64,floor===2?'#45566e':'#3f516c')
    rect(x,y,4,64,'#374961')
    rect(x,y,1,64,'#54647d')
    rect(x+3,y+59,61,5,'#2f425f')
    rect(x+inset-4,y+9,w+8,44,'#1c2f4c')
    rect(x+inset-3,y+6,w+6,3,'#657085')
    const glass=ctx.createLinearGradient(0,y+10,0,y+51)
    if(lit) {
      glass.addColorStop(0,tint<.16?'#ffffd5':'#ffdd9f')
      glass.addColorStop(.43,tint<.16?'#cee5ff':tint<.7?'#ffbf68':'#ffa052')
      glass.addColorStop(1,tint<.16?'#728dae':'#985733')
      rect(x+inset-3,y+52,w+6,6,'#ae7d55')
    }else{
      glass.addColorStop(0,tint<.24?'#536a88':'#273951')
      glass.addColorStop(1,'#1b2941')
    }
    rect(left,y+10,w,40,glass)
    rect(left+2,y+11,4,39,lit?'#ffdfa688':'#7194b436')
    rect(left+w-8,y+11,7,39,lit?'#a0522668':'#0819383e')
    if(rng()<.44)rect(left,y+10,w,4+Math.floor(14*rng()),lit?'#925632b5':'#15244275')
    rect(left+w*.5-1,y+9,2,42,'#26334a')
    if(!wide)rect(left,y+19,w,2,'#293851')
    rect(left-5,y+51,w+10,2,'#7b8496')
    if(floor===1&&wide){
      rect(left-3,y+40,w+6,2,'#15253a')
      for(let k=0;k<8;k++)rect(left+6*k,y+42,2,10,'#14243a')
    }
  }
  const texture=canvasMap(map)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  return texture
}

// Two static draws cover the district. Detail on the horizon is carried by
// changes of silhouette and the filtered atlas rather than individual panes.
function layer() {
  const points=[],uv=[],index=[],colors=[]
  const color=new T.Color()
  function face(a,b,c,d,tint,mapping=null) {
    const n=points.length/3
    index.push(n,n+1,n+2,n,n+2,n+3)
    points.push(...a,...b,...c,...d)
    if(mapping)uv.push(...mapping)
    for(let i=0;i<4;i++){
      color.set(Array.isArray(tint)?tint[i]:tint)
      colors.push(color.r,color.g,color.b)
    }
  }
  function draw(scene,name,map=null){
    const geometry=new T.BufferGeometry()
    geometry.setIndex(index)
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(map)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide}))
    mesh.name=name
    scene.add(mesh)
  }
  return {face,draw}
}

const {sin,cos,abs,min,max,floor,round,PI}=Math
const scaled=(color,k)=>new T.Color(color).multiplyScalar(k)
const corners=(x,y,z,w,d)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]]

export function skyline(scene,height,coast,glow) {
  const rnd=seed(125),facades=layer(),solid=layer()
  const pick=a=>a[floor(rnd()*a.length)]
  const roofTints=[0x354e6b,0x2c3c57,0x435474,0x223853,0x475468]
  const wallTints=[0xf4dfd8,0xcdd8f3,0xa2bfe4,0xe2e8ee,0xf2ccad]
  function casing(a,b,c,cap=false) {
    const shade=scaled(c,.61)
    for(let i=0;i<4;i++)solid.face(a[i],a[(i+1)%4],b[(i+1)%4],b[i],i%2?shade:c)
    if(cap)solid.face(...b,c)
  }
  function house(x,z,w,d,base,top,brightness,roof) {
    const wall=pick(wallTints)
    const ground=corners(x,base,z,w,d),eave=corners(x,top,z,w,d)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      const u=floor(rnd()*16)/16,v=floor(rnd()*16)/16
      const W=u+round((i%2?d:w)/2.65)/16,H=v+max(2,round((top-base)/3.02))/16
      const tint=scaled(wall,brightness*(i%2 ? .72 : 1))
      const shadow=scaled(tint,.57)
      facades.face(ground[i],ground[j],eave[j],eave[i],[shadow,shadow,tint,tint],[u,v,W,v,W,H,u,H])
    }
    const slate=pick(roofTints)
    const lip=corners(x,top+.28,z,w+.6,d+.6)
    casing(eave,lip,scaled(0x728296,brightness))
    if(roof<.48) {
      // Hipped roofs and an occasional small chimney.
      casing(lip,corners(x,top+2.8,z,w*.59,d*.42),slate,true)
      if(roof<.24)casing(corners(x+w*.23,top+1,z,1.24,1.1),corners(x+w*.23,top+4.1,z,1.24,1.1),0x695a58,true)
    } else {
      solid.face(...lip,slate)
      const width=roof>.86?w*.68:w*.31, rise=roof>.86?3.5:1.23
      const roofZ=z+(rnd()-.5)*d*.4
      casing(corners(x,top+.27,roofZ,width,d*.38),corners(x,top+rise,roofZ,width,d*.38),scaled(slate,1.27),true)
    }
  }
  function tree(x,y,z,r) {
    const tint=pick([0x1f534f,0x214863,0x1c4d54,0x143f46])
    const shade=scaled(tint,.35),tip=scaled(tint,1.33)
    const point=i=>[x+r*sin(i*PI/3),y+r*(1.1+rnd()*.26),z+r*cos(i*PI/3)]
    const ring=Array.from({length:6},(_,i)=>point(i))
    const top=[x+.13*r,y+r*2.5,z]
    for(let i=0;i<6;i++){
      const j=(i+1)%6
      solid.face([x,y-.14,z],ring[i],top,ring[j],[shade,tint,tip,tint])
    }
  }

  // Close both bends of the river with a curved quay. Beyond the existing
  // terrain, continuous slopes hide the boundary between the city and hills.
  const bend=x=>317-29*min(1,abs(x)/115)**2+7*cos(x*.028)-5*sin(x*.038)
  function distantHeight(x,z){
    const foot=2.5+max(0,min(1,(abs(x)-107)/64))*(height(x,Math.sign(z)*320)-2.5)
    return foot+max(0,abs(z)-321)*(.116+.035*cos(x*.039))
  }
  // The last ridge sits beyond the nearer hills and breaks the infinite
  // river plane's straight horizon from the tower observation floor.
  const ridge=(i,y)=>{
    const a=i*PI/96
    return [975*sin(a),y??(119+14*cos(7*a)+9*sin(13*a)+3*sin(43*a)),975*cos(a)]
  }
  for(let i=0;i<192;i++) {
    solid.face(ridge(i,-15),ridge(i+1,-15),ridge(i+1),ridge(i),
      [0x173b5d,0x173b5d,0x315780,0x315780])
  }
  for(const s of [-1,1]){
    for(let i=-40;i<40;i++){
      const x=i*3,b=x+3,u=s*bend(x),v=s*bend(b)
      solid.face([x,-.3,u],[b,-.3,v],[b,2.47,v],[x,2.47,u],[0x1a263c,0x1a263c,0x667180,0x667180])
      solid.face([x,2.47,u],[b,2.47,v],[b,2.47,s*332],[x,2.47,s*332],0x334456)
      if(i%3===0){
        const light=[x,2.52,u]
        solid.face([x-.45,2.02,u-s*.12],[x+.45,2.02,u-s*.12],[x+.45,2.87,u-s*.12],[x-.45,2.87,u-s*.12],0xffcc76)
        glow(...light,0xffae55,9,.85)
        tree(x,2.46,u+s*5,1.8+1.4*rnd())
      }
    }
    for(let x=-576;x<576;x+=12){
      for(const [a,b] of [[317,336],[336,405],[405,585]]){
        const p=(x,d)=>[x,distantHeight(x,d*s)-.1,s*(d===317?max(d,bend(x)+1):d)]
        solid.face(p(x,a),p(x+12,a),p(x+12,b),p(x,b),[0x233b48,0x233b48,0x1b3549,0x1b3549])
      }
    }
    for(let row=0;row<4;row++){
      for(let i=-21;i<=21;i++){
        const x=i*23+(rnd()-.5)*3,z=s*(336+row*25+4*rnd())
        const y=distantHeight(x,z)
        if(rnd()<.12)continue
        house(x,z,12+rnd()*6,13+rnd()*5,y-6,y+8+rnd()**2*(19+row*4),.48+ .24*rnd(),rnd())
      }
    }
    // Fill the side-view horizon as well as the view straight up the river.
    for(let z=-320;z<320;z+=10) {
      const p=(d,w)=>[s*d,height(s*500,w)-.2+(d-500)*.1,w]
      solid.face(p(499,z),p(499,z+10),p(660,z+10),p(660,z),0x1f3b49)
    }
  }

  // Set parcels wholly beyond the navigable rectangle including the eaves.
  // Leave a landscaped setback between the old facades and this district.
  for(const s of [-1,1]) {
    for(let row=-12;row<=12;row++){
      const Z=row*24
      for(let col=0;col<=15;col++){
        const X=109+24*col
        const x=s*(X+2.5*rnd()),z=Z+3*(rnd()-.5)
        const w=12+6*rnd(),d=11+6*rnd()
        const xMin=abs(x)-w*.5-.3,zMin=z-d*.5-.3,zMax=z+d*.5+.3
        if(xMin<212&&zMax>-199&&zMin<171) continue
        if(xMin<abs(coast(z,s))+7)continue
        const near=X<280&&abs(z)<238
        if(rnd()<(near ? .105 : .205)){
          for(const t of [-1,1])tree(x+t*3,height(x+t*3,z),z,2.75+1.55*rnd())
          continue
        }
        const rank=min(1,(X-100)/230)
        const rise=8+floor(rnd()*4)*2.9+(rnd()>.85?10*rank:0)+rank*5
        const y=height(x,z)
        const base=min(y,...corners(x,0,z,w,d).map(([a,,b])=>height(a,b)))-1.75
        house(x,z,w,d,base,y+rise,(near ? .81 : .61)+rnd()*.27,rnd())
      }
    }
    // Rows of tree crowns and amber lamps outline the neighborhood streets.
    // Follow the same 2.5 m rows as the bank mesh to keep the streets on
    // the ground as the terrain climbs behind the playable neighborhood.
    function terrain(x,z) {
      const bank=coast(z,s)
      const step=(500*s-bank)/96
      const k=(x-bank)/step
      const a=bank+floor(k)*step
      return height(a,z)+(height(a+step,z)-height(a,z))*(k-floor(k))+.074
    }
    for(let i=0;i<5;i++){
      const x=s*(218+24*i)
      const p=(z,d)=>[x+d,terrain(x+d,z),z]
      const tint=z=>Math.abs(Math.round(z/22.5)*22.5-z)<2?0x59463b:0x28344b
      for(let z=-292.5;z<292.5;z+=2.5){
        const b=z+2.5
        solid.face(p(z,-2.1),p(z,2.1),p(b,2.1),p(b,-2.1),[tint(z),tint(z),tint(b),tint(b)])
        if(z%22.5===0){
          const u=x+s*1.99,h=terrain(u,z)+.53
          solid.face([u-.21,h,z],[u+.21,h,z],[u+.21,h+.39,z],[u-.21,h+.39,z],0xffc270)
          glow(u,h+.24,z,0xffa356,9,.78)
        }
      }
    }
    for(let z=-295;z<=295;z+=11.25){
      const x=s*(213+1.8*rnd())
      const y=height(x,z)
      if(abs(z-96)>7){
        tree(x,y,z,2.6+rnd()*1.5)
        glow(x-s*2.75,y+2.9,z,0xffa65b,8,.61)
      }
      if(z < -178 || z > 157) {
        const bank=coast(z,s)
        tree(bank+s*7,height(bank+s*7,z),z,2.68+rnd()*1.54)
        glow(bank-.3*s,height(bank,z)+.51,z,0xff9b38,11,1.15)
      }
    }
    for(const z of [-200,-175,173,205]){
      for(let x=105;x<291;x+=11.4){
        if(x<abs(coast(z,s))+9)continue
        const a=s*x
        tree(a,height(a,z),z,2+rnd()*2.3)
        glow(a,height(a,z-4)+2.8,z-4,0xffa843,9,.72)
      }
    }
  }
  facades.draw(scene,'Distant windows',windows(seed(237)))
  solid.draw(scene,'Distant roofs and waterfront')
}
