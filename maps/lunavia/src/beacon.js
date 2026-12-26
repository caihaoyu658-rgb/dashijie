import * as T from 'three'
import {seed} from './graphics.js'

const {sin,cos,PI,pow,max,min,exp} = Math
const tau = 2*PI
const vec = (x,y,z) => new T.Vector3(x,y,z)
const radial = (a,y,r) => vec(r*sin(a),y,r*cos(a))
const mix = (a,b,t) => new T.Color(a).lerp(new T.Color(b),max(0,min(1,t)))
const shade = (color,weight) => new T.Color(color).multiplyScalar(weight)
const origin = vec(30,0,-148), up=vec(0,1,0)
const angle = .39

// One vertex-lit mesh holds the keeper's station, cut stone and landing.
export function beacon(scene,glow) {
  const rng=seed(711)
  const vertices=[], colors=[], indices=[]
  function light(point,size,intensity=1,color=0xffa338) {
    const p=point.clone().applyAxisAngle(up,angle).add(origin)
    glow(p.x,p.y,p.z,color,size,intensity)
  }
  function face(a,b,c,d,ca,cb=ca,cc=cb,cd=ca) {
    const i=vertices.length/3
    for (const p of [a,b,c,d]) vertices.push(p.x,p.y,p.z)
    for (const k of [ca,cb,cc,cd]) {
      const col=k.isColor?k:new T.Color(k)
      colors.push(col.r,col.g,col.b)
    }
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Sweep a radial profile between two levels. Profiles can also run flat
  // for cornices, conical roofs and the annular balcony.
  function lathe(y,r,h,s,col,n=48) {
    const tint = typeof col==='function'?col:()=>col
    for (let i=0;i<n;i++) {
      const a=tau*i/n, b=tau*(i+1)/n
      face(radial(a,y,r),radial(b,y,r),radial(b,h,s),radial(a,h,s),
        tint(a,y,i),tint(b,y,i),tint(b,h,i),tint(a,h,i))
    }
  }
  function beam(a,b,r,s,col,n=5) {
    const d=b.clone().sub(a).normalize()
    const u=d.clone().cross(Math.abs(d.y)>.97?vec(1,0,0):up).normalize()
    const v=d.clone().cross(u)
    const p=(c,k,t)=>c.clone().addScaledVector(u,k*cos(t)).addScaledVector(v,k*sin(t))
    for(let j=0;j<n;j++) {
      const l=j*tau/n, h=(j+1)*tau/n
      face(p(a,r,l),p(a,r,h),p(b,s,h),p(b,s,l),shade(col,.76+.24*cos(l)))
    }
  }
  function plank(x,y,z,w,h,d,col) {
    const point=(l,k,n)=>vec(x+w*l*.5,y+k*h*.5,z+d*n*.5)
    const a=point(-1,1,-1),b=point(1,1,-1),c=point(1,1,1),e=point(-1,1,1)
    face(a,b,c,e,col)
    const ring=[a,b,c,e,a]
    for (let i=0;i<4;i++) {
      const p=ring[i],q=ring[i+1]
      face(p,q,q.clone().addScaledVector(up,-h),p.clone().addScaledVector(up,-h),shade(col,i%2?.41:.54))
    }
  }

  // Jagged wave-cut skerries; sloped faces darken at the waterline.
  function rock(x,z,r,h) {
    const n=5+Math.floor(rng()*3)
    const top=[],mid=[],base=[]
    const a0=rng()*tau
    const off=rng()*.4-.2
    const granite=mix(0x455774,0x787684,rng()*.8)
    for(let i=0;i<n;i++) {
      const a=a0+(i+.34*rng())*tau/n
      const w=r*(.79+.27*rng())
      base.push(vec(x+sin(a)*w*.93,-.72,z+cos(a)*w*.93))
      mid.push(vec(x+sin(a)*w,h*(.27+rng()*.22),z+cos(a)*w))
      top.push(vec(x+(sin(a)*.6+off)*w,h*(.84+.14*sin(a0+a)+rng()*.08),z+cos(a)*w*.56))
    }
    for(let i=0;i<n;i++) {
      const j=(i+1)%n
      const glowSide=pow(max(0,cos(i*tau/n+a0+.48)),3)
      const side=shade(granite,.23+.48*glowSide+.12*rng())
      const wet=mix(0x0e2038,side,.28)
      face(base[i],base[j],mid[j],mid[i],0x071930,0x071930,wet,wet)
      face(mid[i],mid[j],top[j],top[i],wet,wet,side,side)
      const peak=vec(x+off*r,h,z)
      face(top[i],top[j],peak,peak,shade(granite,.61+glowSide*.48))
    }
  }
  lathe(-.5,10,3.5,7.3,0x282942)
  for (let j=0;j<96;j++) {
    const a=j*2.39996, r=6.4+7*rng()
    const x=sin(a)*r,z=cos(a)*r
    if(z>5&&Math.abs(x)<(z>10?4.5:3.2))continue
    const radius=min(1.38+rng()*2.22,15.8-r)
    rock(x,z,radius,(.75+rng()*.52)*(15-r)*.39+.35)
  }
  for (let j=0;j<63;j++) {
    const a=j*2.407, r=12.35+2.4*rng()
    if(cos(a)>.91)continue
    rock(sin(a)*r,cos(a)*r,.38+rng()*.72,.36+rng()*.74)
  }

  // Rusticated stone breakwater and projecting coping stones.
  function masonry(radius,y0,dy,courses,count,color) {
    for(let j=0;j<courses;j++) {
      const y=y0+j*dy
      lathe(y,radius-.05,y+dy,radius-.05,0x392f37,count)
      for (let i=0;i<count;i++) {
        const a=(i+(j%2)*.5)*tau/count,b=a+tau/count-.004
        const r=radius+.024*rng()
        const c=shade(color,.63+.37*rng())
        face(radial(a,y,r),radial(b,y,r),radial(b,y+dy-.03,r),radial(a,y+dy-.03,r),shade(c,.6),shade(c,.6),c,c)
      }
    }
  }
  masonry(7.28,1.35,.47,6,37,0x9b8182)
  lathe(4.13,7.48,4.32,7.48,0xc6946e)
  lathe(4.32,7.48,4.32,0,(a,y,i)=>shade(0xcfa883,.8+.14*(i%2)))
  // Landing and the descending granite stair.
  for(let i=0;i<17;i++) {
    const y=4.32-i*.19,z=7.42+i*.302
    plank(0,y-.22,z,3.15,.44,.322,i%2?0xb0a09b:0xa19691)
    if(i%4===0) {
      for(const d of [-1,1]) {
        beam(vec(1.4*d,y-.1,z),vec(1.4*d,y+.83,z),.064,.048,0x68514a)
        if(i<16) beam(vec(1.4*d,y+.83,z),vec(1.4*d,y+.07,z+1.208),.049,.049,0xd3a062)
      }
    }
  }
  for (const d of [-1,1]) {
    beam(vec(1.28*d,4,7.22),vec(1.28*d,.84,12.5),.23,.23,0x6f6065)
    for (const z of [12.24,14.85]) {
      beam(vec(3*d,-.52,z),vec(3*d,1.6,z),.16,.16,0x644336,8)
      beam(vec(3*d,1.58,z),vec(3*d,1.7,z),.18,.14,0xffcb82,8)
      light(vec(3*d,1.69,z),3,.7)
    }
  }
  for(let i=0;i<13;i++)plank(0,.98,12.42+i*.21,6.75,.21,.197,shade(0xae7951,.76+rng()*.31))
  for(const z of [12.3,14.87])plank(0,.77,z,6.4,.21,.16,0x85503c)

  // Tapered rendered masonry. Local uplights fade in broad fans across
  // the wall, keeping the vermilion band in the same illumination.
  const radius=y=>4.4-(y-4.32)*.136
  function wall(a,y,col) {
    const fill=.38+.37*max(0,cos(a+.43))+.18*max(0,-sin(a))
    const lamp=pow(.5+.5*cos(8*a+PI),3)
    const lower=(.34+1.3*lamp)*exp(-(y-4.32)*.4)
    const upper=(.5+.72*lamp)*exp((y-15.9)*.87)
    const c=new T.Color(col)
    c.r*=fill*.89+lower+upper
    c.g*=fill*.91+.7*(lower+upper)
    c.b*=fill*1.16+.31*(lower+upper)
    return c
  }
  for(let j=0;j<32;j++) {
    const y=4.32+j*.36,h=y+.36
    const c=j>=13&&j<21?0xef4237:0xf4ece1
    lathe(y,radius(y),h,radius(h),(a,v)=>wall(a,v,c),64)
  }
  lathe(4.32,4.66,4.62,4.66,0x776665)
  lathe(4.62,4.66,4.81,4.51,0xa4917a)
  lathe(4.81,4.51,4.89,4.31,0xf7d7b3)
  for(const h of [9,11.88])lathe(h-.06,radius(h)+.05,h+.06,radius(h)+.05,(a,y)=>wall(a,y,0xcb342f))
  // Curved window surrounds sit flush to the taper of the shaft.
  function opening(a,y,w,h,door=false) {
    const at=(x,v,offset=.058)=>radial(a+x/radius(y),y+v,radius(y+v)+offset)
    const paint=(l,b,r,t,o,c,k=c)=>face(at(l,b,o),at(r,b,o),at(r,t,o),at(l,t,o),c,c,k,k)
    const base=door?.5:.08
    paint(-w-.15,0,w+.15,h+.15,base,0xc7986f,0xffe4b6)
    paint(-w,0,w,h,base+.024,0x472f2b)
    paint(-w+.083,.04,w-.083,h-.08,base+.044,door?0x15414a:0xff9331,door?0x396475:0xfff0a6)
    if(door) {
      for(let j=0;j<5;j++)paint(-w+.11+j*.306,.09,-w+.141+j*.306,h-.08,base+.055,0x17303d)
      paint(-w+.19,1.28,w-.19,2.17,base+.066,0xe8892e,0xffe8a4)
      paint(-w,1.73,w,1.8,base+.08,0x51362a)
      paint(.49,.93,.61,1.05,base+.1,0xffd078)
      for(const sign of [-1,1]) {
        const q=at(sign*(w+.27),2.12,.30)
        beam(q,q.clone().addScaledVector(up,.4),.12,.14,0xffe4a4,8)
        light(q,4.2,1)
      }
    } else {
      paint(-w,h*.5-.03,w,h*.5+.03,base+.069,0x412e34)
      light(at(0,h*.53,.18),2.7,.55)
    }
    paint(-.035,door?1.28:0,.035,door?2.19:h,base+.09,0x472f2b)
    paint(-w-.22,0,w+.22,.083,base+.10,0xffe2ac)
    for(let i=0;i<14;i++) {
      const p=t=>at((w+.15)*cos(t),h+.44*sin(t),base+.018)
      const s=t=>at(w*cos(t),h+.31*sin(t),base+.025)
      const u=i*PI/14,v=(i+1)*PI/14
      face(s(u),s(v),p(v),p(u),i%2?0xf9d59f:0xe5c69d)
      face(at(0,h,base+.022),s(u),s(v),at(0,h,base+.022),0xffab3c)
    }
  }
  opening(0,4.32,.83,2.54,true)
  for(let i=0;i<6;i++) {
    if(i)opening(i*tau/6,6,.47,1.35)
    opening(i*tau/6,12.53,.39,1.36)
  }
  for(let i=0;i<8;i++) {
    const a=(i+.5)*tau/8
    const p=radial(a,4.8,4.76)
    light(p,5.1,.93)
    beam(radial(a,4.32,4.76),p,.16,.13,0x654e44)
    beam(p,radial(a,4.89,4.76),.14,.14,0xffde81)
  }

  const iron=0x343342, brass=0xd89d5a
  lathe(14.94,3,15.1,3.31,0xa77b58)
  lathe(15.1,3.31,15.27,3.31,0xe4b782)
  lathe(15.27,3.31,15.87,4.27,iron)
  lathe(15.87,4.27,15.98,4.33,brass)
  lathe(15.98,4.33,16.29,4.33,0x414153)
  lathe(16.29,4.33,16.39,4.33,0xffdb94)
  lathe(16.39,4.33,16.39,0,0x987452)
  // Gallery balustrade, lantern and light concentrator.
  for(let i=0;i<24;i++) {
    const a=i*tau/24
    beam(radial(a,16.38,4.13),radial(a,17.49,4.13),.071,.057,iron)
    beam(radial(a,17.49,4.13),radial(a,17.62,4.13),.089,.052,brass)
    if(i%2===0)beam(radial(a,14.51,3.02),radial(a,15.93,4.23),.099,.119,iron)
  }
  for(const y of [16.67,17.04,17.41])lathe(y,4.13,y+.073,4.13,y>17.4?brass:iron)
  lathe(16.39,2.69,16.79,2.69,0x953930)
  lathe(16.79,2.73,16.91,2.73,brass)
  for(let j=0;j<10;j++) {
    const y=16.91+j*.283
    lathe(y,2.57,y+.283,2.57,(a,v)=>mix(0xff9834,0xffffc5,.21+.79*sin((v-16.91)/2.83*PI)),16)
  }
  for(let i=0;i<16;i++) {
    const a=i*tau/16
    beam(radial(a,16.85,2.61),radial(a,19.76,2.61),.095,.095,iron)
    beam(radial(a,16.8,2.61),radial(a,17.05,2.61),.15,.11,brass)
    if(i%2===0)light(radial(a,18.34,2.75),8,.65,0xffbe42)
  }
  for(const y of [17.36,19.25]) lathe(y,2.6,y+.069,2.6,iron,16)
  lathe(19.69,2.72,19.83,3.27,brass)
  lathe(19.83,3.27,19.97,3.27,0x622f36)
  const roof=(a,y)=>mix(0x872334,0xf65938,.5+.48*cos(a+.73))
  lathe(19.97,3.27,20.34,2.93,roof)
  lathe(20.34,2.93,21.64,.54,roof)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    beam(radial(a,20.35,2.94),radial(a,21.65,.54),.044,.031,0xe78150)
  }
  lathe(21.64,.54,21.77,.58,brass)
  lathe(21.77,.58,22.17,.18,0xa44635)
  lathe(22.17,.18,22.43,.25,brass)
  lathe(22.43,.25,22.65,.09,0xffcc6e)
  lathe(22.65,.07,23.63,.015,brass)
  light(vec(0,18.39,0),29,1.1)

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.position.copy(origin)
  mesh.rotation.y=angle
  mesh.name='Lunavia • beacon'
  scene.add(mesh)
}
