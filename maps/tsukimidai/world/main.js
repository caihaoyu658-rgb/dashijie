import { obstructionCheck, castHero } from './camera.js'
import * as T from 'three'
import { kit } from './kit.js'
import { homes } from './houses.js'
import { landmarks } from './landmarks.js'
import { hill } from './hill.js'
import { transit } from './train.js'
import { streets } from './street.js'
import { makeHero } from './hero.js'
import { daylight, contactShadow } from './sky.js'
import { points, nav } from './navigation.js'
import { bedroom } from './bedroom.js'

const $=id=>document.getElementById(id)
const clamp=T.MathUtils.clamp
const {sin,cos,hypot}=Math
const screen=$('screen')
function init(){
  const renderer=new T.WebGLRenderer({canvas:screen,antialias:true,stencil:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.046,440)
  scene.background=new T.Color(0x9dd4ff)
  const town=kit(scene)
  let k=town,inside=false,room,outdoorFirst=false
  homes(k);landmarks(k);streets(k,scene);hill(k)
  const train=transit(k,scene)
  k.finish()
  const hero=makeHero()
  const shadow=contactShadow()
  scene.add(hero.root,shadow)
  const checkScene=obstructionCheck(scene), cast=castHero(scene,hero.root)
  const lights=daylight(scene,renderer,k.rand)
  let resolution=Math.min(window.devicePixelRatio,1.65)
  function resize(){
    const w=innerWidth,h=innerHeight
    camera.aspect=w/h
    lens()
    renderer.setPixelRatio(Math.min(resolution,Math.sqrt(2550000/(w*h))))
    renderer.setSize(w,h,false)
  }
  function lens(){
    camera.fov=inside?(camera.aspect<.82?86:69):(camera.aspect<.82?73:58)
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize',resize);resize()
  const player=hero.root.position
  let yaw=0,pitch=.15,zoom=4.38,distance=zoom,first=false
  let vx=0,vz=0,vy=0,jumpHeight=0,moveTime=0
  const controls=new Set()
  let joyX=0,joyY=0,stickId=null,lookId=null,lastX,lastY
  const buttons=['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space']
  function clear(){
    controls.clear();joyX=0;joyY=0;stickId=null;lookId=null
    $('thumb').style.transform='none'
  }
  let noticeId
  function note(msg){
    $('note').textContent=msg
    $('note').classList.add('on')
    clearTimeout(noticeId)
    noticeId=setTimeout(()=>$('note').classList.remove('on'),1250)
  }
  function go(i){
    if(inside)setInterior(false)
    const [name,x,z,a,,,p]=points[i]
    clear()
    player.set(x,k.ground(x,z)+.044,z)
    yaw=a;pitch=p;distance=zoom=4.38
    hero.root.rotation.y=Math.PI-a
    vx=vz=vy=jumpHeight=0
    if(elapsed>0)note('已到达 · '+name)
  }
  // Keep the outside world intact while the smaller upstairs scene is in use.
  function setInterior(enter){
    if(inside===enter)return
    if(enter){
      outdoorFirst=first
      if(!room){
        const s=new T.Scene(),interior=kit(s)
        s.background=new T.Color(0xa0e2ff)
        bedroom(interior)
        interior.finish()
        const light=new T.DirectionalLight(0xfff0cc,1.78)
        light.position.set(-1.51,3.08,-2.81)
        light.target.position.set(.2,0,1.8)
        light.castShadow=true
        light.shadow.mapSize.set(1024,1024)
        Object.assign(light.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:.05,far:12})
        light.shadow.camera.updateProjectionMatrix()
        light.shadow.bias=-.00024
        light.shadow.normalBias=.009
        const bounce=new T.DirectionalLight(0xfffaf5,.64)
        bounce.position.set(1.3,2.4,1)
        s.add(new T.HemisphereLight(0xfffbf2,0xffecdc,2.21),light,light.target,bounce)
        room={s,interior,check:obstructionCheck(s)}
      }
    }
    inside=enter
    k=enter?room.interior:town
    const next=enter?room.s:scene
    next.add(hero.root,shadow)
    first=enter||outdoorFirst
    $('camera').setAttribute('aria-pressed',String(first))
    $('door').querySelector('span').textContent=enter?'回到院子':'上楼去大雄的房间'
    renderer.shadowMap.needsUpdate=true
    lens()
  }
  function doorway(){
    const {x,z}=player
    return inside||(x>=-15.7&&x<=-10.5&&z>=26.5&&z<32.45)
  }
  function visit(enter){
    clear()
    setInterior(enter)
    const [x,z]=enter?[1.86,2.40]:[-13.5,29.9]
    player.set(x,k.ground(x,z)+.044,z)
    yaw=enter?-.525:Math.PI
    pitch=enter?.121:.14
    distance=zoom=enter?2.65:4.38
    vx=vz=vy=jumpHeight=0
    hero.root.rotation.y=Math.PI-yaw
    $('hud').classList.add('quiet')
    $('note').classList.remove('on')
  }
  function viewSwitch(){
    first=!first
    pitch=first?0:.15
    distance=zoom
    $('camera').setAttribute('aria-pressed',String(first))
    note(first?'第一人称':'第三人称')
  }
  function jump(){
    if(jumpHeight<=.0001&&vy<=0)vy=5.3
  }
  let elapsed=0
  const navUI=nav(go)
  go(0)
  $('door').onclick=()=>visit(!inside)
  $('visit').onclick=()=>{$('travel').close();visit(true)}
  $('jump').onpointerdown=e=>{e.preventDefault();jump()}
  $('camera').onclick=viewSwitch
  $('expand').hidden=!document.fullscreenEnabled
  $('expand').onclick=async()=>{
    try{
      if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
      else await document.exitFullscreen()
    }catch{note('此浏览器不支持全屏')}
  }
  const dialog=$('travel'),manual=$('manual')
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    const code=e.code
    if(navUI.blocked()){
      clear()
      if(code==='KeyM'&&dialog.open)dialog.close()
      if(code==='KeyH'&&manual.open)manual.close()
      return
    }
    if(buttons.includes(code)){
      e.preventDefault()
      controls.add(code)
      if(code==='Space'&&!e.repeat)jump()
    }
    if(e.repeat)return
    if(code==='KeyM'){clear();navUI.open()}
    if(code==='KeyH'){clear();manual.showModal()}
    if(code==='KeyR')go(0)
    if(code==='KeyV')viewSwitch()
    if(code==='KeyF'&&doorway())visit(!inside)
  })
  window.addEventListener('keyup',e=>controls.delete(e.code))
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  const stick=$('stick')
  function adjustStick(e){
    const rect=stick.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const length=Math.max(40,hypot(x,y))
    joyX=x/length;joyY=-y/length
    $('thumb').style.transform='translate('+joyX*38+'px,'+(-joyY*38)+'px)'
  }
  stick.onpointerdown=e=>{
    if(stickId!==null)return
    stickId=e.pointerId;stick.setPointerCapture(stickId)
    adjustStick(e)
  }
  stick.onpointermove=e=>{if(e.pointerId===stickId)adjustStick(e)}
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
    if(stickId!==e.pointerId)return
    joyX=joyY=0;stickId=null;$('thumb').style.transform='none'
  }
  screen.onpointerdown=e=>{
    if(lookId!==null)return
    e.preventDefault()
    screen.setPointerCapture(e.pointerId)
    lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY
    document.activeElement?.blur()
  }
  screen.onpointermove=e=>{
    if(e.pointerId!==lookId)return
    const speed=e.pointerType==='touch'?.0068:.0045
    yaw+=(e.clientX-lastX)*speed
    pitch=clamp(pitch+(e.clientY-lastY)*speed,first?-.98:-.26,1.19)
    lastX=e.clientX;lastY=e.clientY
  }
  screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=e=>{if(lookId===e.pointerId)lookId=null}
  screen.oncontextmenu=e=>e.preventDefault()
  screen.addEventListener('wheel',e=>{
    e.preventDefault()
    if(!first)zoom=clamp(zoom*Math.exp(e.deltaY*.001),2.55,10.6)
  },{passive:false})

  // Resolve each axis independently to slide along walls and narrow gate posts.
  const radius=.293
  function walk(dx,dz){
    player.x=clamp(player.x+dx,-65.7,68)
    for(const b of k.blocks){
      if(player.z<=b.t-radius||player.z>=b.b+radius||player.x<=b.l-radius||player.x>=b.r+radius)continue
      player.x=dx>0?b.l-radius:b.r+radius
    }
    player.z=clamp(player.z+dz,-68.5,68)
    for(const b of k.blocks){
      if(player.x<=b.l-radius||player.x>=b.r+radius||player.z<=b.t-radius||player.z>=b.b+radius)continue
      player.z=dz>0?b.t-radius:b.b+radius
    }
  }
  const down=code=>controls.has(code)?1:0
  function simulate(dt){
    yaw+=(down('KeyE')-down('KeyQ'))*dt*2.15
    let right=down('KeyD')+down('ArrowRight')-down('KeyA')-down('ArrowLeft')+joyX
    let forward=down('KeyW')+down('ArrowUp')-down('KeyS')-down('ArrowDown')+joyY
    const intensity=hypot(forward,right)
    const run=down('ShiftLeft')||down('ShiftRight')||hypot(joyX,joyY)>.87
    const speed=(inside?(run?3.4:2.15):(run?7.2:3.95))/Math.max(1,intensity)
    const delta=1-Math.exp(-dt*(intensity>0?14:24))
    vx+=((forward*sin(yaw)+right*cos(yaw))*speed-vx)*delta
    vz+=((-forward*cos(yaw)+right*sin(yaw))*speed-vz)*delta
    if(intensity>.08)moveTime+=dt
    if(moveTime>2.15)$('hud').classList.add('quiet')
    const ox=player.x,oz=player.z
    const steps=Math.max(1,Math.ceil(hypot(vx,vz)*dt/.12))
    for(let i=0;i<steps;i++)walk(vx*dt/steps,vz*dt/steps)
    const actual=hypot(player.x-ox,player.z-oz)/Math.max(dt,.001)
    if(actual>.08){
      const d=Math.atan2(player.x-ox,player.z-oz)-hero.root.rotation.y
      hero.root.rotation.y+=Math.atan2(sin(d),cos(d))*(1-Math.exp(-dt*17))
    }
    vy-=dt*15.8
    jumpHeight=Math.max(0,jumpHeight+vy*dt)
    if(jumpHeight===0)vy=0
    const floor=k.ground(player.x,player.z)
    player.y=floor+.044+jumpHeight
    followGround(player.x+.105,player.z-.08,floor)
    shadow.material.opacity=.51-jumpHeight*.34
    hero.update(dt,Math.min(8,actual),jumpHeight>.02,elapsed)
  }
  const up=new T.Vector3(0,0,1),normal=new T.Vector3()
  function followGround(x,z,y){
    shadow.position.set(x,y+.067,z)
    if(y>.02&&!inside){
      const slopeX=k.ground(x+.16,z)-k.ground(x-.16,z)
      const slopeZ=k.ground(x,z+.16)-k.ground(x,z-.16)
      normal.set(-slopeX,.32,-slopeZ).normalize()
      shadow.position.y=k.ground(x,z)+.072
    }else normal.set(0,1,0)
    shadow.quaternion.setFromUnitVectors(up,normal)
    shadow.rotateZ(-Math.PI/4)
  }

  const target=new T.Vector3(),dir=new T.Vector3()
  // Project the camera boom against box slabs, before applying the smooth
  // expansion. It can shorten immediately when a wall comes between us.
  function safeDistance(p,d,limit){
    let result=limit
    for(const b of k.blocks){
      if(b.h<.65)continue
      const u=(b.l-.14-p.x)/(d.x||.000001),v=(b.r+.14-p.x)/(d.x||.000001)
      const s=(b.t-.14-p.z)/(d.z||.000001),t=(b.b+.14-p.z)/(d.z||.000001)
      const enter=Math.max(0,Math.min(u,v),Math.min(s,t))
      const exit=Math.min(result,Math.max(u,v),Math.max(s,t))
      if(enter>=exit||enter>result)continue
      let height=b.h+.14
      if(p.z< -38&&p.x< -13)height+=k.ground((b.l+b.r)/2,(b.t+b.b)/2)
      if(p.y+enter*d.y<height)result=Math.max(.05,enter-.085)
    }
    if(d.y<0||p.z< -36||k.ground(p.x,p.z)>.1){
      for(let j=.18;j<result;j+=.18){
        if(p.y+j*d.y<k.ground(p.x+j*d.x,p.z+j*d.z)+.25){result=Math.max(.05,j-.18);break}
      }
    }
    return inside?room.check(p,d,result):checkScene(p,d,result)
  }
  function placeCamera(dt){
    target.copy(player);target.y+=first?1.355:1.704
    dir.set(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
    const safe=first?0:safeDistance(target,dir,zoom)
    distance=Math.min(safe,distance+(safe-distance)*(1-Math.exp(-dt*9)))
    hero.root.visible=!first&&distance>.88
    camera.position.copy(target).addScaledVector(dir,distance)
    camera.rotation.order='YXZ'
    camera.rotation.set(-pitch,-yaw,0)
  }
  let prev=0,frames=0,pressure=0
  function frame(t){
    const raw=prev?(t-prev)/1000:.016
    const dt=Math.min(.086,raw);prev=t
    if(navUI.blocked()){clear();requestAnimationFrame(frame);return}
    elapsed+=dt
    simulate(dt)
    placeCamera(dt)
    if(!inside){
      lights(camera,player)
      if(typeof train==='function')train(elapsed)
      const ground=k.ground(player.x,player.z)
      cast(ground,ground>.16||distance<1.4)
    }
    renderer.render(inside?room.s:scene,camera)
    if(frames++%2===0){
      navUI.update(player,yaw,inside)
      $('door').hidden=!doorway()
    }
    if(frames===1)$('loading').hidden=true
    if(frames>10&&raw>.042)pressure++
    if(frames%60===0){
      if(pressure>30&&resolution>.8){resolution=Math.max(.8,resolution*.8);resize()}
      pressure=0
    }
    requestAnimationFrame(frame)
  }
  // Expose read-only state to the local smoke-test harness.
  if(new URLSearchParams(location.search).has('inspect')){
    window.status3D=()=>({x:player.x,y:player.y,z:player.z,yaw,pitch,first,inside,frames,visible:hero.root.visible,elapsed,render:renderer.info.render,
      blocked:points.filter(([,x,z])=>town.blocks.some(b=>x>b.l-radius&&x<b.r+radius&&z>b.t-radius&&z<b.b+radius)).map(p=>p[0])})
  }
  requestAnimationFrame(frame)
}
try{init()}catch(error){
  console.error(error)
  $('loading').innerHTML='<b>无法启动三维街区</b>请在支持 WebGL 2 的浏览器中打开，并启用硬件加速。'
}
