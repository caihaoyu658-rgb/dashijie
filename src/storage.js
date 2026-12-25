import { catalog, projects } from './catalog.js'

const prefix='zhujing:v1:'
export const MAX_ITEMS=10000
export function decode(text) {
  const raw=JSON.parse(text)
  const valid=(n,min=-512,max=512)=>Number.isFinite(n)&&n>=min&&n<=max
  if(!raw||!Object.hasOwn(projects,raw.key)||typeof raw.key!=='string'||
     typeof raw.name!=='string'||!Array.isArray(raw.items)||raw.items.length>MAX_ITEMS||
     ![raw.w,raw.d].every(n=>Number.isInteger(n)&&valid(n,8,100)))throw Error('文件格式不正确')
  const items=raw.items.map(({id,x,y,z,ry=0,sx=1,sy=1,sz=1})=>{
    if(!catalog.has(id)||![x,y,z].every(n=>valid(n))||!valid(ry,-10000,10000)||
      ![sx,sy,sz].every(n=>valid(n,.0001,2000)))throw Error('构件数据不正确')
    return {id,x,y,z,ry,sx,sy,sz}
  })
  const {w,d,key}=raw
  return {name:raw.name.slice(0,24),w,d,key,items}
}
export function loadSlot(key='current'){
  try {return decode(localStorage.getItem(prefix+key))}catch{return null}
}
export function saveSlot(plot,key='current'){
  try{
    localStorage.setItem(prefix+key,JSON.stringify(plot))
    return true
  }catch{return false}
}
export function saved(){
  try{
    return Object.keys(localStorage)
      .filter(k=>k.startsWith(prefix)&&/^\d+$/.test(k.slice(prefix.length)))
      .sort().reverse().map(k=>{
        const stamp=k.slice(prefix.length)
        const plot=loadSlot(stamp)
        return plot&&{stamp,name:plot.name,count:plot.items.length}
      }).filter(Boolean)
  }catch{return []}
}
export function eraseSlot(key){localStorage.removeItem(prefix+key)}
export function download(name,url){
  const link=document.createElement('a')
  link.href=url
  link.download=name.replace(/[\\/:*?"<>|]/g,'-')
  document.body.append(link)
  link.click()
  link.remove()
}
