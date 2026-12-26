import * as T from 'three'
import {overview,parents,stationName,destinations} from './navigation.js'

const lines={
 city:'M3 20V7l6-3 6 3 6-3v13l-6 3-6-3z M9 4v13m6-10v13',
 hall:'M2 19h20M3 16C5 9 9 5 18 4c-4 3-6 6-7 12H3ZM11 16C13 9 18 9 21 9c-2 2-3 4-3 7Zm7 0 4-3',
 quay:'M4 11v9h16v-9M4.5 4h15l2.5 6a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0zM9 20v-6h6v6M8 5l-1 5m5-5v5m4-5 1 5',
 bridge:'M2 17v-5h20v5M4 12V5m16 7V5M2 9l2-2q8 6 16 0l2 2M8 9.5V12m8-2.5V12M4 17a4 4 0 0 1 8 0 4 4 0 0 1 8 0M2 20h20',
 towers:'M3 20h18M5 20V8l5-3v15m0-9 5-3v12m0-14 4-3v17M7.5 10v1m0 2v1m5-2v1m0 2v1',
 park:'M3 20h18M5 17h14M7 16v-5m10 5v-5m-7 5v-5m4 5v-5M3 10h18c-3 0-8-3-9-6-1 3-6 6-9 6ZM12 4V2',
 light:'M2 20q2-2 5 0 2 1 5 0t5 0q2 1 5 0M8 18l1.5-8m5 0 1.5 8M8 10h8M9 10V5l3-2 3 2v5M8 5h8m2.5 2 3-1m-3 3 3 1M5.5 7l-3-1m3 3-3 1M9 16l6-3',
 labels:'M19 10c0 5-7 11.5-7 11.5S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 clean:'M1.5 12Q12-4 22.5 12 12 28 1.5 12ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 exit:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
 pause:'M9 5v14m6-14v14',play:'M7 4v16l12-8z',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 home:'M3 11l9-8 9 8m-2-1v10h-5v-6h-4v6H5V10',
 help:'M8.5 8a3.6 3.6 0 1 1 5.2 3.3c-1.2.6-1.7 1.4-1.7 3M12 18h.01',
 back:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M6 18 18 6',
 cafe:'M3 9h14v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 10h2a2.5 2.5 0 0 1 0 5h-2M3 21h16M7 6Q5 4 7 2m4 4q-2-2 0-4',
 walk:'M3 5h18v14H3zM3 16l6-6 5 5 3-3 4 4M16 8h.1',
 camera:'M3 7h5l1.5-2.5h5L16 7h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z'
}
function icon(k){
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+lines[k]+'"/></svg>'
}
const brand=`<svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true">
<path d="M44 39a21.9 21.9 0 1 0-34-2M12 39c6-6 9-6 16-2 8 4 11 4 16 2M16 43c5-3 9-2 13 0s7 2 10 1M22 47q5-1 10 1"/>
<path d="M29 10C20 22 28 33 42 29 27 42 11 20 29 10Z" stroke-width=".75" fill="currentColor"/>
<path d="M37 12q0 6-5 6 5 0 5 6 0-6 5-6-5 0-5-6" fill="currentColor"/><circle cx="15" cy="26" r=".7" fill="currentColor"/></svg>`
const $=s=>document.querySelector(s)
const btn=(key,title,extra='')=>`<button id="${key}" title="${title}" aria-label="${title}" ${extra}>${icon(key)}</button>`
const dockTitles=['全城总览','艺术馆','滨河街','星月桥','云帆塔','望月亭','灯塔']
const panels={
 quay:[['cafe','进入咖啡馆'],['walk','河畔视角']],
 bridge:[['arch','桥下视角']],park:[['vista','山顶远眺']]
}

