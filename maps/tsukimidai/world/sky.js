import * as T from 'three'

export function daylight(scene,renderer,random){
  // Paint a cylindrical, wrap-around summer sky. Each distant cloud is built
  // from overlapping scallops with two layers of highlights.
  const canvas=document.createElement('canvas'),w=4096,h=1024
  canvas.width=w;canvas.height=h
  const g=canvas.getContext('2d')
  const blue=g.createLinearGradient(0,0,0,h)
  for(const [k,c] of [[0,'#1264d3'],[.38,'#2288e9'],[.7,'#39aeff'],[.88,'#75cdff'],[1,'#dcf5ff']])blue.addColorStop(k,c)
  g.fillStyle=blue;g.fillRect(0,0,w,h)
  function bank(u,v,s) {
    const bunch=[]
    for(let i=-7;i<=7;i++){
      const x=i*22+random()*12
      const r=(.35+.65*(1-Math.abs(i)/7))*(39+random()*42)
      const y=-r*.42-(i>-3&&i<2?random()*45:random()*12)
      bunch.push([x,y,r])
      bunch.push([x+8,-10,r*.78])
    }
    for(const offset of [-w,0,w]){
      if(u+offset<-380||u+offset>w+380)continue
      g.save();g.translate(u+offset,v);g.scale(s,s)
      for(const [dy,color] of [[0,'#c9e9ff'],[-6,'#e7f7ff'],[-19,'#fffefa']]){
        g.fillStyle=color;g.beginPath()
        g.ellipse(0,dy*.45,204,18,0,0,Math.PI*2)
        for(const [x,y,r] of bunch){
          g.moveTo(x+r,y+dy)
          g.ellipse(x,y+dy*.79,r,r*.86,0,0,Math.PI*2)
        }
        g.fill()
      }
      g.fillStyle='#d9efff'
      for(let i=0;i<11;i++){
        g.beginPath()
        g.ellipse(-127+i*23,8+Math.sin(i)*6,39+Math.sin(i*5)*8,13+Math.cos(i)*8,0,0,Math.PI*2)
        g.fill()
      }
      g.restore()
    }
  }
  for(let i=0;i<22;i++)bank(i*193,947-random()*78,.4+random()*.62)
  for(let i=0;i<12;i++)bank(80+i*345,829-random()*150,.48+random()*.85)
  const skyTex=new T.CanvasTexture(canvas);skyTex.colorSpace=T.SRGBColorSpace;skyTex.wrapS=T.RepeatWrapping
  const geo=new T.SphereGeometry(320,80,56)
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,Math.max(0,uv.getY(i)*2-1))
  const sky=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.BackSide,map:skyTex,depthWrite:false,fog:false}))
  sky.renderOrder=-100
  scene.add(sky)
  scene.fog=new T.FogExp2(0xc9edff,.0085)
  scene.add(new T.HemisphereLight(0xfffaff,0xcddeff,1.96))
  const sun=new T.DirectionalLight(0xfff2d4,2.07)
  scene.add(sun,sun.target)
  sun.castShadow=true
  const size=window.innerWidth<720?1536:2048
  sun.shadow.mapSize.set(size,size)
  Object.assign(sun.shadow.camera,{left:-47,right:47,top:47,bottom:-47,near:.5,far:202})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.025
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  let lastX=1e5,lastZ=1e5
  return (camera,player)=>{
    sky.position.copy(camera.position)
    if(Math.abs(lastX-player.x)+Math.abs(lastZ-player.z)>13) {
      lastX=player.x;lastZ=player.z
      sun.target.position.set(lastX,1,lastZ)
      sun.position.set(lastX-52,87,lastZ+47)
      renderer.shadowMap.needsUpdate=true
    }
  }
}
export function contactShadow(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,3,64,64,64)
  g.addColorStop(0,'rgba(25,31,68,.66)')
  g.addColorStop(.57,'rgba(26,40,67,.46)')
  g.addColorStop(1,'rgba(16,27,48,0)')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(1.03,1.45),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}))
  shadow.rotation.order='YXZ';shadow.rotation.x=-Math.PI/2;shadow.rotation.y=-Math.PI/4
  return shadow
}
