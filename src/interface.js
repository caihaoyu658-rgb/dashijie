import {
  createElement, Box, Boxes, RotateCw, Redo2, Undo2, MousePointer2, Eraser, Hammer,
  Scan, Hand, Mouse, Move, Minus, Plus, Camera, Copy, Check, X, ChevronDown,
    Search, Save, Grid2x2, Sun, Moon, PanelLeftClose,
  Pencil, FolderOpen, Download, Upload, SlidersHorizontal, BookOpen, Trash2, FilePlus2,
  CircleHelp, RotateCcw,  Maximize, Minimize,
   House,   Magnet, Landmark, Shrub, Lightbulb, ImageDown,
} from 'lucide'
import {catalog,thumbnail} from './catalog.js'

const symbols={Box,Boxes,RotateCw,Redo2,Undo2,MousePointer2,Eraser,Hammer,Scan,
  Hand,Mouse,Move,Minus,Plus,Camera,Copy,Check,X,ChevronDown,
  Search,Save,Grid2x2,Sun,Moon,PanelLeftClose,Pencil,FolderOpen,Download,
  Upload,SlidersHorizontal,BookOpen,Trash2,FilePlus2,CircleHelp,RotateCcw,
  Maximize,Minimize,House,Magnet,
  Landmark,Shrub,Lightbulb,ImageDown}
