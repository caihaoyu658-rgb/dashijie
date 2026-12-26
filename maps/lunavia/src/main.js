import {createTour} from './tour.js'
import * as T from 'three'
import {createWorld} from './world.js'
import {navigation} from './navigation.js'
import {mount} from './interface.js'
import './style.css'

const canvas=document.querySelector('#world')
const splash=document.querySelector('#loading')
function start(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  const software=info&&/SwiftShader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const camera=new T.PerspectiveCamera(39,innerWidth/innerHeight,.17,2400)
  const world=createWorld(renderer)
  const {scene,update,plots}=world
  let paused=software||matchMedia('(prefers-reduced-motion: reduce)').matches
  let elapsed=0,last=0,ready=false
  const nav=navigation(canvas,camera,plots,k=>ui.focus(k),software)
  const ui=mount(nav,camera,{
    paused,
    toggle(){return paused=!paused},
    save(){
      renderer.render(scene,camera)
      const link=document.createElement('a')
      link.download='星澜城-'+nav.id+'.png'
      const image=document.createElement('canvas')
      image.width=canvas.width
      image.height=canvas.height
      const ctx=image.getContext('2d')
      ctx.filter=getComputedStyle(canvas).filter
      ctx.drawImage(canvas,0,0)
      link.href=image.toDataURL()
      link.click()
    }
  })
  const tour=createTour(canvas,camera,world,nav)
  function resize(){
    camera.aspect=innerWidth/innerHeight
    renderer.setPixelRatio(Math.min(software?1:2.25,Math.max(1.25,devicePixelRatio),Math.sqrt(8300000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
    nav.resize();tour.resize()
  }
  resize()
  addEventListener('resize',resize)
  function frame(now){
    requestAnimationFrame(frame)
    if(document.hidden)return
    const changed=tour.active?tour.update(now):nav.update(now)
    if(!changed&&(paused||now-last<(software?280:1000/55)))return
    if(!paused)elapsed+=Math.min(software?.5:.2,(now-last)*.001)
    last=now
    update(camera,elapsed,changed)
    renderer.render(scene,camera)
    if(!tour.active)ui.update()
    if(!ready){
      ready=true
      splash.classList.add('ready')
      setTimeout(()=>splash.remove(),450)
    }
  }
  requestAnimationFrame(frame)
}
try{start()}catch(error){
  console.error(error)
  splash.innerHTML='星澜城<small>请开启浏览器硬件加速<br>并使用支持 WebGL 2 的浏览器</small>'
}