export function mount(nav,camera,actions){
 const hud=$('#hud')
 hud.innerHTML=`
  <div class="shade"></div>
  <button id="brand" aria-label="返回星澜城全景">${brand}<span>星澜城<small>LUNAVIA</small></span></button>
  <div class="tools glass">
    ${btn('labels','地标名称 · L','aria-pressed="true"')}
    ${btn('pause','暂停动态')}
    ${btn('camera','保存当前画面')}
    ${btn('clean','隐藏界面 · H')}
    ${btn('full','全屏 · F')}
  </div>
  <div id="pins"></div>
  <div class="rail">
    <button id="north" class="glass" title="朝北" aria-label="朝北">
      <svg viewBox="0 0 62 62"><circle cx="31" cy="31" r="26" fill="none" stroke="#e6cf9a" stroke-width="2" stroke-dasharray="1 5.8" opacity=".52"/>
      <text x="31" y="14" text-anchor="middle" font-size="10" font-weight="600" fill="#ffe6ac">N</text>
      <path d="M31 17 24 36 31 32 38 36Z" fill="#ffce79"/><path d="M24 36 31 32 38 36 31 50Z" fill="#dce5ed"/><path d="M31 17 31 50 38 36Z" fill="#8e714e" opacity=".37"/></svg>
    </button>
    <div class="glass">${btn('plus','放大')}${btn('minus','缩小')}<hr>${btn('home','回到全景')}</div>
  </div>
  <div id="actions"></div>
  <nav class="glass" aria-label="城市地标">${overview.map((k,i)=>`<button data-id="${k}">${icon(k)}<span>${dockTitles[i]}</span></button>`).join('')}</nav>
  <div id="scale"><span></span><i></i></div>
  ${btn('help','操作指南','class="glass"')}
 `
 const desk=document.createElement('dialog')
 document.body.append(desk)
 desk.innerHTML=`<div><h2>地图操作</h2>${btn('close','关闭')}</div>
 <dl><dt>旋转视角</dt><dd>拖动鼠标左键或单指滑动</dd>
 <dt>平移地图</dt><dd>拖动鼠标右键或双指平移</dd>
 <dt>缩放</dt><dd>滚动滚轮或双指捏合</dd>
 <dt>聚焦</dt><dd>双击地图，或点选地标</dd>
 <dt>自由漫游</dt><dd>按 G 进入，WASD 移动，拖动环视。手机用左下摇杆移动</dd>
 <dt>参观楼层</dt><dd>切换地点至住宅或云帆塔，沿楼梯步行，或按 E 选择电梯楼层</dd>
 <dt>还原全景</dt><dd>点击小屋图标或按 Home</dd>
 <dt>隐藏界面</dt><dd>按 H 键，按 Esc 恢复</dd></dl>`
 const restore=document.createElement('button')
 restore.className='glass';restore.id='restore';restore.innerHTML=icon('clean')
 restore.title='恢复界面'; restore.setAttribute('aria-label','恢复界面')
 document.body.append(restore)
 let clean=false,labels=true
 const pins=[]
 for(const k of overview.slice(1)){
   const p=document.createElement('button')
   p.className='pin';p.dataset.id=k
   p.innerHTML='<span>'+stationName(k)+'</span><i></i>'
   $('#pins').append(p)
   pins.push([k,p,new T.Vector3(...destinations[k][4])])
 }
 function focus(k){
   for(const b of document.querySelectorAll('nav button')){
     if(b.dataset.id===(parents[k]||k))b.setAttribute('aria-current','location')
     else b.removeAttribute('aria-current')
   }
   const a=parents[k]?[[parents[k],'返回'+stationName(parents[k])]]:panels[k]||[]
   $('#actions').innerHTML=a.map(([id,text])=>`<button class="glass" data-id="${id}">${icon(parents[k]?'back':id==='cafe'?'cafe':'walk')}${text}</button>`).join('')
 }
 focus('city')
 function clearUI(){
   clean=!clean
   document.body.classList.toggle('clean',clean)
 }
 function flipLabels(){
   labels=!labels
   $('#labels').setAttribute('aria-pressed',String(labels))
   $('#pins').hidden=!labels
 }
 restore.onclick=clearUI
 $('#clean').onclick=clearUI
 $('#labels').onclick=flipLabels
 $('#plus').onclick=()=>nav.zoom(.74)
 $('#minus').onclick=()=>nav.zoom(1.36)
 $('#north').onclick=()=>nav.north()
 $('#home').onclick=$('#brand').onclick=()=>nav.go('city')
 $('#help').onclick=()=>desk.showModal()
 $('#close').onclick=()=>desk.close()
 desk.onclick=e=>{
   const r=desk.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)desk.close()
 }
 function showPaused(paused){
   $('#pause').innerHTML=icon(paused?'play':'pause')
   $('#pause').setAttribute('aria-label',$('#pause').title=paused?'继续动态':'暂停动态')
 }
 showPaused(actions.paused)
 $('#pause').onclick=()=>showPaused(actions.toggle())
 $('#camera').onclick=actions.save
 $('#full').hidden=!document.fullscreenEnabled
 $('#full').onclick=async()=>{
   try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else await document.documentElement.requestFullscreen()
   }catch{clearUI()}
 }
 document.onfullscreenchange=()=>{
   $('#full').innerHTML=icon(document.fullscreenElement?'exit':'full')
   $('#full').setAttribute('aria-label',$('#full').title=document.fullscreenElement?'退出全屏':'全屏')
 }
 hud.addEventListener('click',e=>{
   const b=e.target.closest('[data-id]')
   if(b)nav.go(b.dataset.id)
 })
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey||desk.open)return
   const key=e.key.toLowerCase()
   if(key==='escape'){
     if(clean)clearUI()
     else nav.go(parents[nav.id]||'city')
   }else if(key==='home')nav.go('city')
   else if(key==='h')clearUI()
   else if(key==='l')flipLabels()
   else if(key==='f')$('#full').click()
   else if(key==='='||key==='+')nav.zoom(.86)
   else if(key==='-')nav.zoom(1.16)
   else if(key.startsWith('arrow')){
     e.preventDefault()
     nav.pan(key==='arrowleft'?46:key==='arrowright'?-46:0,key==='arrowup'?46:key==='arrowdown'?-46:0)
   }
 })
 const projected=new T.Vector3()
 function update(){
   const v=nav.state,w=innerWidth,h=innerHeight
   const pixels=h/(2*v.radius*Math.tan(v.fov*Math.PI/360))
   const meters=[1,2,5,10,20,50,100,200].filter(n=>n*pixels<=105).pop()||1
   $('#scale').hidden=!!parents[nav.id]
   $('#scale span').textContent=meters+' m'
   $('#scale i').style.width=meters*pixels+'px'
   $('#north svg').style.transform='rotate('+(v.az)+'rad)'
   $('#actions').classList.toggle('busy',nav.flying)
   const show=v.radius>154&&!parents[nav.id]&&!nav.flying
   const placed=[]
   for(const [k,p,point] of pins){
     if(!show){p.hidden=true;continue}
     projected.copy(point).project(camera)
     const x=(.5+.5*projected.x)*w,y=(.5-.5*projected.y)*h
     p.hidden=projected.z>1||x<55||x>w-59||y<85||y>h-107||
       (y<140&&(x<198||x>w-280))|| (x>w-110&&Math.abs(y-h*.5)<180) ||
       placed.some(([a,b])=>Math.abs(x-a)<111&&Math.abs(y-b)<74)
     if(!p.hidden){
       p.style.left=Math.round(x)+'px'
       p.style.top=Math.round(y)+'px'
       placed.push([x,y])
     }
   }
 }
 return {focus,update}
}