export const icon=(name,size=19,stroke=2)=>createElement(symbols[name],{width:size,height:size,'stroke-width':stroke,'aria-hidden':'true'}).outerHTML
export const $=s=>document.querySelector(s)
export function btn(id,symbol,text='',hint=text,cls='',size=19) {
  hint=hint||text
  return '<button type="button" class="'+cls+'" data-act="'+id+'" title="'+hint+'" aria-label="'+hint+'">'+
    (symbol?icon(symbol,size):'')+(text?'<span>'+text+'</span>':'')+'</button>'
}
const logo=`<svg width="36" height="38" viewBox="0 0 36 38" fill="none" aria-hidden="true">
<path d="M2.5 9.4 16.1 1.6Q18 .45 19.9 1.6L33.5 9.4 18 18.2Z" fill="#33CFB6"/>
<path d="M1.25 11.6 16.7 20.45V37L3.25 29.3Q1.25 28.15 1.25 25.85Z" fill="#089A90"/>
<path d="M34.75 11.6V25.85Q34.75 28.15 32.75 29.3L19.3 37V20.45Z" fill="#0EBBAB"/>
<path d="m8.1 15.45 3.5 2.02v6.36l-3.5-2.02z" fill="white"/>
<path d="m26 16.6 3.5-2-6.7-3.88-3.5 2Z" fill="white" transform="translate(-4 -4.5)"/>
</svg>`
const modes=[['build','Hammer','建造','建造 (B)'],['select','MousePointer2','选择','选择 (V)'],['delete','Eraser','拆除','拆除 (E)']]
export function mount(){
  $('#app').innerHTML=`
    <header>
      <div class="brand">${logo}<strong>筑境</strong></div>
      <i class="divider"></i>
      <div class="project-ctrl">
        <button data-act="project" title="工程菜单"><span id="project-name"></span>${icon('ChevronDown',16)}</button>
        <div id="project-menu" class="menu popover" hidden>
          ${btn('new','FilePlus2','新建场地')}${btn('rename','Pencil','重命名')}
          ${btn('examples','BookOpen','打开蓝图库')}${btn('files','FolderOpen','我的存档')}
          <hr>${btn('export','Download','导出工程')}${btn('import','Upload','导入工程')}
          ${btn('reset','RotateCcw','重置当前场景')}
        </div>
      </div>
      <nav id="modes">
        ${modes.map(args=>btn(...args,'tool')).join('')}
        <i class="divider"></i>
        ${btn('undo','Undo2','','撤销 (Ctrl+Z)','icon')}
        ${btn('redo','Redo2','','重做 (Ctrl+Shift+Z)','icon')}
      </nav>
      <div class="header-actions">
        ${btn('photo','Camera','','拍摄作品','icon',21)}
        ${btn('examples','BookOpen','蓝图库','蓝图库','outline')}
        ${btn('save','Save','保存','保存工程 (Ctrl+S)','primary')}
      </div>
    </header>
    <section id="stage" aria-label="三维建造区">
      <canvas id="sky"></canvas>
      <canvas id="world" aria-label="3D 场景，拖动旋转视角，滚轮缩放"></canvas>
      <aside id="library" class="panel">
        <div class="panel-heading">
          ${icon('Boxes',22)}
          <h2>构件库</h2><span class="badge" id="count">${catalog.size}</span>
          ${btn('library','PanelLeftClose','','收起构件库','icon',18)}
        </div>
        <div class="search">
          ${icon('Search',17)}
          <input type="search" id="query" placeholder="搜索构件" autocomplete="off" aria-label="搜索构件">
          <kbd>/</kbd>
        </div>
        <div class="categories">
          ${['全部','方块','结构','门窗'].map(label=>btn('cat-'+label,'',label)).join('')}
          <button data-act="more"><span>更多</span>${icon('ChevronDown',14)}</button>
          <div id="extra-cats" class="menu popover" hidden>
            ${[['屋顶','House'],['园艺','Shrub'],['装饰','Lightbulb'],['塔楼','Landmark']].map(([name,s])=>btn('cat-'+name,s,name)).join('')}
          </div>
        </div>
        <div id="tiles"></div>
      </aside>
      ${btn('library','Boxes','构件库','展开构件库','panel opener',22)}
      <div id="compass" title="点击切换视角">
        <div id="cube">
          ${['前','右','后','左','顶'].map((face,i)=>'<button data-act="face-'+i+'" aria-label="'+face+'视图" class="face f'+i+'">'+face+'</button>').join('')}
        </div>
        <div class="north"><span>北</span></div>
      </div>
      <div id="camera-tools">
        <div class="panel rail">
          ${btn('day','Sun','','切换至夜晚','icon',21)}
          ${btn('grid','Grid2x2','','显示或隐藏网格 (G)','icon',20)}
          ${btn('expand','Maximize','','沉浸视图 (F)','icon',19)}
        </div>
        <div class="panel rail">
          ${btn('in','Plus','','放大 (+)','icon',21)}
          <button id="zoom" data-act="zoom" title="恢复 100% 缩放">100%</button>
          ${btn('out','Minus','','缩小 (-)','icon',21)}
          <hr>
          ${btn('fit','Scan','','重置视角 (H)','icon',21)}
        </div>
      </div>
      <div id="dock">
        <div class="panel toolbar" id="toolbar"></div>
        <div id="tips"></div>
      </div>
      ${btn('help','CircleHelp','','操作指南 (?)','panel icon help',21)}
      <div id="toast" role="status"></div>
    </section>
    <input type="file" accept=".json,application/json" id="importFile" hidden>
    <dialog><div class="dialog-content"></div></dialog>
  `
}
const featured=['grass','oak','red','white','stone','glass','h-roof','h-sash','h-entry','log','wall','step','g-tree','g-hedge','g-bloom','g-wall','g-lamp','g-sakura','g-bike','l-pool','l-coupe','l-podium']
const labels={'h-roof':'蓝瓦屋顶','h-entry':'格栅木门','h-sash':'木框窗','wall':'白墙板'}
const sorted=[...new Set([...featured,...catalog.keys()])].map(id=>catalog.get(id)).filter(Boolean)
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
    target.src=thumbnail(target.dataset.id)
    observer.unobserve(target)
  }
},{rootMargin:'170px'})
export function library(cat,chosen){
  const query=$('#query').value.trim().toLowerCase()
  const list=sorted.filter(p=>(cat==='全部'||p.cat===cat)&&
    (p.name+p.cat+p.id+(labels[p.id]||'')).toLowerCase().includes(query))
  const primary=['全部','方块','结构','门窗'].includes(cat)
  document.querySelectorAll('.categories button').forEach(b=>{
    b.classList.toggle('on',b.dataset.act==='cat-'+cat||(!primary&&b.dataset.act==='more'))
  })
  $('[data-act="more"] span').textContent=primary?'更多':cat
  $('#count').textContent=list.length
  observer.disconnect()
  const el=$('#tiles')
  el.scrollTop=0
  el.innerHTML=list.map(({id,name})=>`
    <button class="tile${chosen===id?' on':''}" data-act="part-${id}" title="${name}" aria-label="${name}">
      <img data-id="${id}" alt=""><span>${labels[id]||name}</span>
      <b>${icon('Check',11,3)}</b>
    </button>`).join('')||`<div class="empty">${icon('Search',28)}<p>没有找到构件</p>${btn('clear','','查看全部构件')}</div>`
  el.querySelectorAll('img').forEach(img=>observer.observe(img))
}
export function updateView(yaw,pitch,zoom){
  $('#cube').style.transform='rotateX('+(-pitch)+'rad) rotateY('+(-yaw)+'rad)'
  $('.north').style.transform='rotate('+(-yaw)+'rad)'
  $('.north span').style.transform='translateX(-50%) rotate('+yaw+'rad)'
  $('#zoom').textContent=Math.round(zoom*100)+'%'
}
let timer
export function toast(text) {
  const el=$('#toast')
  el.textContent=text
  el.classList.add('show')
  clearTimeout(timer)
  timer=setTimeout(()=>el.classList.remove('show'),2100)
}
export const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
export function modal(title,body,cls=''){
  const d=$('dialog')
  d.className=cls
  $('.dialog-content').innerHTML=`<div class="modal-head"><h2>${title}</h2>${btn('close','X','','关闭','icon')}</div>`+body
  if(!d.open)d.showModal()
  d.scrollTop=0
}
