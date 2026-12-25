import {row} from './placement.js'
import { loadSlot, saveSlot, saved, eraseSlot, download, decode, MAX_ITEMS } from "./storage.js"
import './style.css'
import {catalog,fresh,thumbnail,dimensions} from './catalog.js'
import {World,preview} from './world.js'
import {mount,library,btn,icon,toast,$,modal,esc,updateView} from './interface.js'

mount()
const dialog=$('dialog')
const compact=()=>innerWidth<=760
const smallScreen=matchMedia('(max-width:760px), (orientation:portrait) and (max-width:1023px)')
let panel=!smallScreen.matches,cinema=false
let mode='build',brush={id:'grass'},selected=null,moving=null,snap=true,cat='全部'
let plot=loadSlot()||fresh('home')
const history=[],redo=[]
$('#world').addEventListener('webglcontextcreationerror',()=>{
  modal('无法启动三维画面','<p class="fine">请使用支持 WebGL 2 的新版 Chrome、Edge 或 Safari，开启浏览器图形加速后重新打开。如在文件预览中，请先下载 HTML 再用浏览器打开。</p>')
})
const world=new World($('#world'),$('#sky'),{
  tool:()=>({mode,brush,moving,snap,cinema}), click:onScene, view:updateView
})
function layout(){
  document.body.classList.toggle('open',panel)
  document.body.classList.toggle('immersive',cinema)
  const width=innerWidth,height=$('#stage').clientHeight
  const portrait=compact()&&height>540
  const x=portrait?6:panel&&!compact()&&!cinema?$('#library').getBoundingClientRect().right+20:20
  const y=cinema?24:compact()?74:height<530?12:28
  const right=portrait?6:cinema?20:compact()?36:76
  const bottom=cinema?24:portrait?165:height<540?65:compact()?100:height<750?117:135
  const w=Math.max(120,width-x-right),h=Math.max(100,height-y-bottom)
  $('#dock').style.left=(compact()?width/2:x+w/2)+'px'
  world.resize({x,y,w,h})
}
function current(){
  return mode==='build'||moving?brush:selected
}
const round=n=>Math.round(n*100)/100
function toolbar(){
  const item=current()
  let actions=''
  if(item){
    const p=catalog.get(item.id)
    actions=`<button class="active-part" data-act="edit" title="调整尺寸与角度">
      <img src="${thumbnail(p.id)}" alt=""><span><b>${p.name}</b><small>${dimensions(item).map(round).join(' × ')} m</small></span>
      ${icon('SlidersHorizontal',17)}</button>
      <i class="divider"></i>
      <button data-act="rotate" title="旋转 90° (R)">${icon('RotateCw')}<span>旋转</span><kbd>R</kbd></button>`
    if(selected&&!moving){
      actions+=`${btn('move','Move','移动','移动 (M)')}${btn('copy','Copy','复制','复制 (C)')}${btn('row','Grid2x2','','成排复制')}${btn('remove','Trash2','','拆除 (Delete)','danger')}`
    } else {
      actions+=`<i class="divider"></i>
        <button data-act="snap" title="切换网格吸附" aria-pressed="${snap}">${icon('Magnet')}<span>吸附</span><i class="switch ${snap?'on':''}"></i></button>`
      if(moving)actions+=btn('cancel','X','','取消移动')
    }
  } else {
    actions=mode==='delete'?
      `<span class="message danger">${icon('Eraser')}点击要拆除的构件</span>`:
      `<span class="message">${icon('MousePointer2')}点击构件进行编辑</span>`
    actions+='<i class="divider"></i>'+btn('build','Hammer','返回建造')
  }
  $('#toolbar').innerHTML=actions
  const verb=moving?'移动':{build:'放置',delete:'拆除',select:'选择'}[mode]
  $('#tips').innerHTML=compact()?
    '点按'+verb+'　·　单指旋转　·　双指缩放和平移':
    `<span>${icon('Mouse',15)}左键${verb}</span><span>${icon('Hand',15)}拖动旋转</span><span>${icon('Move',15)}右键平移</span><span>${icon('Mouse',15)}滚轮缩放</span>`
}
function refresh(){
  $('#project-name').textContent=plot.name
  for(const button of document.querySelectorAll('.tool'))button.classList.toggle('on',button.dataset.act===mode)
  for(const button of document.querySelectorAll('.tile'))button.classList.toggle('on',mode==='build'&&button.dataset.act==='part-'+brush.id)
  $('[data-act=undo]').disabled=!history.length
  $('[data-act=redo]').disabled=!redo.length
  $('[data-act=grid]').classList.toggle('on',world.gridOn)
  world.active(selected,moving)
  toolbar()
}
layout()
world.load(plot)
library(cat,brush.id)
refresh()
window.addEventListener('resize',()=>{layout();toolbar()})

