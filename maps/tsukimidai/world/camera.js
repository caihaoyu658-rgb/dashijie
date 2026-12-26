import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'

// Index the immutable street blocks once. The meshes are baked in world
// coordinates, so no matrix inversions are needed on the camera's short rays.
export function obstructionCheck(scene) {
  const terrain=[]
  for(const m of scene.children){
    if(!m.isMesh||!m.name.startsWith('block '))continue
    const g=m.geometry
    g.computeBoundingBox()
    const bounds=g.boundingBox
    terrain.push({bounds,geometry:g,tree:null})
  }
  const ray=new T.Ray()
  const box=new T.Box3(),end=new T.Vector3()
  return (origin,direction,limit)=>{
    end.copy(origin).addScaledVector(direction,limit)
    box.makeEmpty().expandByPoint(origin).expandByPoint(end).expandByScalar(.1)
    ray.set(origin,direction)
    for(const item of terrain){
      if(!box.intersectsBox(item.bounds))continue
      item.tree??=new MeshBVH(item.geometry,{maxLeafTris:18,verbose:false})
      const hit=item.tree.raycastFirst(ray,T.DoubleSide,.01,limit+.1)
      if(hit)limit=Math.min(limit,Math.max(.05,hit.distance-.11))
    }
    return limit
  }
}

// Flatten the animated meshes along the direction of the sun. Stencilling
// prevents overlapping body parts from darkening the same pixel twice.
export function castHero(scene,root){
  const material=new T.MeshBasicMaterial({color:0x182751,opacity:.28,transparent:true,
    side:T.DoubleSide,depthWrite:false,stencilWrite:true,stencilRef:1,
    stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp})
  material.forceSinglePass=true
  const objects=[]
  root.traverse(part=>{
    if(!part.isMesh)return
    part.castShadow=false
    const flat=new T.Mesh(part.geometry,material)
    flat.matrixAutoUpdate=false;flat.frustumCulled=false
    objects.push([part,flat]);scene.add(flat)
  })
  const proj=new T.Matrix4()
  return (floor,softOnly)=>{
    root.updateMatrixWorld(true)
    proj.set(1,.598,0,-.598*floor, 0,0,0,floor+.062, 0,-.54,1,.54*floor, 0,0,0,1)
    for(const [part,flat] of objects){
      flat.visible=!softOnly&&root.visible
      flat.matrix.multiplyMatrices(proj,part.matrixWorld)
      flat.matrixWorldNeedsUpdate=true
    }
  }
}
