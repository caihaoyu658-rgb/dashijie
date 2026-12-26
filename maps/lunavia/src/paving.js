import * as T from 'three'

// One shared mip pyramid. Each channel is stationary random data sampled at
// a different physical wavelength, so a close view has no magnified texels.
let aggregate
function aggregateMap() {
  if(aggregate)return aggregate
  const bytes=new Uint8Array(512*512*4)
  let state=32749
  for(let i=0;i<bytes.length;i++) {
    state=(Math.imul(state,1664525)+1013904223)>>>0
    bytes[i]=state>>>24
  }
  aggregate=new T.DataTexture(bytes,512,512)
  aggregate.wrapS=aggregate.wrapT=T.RepeatWrapping
  aggregate.magFilter=T.LinearFilter
  aggregate.minFilter=T.LinearMipmapLinearFilter
  aggregate.generateMipmaps=true
  aggregate.anisotropy=4
  aggregate.needsUpdate=true
  return aggregate
}

const shaderHeader=/* glsl */`
  varying vec3 pavementPoint;
  uniform sampler2D mineral;
  #ifdef ROAD_MASK
    uniform sampler2D pavementMask;
  #endif

  // Stable in both hemispheres of the scene, including negative tile indices.
  vec3 lotTint(vec2 tile) {
    vec3 p=fract(tile.xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.xxy+p.yxx)*p.zyx);
  }
`

const shaderBody=/* glsl */`
  vec2 world=pavementPoint.xz;
  vec3 sight=cameraPosition-pavementPoint;
  float distanceToEye=length(sight);
  sight/=max(distanceToEye,.01);
  vec2 footprint=max(fwidth(world),vec2(.00001));
  float pixel=max(footprint.x,footprint.y);
  float closeView=1.-smoothstep(24.,96.,distanceToEye);
  float curb=0.;
  #ifdef ROAD_MASK
    vec2 coverage=texture2D(pavementMask,vMapUv).rg;
    // A little grit at the gutter of the asphalt, following curved streets.
    vec2 off=vec2(.0012,0.);
    vec2 gradient=vec2(
      texture2D(pavementMask,vMapUv+off).g-texture2D(pavementMask,vMapUv-off).g,
      texture2D(pavementMask,vMapUv+off.yx).g-texture2D(pavementMask,vMapUv-off.yx).g);
    curb=min(1.,length(gradient))*coverage.g;
  #elif defined(BRIDGE_ROAD)
    vec2 coverage=vec2(0.,1.);
    curb=smoothstep(4.,4.5,abs(world.y-96.));
  #else
    vec2 coverage=vec2(1.,0.);
  #endif

  // Different octaves of the same filtered mineral texture give the visual
  // scale of fine sand, aggregate, inclusions, and patchy moisture.
  vec4 sand=texture2D(mineral,world/1.63);
  vec4 chips=texture2D(mineral,mat2(.8,.6,-.6,.8)*world/5.4);
  vec4 grit=texture2D(mineral,world/18.2);
  vec4 pockets=texture2D(mineral,world/65.);
  vec4 weather=texture2D(mineral,world/293.7);
  float pores=smoothstep(.71,.96,sand.b)*smoothstep(.42,.84,chips.a);
  float small=dot(sand.rg-.5,vec2(.53,.24))+(chips.r-.5)*.29+(grit.b-.5)*.13-pores*.46;
  float mineralTone=(weather.g-.5)*.104+(pockets.b-.5)*.088;
  float damp=smoothstep(.27,.81,weather.a*.48+pockets.r*.29+grit.g*.23);
  float micro=smoothstep(.04,.63,grit.g*.42+chips.b*.38+sand.b*.2);
  float grazing=pow(clamp(1.-abs(sight.y),0.,1.),3.);
  vec3 baked=diffuseColor.rgb;
  float amber=smoothstep(.015,.37,baked.r-baked.b*.91);

  // 800 × 400 mm stone paving with half-brick bond. Compute distance to a
  // rounded stone in metres, then filter each seam by the pixel footprint.
  vec2 joint=world+vec2(.023,.019);
  joint+=.0019*(grit.xy-.5)+.0012*(chips.xy-.5);
  joint.x+=.4*mod(floor(joint.y/.4),2.);
  vec2 pitch=vec2(.8,.4);
  vec2 index=floor(joint/pitch);
  vec3 lot=lotTint(index);
  vec2 center=(fract(joint/pitch)-.5)*pitch;
  vec2 q=abs(center)-pitch*.5+.011;
  float edge=.011-length(max(q,vec2(0.)))-min(max(q.x,q.y),0.);
  float aa=.00072+.54*mix(footprint.y,footprint.x,step(q.y,q.x));
  float visible=closeView*(1.-smoothstep(.026,.165,pixel));
  float grout=(1.-smoothstep(.0032-aa,.0032+aa,edge))*visible;
  float bevel=(1.-smoothstep(.005-aa,.013+aa,edge))*visible-grout;
  float edgeLight=mix(sign(center.y)*.79,-sign(center.x),step(q.y,q.x));
  float stoneTone=1.+(lot.r-.5)*.172*visible+small*.62+mineralTone;
  stoneTone+=bevel*edgeLight*.46-grout*.62;
  stoneTone-=.095*damp+.052*(1.-smoothstep(.006,.045+aa,edge))*visible;
  vec3 slab=baked*stoneTone*(1.+(lot.g-.5)*vec3(.071,.014,-.05)*visible);
  // A darkened bituminous base, fine pale aggregates, and weathered edges.
  float gravel=smoothstep(.76,.96,sand.g)*smoothstep(.47,.8,chips.b);
  vec3 tar=baked*(1.+small*.84+mineralTone*1.6+gravel*.57-.14*damp-.26*curb);
  tar+=vec3(.016,.011,.008)*curb*grit.r;
  vec3 lawn=baked*(1.+small*.48+(grit.g-.5)*.32+mineralTone);
  lawn.g+=.017*max(0.,chips.g-.6);
  vec3 finish=mix(mix(lawn,slab,coverage.r),tar,coverage.g);
  // The light pools painted into the albedo drive the reflection color.
  // A discontinuous wet film is interrupted by each recessed mortar line.
  float sheen=(.08+.92*grazing)*(.012+damp*.076)*(.56+micro*.7);
  vec3 sky=vec3(.34,.51,.86);
  vec3 warm=vec3(1.,.49,.156);
  vec3 reflected=mix(sky,warm*2.1,amber);
  finish+=reflected*sheen*(coverage.r*(1.-grout)*(.63+lot.b*.44*visible)+coverage.g*1.32)*closeView;
  diffuseColor.rgb=max(finish,vec3(.0));
`

// The baked city textures carry lighting and paint; the linear RG mask is
// independent so shadows and lamps cannot change the underlying material.
export function paving(material,mask=null,mode='stone') {
  material.defines={...material.defines}
  if(mask)material.defines.ROAD_MASK=1
  else if(mode==='asphalt')material.defines.BRIDGE_ROAD=1
  material.onBeforeCompile=shader=>{
    shader.uniforms.mineral={value:aggregateMap()}
    if(mask)shader.uniforms.pavementMask={value:mask}
    shader.vertexShader='varying vec3 pavementPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n pavementPoint=position;')
    shader.fragmentShader=shaderHeader+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n'+shaderBody)
  }
  material.needsUpdate=true
  return material
}
