import {bedroom,bedroomAt,bedroomSolid} from './bedroom.js'
import {fitShop} from "./storeInterior.js"
import {address,roomLighting,switches} from './houseLights.js'
import * as T from 'three'
import {seed} from './graphics.js'

export const levelY=f=>f===0?0:4.3+(f-1)*3.45
export const stairs={a:-3.25,b:3.25,back:2,half:.685}
export function local(h,x,z){
  const c=Math.cos(h.yaw),s=Math.sin(h.yaw)
  return {x:c*(x-h.x)-s*(z-h.z),z:s*(x-h.x)+c*(z-h.z)}
}
export function absolute(h,x,z){
  const c=Math.cos(h.yaw),s=Math.sin(h.yaw)
  return {x:h.x+c*x+s*z,z:h.z-s*x+c*z}
}
export function obstruction(h,f,x,z){
  const a=Math.abs(x),d=h.d/2
  if(!f&&h.style==='cafe'){
    return x< -4.38&&z> -2.28||a>7.06&&z> -2.91||x>2.8&&z> -2.22||x< -2.18&&z> -1.15
  }
  if(f===h.floors-1)return z>1&&a>h.w/2-2.6
  if(a>1.02&&a<1.68&&z>-.56&&(z<.41||z>1.98))return true
  if(a>1.68&&z> -1.21&&z<(!f&&h.style!=='home'?.23:-.32))return true
  if(x< -1.68&&z>=-.32&&bedroomAt(h,f))return bedroomSolid(h,x,z)
  if(a>h.w/2-1.46&&z<3.48&&z>.2)return true
  if(a>h.w*.28-.88&&a<h.w*.28+.88&&z>.97&&z<2.41)return true
  return f===0&&h.style!=='home'&&a>1.14&&z>d-1.35
}

// Signed height in the local coordinates of one continuous return corridor.
// The movement surface is smooth; the separate visual treads retain their nosing.
export function advanceInside(h,state,x,z,prev){
  const {a,b,half,back}=stairs
  const band=z+h.d/2-back, oldBand=prev.z+h.d/2-back
  const flight=state.flight
  let f=state.f
  const top=h.floors-1
  if(Math.abs(x)>h.w/2-(f===top?1.58:.40)||z< -h.d/2+(f===top?1.32:.4))return
  if(z>h.d/2-(f===top?1.6:.4)&&(f||Math.abs(x)>.67))return
  if(flight!=null){
    if(Math.abs(band)>half-.09)return
    if(x<=a)f=flight
    else if(x>=b)f=flight+1
    else return climb(x,flight)
  }else if(x>a&&x<b&&Math.abs(band)<half+.13){
    if(Math.abs(oldBand)>half-.09||Math.abs(band)>half-.09)return
    if(prev.x<=a&&f<top)return climb(x,f)
    if(prev.x>=b&&f>0)return climb(x,f-1)
    return
  }
  if(obstruction(h,f,x,z))return
  return {f,flight:null,y:2.5+levelY(f)}
}
function climb(x,f){
  const t=(x-stairs.a)/(stairs.b-stairs.a)
  return {f,flight:f,y:2.5+T.MathUtils.lerp(levelY(f),levelY(f+1),t)}
}

