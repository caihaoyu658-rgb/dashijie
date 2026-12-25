import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { blocks } from './blocks.js'
import { houseParts, house } from './house.js'
import { gardenParts, garden } from './garden.js'
import { landmarkParts, tower, villa } from './landmarks.js'

export const projects = {
  home: {name:'晴空小宅',w:18,d:16,build:()=>[...house(),...garden()]},
  tower: {name:'广州塔',w:22,d:18,build:tower},
  villa: {name:'花园别墅',w:24,d:20,build:villa},
  blank: {name:'自由建造',w:32,d:32,build:()=>[]}
}
export function fresh(key) {
  const {name,w,d,build}=projects[key]
  return {key,name,w,d,items:build()}
}
export const catalog = new Map([...blocks,...houseParts,...gardenParts,...landmarkParts].map(p=>[p.id,p]))

// Bake local transforms and solid colours once per unique component. A detailed
// roof can have hundreds of tiles but still takes one draw call per placement.
const palette = new Map()
export function batch(root) {
  root.updateMatrixWorld(true)
  const sets = new Map()
  const out = new T.Group()
  root.traverse(m=>{
    if(!m.isMesh) return
    const mat=m.material
    if(Array.isArray(mat)||mat.userData.dynamic||mat.map||mat.transparent||mat.emissive?.getHex()||m.geometry.attributes.color){
      const n=m.clone(false)
      m.matrixWorld.decompose(n.position,n.quaternion,n.scale)
      out.add(n)
      return
    }
    const key = [mat.flatShading,mat.side].join('/')
    if(!sets.has(key)) sets.set(key,[])
    if(!palette.has(key)) palette.set(key,new T.MeshStandardMaterial({
      vertexColors:true,roughness:.85,side:mat.side,flatShading:mat.flatShading
    }))
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    for(const attr of Object.keys(g.attributes)){
      if(attr!=='position'&&attr!=='normal') g.deleteAttribute(attr)
    }
    g.applyMatrix4(m.matrixWorld)
    if(!g.attributes.normal) g.computeVertexNormals()
    const color=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<color.length;i+=3) mat.color.toArray(color,i)
    g.setAttribute('color',new T.BufferAttribute(color,3))
    sets.get(key).push(g)
  })
  sets.forEach((geos,key)=>out.add(new T.Mesh(mergeGeometries(geos),palette.get(key))))
  out.children.forEach(m=>{
    m.receiveShadow=true
    m.castShadow=!(m.material.transparent && m.material.opacity<.6)
    if(!m.geometry.boundingBox) m.geometry.computeBoundingBox()
  })
  return out
}

const models=new Map()
export function model(id) {
  if(!models.has(id)) models.set(id,batch(catalog.get(id).make()))
  return models.get(id).clone()
}
export function transform(root,item) {
  root.position.set(item.x,item.y,item.z)
  root.rotation.y=item.ry||0
  root.scale.set(item.sx||1,item.sy||1,item.sz||1)
  root.updateMatrixWorld()
}
export function dimensions(item) {
  return catalog.get(item.id).size.map((v,i)=>v*(item[['sx','sy','sz'][i]]||1))
}
export function instance(item) {
  const root=model(item.id)
  transform(root,item)
  return root
}
export function daylight(scene){
  const sky=new T.HemisphereLight(0xecf4ff,0xf4dbcb,1.8)
  const sun=new T.DirectionalLight(0xfff5e5,2.2)
  const rim=new T.DirectionalLight(0xdbeaff,.7)
  sun.position.set(-5,10,7)
  rim.position.set(4,5,-5)
  scene.add(sky,sun,rim,sun.target)
  return {sky,sun,rim}
}
// Frame actual vertices in camera space to avoid padding differences between
// e.g. a tall aerial, a sloping roof and a cube.
export function projectedBounds(group,camera) {
  const bounds = new T.Box3()
  const point = new T.Vector3()
  const matrix = new T.Matrix4()
  group.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)
  group.traverseVisible(m=>{
    if(!m.isMesh) return
    const pos=m.geometry.getAttribute('position')
    matrix.multiplyMatrices(camera.matrixWorldInverse,m.matrixWorld)
    for(let i=0;i<pos.count;i++) bounds.expandByPoint(point.fromBufferAttribute(pos,i).applyMatrix4(matrix))
  })
  return bounds
}
export function frameCamera(cam,group,aspect,margin=1.1) {
  const b=projectedBounds(group,cam)
  const center=b.getCenter(new T.Vector3())
  const size=b.getSize(new T.Vector3())
  const h=Math.max(size.x/aspect,size.y)*margin
  cam.left=center.x-h*aspect/2
  cam.right=center.x+h*aspect/2
  cam.top=center.y+h/2
  cam.bottom=center.y-h/2
  cam.updateProjectionMatrix()
}

const thumbs=new Map()
let renderer,studio,ortho
export function thumbnail(id) {
  if(thumbs.has(id)) return thumbs.get(id)
  if(!renderer){
    renderer=new T.WebGLRenderer({antialias:true,alpha:true})
    renderer.setSize(168,146,false)
    studio=new T.Scene()
    const {sun,sky}=daylight(studio)
    sun.position.set(-6,10,5)
    sky.intensity=1.5
    ortho=new T.OrthographicCamera(-1,1,1,-1,.01,300)
  }
  const m=model(id)
  studio.add(m)
  const {cat}=catalog.get(id)
  ortho.position.set(cat==='门窗'?34:72,cat==='方块'?62:51,100)
  ortho.lookAt(0,0,0)
  frameCamera(ortho,m,168/146,1.12)
  renderer.render(studio,ortho)
  studio.remove(m)
  const url=renderer.domElement.toDataURL()
  thumbs.set(id,url)
  return url
}