function autoSave(){
  if(!saveSlot(plot)&&!$('#project-name').dataset.offline){
    $('#project-name').dataset.offline='true'
    toast('本机存储不可用，请通过工程菜单导出文件')
  }
}
function push(next,selection=null,reset=false){
  history.push({plot,reset})
  if(history.length>120)history.shift()
  redo.length=0
  apply(next,selection,reset)
}
function apply(next,selection,reset){
  moving=null
  selected=selection
  plot=next
  if(reset){
    mode='build'
    brush={id:'grass'}
    cat='全部'
    $('#query').value=''
    library(cat,brush.id)
    world.load(plot)
  }else world.sync(plot)
  autoSave()
  refresh()
}
function walk(from,to){
  if(!from.length)return
  const step=from.pop()
  to.push({plot,reset:step.reset})
  apply(step.plot,null,step.reset)
}
function openPlot(next){
  dialog.close()
  if(compact())panel=false
  layout()
  push(next,null,true)
  toast('已打开「'+next.name+'」')
}
function tool(next){
  selected=moving=null
  mode=next
  refresh()
}
function replace(before,after){
  push({...plot,items:plot.items.map(o=>o===before?after:o)},after)
}
function remove(item){
  if(item)push({...plot,items:plot.items.filter(o=>o!==item)})
}
function onScene(item){
  if(compact()&&panel){action('library');return}
  if(moving&&item){replace(moving,item);return}
  if(mode==='build'&&item){
    if(plot.items.length>=MAX_ITEMS){toast('当前场地已达到构件上限');return}
    push({...plot,items:[...plot.items,item]})
  }
  if(mode==='select'&&!moving){
    selected=item||null
    refresh()
  }
  if(mode==='delete')remove(item)
}
function modify(item){
  if(selected&&!moving)replace(selected,item)
  else {brush=item;refresh()}
}
function form(title,fields,submit,confirm='完成'){
  modal(title,`<form>${fields}<div class="form-actions">
    ${btn('close','','取消','','outline')}<button class="primary" type="submit">${confirm}</button>
  </div></form>`)
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const data=Object.fromEntries(new FormData(e.currentTarget))
    if(data.name!==undefined&&!data.name.trim())return
    dialog.close()
    submit(data)
  }
}
const nameField=name=>`<label>工程名称<input name="name" value="${esc(name)}" maxlength="24" required pattern=".*[^ ].*"></label>`
function edit(item){
  if(!item)return
  const part=catalog.get(item.id)
  const dims=dimensions(item)
  const deg=a=>((a*180/Math.PI)%360+360)%360
  const precise=a=>Math.round(a*10000)/10000
  const field=(label,name,val,min,max)=>`<label>${label}<input type="number" name="${name}" value="${precise(val)}" min="${min}" max="${max}" step="any" required></label>`
  const dimNames=['宽度','高度','深度'],axes=['x','y','z']
  const positioned=selected&&!moving
  form('调整'+part.name,`<h3>尺寸（米）</h3><div class="fields">
    ${dims.map((v,i)=>field(dimNames[i],i,v,.01,100)).join('')}</div>
    ${positioned?`<h3>位置（米）</h3><div class="fields">${axes.map((n,i)=>field(['X 左右','Y 高度','Z 前后'][i],n,item[n],i===1?0:-256,256)).join('')}</div>`:''}
    ${field('旋转角度（°）','angle',deg(item.ry||0),-360,360)}
    <p class="fine">${positioned?'调整已选中的构件':'仅应用于接下来放置的构件'}</p>`,data=>{
      const next={...item,ry:+data.angle*Math.PI/180}
      axes.forEach((axis,i)=>{
        if(+data[i]!==precise(dims[i]))next['s'+axis]=+data[i]/part.size[i]
        if(positioned)next[axis]=+data[axis]
      })
      modify(next)
    },'应用')
}
function repeatPart(part){
  form('成排复制',`<label>方向<select name="axis">
    <option value="x">沿 X 轴向右</option>
    <option value="y">沿 Y 轴向上</option>
    <option value="z">沿 Z 轴向前</option>
    </select></label><div class="fields twin">
    <label>新增数量<input type="number" min="1" max="100" required name="count" value="4"></label>
    <label>间距（米）<input type="number" min="0" max="100" step="any" required name="gap" value="0"></label>
    </div><p class="fine">间距为 0 时边缘相接，可用于连续铺地、砌墙或叠高。一次撤销可移除整排副本。</p>`,data=>{
      const copies=row(part,data.axis,+data.count,+data.gap)
      if(copies.length!==+data.count){toast('超出可建造范围，请减少数量或间距');return}
      if(plot.items.length+copies.length>MAX_ITEMS){toast('当前场地已达到构件上限');return}
      push({...plot,items:plot.items.concat(copies)},selected)
      toast('已复制 '+copies.length+' 件')
    },'复制')
}
function examples(){
  const desc={home:'蓝瓦双层住宅',tower:'双曲面观光塔',villa:'现代泳池宅邸'}
  const demos=Object.keys(desc).map(fresh)
  modal('蓝图库',`<div class="blueprints">${demos.map(p=>`
    <button data-act="load-${p.key}">
      <span class="blueprint-img"><img id="sample-${p.key}" alt=""></span>
      <span class="details"><b>${p.name}</b><small>${desc[p.key]} · ${p.items.length} 件</small></span>
    </button>`).join('')}</div>
    <div class="new-row">${btn('new','Plus','新建空白场地','','outline')}${btn('files','FolderOpen','我的存档','','outline')}</div>
    <p class="fine">蓝图中的每个构件均可独立编辑。切换后，可用撤销返回上一个场景。</p>`,'wide')
  function renderSample(){
    if(!demos.length||!dialog.open)return
    const p=demos.shift(),img=$('#sample-'+p.key)
    if(!img)return
    img.src=preview(p)
    requestAnimationFrame(renderSample)
  }
  requestAnimationFrame(renderSample)
}
function files(){
  const slots=saved()
  modal('我的存档',`
    <div class="saves">${slots.map(s=>`<div class="save-row">
      <button data-act="read-${s.stamp}">
      ${icon('Box',24)}<span><b>${esc(s.name)}</b><small>${s.count} 件 · ${new Date(+s.stamp).toLocaleString('zh-CN',{hour12:false})}</small></span></button>
      ${btn('erase-'+s.stamp,'Trash2','','删除存档','icon danger')}
    </div>`).join('')||'<p class="fine">点击「保存」即可在本机创建存档。</p>'}</div>
    <div class="new-row">${btn('import','Upload','导入工程','导入 JSON 文件','outline')}${btn('export','Download','导出当前工程','保存到文件','primary')}</div>`)
}
function help(){
  const tips=[
    ['放置构件','选择构件后，点按地面或已有构件的表面。按 R 转动构件，按住 Alt 临时关闭吸附。'],
    ['搭建塔楼','在「更多」中选「塔楼」，开启吸附，依次放置环形展馆、塔基和各段塔身。点上一段的任意位置即可居中叠加，再放观景台与天线。'],
    ['移动与复制','切换到「选择」后点按构件，再点「移动」或「复制」，最后点按新位置。Esc 可以取消。'],
    ['成排复制','选中一个构件，点底部四格按钮，设定方向、数量和间距，可一次铺出一排地砖或叠出一列砖块。'],
    ['精确搭建','点下方构件的名称可输入宽、高、深和旋转角度。选中已有构件还能输入 X、Y、Z 坐标。'],
    ['调整视角','拖动旋转，右键拖动平移，滚轮缩放。触屏可用双指平移或缩放。点右上角方块切换视角，按 H 回到全景。'],
    ['工程与蓝图','点工程名可新建、导入和导出。当前进度自动保存在本机，「保存」会另存一个快照。清理浏览器数据前请导出工程。']
  ]
  modal('操作指南',tips.map(([title,t])=>'<h3>'+title+'</h3><p class="fine">'+t+'</p>').join('')+
    '<div class="keys">'+[['B','建造'],['V','选择'],['E','拆除'],['G','网格'],['F','沉浸'],['Ctrl Z','撤销']].map(([k,t])=>'<span><kbd>'+k+'</kbd> '+t+'</span>').join('')+'</div>')
}
function closeMenus(except){
  document.querySelectorAll('.popover').forEach(el=>{if(el!==except)el.hidden=true})
}
function category(c){
  cat=c
  $('#query').value=''
  library(cat,mode==='build'?brush.id:null)
}
function save(){
  const stamp=String(Date.now())
  if(saveSlot(plot,stamp))toast('已保存到「我的存档」')
  else {
    action('export')
    toast('本机存储空间不足，已改为导出工程')
  }
}
function action(id){
  if(!id||cinema&&!['expand','fit','zoom','in','out','cancel'].includes(id))return
  if(id==='more'||id==='project'){
    const menu=$(id==='more'?'#extra-cats':'#project-menu')
    closeMenus(menu)
    menu.hidden=!menu.hidden
    return
  }
  closeMenus()
  if(id.startsWith('cat-'))return category(id.slice(4))
  if(id.startsWith('part-')){
    brush={id:id.slice(5)}
    tool('build')
    if(smallScreen.matches&&panel)action('library')
    return
  }
  if(id.startsWith('face-')){
    const i=+id.slice(-1)
    world.yaw=i<4?i*Math.PI/2:0
    world.pitch=i<4?0:Math.PI/2-.0001
    world.updateCamera()
    return
  }
  if(id.startsWith('load-'))return openPlot(fresh(id.slice(5)))
  if(id.startsWith('read-')){
    const next=loadSlot(id.slice(5))
    if(next)openPlot(next)
    return
  }
  if(id.startsWith('erase-')){
    form('删除这份存档？','<p class="fine">删除后无法恢复，当前场景会保留。</p>',()=>{
      eraseSlot(id.slice(6))
      files()
    },'删除存档')
    return
  }
  const item=current()
  switch(id){
    case 'clear': category('全部');break
    case 'close': dialog.close();break
    case 'cancel': if(cinema)action('expand');else if(moving){moving=null;refresh()}else if(selected)tool(mode);else tool('build');break
    case 'library': panel=!panel;layout();break
    case 'select':
    case 'delete':
    case 'build': tool(id);break
    case 'undo': walk(history,redo);break
    case 'redo': walk(redo,history);break
    case 'rotate':
      if(item){
        const ry=((item.ry||0)+Math.PI/2)%(Math.PI*2)
        modify({...item,ry})
        toast('已旋转至 '+Math.round(((ry*180/Math.PI)%360+360)%360)+'°')
      }
      break
    case 'move':
      if(selected){moving=selected;brush={...selected};refresh();toast('点按新位置，按 Esc 取消')}
      break
    case 'copy':
      if(selected){brush={...selected};tool('build');toast('点按场景放置副本')}
      break
    case 'row': if(selected)repeatPart(selected);break
    case 'remove': remove(selected);break
    case 'edit': edit(item);break
    case 'snap': snap=!snap;world.hideHover();toolbar();toast(snap?'网格吸附已开启':'自由放置');break
    case 'grid':
      world.grid.visible=world.gridOn=!world.gridOn
      $('[data-act=grid]').classList.toggle('on',world.gridOn)
      world.draw()
      break
    case 'in': world.scale(1.2);break
    case 'out': world.scale(1/1.2);break
    case 'zoom': world.scale(1/world.zoom);break
    case 'fit': world.hideHover();world.fit();break
    case 'expand':
      if(moving){toast('请先放好正在移动的构件');break}
      cinema=!cinema
      world.hideHover()
      world.selected.visible=!!selected&&!cinema
      $('[data-act=expand]').innerHTML=icon(cinema?'Minimize':'Maximize')
      $('[data-act=expand]').title=cinema?'退出沉浸视图 (F)':'沉浸视图 (F)'
      layout()
      break
    case 'day': {
      world.setNight(!world.night)
      const day=$('[data-act=day]')
      day.innerHTML=icon(world.night?'Moon':'Sun',21)
      day.title=world.night?'切换至白天':'切换至夜晚'
      day.setAttribute('aria-label',day.title)
      document.body.classList.toggle('night',world.night)
      break
    }
    case 'help':help();break
    case 'examples':examples();break
    case 'rename':form('重命名工程',nameField(plot.name),data=>push({...plot,name:data.name.trim()},selected));break
    case 'new':form('新建空白场地',nameField('我的世界')+`
      <div class="fields twin">
      <label>宽度（米）<input name="w" type="number" min="8" max="100" step="2" required value="32"></label>
      <label>深度（米）<input name="d" type="number" min="8" max="100" step="2" required value="32"></label>
      </div><p class="fine">每边可设置为 8 到 100 米之间的偶数。</p>`,data=>{
        openPlot({...fresh('blank'),name:data.name.trim(),w:+data.w,d:+data.d})
      },'开始建造')
      break
    case 'reset': {
      const next=fresh(plot.key)
      if(plot.key==='blank')Object.assign(next,{name:plot.name,w:plot.w,d:plot.d})
      form('重置当前场景？','<p class="fine">场景会恢复到初始布局。重置后可撤销。</p>',()=>openPlot(next),'重置')
      break
    }
    case 'save':save();break
    case 'files':files();break
    case 'export':{
      const url=URL.createObjectURL(new Blob([JSON.stringify(plot)],{type:'application/json'}))
      download(plot.name+'.json',url)
      setTimeout(()=>URL.revokeObjectURL(url),5000)
      break
    }
    case 'import':dialog.close();$('#importFile').click();break
    case 'photo':{
      if(moving){toast('请先放好正在移动的构件');break}
      const url=world.photo()
      modal('作品照片',`<img class="photo" src="${url}" alt="作品照片"><div class="form-actions">${btn('close','','返回编辑','','outline')}${btn('download','ImageDown','下载图片','下载 PNG 图片','primary')}</div>`,'wide')
      break
    }
    case 'download':download(plot.name+'.png',$('.photo').src);break
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]')
  if(button)action(button.dataset.act)
  else closeMenus()
  if(e.target===dialog)dialog.close()
})
$('#query').addEventListener('input',()=>{
  cat='全部'
  library(cat,mode==='build'?brush.id:null)
})
$('#importFile').addEventListener('change',async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
    if(file.size>6*1024*1024)throw Error('文件过大')
    openPlot(decode(await file.text()))
  }catch{toast('导入失败，请选择筑境导出的 JSON 工程文件')}
})
document.addEventListener('keydown',e=>{
  if(dialog.open)return
  if(e.target.matches('input')){
    if(e.key==='Escape'){e.target.blur();category('全部')}
    return
  }
  const k=e.key.toLowerCase()
  if(k==='escape'){
    if($('.popover:not([hidden])'))closeMenus()
    else if(compact()&&panel)action('library')
    else action('cancel')
    return
  }
  if(k==='/'&&!cinema){
    e.preventDefault()
    if(!panel)action('library')
    $('#query').focus()
    return
  }
  const shortcuts={b:'build',v:'select',e:'delete',r:'rotate',g:'grid',f:'expand',h:'fit',m:'move',c:'copy',delete:'remove',backspace:'remove','?':'help','+':'in','=':'in','-':'out'}
  const id=e.ctrlKey||e.metaKey?({z:e.shiftKey?'redo':'undo',s:'save',y:'redo'})[k]:shortcuts[k]
  if(id){e.preventDefault();action(id)}
})
smallScreen.addEventListener('change',()=>{panel=!smallScreen.matches;layout();toolbar()})
