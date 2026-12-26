import {roomLighting,switches} from './houseLights.js'
import * as T from 'three'

// All dimensions used by the masonry shader are metres. A tileable, mipmapped
// grain field supplies small pores and irregular chipped bedding joints.
export const finish={
  flat:0, brick:1, block:2, ashlar:3, stucco:4, lime:5, timber:6, brass:7,
  slate:8, glazed:9, canvas:10, plaster:11
}
function noiseField(){
  const n=256, data=new Uint8Array(n*n*4)
  let s=2468013
  for(let k=0;k<data.length;k++){
    s=(Math.imul(1664525,s)+1013904223)>>>0
    data[k]=s>>>24
  }
  const t=new T.DataTexture(data,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}

export function facadeMaterial(){
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const grain=noiseField()
  material.onBeforeCompile=shader=>{
    shader.uniforms.switches={value:switches}
    shader.uniforms.grainAtlas={value:grain}
    shader.vertexShader=`
      ${roomLighting}
      attribute float finish;
      varying float kind;
      varying vec3 wallPoint;
      varying vec2 woodUV;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wallPoint=position;
      kind=withLight(finish);
      woodUV=uv;
    `)
    shader.fragmentShader=`
      varying float powerLevel;
      uniform sampler2D grainAtlas;
      varying float kind;
      varying vec3 wallPoint;
      varying vec2 woodUV;

      vec3 grain(vec2 p) {
        return texture2D(grainAtlas,p/256.).rgb-.5;
      }
      float seeded(vec2 c) {
        vec3 p=fract(c.xyx*vec3(.1023,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      vec3 brickwork(vec3 tone,vec2 p,float mat,float dist) {
        bool brick=mat<1.5;
        vec2 moduleSize=brick?vec2(.247,.084):
          mat<2.5?vec2(.394,.132):mat<3.5?vec2(.681,.309):vec2(.524,.218);
        vec2 pix=max(vec2(.0001),fwidth(p));
        float visible=1.-smoothstep(.22,.91,pix.y/moduleSize.y);
        vec2 q=p+grain(p*62.).xy*.003+grain(p*13.).yz*.005;
        float course=floor(q.y/moduleSize.y);
        q.x+=moduleSize.x*.5*mod(course,2.);
        vec2 id=floor(q/moduleSize);
        float v=seeded(id);
        vec2 local=fract(q/moduleSize);
        vec2 edge=(.5-abs(local-.5))*moduleSize;
        float joint=brick?.004:mat<2.5?.0055:.0038;
        float sd=min(edge.x,edge.y)-joint;
        float aa=.62*max(pix.x,pix.y)+.0007;
        vec3 grit=grain(p*182.);
        vec3 patina=grain(p*15.)+grain(p*51.)*.8;
        float coarse=grain(p*3.4).x;
        float pores=grit.x*.18+patina.b*.12+coarse*.13;
        // Filter both the groove and the polished edge at a grazing angle.
        float body=smoothstep(-aa,aa,sd);
        float ridge=body*(1.-smoothstep(.002,.007+aa,sd));
        float slope=edge.x<edge.y?sign(.5-local.x)*.61:sign(.5-local.y);
        vec3 face=tone*(1.+(v-.5)*(brick?.54:.31)+pores);
        face*=vec3(.91+.18*v,.98+.04*v,1.1-.2*v);
        vec3 mortar=mix(tone,vec3(.212,.173,.132),brick?.66:.39);
        mortar*=.53+grit.y*.4+patina.r*.2;
        vec3 result=mix(mortar,face,body)*(1.-ridge*(.16+.59*slope));
        if(mat>3.5)result=mix(face,result,.29);
        return mix(tone,result,visible);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float dist=distance(wallPoint,cameraPosition);
      vec2 p=vec2(wallPoint.x+wallPoint.z,wallPoint.y-2.5);
      vec3 tone=diffuseColor.rgb;
      if(kind>.5&&kind<4.5){
        tone=brickwork(tone,p,kind,dist);
        // Distance to local window surround, sill shadow and light spill.
        vec2 d=woodUV;
        vec2 outer=max(abs(d)-vec2(.91,1.13),vec2(0.));
        float reveal=exp(-length(outer)*5.);
        float under=exp(-length(max(abs(d+vec2(0.,.1))-vec2(.978,1.149),vec2(0.)))*9.);
        float horizon=smoothstep(0.,.81,p.y);
        float spill=exp(-length(outer)*1.63);
        tone*=1.-.33*reveal-.31*under;
        tone+=vec3(.163,.061,.013)*spill*powerLevel;
        tone*=.49+.51*horizon;
      }
      if(kind>4.5&&kind<8.5&&dist<88.) {
        vec2 rp=vec2(p.x,p.y+wallPoint.z*.31);
        vec3 fine=grain(rp*153.);
        vec3 rough=grain(rp*21.);
        if(kind<5.5) {
          tone*=1.+fine.g*.34+rough.r*.161+grain(rp*5.).x*.129;
          tone*=1.-.23*smoothstep(.23,.47,fine.b+rough.g*.21);
        }else if(kind<6.5) {
          float rings=grain(rp*vec2(52.,3.7)).x;
          tone*=1.+grain(rp*vec2(208.,5.9)+rings*2.).x*.34+rings*.331+fine.r*.088;
        }else if(kind<7.5){
          vec3 V=normalize(cameraPosition-wallPoint);
          float glint=pow(max(0.,.5+.5*sin(dot(V,vec3(13.,41.,28.)))),18.);
          tone=tone*(.68+rough.g*.148)+vec3(.71,.454,.153)*glint;
        }else{
          tone=brickwork(tone,p,3.,dist);
        }
      }
      if(kind>9.5&&kind<10.5) {
        tone*=1.+grain(p*vec2(178.,12.)).x*.159+grain(p*vec2(23.,247.)).b*.122;
      }
      if(kind>10.5) {
        tone*=.98+grain(p*132.).x*.163+grain(p*8.23).x*.08;
        tone*=.82+.18*smoothstep(.02,.52,p.y);
        tone*=mix(vec3(.08,.21,.44),vec3(1.),powerLevel);
      }
      diffuseColor.rgb=tone;
    `)
  }
  return material
}

// There is no room image in the glazing. The geometry behind each aperture
// remains visible from either side, with a soft sky sheen at oblique angles.
export function glassMaterial(){
  const material=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})
  material.forceSinglePass=true
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 glassPoint; varying vec2 paneUV;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        glassPoint=position;
        paneUV=uv;
      `)
    shader.fragmentShader='varying vec3 glassPoint; varying vec2 paneUV;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 view=normalize(cameraPosition-glassPoint);
        vec3 normal=normalize(cross(dFdx(glassPoint),dFdy(glassPoint)));
        vec3 ray=reflect(-view,normal);
        float fres=1.-abs(dot(view,normal));
        float sky=smoothstep(-.14,.35,ray.y);
        vec3 sheen=mix(vec3(.035,.061,.095),vec3(.193,.286,.475),sky);
        float phase=(ray.x+ray.z)*.84+ray.y*.54;
        float band=smoothstep(.97,.999,cos(phase*22.));
        float glow=pow(max(0.,cos(phase*8.3)),72.);
        sheen+=vec3(.129,.156,.197)*band+vec3(.47,.239,.086)*glow;
        float edge=1.-smoothstep(.0,.029,min(min(paneUV.x,paneUV.y),min(1.-paneUV.x,1.-paneUV.y)));
        diffuseColor=vec4(sheen,.074+.363*fres*fres+.042*band+.106*edge);
      `)
  }
  return material
}