const cube=new T.BoxGeometry()
const unit=new T.CylinderGeometry(.5,.5,1,18)
const shade=new T.CylinderGeometry(.27,.5,1,24)
// Rounded upholstery, mouldings and table edges share an indexed bevel.
function padded(k){
  const g=new T.BoxGeometry(1,1,1,4,4,4)
  const v=new T.Vector3(),u=new T.Vector3(),p=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<p.count;i++){
    u.fromBufferAttribute(p,i)
    v.copy(u).clampScalar(-.25,.25)
    u.sub(v).normalize()
    v.multiplyScalar(2-4*k).addScaledVector(u,k)
    p.setXYZ(i,v.x,v.y,v.z)
    n.setXYZ(i,u.x,u.y,u.z)
  }
  return g
}
const soft=padded(.19),edge=padded(.064)
const globe=new T.SphereGeometry(.5,14,9)
const loop=new T.TorusGeometry(.034,.007,7,18)
const c=new T.Color()
const v=new T.Vector3(),n=new T.Vector3()
const warm=0xffd997,brass=0xca8840,iron=0x292227,oak=0x82462c,cream=0xf3d9b9
const vertexShader=`
  ${roomLighting}
  attribute vec3 tone,room;
  attribute vec4 info;
  varying vec3 col,st,N;
  varying vec4 data;
  varying float dist;
  void main(){
    col=tone; st=room; N=normal; data=info; data.w=withLight(info.w);
    vec4 p=modelViewMatrix*vec4(position,1.);
    dist=length(p.xyz);
    gl_Position=projectionMatrix*p;
  }
`
const fragmentShader=`
  varying vec3 col,st,N;
  varying vec4 data;
  varying float dist;
  varying float powerLevel;
  float hash(vec2 a){
    vec3 b=fract(a.xyx*vec3(.1031,.1030,.0973));
    b+=dot(b,b.yzx+33.33);
    return fract((b.x+b.y)*b.z);
  }
  float noise(vec2 p){
    vec2 a=floor(p),q=fract(p); q=q*q*(3.-2.*q);
    return mix(mix(hash(a),hash(a+vec2(1,0)),q.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),q.x),q.y);
  }
  void main(){
    vec3 base=col;
    vec3 norm=normalize(N);
    vec2 uv=abs(N.y)>.5?st.xz:vec2(dot(st.xz,vec2(1.)),st.y);
    float type=data.w, h=data.y;
    float micro=1.-smoothstep(.003,.025,length(fwidth(uv)));
    float g=noise(uv*105.);
    if(type<1.5){
      vec2 board=uv*vec2(.57,6.3);
      board.x+=.42*floor(board.y);
      vec2 edge=abs(fract(board)-.5);
      float joint=1.-smoothstep(.458,.50,max(edge.x,edge.y));
      float grain=noise(uv*vec2(4.,83.)+noise(uv*6.)*2.);
      base*=.84+.24*hash(floor(board))+.31*(grain-.5)*micro;
      base*=mix(.7,1.,mix(1.,joint,1.-smoothstep(.003,.034,length(fwidth(uv)))));
    }else if(type<2.5){
      base*=.88+.23*noise(uv*vec2(10.,65.)+noise(uv*8.));
    }else if(type<3.5){
      base*=.9+.2*g;
    }
    base*=1.+(g-.5)*.14*micro;
    vec2 q=vec2(abs(st.x)-data.x,st.z);
    float sofaX=data.x/.56-.8-data.x;
    if(type>6.5 && type<8.5){
      vec2 thread=(uv+st.y*.89)*vec2(391.,582.);
      base*=.92+.24*micro*noise(thread)+.12*(noise(uv*36.)-.5);
      base+=vec3(.032,.022,.019)*pow(1.-abs(norm.y),2.);
    }
    if(type>7.5&&type<8.5){
      vec2 r=q-vec2(0.,1.6);
      vec2 a=abs(r);
      float edge=max(a.x-1.02,a.y-.75);
      float w=max(.001,fwidth(edge));
      float border=1.-smoothstep(.005,.005+w,abs(edge-.04));
      float motif=abs(abs(fract((a.x+a.y-edge)*6.25)-.5)*.15+abs(edge-.16)-.043);
      border+=1.-smoothstep(.008,.008+w,motif);
      float medallion=abs(length(r*vec2(.8,1.))-.73-.052*cos(atan(r.x,r.y)*12.));
      border+=.65*(1.-smoothstep(.006,.008+w,medallion));
      base=mix(base,vec3(.64,.375,.143),min(1.,border)*.72);
    }
    // Wainscot and small woven details pick up the warm light close to walls.
    if(type>10.5&&type<11.5&&abs(norm.z)>.65){
      float qx=abs(fract((q.x+.33)/.66)-.5);
      float pattern=abs(cos(q.x*31.4)+cos(st.y*22.));
      base*=1.+.07*smoothstep(1.8,2.,pattern);
      if(st.y<.93)base*=.75+.28*smoothstep(.42,.46,qx);
    }
    vec3 L=vec3(abs(st.x)>1.33?sign(st.x)*data.x:0.,h-.62,abs(st.x)>1.33?1.48:.45)-st;
    float falloff=3.65/(1.17+dot(L,L));
    vec3 direct=vec3(1.,.618,.315)*falloff*(.33+.88*max(0.,dot(norm,normalize(L))));
    // Warm reflected ceiling light and blue fill from the window wall.
    vec3 radiance=vec3(.20,.142,.128)+direct*data.z;
    radiance+=vec3(.13,.19,.32)*(.19+smoothstep(1.,5.7,st.z))*max(0.,norm.z);
    radiance+=vec3(.25,.15,.092)*max(0.,norm.y);
    float lamp=length(vec3(abs(st.x)-data.x-.855,st.y-1.24,st.z+.18));
    if(st.x< -1.45)lamp=length(vec3(abs(st.x+data.x)-1.268,st.y-1.015,st.z+.092));
    radiance+=vec3(1.,.48,.14)*data.z*(.36/(.15+lamp*lamp));
    float windowLight=smoothstep(1.8,5.3,st.z)*(.25+.75*max(0.,norm.y));
    radiance+=vec3(1.,.64,.30)*data.z*windowLight*(.45+smoothstep(22.,88.,dist)*2.95);
    float contact=abs(norm.y)>.7?1.:.51+.49*smoothstep(0.,.33,min(st.y,h-st.y));
    if(type<1.5){
      vec2 t=st.xz-vec2(sign(st.x)*data.x,1.6);
      contact*=1.-.46*exp(-dot(t*t,vec2(1.84,2.9)));
    }
    vec3 wallLamp=vec3(abs(st.x)-2.65,st.y-2.14,st.z+.64);
    radiance+=vec3(1.,.56,.21)*.94*smoothstep(-.5,.3,-st.z-.95)/(.18+dot(wallLamp,wallLamp));
    float byWindow=smoothstep(3.2,5.75,abs(st.x));
    radiance+=vec3(.05,.087,.145)*byWindow;
    // Broad contact and tight core shadows on the rug, parquet and credenza.
    if(norm.y>.68&&st.y<.105){
      vec2 tq=abs(q-vec2(0.,1.63));
      contact*=.32+.68*smoothstep(-.16,.30,max(tq.x-.56,tq.y-.36));
      contact*=.45+.55*smoothstep(.012,.102,length(tq-vec2(.51,.32)));
      contact*=.24+.76*smoothstep(-.06,.32,max(abs(q.x-sofaX)-.45,abs(q.y-1.91)-1.39));
      contact*=.31+.69*smoothstep(-.05,.29,max(abs(q.x)-1.24,q.y-.08));
      contact*=.48+.52*smoothstep(0.,.43,abs(st.z+.5));
    }
    if(type>9.5&&type<10.5){
      vec2 t=st.xz-vec2(sign(st.x)*data.x,1.63);
      contact*=.51+.49*smoothstep(.08,.18,length(t-vec2(.30,0.)));
      contact*=.53+.47*smoothstep(-.01,.05,max(abs(t.x+.19)-.17,abs(t.y)-.13));
    }
    vec3 outColor=base*radiance*contact;
    if(type>4.5&&type<5.5)outColor=col*data.z;
    if(type>5.5&&type<6.5)outColor=col;
    if(type>8.5&&type<9.5){
      vec2 a=vec2(q.x/1.46+.5,(st.y-1.36)/1.02);
      float wave=noise(vec2(a.x*16.,a.y*160.))-.5;
      float sun=length((a-vec2(.68,.68))*vec2(1.45,1.));
      vec3 ink=mix(vec3(.83,.379,.145),vec3(.014,.09,.17),smoothstep(.29,1.,a.y));
      ink+=vec3(.68,.54,.22)*exp(-sun*7.);
      ink=mix(ink,vec3(1.,.96,.63),1.-smoothstep(.087,.091,sun));
      for(int i=0;i<4;i++){
        float k=float(i);
        float ridge=.44-k*.061+.26*noise(vec2(a.x*3.+k*2.,k))+.09*noise(vec2(a.x*11.,k))+.019*noise(vec2(a.x*60.,k));
        ink=mix(ink,vec3(.011,.047,.076)*(.89+pow(3.-k,2.)),1.-smoothstep(ridge-.003,ridge+.003,a.y));
      }
      if(a.y<.32){
        ink=vec3(.012,.11,.14)+vec3(.036,.096,.105)*wave;
        ink+=vec3(1.,.63,.2)*exp(-abs(a.x-.68+wave*.27)*19.)*(.5+wave);
      }
      outColor=ink*(.68+.28*g)*(.83+.34*radiance);
    }
    if(powerLevel<.5){
      vec3 night=vec3(.056,.109,.22)*(.61+.36*max(0.,norm.y));
      night+=vec3(.135,.16,.22)*windowLight;
      outColor=base*night*contact+.002;
    }
    gl_FragColor=vec4(outColor,1.);
    #include <colorspace_fragment>
  }
`

