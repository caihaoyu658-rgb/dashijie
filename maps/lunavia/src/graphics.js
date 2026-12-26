import * as T from 'three'

export function canvasMap(canvas) {
  const t = new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}

export function seed(n) {
  return () => ((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}

export function primitives(scene){
  const geometries = new Map(), colors = new Map()
  function mesh(key,make,x,y,z,sx,sy,sz,color,yaw=0,lit=true){
    if(!geometries.has(key))geometries.set(key,make())
    const k=color+':'+lit
    if(!colors.has(k)) colors.set(k,lit?new T.MeshLambertMaterial({color}):new T.MeshBasicMaterial({color}))
    const m=new T.Mesh(geometries.get(key),colors.get(k))
    m.position.set(x,y,z)
    m.rotation.y=yaw
    m.scale.set(sx,sy,sz)
    scene.add(m)
    return m
  }
  return {
    box:(...args)=>mesh('b',()=>new T.BoxGeometry(),...args),
    cyl:(x,y,z,r,h,col,lit=true,rt=1,n=12)=>mesh('c'+rt+'_'+n,()=>new T.CylinderGeometry(rt,1,1,n),x,y,z,r,h,r,col,0,lit),
    ball:(...args)=>mesh('s',()=>new T.IcosahedronGeometry(1,1),...args),
  }
}

// Collapse repeated street furniture and vegetation to a handful of GPU draws.
export function batch(scene) {
  scene.updateMatrixWorld()
  const groups = new Map()
  function visit(obj){
    if(obj.userData.dynamic || !obj.visible)return
    if(obj.isMesh && !obj.isInstancedMesh && !Array.isArray(obj.material)){
      const key=obj.geometry.uuid+obj.material.uuid
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(obj)
    }
    obj.children.forEach(visit)
  }
  visit(scene)
  for(const list of groups.values()){
    if(list.length<2)continue
    const {geometry,material}=list[0]
    const m=new T.InstancedMesh(geometry,material,list.length)
    list.forEach((o,i)=>{m.setMatrixAt(i,o.matrixWorld);o.removeFromParent()})
    m.computeBoundingSphere()
    scene.add(m)
  }
}

export function lighting(scene){
  scene.background=new T.Color(0x243e70)
  scene.fog=new T.FogExp2(0x153259,0.00083)
  scene.add(new T.HemisphereLight(0xb3cbff,0x736283,1.03))
  const moon = new T.DirectionalLight(0xa0bdff,1.72)
  moon.position.set(-100,170,63)
  scene.add(moon)
  const fill = new T.DirectionalLight(0x7abaff,0.72)
  fill.position.set(40,60,-100)
  scene.add(fill)

  const points=[]
  function glow(x,y,z,color=0xffa234,size=6,opacity=.6){
    points.push(x,y,z,...new T.Color(color).toArray(),size,opacity)
  }
  function finish(){
    const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
    const attr=new T.InstancedInterleavedBuffer(new Float32Array(points),8)
    for(const [key,n,off] of [['origin',3,0],['tint',3,3],['style',2,6]]){
      g.setAttribute(key,new T.InterleavedBufferAttribute(attr,n,off))
    }
    g.instanceCount = points.length/8
    const flares=new T.Mesh(g,new T.ShaderMaterial({
      vertexShader:`
        attribute vec3 origin, tint;
        attribute vec2 style;
        varying vec2 p;
        varying vec4 c;
        void main() {
          vec4 v=modelViewMatrix*vec4(origin,1.);
          v.z+=0.28;
          v.xy+=position.xy*style.x;
          p=uv*2.-1.;
          c=vec4(tint,style.y*(1.-smoothstep(320.,720.,-v.z)));
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        varying vec2 p;
        varying vec4 c;
        void main(){
          float r=length(p);
          float glow=pow(max(0.,1.-r),3.)*.44+exp(-r*13.)*.8;
          gl_FragColor=vec4(c.rgb,c.a*glow);
          #include <colorspace_fragment>
        }`,
      depthWrite:false,transparent:true,blending:T.AdditiveBlending
    }))
    flares.frustumCulled=false
    flares.renderOrder=5
    scene.add(flares)
  }
  return {glow,finish}
}

export function sky(scene){
  const sky=new T.Mesh(new T.SphereGeometry(1500,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d;
      void main(){ d=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+d,1.); }`,
    fragmentShader:`varying vec3 d;
      void main(){
        vec3 q=normalize(d);
        float y=max(q.y,0.);
        vec3 col=mix(vec3(.105,.225,.45),vec3(.012,.055,.195),smoothstep(0.,.23,y));
        col=mix(col,vec3(.003,.009,.041),smoothstep(.15,.65,y));
        vec3 m=normalize(vec3(-.56,.295,-.82));
        float r=length(q-m);
        col+=vec3(1.,.85,.46)*(.1*exp(-r*14.)+2.0*(1.-smoothstep(.024,.025,r))*smoothstep(.024,.025,length(q-m+vec3(.011,-.006,-.009))));
        vec2 grid=vec2(atan(q.x,q.z),asin(q.y))*175.;
        float n=fract(sin(dot(floor(grid),vec2(12.9898,78.233)))*4321.39);
        col+=smoothstep(.975,1.,n)*smoothstep(.06,.38,y)*max(0.,1.-length(fract(grid)-.5)*4.)*.65;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-5
  scene.add(sky)
}
