import {lit,toggleRoom} from './houseLights.js'
import {eyeHeight,street,insideTower,insideHouse,move,homeNames} from './spatial.js'
import {absolute,local,stairs} from './apartments.js'
import {towerLevel,galleryEntry} from './landmarkRooms.js'

const {sin,cos,hypot,PI,min,max}=Math
const $=id=>document.getElementById(id)
const destinations=[
  ['quay','滨河街'],['home','住宅门口'],['window','住宅窗外'],['room','二楼客厅'],['bedroom','二楼卧室'],['book','旧书店'],['flower','花店'],['bakery','甜品店'],
  ['cafe','河岸咖啡馆'],['bridge','星月桥'],['hall','艺术馆前厅'],
  ['tower0','云帆西塔'],['tower1','云帆主塔'],['tower2','云帆东塔']
]
const towerNames=destinations.slice(-3).map(a=>a[1])
const presence={quay:'quay',walk:'quay',bridge:'bridge',arch:'bridge',towers:'tower1',hall:'hall',cafe:'cafe',park:'park',vista:'park'}
const steps=['w','s','a','d','arrowup','arrowdown','arrowright','arrowleft','shift']
export function createTour(canvas,camera,world,nav){
  $('hud').insertAdjacentHTML('beforeend',`
    <button id="explore" class="glass" title="第一人称漫游 · G"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="4" r="2"/><path d="m5 13 1.2-4 5-1 4.5 4 4 .7m-8.5-4.7-1.6 6.2 4.5 2 2.3 5.7m-6.8-7.7-1.5 4L4 21"/></svg><span>街景漫游</span></button>
    <div id="tour">
      <div id="tourHead" class="glass">
        <button id="toMap" title="返回地图 · Esc">← 地图</button>
        <button id="where" aria-haspopup="true" aria-expanded="false"><span id="location"></span><span class="more">⌄</span></button>
      </div>
      <button class="glass" id="lightSwitch" hidden title="本层灯光 · L"></button>
      <div id="locations" hidden class="glass">${destinations.map(([id,title])=>'<button data-place="'+id+'">'+title+'</button>').join('')}</div>
      <div id="walkActions">
        <button id="useLift" class="glass" hidden>电梯选层</button>
        <button id="windowView" class="glass" hidden>到落地窗</button>
        <button id="ascend" class="glass" hidden>到上行楼梯</button>
        <button id="descend" class="glass" hidden>到下行楼梯</button>
        <button id="outside" class="glass" hidden>回到门口</button>
        <button id="enterHome" class="glass" hidden></button>
        <button id="places" class="glass">切换地点</button>
      </div>
      <div id="walkHelp">W A S D 移动　·　拖动环视　·　Shift 快走</div>
      <div id="stick"><i></i></div>
    </div>
  `)
  const panel=document.createElement('dialog')
  panel.id='lift'
  document.body.append(panel)
  panel.innerHTML='<div><h2></h2><button id="closeLift" aria-label="关闭电梯">×</button></div><p></p><section></section>'
  const home=world.plots.find(h=>h.x===116&&h.z===75)
  let p=null,yaw=0,pitch=0,dirty=true,last=0,drag=null,nearest=null,stickId=null
  const keys=new Set(),stick=$('stick')
  let sx=0,sy=0
  function menu(open){
    $('locations').hidden=!open
    $('where').setAttribute('aria-expanded',String(open))
  }
  function release(){
    keys.clear()
    drag=null;stickId=null;sx=sy=0;stick.firstChild.style.transform=''
  }
  function face(position,direction,tilt=0){
    menu(false);release()
    p=position;yaw=direction;pitch=tilt;dirty=true
    document.body.classList.add('touring')
    canvas.style.opacity=''
    canvas.style.cursor=''
    camera.near=.045;camera.far=1800;camera.fov=66
    camera.updateProjectionMatrix()
  }
  function porch(h){
    const v=absolute(h,0,h.d/2+3.3)
    face(street(v.x,v.z),-h.yaw,.14)
  }
  function place(id){
    if(id==='home')return porch(home)
    if(id==='window'){
      const v=absolute(home,home.w/3-.76,home.d/2+1.82)
      return face(street(v.x,v.z),-home.yaw+.17,.018)
    }
    if(id==='bedroom')return face(insideHouse(home,1,-2.073,4.16),-home.yaw-.484,-.183)
    if(id==='room')return face(insideHouse(home,1,2.02,3.86),-home.yaw+.57,-.19)
    if(id==='bridge')return face(street(29,90.6),-1.02,.04)
    if(id==='hall'){
      const v=absolute(galleryEntry,0,-.95)
      return face({...street(v.x,v.z),gallery:true,y:4},-galleryEntry.yaw,.02)
    }
    if(id==='park')return face(street(147.6,-58.2),-2.04,-.14)
    if(id.startsWith('tower')){
      const i=Number(id.at(-1))
      const t=towerLevel(i,0)
      return face({...insideTower(i),z:t.z+t.rz*.72},0,0)
    }
    if(['cafe','book','bakery','flower'].includes(id)){
      const h=world.plots.find(h=>h.style===id)
      return id==='cafe'?face(insideHouse(h,0,-1.5,-2.27),-1.45,-.02):face(insideHouse(h,0,2.12,.575),-h.yaw+2.45,-.08)
    }
    face(street(103.85,61),-.23,.045)
  }
  function leave(){
    menu(false);release()
    world.towers.setLevel(-1)
    p=null
    document.body.classList.remove('touring')
    camera.near=.17;camera.far=2400
    camera.rotation.order='XYZ'
    nav.go(nav.id)
  }
  function stairsView(up){
    if(!p?.house)return
    const h=p.house
    face(insideHouse(h,p.f,up?-4.1:4.1,-h.d/2+stairs.back),(up?1:-1)*PI/2-h.yaw,up?.29:-.57)
  }
  function elevator(){
    if(!p||p.tower<0||panel.open)return
    menu(false);release()
    const {maxFloor}=towerLevel(p.tower)
    panel.querySelector('h2').textContent=towerNames[p.tower]+' · 电梯'
    panel.querySelector('p').textContent='当前 '+(p.f+1)+' 层　 /　 共 '+(maxFloor+1)+' 层'
    panel.querySelector('section').innerHTML=Array.from({length:maxFloor+1},(_,i)=>'<button data-level="'+i+'" '+(i===p.f?'aria-current="true" disabled':'')+'>'+(i===0?'1F 大堂':(i+1)+'F')+'</button>').join('')
    panel.showModal()
  }
  panel.onclick=e=>{
    const b=e.target.closest('[data-level]')
    if(b){
      const f=Number(b.dataset.level)
      panel.close()
      face(insideTower(p.tower,f),f?1.06:0,f?-.109:0)
    }else if(e.target===panel||e.target===$('closeLift'))panel.close()
  }
  $('explore').onclick=()=>place(presence[nav.id]||'quay')
  $('toMap').onclick=leave
  $('where').onclick=$('places').onclick=()=>menu($('locations').hidden)
  $('locations').onclick=e=>{if(e.target.dataset.place)place(e.target.dataset.place)}
  $('useLift').onclick=elevator
  $('windowView').onclick=()=>{
    const {x,z,rx,rz}=towerLevel(p.tower,p.f)
    face({...p,x:x+rx*.846,z:z+rz*.423},2.08,-.485)
  }
  $('lightSwitch').onclick=()=>{
    const h=p.house||nearest
    if(h?.style==='home'){
      toggleRoom(h,p.f)
      dirty=true
    }
  }
  $('ascend').onclick=()=>stairsView(true)
  $('descend').onclick=()=>stairsView(false)
  $('outside').onclick=()=>{
    if(p.house)porch(p.house)
    else if(p.tower>=0){
      const t=towerLevel(p.tower)
      face(street(t.x,t.z+t.rz+1.6),PI)
    }else if(p.gallery){
      const v=absolute(galleryEntry,0,2)
      face(street(v.x,v.z),PI-galleryEntry.yaw)
    }
  }
  $('enterHome').onclick=()=>{
    if(!nearest)return
    face(insideHouse(nearest,0,0,nearest.d/2-1.5),-nearest.yaw,-.08)
  }
  function status(){
    const h=p.house,floor=(p.f+1)+' 层'
    let name='河岸街区'
    nearest=null
    if(h)name=homeNames[h.style]+' · '+(p.flight!=null?(p.flight+1)+'–'+(p.flight+2)+' 层':floor)
    else if(p.tower>=0)name=towerNames[p.tower]+' · '+floor
    else if(p.gallery)name='艺术馆前厅'
    else{
      const kind=world.surfaceAt(p.x,p.z)?.kind
      name=({sidewalk:'星月桥',road:'星月桥',island:'星澜岛',footbridge:'步行桥'})[kind]||
        (p.x>0?p.z<0?'山麓公园':'滨河街':'西岸街区')
      let distance=6
      for(const plot of world.plots){
        const v=local(plot,p.x,p.z)
        if(v.z<plot.d/2-.15)continue
        const d=hypot(v.x,v.z-plot.d/2)
        if(d<distance){distance=d;nearest=plot}
      }
    }
    if($('location').textContent!==name)$('location').textContent=name
    $('ascend').hidden=!h||p.f>=h.floors-1||p.flight!=null
    $('descend').hidden=!h||p.f===0||p.flight!=null
    $('outside').hidden=!h&&!p.gallery&&(p.tower===-1||p.f>0)
    $('useLift').hidden=p.tower<0
    $('windowView').hidden=p.tower<0||p.f===0
    $('enterHome').hidden=!nearest
    const residence=h||nearest
    const control=$('lightSwitch')
    control.hidden=residence?.style!=='home'||p.flight!=null
    if(!control.hidden){
      const on=lit(residence,p.f)
      control.textContent=(p.f+1)+' 层 · '+(on?'关灯':'开灯')
      control.setAttribute('aria-pressed',String(on))
    }
    if(nearest)$('enterHome').textContent='进入'+homeNames[nearest.style]
  }
  addEventListener('blur',release)
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return
    const k=e.key.toLowerCase()
    if(!p){
      if(k==='g'&&!document.body.classList.contains('clean'))$('explore').click()
      return
    }
    if(k==='f'||k==='h'||k==='escape'&&document.body.classList.contains('clean'))return
    e.stopImmediatePropagation()
    if(k==='escape'){
      if(!$('locations').hidden)menu(false)
      else leave()
    }else if(k==='l'&&!e.repeat){
      $('lightSwitch').click()
    }else if(k==='e'&&!e.repeat){
      if(p.tower>=0)elevator()
      else if(nearest)$('enterHome').click()
      else if(!$('ascend').hidden)stairsView(true)
      else if(!$('descend').hidden)stairsView(false)
    }else if(steps.includes(k)){keys.add(k);e.preventDefault()}
  },true)
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()),true)
  for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel']){
    canvas.addEventListener(event,e=>{
      if(!p)return
      e.stopImmediatePropagation()
      if(event==='wheel'){
        e.preventDefault()
        camera.fov=max(34,min(78,camera.fov+e.deltaY*.06))
        camera.updateProjectionMatrix();dirty=true
      }else if(event==='pointerdown'){
        menu(false);canvas.setPointerCapture(e.pointerId)
        drag={id:e.pointerId,x:e.clientX,y:e.clientY}
      }else if(e.pointerId===drag?.id){
        if(event==='pointermove'){
          yaw+=(e.clientX-drag.x)*.0043
          pitch=max(-1.51,min(1.51,pitch-(e.clientY-drag.y)*.0043))
          drag.x=e.clientX;drag.y=e.clientY;dirty=true
        }else drag=null
      }
    },{capture:true,passive:false})
  }
  stick.onpointerdown=e=>{
    stickId=e.pointerId
    stick.setPointerCapture(stickId)
    stick.onpointermove(e)
  }
  stick.onpointermove=e=>{
    if(e.pointerId!==stickId)return
    const r=stick.getBoundingClientRect()
    const x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
    const l=max(30,hypot(x,y))
    sx=x/l;sy=-y/l
    stick.firstChild.style.transform='translate('+sx*30+'px,'+(-sy*30)+'px)'
  }
  stick.onlostpointercapture=()=>{stickId=null;sx=sy=0;stick.firstChild.style.transform=''}
  function update(now){
    const dt=min(.2,(now-last)/1000);last=now
    const input=k=>Number(keys.has(k))
    const turn=input('arrowright')-input('arrowleft')
    const f=input('w')-input('s')+input('arrowup')-input('arrowdown')+sy
    const r=input('d')-input('a')+sx
    if(turn){yaw+=turn*dt*1.82;dirty=true}
    if(f||r){
      const step=(input('shift')?4.15:2.08)*dt/max(1,hypot(f,r))
      const next=move(world,p,(f*sin(yaw)+r*cos(yaw))*step,(-f*cos(yaw)+r*sin(yaw))*step)
      if(p!==next){p=next;dirty=true}
    }
    if(!dirty)return false
    dirty=false
    world.towers.setLevel(p.tower,p.tower>=0?p.f:0)
    status()
    camera.position.set(p.x,p.y+eyeHeight,p.z)
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    camera.updateMatrixWorld()
    return true
  }
  return {update,get active(){return !!p},resize(){dirty=true;camera.updateProjectionMatrix()}}
}