// Entire furnished house compiled into one indexed mesh. Only nearby houses
// need the fittings; the structural and light proxy stays in the distant view.
export function buildHome(h,detailed,material){
  const random=seed(h.index*3221+7),pos=[],color=[],room=[],info=[],normal=[],indices=[]
  const W=h.w/2,D=h.d/2,mid=.28*h.w,back=-D+stairs.back
  let base=0,ceiling=0,intensity=1,storey=0
  function part(geo,x,y,z,w,b,d,tone,t=3,rz=0){
    const {position:p,normal:a}=geo.attributes
    c.set(tone)
    const co=Math.cos(rz),si=Math.sin(rz),start=pos.length/3
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);n.fromBufferAttribute(a,i)
      const u=x+w*v.x*co-b*v.y*si,l=y+w*v.x*si+b*v.y*co,r=z+d*v.z
      pos.push(u,l+base,r)
      const upperSurface=t===1&&y>2&&n.y>.5
      room.push(u,upperSurface?l-ceiling:l,r)
      normal.push(n.x*co-n.y*si,n.x*si+n.y*co,n.z)
      color.push(c.r,c.g,c.b);info.push(mid,upperSurface?3.45:ceiling,intensity,t+16*address(h,storey+(upperSurface?1:0)))
    }
    for(const i of geo.index.array)indices.push(start+i)
  }
  const box=(...args)=>part(cube,...args),round=(...args)=>part(unit,...args)
  const mould=(...args)=>part(edge,...args),pad=(...args)=>part(soft,...args)
  const ball=(...args)=>part(globe,...args)
  function railing(x,y,X,Y,z){
    box((x+X)/2,(y+Y)/2,z,Math.hypot(X-x,Y-y)+.034,.065,.08,oak,2,Math.atan2(Y-y,X-x))
  }
  function stairwell(f){
    const steps=f===0?24:20
    const {a,b,half}=stairs,run=b-a,dy=ceiling/steps,dx=run/steps
    // 179 mm and 172.5 mm risers with solid stringers and a continuous handrail.
    for(let j=0;j<steps;j++){
      const x=a+(j+.5)*dx,y=(j+1)*dy
      box(x,y-.14,back,dx+.001,.28,half*2,0x633525,2)
      box(x-.013,y-.024,back,dx+.026,.048,half*2+.02,0xc38752,2)
      box(x-dx*.5-.014,y-.024,back,.015,.014,half*2+.024,brass)
      for(const s of [-1,1]){
        const z=back+s*(half-.033)
        box(x,y+.414,z,.032,.902,.032,iron)
        if(j%4===0)box(x,y+.725,z,.048,.042,.048,brass)
      }
    }
    for(const s of [-1,1]){
      const z=back+s*(half-.033)
      railing(a,.98,b,ceiling+.98,z)
      railing(a,-.052,b,ceiling-.052,z)
      for(const x of [a,b])box(x,(x===a?0:ceiling)+.48,z,.08,.97,.08,oak,2)
      if(f===h.floors-2){
        for(let i=0;i<29;i++)box(a+.22*i,ceiling+.5,z,.027,1,.027,iron)
        railing(a,ceiling+1,b,ceiling+1,z)
      }
    }
    if(f===h.floors-2){
      for(let s=-1;s<=1;s+=.25)box(a,ceiling+.5,back+s*half,.033,1,.033,iron)
      box(a,ceiling+1,back,.07,.067,half*2,oak)
    }
  }
  function pendant(x,z,r){
    const y=ceiling-.67
    if(!detailed){box(x,y,z,.65,.31,.65,0xffdd88,5);return}
    round(x,ceiling-.172,z,.34,.055,.34,brass)
    round(x,ceiling-.392,z,.023,.4,.023,iron)
    round(x,y+.14,z,.115,.17,.115,brass)
    part(shade,x,y,z,r,.29,r,warm,5)
    round(x,y-.146,z,r,.016,r,brass)
    round(x,y-.16,z,r*.74,.025,r*.74,0xffffe0,6)
  }
  for(let f=0;f<h.floors;f++){
    storey=f
    base=levelY(f)
    const top=f===h.floors-1,coffee=f===0&&h.style==='cafe'
    ceiling=top?2.72:levelY(f+1)-base
    intensity=[1.54,1.02,.7,1.23,1.35][(h.index+f)%5]
    const tint=[0x39716a,0x844e3f,0x415872,0x6f7648,0x875052][(h.index+f)%5]
    const plaster=[0xe8c7a3,0xd8b996,0xffdfba][(h.index+f)%3]
    if(!f)box(0,-.07,0,h.w-.19,.18,h.d-.19,0xa67554,1)
    if(top){
      box(0,ceiling-.074,0,h.w-3.8,.13,h.d-3.8,plaster)
    }else{
      // Solid floor on four sides of an actual stair aperture.
      const strip=(x,z,w,d)=>box(x,ceiling-.068,z,w,.175,d,0xb98b62,1)
      strip(0,back/2+stairs.half/2+D/2,h.w-.22,D-back-stairs.half)
      strip(0,back-1.29,h.w-.22,1.21)
      for(const s of [-1,1])strip(s*(W+stairs.b-.1)/2,back,W-stairs.b-.1,stairs.half*2)
      if(detailed)stairwell(f)
    }
    if(coffee)continue
    if(detailed&&!top){
      for(const s of [-1,1]){
        const x=s*2.65
        box(x,2.15,-.607,.155,.48,.056,brass)
        round(x,2.15,-.715,.088,.34,.088,warm,6)
        for(const dir of [-1,1])round(x,2.15+dir*.17,-.715,.104,.023,.104,brass)
      }
    }
    pendant(0,.45,.51)
    for(const side of [-1,1]){
      const x=side*mid
      pendant(x,1.48,.63)
      if(!top){
        // Real partitions, skirting, glazed-room thresholds and door reveals.
        const sx=side*1.35
        box(sx,ceiling/2,(D+2.15)/2,.15,ceiling,D-2.15,plaster)
        box(sx,ceiling/2,-.14,.15,ceiling,.74,plaster)
        box(sx,ceiling/2+1.17,1.19,.15,ceiling-2.34,1.92,plaster)
        box(side*(W+1.25)/2,ceiling/2,-.51,W-1.53,ceiling,.14,tint,11)
        if(detailed){
          box(side*(W+1.25)/2,.92,-.401,W-1.53,.087,.073,oak,2)
          box(side*(W+1.25)/2,.965,-.382,W-1.53,.022,.068,brass)
          box(side*(W+1.25)/2,.12,-.403,W-1.53,.24,.077,oak,2)
          box(side*(W+1.25)/2,ceiling-.26,-.385,W-1.53,.23,.11,cream)
          for(const z of [.23,2.15]){
            box(sx,1.17,z,.227,2.35,.115,oak,2)
            box(sx,1.17,z,.236,2.35,.032,brass)
          }
          box(sx,2.37,1.19,.236,.15,2.14,oak,2)
          box(sx,.12,(D+2.15)/2,.212,.24,D-2.15,oak,2)
          box(sx,ceiling-.28,(D+2.15)/2,.225,.24,D-2.15,cream)
        }
      }
      if(!detailed)continue
      if(!f&&h.style!=="home"){
        fitShop({h,box,round,part,shade,side,x,W,D,ceiling})
        continue
      }
      if(side===-1&&bedroomAt(h,f)){
        bedroom({h,f,x,W,box,pad,mould,ball,round,part,shade,tint})
        continue
      }
      const rugZ=top?.68:1.6
      // Rugs, woven edging and a pair of salon tables.
      box(x,.036,rugZ,2.94,.022,2.45,tint)
      box(x,.049,rugZ,2.75,.008,2.28,0xcf9955)
      box(x,.056,rugZ,2.69,.008,2.22,tint)
      box(x,.062,rugZ,2.49,.007,2.02,0xab754e)
      box(x,.068,rugZ,2.43,.007,1.96,tint,8)
      if(top){
        box(x,.41,2.3,1.5,.74,.72,oak,2)
        box(x,.797,2.3,1.6,.056,.78,0xc79971,2)
        for(let j=0;j<5;j++)box(x-.46,.857+j*.065,2.28,.49,.057,.33,j%2?cream:tint)
        continue
      }
      const tableZ=1.63
      for(const s of [-1,1])for(const j of [-1,1])box(x+s*.51,.286,tableZ+j*.32,.059,.46,.059,oak,2)
      mould(x,.51,tableZ,1.29,.08,.87,0xbd9267,2)
      mould(x,.54,tableZ,1.22,.036,.82,0xd2b192,10)
      box(x-.19,.578,tableZ,.36,.041,.27,0x623134,2)
      box(x-.19,.579,tableZ+.007,.35,.031,.267,cream)
      box(x-.19,.604,tableZ,.36,.011,.27,tint)
      for(const i of [-1,1]){
        box(x-.19,.611,tableZ+i*.114,.321,.003,.004,brass)
        box(x-.19+i*.16,.611,tableZ,.004,.003,.228,brass)
      }
      for(let i=0;i<4;i++)box(x-.19,.611,tableZ-.02+i*.012,.11-.018*i,.002,.005,cream)
      round(x+.3,.575,tableZ,.206,.02,.206,cream)
      round(x+.3,.643,tableZ,.14,.12,.14,cream)
      round(x+.3,.705,tableZ,.122,.006,.122,0x471e17)
      part(loop,x+.376,.652,tableZ,1,1,1,cream)
      const outer=side*(W-.8)
      mould(outer,.295,1.91,.87,.39,2.75,oak,2)
      mould(outer,.435,1.91,.894,.123,2.75,tint,7)
      for(const s of [-1,1])for(const j of [-1,1])round(outer+s*.31,.092,1.91+j*1.21,.086,.147,.086,brass)
      mould(outer+.35*side,.75,1.91,.2,.76,2.72,tint,7)
      for(const j of [-1,0,1]){
        pad(outer,.565,1.91+j*.84,.87,.22,.825,tint,7)
        pad(outer+.22*side,.897,1.91+j*.84,.25,.54,.83,tint,7,-.11*side)
        if(j)pad(outer-.056*side,.875,1.91+j*.88,.255,.467,.473,j===1?0xd49951:0xe2c095,7,-.44*side)
      }
      for(const s of [-1,1])pad(outer,.57,1.91+s*1.29,.96,.8,.197,tint,7)
      // Framed miniature night landscape over a walnut credenza.
      box(x,.45,-.194,2.43,.83,.48,oak,2)
      for(let j=-1;j<=1;j++){
        box(x+j*.775,.46,.06,.735,.66,.045,0x945c39,2)
        for(const i of [-1,1]){
          box(x+j*.775,.46+i*.264,.088,.649,.016,.02,0xde9c52,2)
          box(x+j*.775+i*.322,.46,.088,.016,.543,.02,0xde9c52,2)
        }
        ball(x+j*.775,.48,.101,.063,.063,.073,brass)
      }
      box(x,.907,-.177,2.56,.091,.55,0xd3ae86)
      box(x,1.87,-.391,1.74,1.28,.088,brass)
      box(x,1.87,-.342,1.65,1.19,.029,cream)
      box(x,1.87,-.32,1.46,1.02,.015,0x355472,9)
      const covers=[0x354464,0x79413b,0x263029,0x693338,0x424d5b,0x8b6335,0x627476]
      for(let i=0;i<7;i++){
        const X=x-.98+.079*i,Y=.954,H=.236+random()*.135
        box(X,Y+H*.5,-.138,.074,H,.213,covers[i])
        for(const t of [.16,.23,.78,.83])box(X,Y+H*t,-.03,.069,.006,.006,brass)
      }
      round(x+.855,.97,-.18,.218,.033,.218,brass)
      round(x+.855,1.102,-.18,.029,.303,.029,brass)
      ball(x+.855,1.061,-.18,.16,.181,.16,tint)
      part(shade,x+.855,1.324,-.18,.409,.286,.409,0xffce76,5)
      round(x+.855,1.181,-.18,.414,.013,.414,brass)
      round(x+.855,1.465,-.18,.229,.012,.229,brass)
      ball(x+.855,1.499,-.18,.039,.069,.039,brass)
      // Glazed vase with olive branches and brass wall mouldings.
      ball(x+.309,1.071,-.17,.182,.25,.182,0x405863)
      round(x+.309,1.185,-.17,.08,.105,.08,0x27424a)
      round(x+.309,1.232,-.17,.088,.012,.088,brass)
      for(let j=-1;j<=1;j++){
        const a=j*.39
        const X=x+.309
        box(X+.17*Math.sin(a),1.349,-.17,.009,.39,.009,0x765535,2,-a)
        for(let i=0;i<4;i++){
          const k=i%2?1:-1
          ball(X+Math.sin(a)*(.119+.063*i)+k*.035,1.308+i*.064,-.17+.018*j,.057,.139,.038,i%2?0x647442:0x365f45,3,-a-k*.76)
        }
      }
      // Velvet curtains fall beside the front panes.
      if(f||h.style==='home')for(const s of [-1,1])for(let j=0;j<5;j++){
        box(side*h.w/3+s*(.887+j*.068),1.594,D-.26+.043*(j%2),.092,2.93,.1,tint)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,values,size] of [['position',pos,3],['normal',normal,3],['tone',color,3],['room',room,3],['info',info,4]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,size))
  g.setIndex(indices)
  const m=new T.Mesh(g,material)
  m.position.set(h.x,2.5,h.z)
  m.rotation.y=h.yaw
  m.name='Rooms '+h.index
  m.userData.dynamic=true
  return m
}

export function apartments(scene,plots){
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{switches:{value:switches}}})
  const homes=plots.map(h=>{
    const simple=buildHome(h,false,mat)
    scene.add(simple)
    return {h,simple,near:null}
  })
  return camera=>{
    const {x,y,z}=camera.position
    for(const home of homes){
      const {h,simple}=home
      const d=Math.hypot(x-h.x,Math.max(0,y-15),z-h.z)
      simple.visible=true
      if(d<23&&!home.near){
        home.near=buildHome(h,true,mat)
        scene.add(home.near)
      }
      if(home.near){
        simple.visible=d>29
        home.near.visible=d<=29
        if(d>38){
          home.near.removeFromParent()
          home.near.geometry.dispose()
          home.near=null
        }
      }
    }
  }
}
