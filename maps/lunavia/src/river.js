import * as T from 'three'
import {seed} from './graphics.js'

// The reflection is cached between camera movements. Animated capillary waves
// break up the image in world space so ripples hold position during a pan.
export function river(scene, renderer) {
  const mirror=new T.PerspectiveCamera(), reflect=new T.Matrix4()
  const target=new T.WebGLRenderTarget(1024,640,{depthBuffer:true})
  const rng=seed(715), pixels=new Uint8Array(256*256*4)
  for(let i=0;i<pixels.length;i++)pixels[i]=rng()*256
  const noise=new T.DataTexture(pixels,256,256)
  noise.magFilter=T.LinearFilter
  noise.minFilter=T.LinearMipMapLinearFilter
  noise.generateMipmaps=true
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.needsUpdate=true
  const time={value:0}
  // Warp the water grid to concentrate vertices within a few metres of the eye.
  // Long components displace the surface; the shorter waves affect reflection.
  const grid=new T.PlaneGeometry(2,2,176,176)
  const pos=grid.attributes.position
  const warp=q=>q*12+q**3*107+q**11*1850
  for(let i=0;i<pos.count;i++)pos.setXY(i,warp(pos.getX(i)),warp(pos.getY(i)))
  const water=new T.Mesh(grid,new T.ShaderMaterial({
    uniforms:{time,reflect:{value:reflect},skyMap:{value:target.texture},noiseMap:{value:noise}},
    vertexShader:`
      varying vec3 world;
      varying vec4 uvw;
      uniform mat4 reflect;
      uniform float time;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        vec2 p=world.xz;
        float h=.023*sin(dot(p,vec2(.58,1.27))-time*3.7)
               +.012*sin(dot(p,vec2(-2.94,1.43))-time*5.67)
               +.008*sin(dot(p,vec2(1.37,4.12))-time*6.53);
        world.y=h*(1.-smoothstep(10.,45.,distance(cameraPosition,world)));
        uvw=reflect*vec4(world,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform sampler2D noiseMap, skyMap;
      uniform float time;
      varying vec4 uvw;
      varying vec3 world;
      // Deep water dispersion omega^2 = g*k. Attenuate subpixel wavelengths.
      vec2 ripple(vec2 p,vec2 k,float amplitude,float t){
        float phase=dot(p,k)-t*sqrt(9.81*length(k));
        return amplitude*k*cos(phase)*(1.-smoothstep(.45,2.84,fwidth(phase)));
      }
      void main(){
        vec3 v=cameraPosition-world;
        float dist=length(v); v/=dist;
        vec2 p=world.xz;
        vec2 uv=uvw.xy/uvw.w*.5+.5;
        vec2 drift=vec2(.001,.002)*time;
        vec3 rip=texture2D(noiseMap,p*vec2(.0026,.0064)+drift).rgb-.5;
        vec3 chop=texture2D(noiseMap,p*vec2(.008,.021)-drift*1.1+rip.xy*.001).bgr-.5;
        vec3 swell=texture2D(noiseMap,p*.0009+drift*.2).rgb-.5;
        vec2 p1=p+.082*rip.xy+.24*swell.xy;
        vec2 slope=ripple(p,vec2(.58,1.27),.023,time)
                  +ripple(p,vec2(-2.94,1.43),.012,time)
                  +ripple(p,vec2(1.37,4.12),.008,time)
                  +ripple(p1,vec2(-3.74,10.36),.0034,time)
                  +ripple(p1,vec2(13.72,12.1),.0026,time)
                  +ripple(p1,vec2(11.63,34.81),.0012,time)
                  +ripple(p1,vec2(-31.8,51.23),.00061,time)
                  +ripple(p1,vec2(68.6,84.2),.00026,time);
        slope+=.082*chop.xy+.064*rip.xy;
        vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
        float fresnel=.032+.84*pow(1.-clamp(dot(v,normal),0.,1.),4.);
        vec2 direction=normalize(v.xz+vec2(1.e-5));
        float side=dot(slope,vec2(-direction.y,direction.x));
        float along=dot(slope,direction);
        vec2 off=vec2(side*.043,along*.156)*(1.+.48*fresnel);
        vec3 r=texture2D(skyMap,uv+off).rgb*.54;
        r+=texture2D(skyMap,uv+off*.73).rgb*.22;
        r+=texture2D(skyMap,uv+off*.83+vec2(.0006,.0018)).rgb*.14;
        r+=texture2D(skyMap,uv+off*1.19).rgb*.10;
        float glitter=pow(max(dot(reflect(-v,normal),normalize(vec3(-.56,.295,-.82))),0.),420.);
        float strength=.16+swell.g*.18+along*.76+chop.z*.10;
        vec3 base=mix(vec3(.001,.012,.038),vec3(.006,.083,.22),strength);
        base+=vec3(.12,.32,.51)*smoothstep(.10,.27,along)*.19;
        float amber=smoothstep(.085,.48,r.r-r.b*.67);
        vec3 col=base+r*(.22+fresnel*.53+amber*.77);
        col+=vec3(1.,.33,.058)*amber*(.14+chop.r*.24);
        col+=vec3(.93,.93,.84)*glitter;
        gl_FragColor=vec4(mix(col,vec3(.016,.065,.165),smoothstep(380.,950.,dist)),1.);
        #include <colorspace_fragment>
      }`
  }))
  water.rotation.x=-Math.PI/2
  scene.add(water)
  const to=new T.Vector3()
  let last=-1
  return function update(cam,t,changed){
    time.value=t
    water.position.set(Math.round(cam.position.x),0,Math.round(cam.position.z))
    if(!changed && t-last<.48) return
    last=t
    const w=Math.min(renderer.domElement.width,1920), h=Math.min(renderer.domElement.height,1280)
    target.setSize(w,h)
    cam.getWorldDirection(to).add(cam.position)
    mirror.position.copy(cam.position)
    mirror.position.y*=-1
    to.y*=-1
    mirror.up.set(0,-1,0)
    mirror.lookAt(to)
    mirror.projectionMatrix.copy(cam.projectionMatrix)
    mirror.updateMatrixWorld()
    reflect.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    water.visible=false
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    water.visible=true
  }
}
