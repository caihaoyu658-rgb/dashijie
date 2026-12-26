import * as T from 'three'
import {primitives} from './graphics.js'

const {sin,cos,PI}=Math
const ivory=0xfff3d2, bronze=0x584439, brass=0xd7a462, oak=0xb86d36
const steel=0xabbcd0, iron=0x263348, hemp=0xe0b888

export function marina(scene,glow,coast) {
  const fittings=new T.Group()
  const {box,cyl}=primitives(fittings)
  const xyz=[],rgb=[],color=new T.Color()
  // Bake the hull's bright sheer, dark waterline and the reflected sky on
  // the windscreens into one vertex-colored mesh shared by all four boats.
  function quad(a,b,c,d,colors) {
    const verts=[a,b,c,d]
    for(const k of [0,1,2,0,2,3]) {
      xyz.push(...verts[k])
      color.set(Array.isArray(colors)?colors[k]:colors)
      rgb.push(color.r,color.g,color.b)
    }
  }
  function bar(a,b,r,c) {
    const p=new T.Vector3(...a), q=new T.Vector3(...b)
    const axis=q.sub(p),len=axis.length()
    p.addScaledVector(axis,.5)
    const rod=cyl(p.x,p.y,p.z,r,len+r*.37,c,false,1,6)
    rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  }
  function rope(a,b,drop) {
    let last=a
    for(let i=1;i<=8;i++){
      const t=i/8
      const p=a.map((v,j)=>v+(b[j]-v)*t)
      p[1]-=4*drop*t*(1-t)
      bar(last,p,.029,hemp)
      last=p
    }
  }
  function coil(x,z) {
    let last
    for(let i=0;i<=64;i++) {
      const t=i*PI/9,r=.105+i*.0042
      const p=[x+r*cos(t),1.375,z+r*.83*sin(t)]
      if(last)bar(last,p,.029,hemp)
      last=p
    }
  }
  function ring(x,y,z) {
    // Orange cork life ring with four white fabric bands.
    const at=(i,j)=>{
      const t=i*PI/16,a=j*PI/4,r=.346+.082*cos(a)
      return [x+r*cos(t),y+r*sin(t),z+.082*sin(a)]
    }
    for(let i=0;i<32;i++) for(let j=0;j<8;j++){
      const c=i%8<2?0xfff1dd:0xf25b27
      const shade=k=>new T.Color(c).multiplyScalar(.7+.22*sin(k*PI/4)+.11*sin(i*PI/16))
      quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),[shade(j),shade(j),shade(j+1),shade(j+1)])
    }
  }
  function mooring(x,z) {
    cyl(x,1.376,z,.22,.084,iron)
    cyl(x,1.54,z,.112,.27,iron)
    cyl(x,1.68,z,.163,.07,brass,false)
    box(x,1.609,z,.55,.064,.095,brass,0,false)
    cyl(x,1.487,z,.145,.051,hemp,false)
    cyl(x,1.544,z,.145,.051,hemp,false)
  }

  function pier(x,z) {
    box(x-8,1,z,17,.49,2.78,0x744635)
    for(let i=0;i<39;i++) {
      const u=x-i*.426
      box(u,1.265,z,.409,.14,2.74,[0xc9804c,0xb36e40,0xb57549,0xa66239][i%4])
      for(const s of [-1,1]) {
        cyl(u,1.337,z+s*1.157,.031,.01,bronze,true,1,6)
      }
    }
    // Float to quay transition. The last tread overlaps the curved seawall.
    for(let i=0;i<7;i++){
      const h=(i+1)*.167
      box(x-2.75+i*.47,1.33+h*.5,z,.47,h,1.91,oak)
      box(x-2.953+i*.47,1.33+h,z,.06,.038,1.92,brass,0,false)
    }
    for(const s of [-1,1]){
      const edge=z+s*1.39
      box(x-8.15,1.217,edge,16.46,.204,.096,0x754430)
      box(x-8.15,1.301,edge,16.47,.046,.114,brass,0,false)
      for(const i of [2,8,16]) {
        const px=x-i
        cyl(px,1,edge,.18,2.7,bronze)
        for(const y of [.21,1.19,1.49,2.18]) cyl(px,y,edge,.207,.082,iron)
        cyl(px,2.244,edge,.224,.08,brass,false)
        cyl(px,2.44,edge,.18,.32,ivory,false,1,8)
        cyl(px,2.665,edge,.251,.13,bronze,true,.38,8)
        for(const d of [-1,1])cyl(px+d*.174,2.44,edge,.017,.329,iron,true,1,6)
        glow(px,2.43,edge,0xffaa36,4.06,.86)
      }
      for(const i of [4.4,14.36]) mooring(x-i,z+s*1.103)
      coil(x-(s>0?5.29:13.41),z+s*.8)
      const u=x-(s>0?7.41:8.61)
      box(u,1.706,edge,.095,.78,.095,bronze)
      ring(u,1.845,edge+s*.15)
      for(const d of [-1,1]) bar([u+d*.265,2.017,edge],[u+d*.265,2.017,edge+s*.21],.024,brass)
    }
  }

  // Stations run bow to transom. Each gives distance, half-beam and gunwale height.
  const stations=[
    [-5.47,.036,1.314],[-4.95,.62,1.26],[-4.23,1.107,1.201],[-3.29,1.475,1.16],
    [-2.23,1.706,1.125],[-.89,1.825,1.09],[1.4,1.821,1.069],[3.42,1.7,1.055],[4.6,1.51,1.05],[4.96,1.265,1.05]
  ]
  function launch(x,z,accent,hull) {
    const point=([u,w,h],s,r,y)=>[x+u,y<0?y:h*y,z+s*w*r]
    for(let i=1;i<stations.length;i++){
      const prev=stations[i-1],next=stations[i]
      const a=(s,r,h)=>point(prev,s,r,h), b=(s,r,h)=>point(next,s,r,h)
      for(const s of [-1,1]) {
        const strips=[
          [-.22,.67,.16,.785,0x3e4555],[.16,.785,.239,.835,accent],
          [.239,.835,.755,.986,[0x727b90,0x727b90,hull,hull]],
          [.755,.986,.819,.993,accent],[.819,.993,.929,1,hull],
          [.929,1,.961,1.013,brass],[.961,1.013,1,1,hull],
          [1,1,1,.89,0xf8e2bd],[1,.89,1,.868,0x683c2a],[1,.868,1,0,oak]
        ]
        for(const [lo,r,hi,R,c] of strips)quad(a(s,r,lo),b(s,r,lo),b(s,R,hi),a(s,R,hi),c)
        for(const r of [.18,.35,.52,.69,.832]){
          quad(a(s,r,1.004),b(s,r,1.004),b(s,r+.017,1.004),a(s,r+.017,1.004),0x6d3b23)
        }
        if(i<=5) {
          const rail=(p)=>[p[0],p[1]+.431,p[2]]
          const start=a(s,.933,1),end=b(s,.933,1)
          bar(rail(start),rail(end),.027,steel)
          bar(start,rail(start),.023,steel)
          if(i===5)bar(end,rail(end),.023,steel)
        }
      }
    }
    box(x+4.93,.54,z,.107,.992,2.52,hull,0,false)
    box(x+5.22,.366,z,.624,.134,2.33,oak)
    // Sloped panoramic windshield, twin side panes and sky-facing roof hatch.
    box(x-.381,1.317,z,4.82,.512,2.78,hull,0,false)
    box(x-.38,1.591,z,4.898,.086,2.852,accent,0,false)
    for(const s of [-1,1]){
      const p=[x-2.767,1.63,z+s*1.371],q=[x-1.944,2.51,z+s*1.124]
      const u=[x+2.013,1.63,z+s*1.371],v=[x+1.78,2.51,z+s*1.124]
      quad(p,q,v,u,[0x0b1f30,0x708fae,0x273744,0x21232d])
      quad(p,q,[q[0],q[1],z],[p[0],p[1],z],[0x162538,0x607d9e,0x8796ae,0x223b59])
      quad(u,v,[v[0],v[1],z],[u[0],u[1],z],[0x583122,0xfbc972,0xffebae,0x9b4e1d])
      bar(p,q,.067,ivory)
      bar(u,v,.082,ivory)
      for(const dx of [-.812,.65])bar([x+dx,1.63,p[2]],[x+dx+.148,2.51,q[2]],.057,steel)
      // Two little bronze-framed portholes and a rub rail.
      for (const t of [-1.824,-1.05,.898,1.68]) {
        cyl(x+t,1.32,z+s*1.418,.13,.059,brass,false).rotation.x=PI/2
        cyl(x+t,1.32,z+s*1.454,.09,.044,0x0a1f30,false).rotation.x=PI/2
      }
      box(x-.357,1.151,z+s*1.582,5.008,.037,.056,brass,0,false)
      box(x+3.57,1.251,z+s*1.232,2.39,.361,.378,hull,0,false)
      box(x+3.57,1.455,z+s*1.232,2.39,.095,.408,accent,0,false)
      for(const dx of [.27,1.865]) {
        bar([x+dx,1.18,z+s*1.56],[x+dx,.881,z+s*1.935],.018,hemp)
        cyl(x+dx,.679,z+s*1.945,.112,.483,ivory,false,1,8)
        cyl(x+dx,.846,z+s*1.945,.116,.076,accent,false,1,8)
      }
      box(x-.18,2.684,z+s*.608,1.34,.059,.73,accent,0,false)
      box(x-.18,2.718,z+s*.608,1.164,.036,.607,0x4d7094,0,false)
    }
    bar([x-2.767,1.63,z],[x-1.944,2.51,z],.053,ivory)
    bar([x+2.013,1.63,z],[x+1.78,2.51,z],.047,oak)
    box(x-.071,2.514,z,4.04,.099,2.526,accent,0,false)
    box(x-.071,2.607,z,3.957,.124,2.489,0xe5e5dc,0,false)
    box(x+4.337,1.242,z,.783,.307,2.14,ivory,0,false)
    box(x+4.581,1.507,z,.254,.404,2.16,accent,0,false)
    cyl(x+3.208,1.246,z,.046,.415,brass,false)
    cyl(x+3.208,1.48,z,.421,.084,oak)
    cyl(x+1.205,3.008,z,.046,.719,brass,false)
    cyl(x+1.205,3.39,z,.1,.172,ivory,false)
    quad([x+1.205,3.28,z],[x+2.11,3.14,z+.106],[x+1.39,2.941,z+.048],[x+1.205,2.923,z],0xc23d26)
    glow(x+1.205,3.41,z,0xffb94c,2.3,.81)
    glow(x+2.126,1.97,z,0xff9639,3.16,.54)
  }

  for(const z of [35,65]){
    const x=coast(z,1)
    pier(x,z)
    for(const s of [-1,1]){
      const xx=x-9.8+s*.72,zz=z+4.26*s
      const trim=z===35?(s>0?0x194350:0x8f3c2c):(s>0?0xb87943:0x132c4f)
      launch(xx,zz,trim,s>0?0xece6d7:0xc1cee0)
      for (const [dx,width,y,i] of [[-4.23,1.02,1.223,14.36],[3.42,1.51,1.089,4.4]]){
        const a=[xx+dx,y,zz-width*s]
        box(a[0],a[1],a[2],.349,.124,.139,brass,0,false)
        rope(a,[x-i,1.53,z+s*1.103],.301)
      }
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  scene.add(new T.Mesh(mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))

  // Share draws across differently colored hardware, including teak planks,
  // grab rails, braided lines and the small fittings on the dock lights.
  const sets=new Map()
  for(const obj of fittings.children){
    const key=obj.geometry.id+obj.material.type
    if(!sets.has(key))sets.set(key,[])
    sets.get(key).push(obj)
  }
  for(const parts of sets.values()) {
    const mat=parts[0].material.clone()
    mat.color.set(0xffffff)
    const instances=new T.InstancedMesh(parts[0].geometry,mat,parts.length)
    parts.forEach((part,i)=>{
      part.updateMatrix()
      instances.setMatrixAt(i,part.matrix)
      instances.setColorAt(i,part.material.color)
    })
    scene.add(instances)
  }
}
