import * as T from 'three'

// Material codes used by the static landmark batches. Pane coordinates are
// local to each window; textures for paving, stone and wood are in metres.
export const finish = {
  solid: 0, stone: 1, steel: 2, oak: 3, textile: 4, metal: 5,
  office: 6, night: 7, gallery: 8, ceiling: 9, tile: 10, rug: 11, print: 12,
  elevator:13, atrium:14, lantern:15, salon:16,
}

let noise
function aggregate() {
  if (noise) return noise
  let seed=3539
  const pixels=new Uint8Array(128*128*4)
  for(let i=0;i<pixels.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    pixels[i]=seed>>>24
  }
  noise = new T.DataTexture(pixels,128,128)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.generateMipmaps=true
  noise.minFilter=T.LinearMipMapLinearFilter
  noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  return noise
}

const options = `
  varying vec3 realPoint;
  varying vec3 roomPoint;
  varying vec4 part;
`
const fragment = `
uniform sampler2D aggregate;
uniform float occupied;
float hashCell(vec2 q){
  return fract(sin(dot(q,vec2(33.126,12.5764)))*2753.21);
}
// Woodblock prints: moon, overlapping mountain ridges and reflections.
vec3 printView(vec2 q, float style) {
  float seed = style * 23.7;
  float t = fract(.27 + style*.303);
  float side = .2+.61*fract(style*.35);
  vec3 pale=vec3(.96,.75,.43);
  vec3 sky=mix(vec3(.08,.26,.29),vec3(.26,.072,.083),t);
  vec3 ink=mix(vec3(.011,.064,.085),vec3(.057,.027,.061),t);
  vec3 col=mix(sky,ink,smoothstep(.38,1.,q.y));
  float r=distance(q*vec2(.9,1.),vec2(side*.9,.673));
  float star=hashCell(floor(q*59.+seed));
  col+=pale*step(.985,star)*smoothstep(.39,.5,q.y)*(1.-smoothstep(.02,.13,length(fract(q*59.+seed)-.5)));
  col=mix(col,pale,1.-smoothstep(.147,.149,r));
  for(int j=0;j<4;j++) {
    float i=float(j);
    float wave=seed+q.x*(8.+1.1*i)+i*23.;
    float h=.504-.078*i+.08*sin(wave)+.027*sin(wave*2.33)+.012*cos(wave*5.1);
    vec3 ridge=mix(sky,ink,.13+i*.25);
    ridge+=pale*(.056+.11*t)*(1.-smoothstep(.003,.1,h-q.y));
    col=mix(col,ridge,1.-smoothstep(h,h+.002,q.y));
  }
  if(q.y<.217) {
    float rip=hashCell(vec2(floor(q.x*11.),floor(q.y*109.)));
    col=mix(ink,sky,q.y*3.+rip*.11);
    float glimmer=(1.-smoothstep(.013,.168,abs(q.x-side)))*rip*step(.34,rip);
    col+=pale*glimmer;
  }
  return col*(.91+.17*texture2D(aggregate,q*4.).g);
}
vec3 metalLight(vec3 v){
  float f=pow(max(0.,dot(v,normalize(vec3(.45,.72,-.55)))),24.);
  return vec3(.22,.39,.69)*pow(max(.0,v.y),3.)+vec3(1.,.69,.36)*f;
}
// Integrate the paired jamb sconces and lintel strip in lift-local metres.
// The brushed grain and broad reflected bands move independently.
vec3 liftFinish(vec3 base,vec3 v,vec3 p, bool door) {
  float x=abs(p.x),y=p.y;
  vec2 q=vec2(abs(x-1.305),max(0.,abs(y-1.91)-.274));
  float sconces=exp(-length(q)*8.2)+.22*exp(-length(q)*2.1);
  float lintel=exp(-10.*abs(y-2.397))*(1.-smoothstep(.92,1.30,x));
  float trim=exp(-22.*abs(x-.965))*(1.-smoothstep(2.37,2.42,y));
  float floorBounce=exp(-9.*abs(y-.19));
  vec3 white=vec3(1.,.79,.46);
  vec3 amber=vec3(.94,.43,.098);
  if(door){
    vec2 t=vec2(p.x*.013,y*1.67);
    float scratch=texture2D(aggregate,t).r-.5;
    float angle=v.x*7.+p.x*3.;
    float sheen=.55+.22*cos(angle)+.09*cos(3.*angle);
    float lightStrip=exp(-13.*abs(abs(p.x+.4*v.x)-.61));
    float ambient=.54+.37*smoothstep(.16,.95,y)+.22*exp(-5.*abs(y-2.18));
    base=base*(sheen+.11*scratch)*ambient;
    base+=vec3(.08,.12,.17)*(.37+.45*sin(3.*angle))+.22*lightStrip*white;
    base*=smoothstep(0.,.049,x)*(.77+.23*smoothstep(.0,.066,abs(x-.977)));
    // Fine recessed arches in the two champagne-steel panels.
    float a=length(vec2(x-.483,max(0.,y-1.85)));
    float line=abs(abs(a-.358)-.024);
    float f=max(.002,fwidth(a)*.8);
    base=mix(base,vec3(.52,.316,.143),1.-smoothstep(.002,.002+f,line));
    base+=.43*trim*white;
  }else{
    base*=.72+.11*texture2D(aggregate,p.xy*vec2(.81,.051)).g;
  }
  return base+white*(.67*lintel+.41*sconces)+amber*(.57*sconces+.16*floorBounce);
}
// Project the surrounding city lights onto a curved pane. They move with
// the camera, independently of furniture on the far side of the glazing.
vec3 urban(vec3 v){
  vec2 p=vec2(atan(v.x,v.z)*14.,v.y*61.);
  float height=hashCell(vec2(floor(p.x),3.))*9.;
  vec3 col=mix(vec3(.062,.16,.34),vec3(.014,.04,.14),smoothstep(0.,.48,v.y));
  if(p.y<height){
    vec2 grid = (p+vec2(.52,0.))*vec2(4.,1.4);
    vec2 pane=step(vec2(.22,.41),fract(grid));
    col=vec3(.014,.032,.072)+vec3(.26,.122,.034)*pane.x*pane.y*step(.75,hashCell(floor(grid)));
  }
  return col+metalLight(v);
}
vec3 litSurface(vec3 base) {
  float kind=part.z;
  if (kind<.5) return base;
  vec3 toEye = cameraPosition-realPoint;
  float depth=length(toEye);
  vec3 view=toEye/max(.0001,depth);
  vec3 N=normalize(cross(dFdx(realPoint),dFdy(realPoint)));
  vec3 R=reflect(-view,N);
  float fresnel=pow(1.-clamp(abs(dot(view,N)),0.,1.),3.);
  float nearby=1.-smoothstep(36.,140.,depth);
  vec2 q=part.xy;
  float face=part.w;
  if(kind>15.5) {
    float x=abs(roomPoint.x), h=roomPoint.y;
    float a=min(x,abs(x-3.22));
    if(abs(N.z)<.5)a=abs(roomPoint.z+3.21);
    vec2 wall=vec2(.84*a,max(0.,3.84-h)*.37);
    float beam=exp(-dot(wall,wall)*1.26);
    float light=exp(-10.*length(vec2(max(0.,a-.85),h-3.84)));
    float trim=exp(-10.*abs(h-.19));
    float lime=texture2D(aggregate,realPoint.xy*1.56).r;
    return base*(.62+.37*beam+.15*lime)+vec3(1.,.61,.2)*(.45*light+.22*trim+.17*beam);
  }
  if(kind>14.5) {
    float rib=.82+.15*pow(.5+.5*cos(q.x*6.28318),4.);
    float rad=1.-.39*pow(abs(q.y-.57)*1.67,2.);
    return vec3(1.,.76,.34)*rib*rad+vec3(.23,.068,.004);
  }
  if(kind>12.5)return liftFinish(base,R,roomPoint,kind<13.5);
  if(kind>11.5)return printView(q,face);
  if(kind>5.5 && kind<8.5){
    if(kind<7.5 && abs(face-occupied)<.2) discard;
    float visibility=1.-smoothstep(45.,170.,depth);
    vec3 env = urban(R);
    vec3 dir=vec3(dot(view,normalize(vec3(N.z,0.,-N.x))),view.y,max(.1,abs(dot(N,view))));
    // A one-bay perspective room behind each pane. Resolve the first
    // intersection against the side walls, soffit, floor or far wall.
    vec3 ray = -dir*vec3(1.,.64,.49);
    vec3 hit = vec3(q,1.);
    vec3 planes=step(vec3(.0),ray);
    vec3 times=(planes-hit)/mix(vec3(.00001),ray,step(vec3(.00001),abs(ray)));
    float d = min(times.x,min(times.y,times.z));
    vec3 p=clamp(hit+ray*d,0.,1.);
    vec3 room=base;
    float variation=hashCell(floor(realPoint.xz*.24));
    if(p.x<.001 || p.x>.999)room*=.57+.33*p.z;
    else if(p.y>.999){
      room*=1.1;
      if(abs(p.x-.5)<.34 && abs(p.z-.6)<.045)room+=vec3(1.,.76,.46);
    }else if(p.y<.001)room*=.33;
    else {
      room*=.73+.32*p.y;
      if(p.x>.1&&p.x<.88&&p.y<.38)room*=mix(.19,.54,variation);
      if(abs(p.x-.44)<.23&&abs(p.y-.65)<.16)room*=.63;
    }
    vec2 edge=min(q,1.-q);
    float rim = smoothstep(.0,.032,min(edge.x,edge.y));
    float atmosphere=kind>7.5?.34:1.;
    vec3 pane=mix(base,room*(.42+.58*rim),visibility*atmosphere);
    float amt=(kind>6.5&&kind<7.5)?.34:.075;
    return mix(pane,env,(amt+.38*fresnel)*(.38+.62*visibility));
  }
  if(kind>4.5 && kind<5.5) return base*(.78+.28*abs(N.y))+metalLight(R)*.52;
  if (nearby<=0.)return base;
  vec2 tex = abs(N.y)>.65?realPoint.xz:vec2(realPoint.x+realPoint.z*.93,realPoint.y);
  float grain=texture2D(aggregate,tex*1.14).r-.5;
  float fine=texture2D(aggregate,tex*3.2).b-.5;
  if(kind<1.5||abs(kind-10.)<.4){
    float vein=texture2D(aggregate,(tex+.002*grain)/16.).g-.5;
    float sheen = pow(max(0.,R.y),18.) + fresnel*.65;
    vec3 rock=base*(1.+.18*grain+.13*fine+.14*vein);
    if(kind>9.5){
      vec2 p = tex/vec2(1.2,.6);
      p.x+=mod(floor(p.y),2.)*.5;
      vec2 edge = min(fract(p),1.-fract(p))*vec2(1.2,.6);
      float mortar = smoothstep(.001,.011,min(edge.x,edge.y));
      float bevel = smoothstep(.008,.014,min(edge.x,edge.y));
      float clear = 1.-smoothstep(.008,.07,length(fwidth(p)));
      rock *= (.87+.23*hashCell(floor(p))) * (1.+clear*(.18*(1.-bevel)-.72*(1.-mortar)));
      // Gradients for the base of the lift, tables, planters and cove lights.
      if(abs(face)>1.) {
        vec2 P=abs(roomPoint.xz);
        float zR=face<0.?abs(face)/.9:face;
        face=abs(face);
        float core=max(P.x,P.y)-1.62;
        float occlusion = .26*exp(-4.*abs(core));
        occlusion += .56*exp(-3.9*length(P-vec2(face*.51,zR*.58)));
        occlusion += .36*exp(-4.*length(max(vec2(0.),vec2(P.x-1.39,abs(P.y-zR*.61)-.31))));
        vec2 mat=max(vec2(0.),vec2(abs(P.x-face*.65)-face*.245,P.y-1.76));
        occlusion+=.28*exp(-8.*length(mat));
        rock*=(1.-clamp(occlusion,0.,.72));
        float floorGlow = length(P)-2.58;
        rock+=vec3(.19,.105,.04)*exp(-7.*floorGlow*floorGlow);
        float liftGlow=exp(-6.*length(vec2(max(0.,P.x-1.42),P.y-1.74)));
        float reflected=exp(-4.*abs(length(P/vec2(face,zR))-.86));
        rock+=vec3(.89,.45,.17)*(.27*liftGlow+.21*reflected*fresnel);
      }
    }
    return mix(base,rock+vec3(.08,.115,.16)*sheen,nearby);
  }
  if(kind<2.5) {
    return base*(1.+fine*.09)+metalLight(R)*.19;
  }
  if(kind<3.5){
    vec2 u=tex*vec2(.73,.063);
    float streak=texture2D(aggregate,u+vec2(.0007*sin(tex.y*11.),0.)).g;
    return base*(.82+.35*streak+.14*grain);
  }
  if(kind<4.5) return base*(.84+.12*grain+.11*fine+.25*fresnel);
  if(kind>10.5) {
    float diamond=abs(fract((tex.x+tex.y)*3.)-.5)+abs(fract((tex.x-tex.y)*3.)-.5);
    float thread=1.-smoothstep(.026,.055,abs(diamond-.48));
    float clear=1.-smoothstep(.025,.09,length(fwidth(tex)));
    vec2 st=min(q,1.-q);
    float hem=1.-smoothstep(.003,.01,abs(min(st.x,st.y)-.065));
    vec3 fabric=base*(.92+.2*grain+.16*step(.4,diamond)) + vec3(.19,.116,.041)*(.27*thread+hem)*clear;
    if(face>1.) {
      vec2 P=abs(roomPoint.xz);
      float shadow = .63*exp(-5.*length(max(vec2(0.),vec2(abs(P.x-face)-.33,P.y-1.07))));
      shadow+=.54*exp(-3.1*length(P-vec2(face-1.37,0.)));
      shadow+=.49*exp(-5.*length(P-vec2(face,1.469)));
      fabric*=1.-shadow;
    }
    return fabric;
  }
  return base*(1.+grain*.045);
}
`

export function landmarkMaterial(occupied={value:-1}) {
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.aggregate={value:aggregate()}
    shader.uniforms.occupied=occupied
    shader.vertexShader=options+'attribute vec4 panel;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n realPoint=(modelMatrix*vec4(position,1.)).xyz; roomPoint=position; part=panel;')
    shader.fragmentShader=options+fragment+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=litSurface(diffuseColor.rgb);')
  }
  return mat
}
