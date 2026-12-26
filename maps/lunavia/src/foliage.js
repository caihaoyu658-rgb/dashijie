import * as T from 'three'
import { seed } from './graphics.js'

const { PI, cos, sin, sqrt, max } = Math
const tau = 2*PI
const vec = (x, y, z) => new T.Vector3(x,y,z)

// A compound spray, including the occasional leaf catching a street lamp.
// Linear channels encode diffuse shade, a cool glint and a warm edge.
// This also consumes the original canopy's 1692 samples of the city RNG,
// preserving the existing park layout and housing plots.
function spray(rng) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.translate(256,256)
  for (let i=0;i<141;i++) {
    const a = i*2.399963 + rng()*.22
    const r = sqrt(rng())*186
    const x = cos(a)*r, y = sin(a)*r
    const tilt = a + (rng()-.5)*2.1
    const w = 27+rng()*25, h = 11+rng()*13
    const base = 76+rng()*119
    const cool = rng()**6*170
    const warm = rng()**9*180
    const curve = (rng()-.5)*.55
    const curl = .74+rng()*.69
    const tip = .68+rng()*.54
    const sheen = 1.08+rng()*.30
    const ink = f => 'rgb('+Math.round(base*f)+','+Math.round(cool*f)+','+Math.round(warm*f)+')'
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(tilt)
    ctx.scale(w,h)
    ctx.fillStyle = ink(.81)
    ctx.beginPath()
    ctx.moveTo(-1,0)
    ctx.bezierCurveTo(-.5,curl,.28,1.4,tip,curve)
    ctx.quadraticCurveTo(.03,0,-1,0)
    ctx.fill()
    ctx.fillStyle = ink(sheen)
    ctx.beginPath()
    ctx.moveTo(-1,0)
    ctx.bezierCurveTo(-.6,-curl,.28,-1.4,tip,curve)
    ctx.quadraticCurveTo(.03,.05,-1,0)
    ctx.fill()
    ctx.restore()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.magFilter = T.LinearFilter
  return texture
}

function geometry(kind) {
  const rng = seed(930+kind*2417)
  const pos=[], uv=[], shade=[], indices=[], limbs=[], bark=[]
  const up = vec(0,1,0)
  const point = (a,y,r) => vec(cos(a)*r,y,sin(a)*r)
  function branch(start,end,r1,r2) {
    const n = end.clone().sub(start).normalize()
    const u = n.clone().cross(vec(1,0,0)).normalize()
    const v = n.clone().cross(u)
    const corners = [u,v,u.clone().negate(),v.clone().negate(),u]
    for (let j=0; j<4; j++) {
      const a=start.clone().addScaledVector(corners[j],r1)
      const b=start.clone().addScaledVector(corners[j+1],r1)
      const c=end.clone().addScaledVector(corners[j+1],r2)
      const d=end.clone().addScaledVector(corners[j],r2)
      const l=.6+.35*(1+cos(j*PI/2))
      for (const p of [a,b,c,a,c,d]) {
        limbs.push(p.x,p.y,p.z)
        bark.push(.059*l,.024*l,.021*l)
      }
    }
  }
  // Cards face outwards around independent branch tips. Bright edges
  // follow the shape of each tuft; recessed parts are in deep shade.
  function tuft(center,r,count) {
    const turn=rng()*tau
    for (let i=0; i<count; i++) {
      const y=2*(i+.5)/count-1
      const dir=point(turn+i*2.399963,y,sqrt(1-y*y))
      const base=center.clone().addScaledVector(dir,r*(.51+rng()*.32))
      const normal=dir.clone().applyAxisAngle(up,(rng()-.5)*1.36)
      const u=normal.clone().cross(up).normalize().applyAxisAngle(normal,tau*rng())
      const v=normal.clone().cross(u)
      const width=(.7+.27*rng())*r
      const index=pos.length/3
      for (const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const p=base.clone().addScaledVector(u,s*width).addScaledVector(v,t*width)
        const l=.23+.59*max(0,.38+.6*y+.48*(p.y-center.y)/r)
        const outer=.52+.56*max(0,p.y*.83+.38)
        pos.push(p.x,p.y,p.z)
        shade.push(l*outer,l*outer,l*outer)
        uv.push(.5+s*.5,.5+t*.5)
      }
      indices.push(index,index+1,index+2,index,index+2,index+3)
    }
  }
  const narrow=kind===1, shrub=kind===2
  const top=vec(.08,narrow?.77:.57,.03)
  const crotch=vec(.04,-.44,-.04)
  if (!shrub) {
    branch(vec(0,-.92,0),crotch,.065,.059)
    branch(crotch,top,.063,.011)
  }
  tuft(top,.53,15)
  tuft(vec(-.08,.01,.04),.68,13)
  for (let j=0; j<10; j++) {
    const a=j*2.399963, h=j/10
    const d=(narrow?.43:.58)+rng()*.16-h*.19
    const y=-.42+.93*h+(rng()-.5)*.2
    const tip=point(a,y,d)
    const elbow=point(a,-.53+h*.42,d*.65)
    if(!shrub) {
      branch(vec(.01,-.82+h*.45,0),elbow,.041,.027)
      branch(elbow,tip,.027,.007)
    }
    tuft(tip,.37+.14*rng(),12)
  }
  function make(p,c) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
    return geo
  }
  const canopy=make(pos,shade)
  canopy.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  canopy.setIndex(indices)
  return {canopy, boughs:shrub?null:make(limbs,bark)}
}

export function leaves(scene,rng) {
  const sections=[[],[],[]]
  const mat=new T.MeshBasicMaterial({
    vertexColors:true, map:spray(rng), side:T.DoubleSide, alphaTest:.33,
    alphaToCoverage:true,
  })
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec4 spray = texture2D(map,vMapUv);
        diffuseColor.a *= spray.a;
      `)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 green = diffuseColor.rgb;
        float sky = min(1.,max(green.r,green.g)*5.);
        vec3 reflection = vec3(.076,.175,.217)*spray.g + vec3(.185,.106,.013)*spray.b;
        diffuseColor.rgb = green*(.30+spray.r*1.31) + sky*reflection
                         + vec3(.002,.005,.013);
      `)
  }
  const barkMat = new T.MeshBasicMaterial({vertexColors:true})
  function crown(x,y,z,r,c,h=1.1) {
    const shrub = h < .8, type = shrub ? 2 : h>1.22 ? 1 : 0
    const color = new T.Color(c)
    if (color.r > color.g) {
      color.multiplyScalar(.84)
    } else {
      color.r *= .65
      color.g *= .74
      color.b *= 1.21
    }
    sections[type].push({x,y,z,r,color,h})
  }
  function draw() {
    const obj=new T.Object3D()
    sections.forEach((group,type)=>{
      if (!group.length) return
      const {canopy,boughs}=geometry(type)
      const foliage=new T.InstancedMesh(canopy,mat,group.length)
      const wood=boughs && new T.InstancedMesh(boughs,barkMat,group.length)
      group.forEach(({x,y,z,r,color,h},i)=>{
        obj.position.set(x,y,z)
        obj.rotation.y=tau*rng()
        obj.scale.set(r,r*h,r)
        obj.updateMatrix()
        foliage.setMatrixAt(i,obj.matrix)
        foliage.setColorAt(i,color)
        if (wood) wood.setMatrixAt(i,obj.matrix)
      })
      scene.add(foliage)
      if (wood) scene.add(wood)
    })
  }
  return {crown,draw}
}
