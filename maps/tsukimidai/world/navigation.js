import {chart} from './chart.js'
// Name, destination x/z, heading, map label x/z, camera pitch
export const points=[
  ['大雄家',-14.61,37.25,.323,-8,23,.127],
  ['空地',19.96,5.57,0,20,0,.162],
  ['小学',-22.85,-11.62,-.258,-27,-29,.034],
  ['胖虎家',-4.47,-10.6,-.093,-4,-23,.083],
  ['静香家',-32,36.35,-.32,-36,23,.13],
  ['小夫家',25.5,-13.39,.12,27,-28,.081],
  ['池塘公园',14.45,30,Math.PI/2,30,31,.155],
  ['后山',-35,-51.3,2.45,-43,-56,.24],
  ['神成家',42.05,11.8,0,42,.3,.13],
  ['山间神社',-24.4,-48.5,0,-24,-52,.005],
  ['月见台站',5.6,-38.85,.03,6,-56,.029],
  ['商店街',36,-42.2,-.73,35,-49,.075],
  ['公共澡堂',-41,10.83,-.32,-44,0,.113],
  ['棒球场',57.9,-18.9,1.11,61,-25,.19],
  ['露天泳池',-41,-19,-1.28,-46,-19,.19],
  ['田奈川',-14,48.36,Math.PI,-9,57,.19]
]
const $=id=>document.getElementById(id)
const travel=$('travel'),manual=$('manual')
export function nav(moveTo){
  const map=chart(),ctx=$('radar').getContext('2d')
  $('atlas').getContext('2d').drawImage(map,0,0,1400,1400)
  let previous=-1,active=0
  const mapButtons=[],listButtons=[]
  points.forEach(([name,x,z,a,cx,cz],i)=>{
    for(const [target,buttons] of [['labels',mapButtons],['places',listButtons]]){
      const b=document.createElement('button')
      b.textContent=name
      if(target==='labels'){b.style.left=(cx+70)/1.4+'%';b.style.top=(cz+70)/1.4+'%'}
      b.onclick=()=>{travel.close();moveTo(i)}
      $(target).append(b)
      buttons.push(b)
    }
  })
  function update(pos,yaw,inside=false){
    const x=inside?-10.45:pos.x,z=inside?22.46:pos.z
    let best=Infinity
    points.forEach((p,i)=>{
      const dist=(p[4]-x)**2+(p[5]-z)**2
      if(dist<best){best=dist;active=i}
    })
    if(x>10&&x<49&&z>15&&z<45)active=6
    if(z>46)active=15
    if(z< -40&&x< -14&&x> -64&&active!==9)active=7
    if(x> -11&&x<19&&z< -38)active=10
    if(x< -13&&x> -40&&z< -10.5&&z> -39)active=2
    if(x> -11&&x<2&&z> -34&&z< -9.5)active=3
    if(x>13&&x<40&&z< -10&&z> -39)active=5
    points.forEach((p,i)=>{
      if((p[1]-x)**2+(p[2]-z)**2<12.25)active=i
    })
    const title=inside?'大雄的房间':points[active][0]
    if($('areaName').textContent!==title)$('areaName').textContent=title
    if(active!==previous){
      if(previous>=0)for(const list of [mapButtons,listButtons])list[previous].classList.remove('active')
      for(const list of [mapButtons,listButtons])list[active].classList.add('active')
      previous=active
    }
    $('you').style.left=(x+70)/1.4+'%'
    $('you').style.top=(z+70)/1.4+'%'
    ctx.fillStyle='#add989';ctx.fillRect(0,0,340,340)
    ctx.drawImage(map,170-(x+70)*5.1,170-(z+70)*5.1,714,714)
    ctx.save()
    ctx.translate(170,170);ctx.rotate(yaw)
    const light=ctx.createRadialGradient(0,0,20,0,0,140)
    light.addColorStop(0,'#006fcc88');light.addColorStop(1,'#53a6f21c')
    ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,140,-2.25,-.89);ctx.fill()
    ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.lineJoin='round';ctx.fillStyle='#047cf4'
    ctx.shadowBlur=11;ctx.shadowColor='#1e42888a'
    ctx.beginPath();ctx.moveTo(0,-31);ctx.lineTo(22,24);ctx.lineTo(0,14);ctx.lineTo(-22,24);ctx.closePath();ctx.fill();ctx.stroke()
    ctx.restore()
  }
  const open=()=>travel.showModal()
  $('compass').onclick=open
  $('help').onclick=()=>manual.showModal()
  $('reset').onclick=()=>{manual.close();moveTo(0)}
  for(const d of [travel,manual]){
    d.querySelector('.close').onclick=()=>d.close()
    d.addEventListener('click',e=>{
      if(e.target!==d)return
      const r=d.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
    })
  }
  return {update,open,blocked:()=>manual.open||travel.open}
}
