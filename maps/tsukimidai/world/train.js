import * as THREE from 'three'
import { kit } from './kit.js'

const steel=0x647684, silver=0xc6d0d2, cream=0xfff9e6, sky=0x7ebbd9
const teal=0x226b77, navy=0x21425c, glass=0x345974, amber=0xffbd36
const tau=2*Math.PI

function railway(k) {
  const {box,block,beam,cyl,puff}=k
  // A pair of continuous girders and a bed of ballast on concrete piers.
  box(58.5,6.43,-58,143,.72,5.5,0xb0bcc5)
  box(58.5,6.79,-58,143,.08,3.14,0x6c7278)
  for (const s of [-1,1]) {
    box(58.5,5.92,-58+1.94*s,143,.55,.55,steel)
    box(58.5,6.79,-58+2.69*s,143,.41,.19,0xe2e6df)
    box(58.5,6.90,-58+.69*s,143,.15,.115,0x384753)
    box(58.5,7.6,-58+2.69*s,143,.065,.05,steel)
    for (let x=-13;x<=130;x+=2.75) box(x,7.26,-58+2.69*s,.065,.73,.07,steel)
  }
  for (let x=-11;x<130;x+=10) {
    if (x>=-8 && x<20) continue
    box(x,2.8,-58,1.32,5.6,1.98,0xbcc2c3)
    box(x,5.35,-58,1.55,.64,4.88,0xd9dad2)
    box(x,.37,-58,1.78,.74,2.44,0x9caaba)
    block(x,-58,1.78,2.44,6)
  }
  for(let x=-11;x<=130;x+=20) {
    if(x===9) continue
    cyl(x,9.21,-60.35,.09,.13,5,steel,8)
    box(x,11.56,-58.85,.1,.14,3.1,steel)
    beam([x,10.58,-60.35],[x,11.55,-58.33],.048,steel,5)
    box(x,11.44,-58,.15,.19,.15,0x433f42)
  }
  box(58.5,11.34,-58,143,.035,.033,0x45515a)
  // Dense, low-poly tree crowns conceal the end of the tracks.
  for (const x of [-12.5,129]) for(const [dx,z,h] of [[-.5,-54,12],[1,-62,14],[.9,-51,9.6]]) {
    cyl(x+dx,h*.29,z,.19,.52,h*.58,0x81553a,8)
    block(x+dx,z,1.01,1.01,h*.58)
    puff(x+dx,h*.65,z,3.88,h*.32,3.33,0x317957)
    for(let i=0;i<7;i++) {
      const a=i*2.4
      puff(x+dx+2.4*Math.cos(a),h*(.54+.065*i),z+1.85*Math.sin(a),2.28,2.12,2.44,
        i<2?0x418845:i<5?0x65a840:0x87bf48)
    }
  }
}

function station(k) {
  const {box,block,cyl,beam,sign,tri,floor}=k
  box(6,3.24,-57.72,27.6,6.48,10.42,0xf1f0df)
  block(6,-57.72,27.6,10.42,6.54)
  box(6,.36,-57.72,27.72,.72,10.52,0xb6c3c3)
  box(6,6.19,-57.72,28,.47,10.65,steel)
  box(6,6.54,-57.72,27.97,.47,10.61,cream)
  // Roof above the stopping track, with an open face to frame the train.
  for(const s of [-1,1]){
    box(6,12.13,-58+s*2.43,27.94,.16,5.03,0x577696,s*.211)
    box(6,11.57,-58+s*4.88,27.98,.31,.19,navy)
    for(let i=0;i<18;i++)box(-7.6+i*1.6,12.24,-58+s*2.43,.079,.075,5.03,0x829fbb,s*.211)
    const x=6+13.9*s
    tri([x,11.56,-62.84],[x,12.68,-58],[x,11.56,-53.16],cream)
  }
  box(6,12.75,-58,28,.2,.22,navy)
  box(6,7.14,-54.43,27.88,.73,2.6,0xd9d9c8)
  box(6,7.52,-55.4,27.88,.04,.3,amber)
  for(let x=-7.4;x<20;x+=5.35) {
    box(x,9.56,-53.88,.17,4.2,.17,teal)
    box(x,9.1,-62,.17,4.96,.17,steel)
    for(const s of [-1,1])beam([x,10.61,-53.88],[x+s*.85,11.55,-53.88],.069,teal,5)
  }
  // Street-level hall and the canopy over the entrance.
  for(let i=0;i<14;i++) {
    const x=6+(i-6.5)*1.91
    box(x,4.95,-52.45,1.89,1.52,.19,steel)
    box(x,4.95,-52.34,1.74,1.36,.07,sky)
    box(x,5.42,-52.29,1.74,.32,.042,0xa8d8e7)
    if (i>=5&&i<=8)continue
    box(x,2.03,-52.42,1.86,2.47,.2,teal)
    box(x,2.03,-52.3,1.66,2.29,.065,glass)
    box(x,2.67,-52.26,1.66,.97,.04,0x6298b0)
    box(x,1.94,-52.23,1.76,.07,.05,silver)
  }
  for (let i=0;i<=5;i++) {
    const x=6+(i-2.5)*1.26
    box(x,1.99,-52.4,1.25,2.99,.3,steel)
    box(x,1.99,-52.23,1.13,2.78,.04,0x254359)
    box(x,2.49,-52.18,1.13,1.64,.035,0x48788e)
    box(x,1.61,-52.15,1.22,.09,.06,amber)
    if(i===2||i===3)box(6+(i-2.5)*.57,1.64,-52.09,.06,.72,.09,silver)
  }
  box(6,3.53,-51.28,10.47,.34,2.71,teal)
  box(6,3.72,-51.28,10.61,.12,2.78,0x76bdb5)
  box(6,4.22,-50.32,5.49,1.34,.23,navy)
  sign(6,4.23,-50.191,5.28,1.16,'月 見 台 駅','#fffbee','#20415b')
  box(6,3.82,-50.16,5.26,.073,.06,0x338b87)
  for (let i=0;i<4;i++) {
    const z=-50.05-i*.53
    box(6,.071*(i+1),z-.267,7.92,.142*(i+1),.535,0xd2d7d1)
    box(6,.142*(i+1),z-.04,7.92,.013,.079,0x889ca7)
    floor(2.04,9.96,z-.535,z,.142*(i+1))
  }
  block(6,-52.36,27.6,.47,6.42)
  for(const s of [-1,1]) {
    box(6+s*4.25,1.71,-50.38,.38,3.42,.38,cream)
    block(6+s*4.25,-50.38,.4,.4,3.42)
    box(6+s*4.25,.54,-50.38,.45,1.08,.45,teal)
    const x=6+s*3.82
    for(let i=0;i<3;i++)cyl(x,.62+i*.19,-50.18-i*.86,.045,.045,1,steel,8)
    beam([x,1.1,-50.09],[x,1.51,-52.04],.055,steel)
  }
  // Wall clock and the timetable kiosk.
  const cx=-1.25
  cyl(cx,4.9,-52.05,.839,.839,.24,navy,24,Math.PI/2)
  cyl(cx,4.9,-51.91,.744,.744,.06,cream,24,Math.PI/2)
  for (let i=0;i<12;i++){
    const t=i*tau/12
    box(cx+.599*Math.sin(t),4.9+.599*Math.cos(t),-51.86,.037,.12,.039,navy,0,0,-t)
  }
  beam([cx,4.9,-51.81],[cx-.28,5.14,-51.81],.037,navy,6)
  beam([cx,4.9,-51.79],[cx+.48,5.05,-51.79],.029,navy,6)
  box(13.56,1.58,-52.03,3.05,1.99,.21,teal)
  box(13.56,1.52,-51.9,2.85,1.7,.07,cream)
  for(let j=0;j<3;j++)for(let i=0;i<9;i++)
    box(12.65+.9*j,2.16-i*.16,-51.85,.75,.045,.035,i===0?0xf28b54:steel)
}

function vending(k,x,z,color) {
  const {box,block}=k
  box(x,1.05,z,1.14,2.08,.8,color)
  block(x,z,1.16,.85,2.12)
  box(x,1.5,z+.41,1,.93,.06,cream)
  const palette=[0x64c6d6,0xf8553c,0xffb341,0x58ad72,0x2e658e]
  for(let i=0;i<7;i++) for(let j=0;j<3;j++) {
    const u=x+(i-3)*.134, y=1.253+j*.281
    box(u,y,z+.45,.092,.181,.039,palette[(i+3*j)%5])
    box(u,y-.125,z+.46,.078,.037,.029,j===0?0xf54e39:0x438fc6)
  }
  box(x+.282,.781,z+.417,.4,.29,.092,navy)
  box(x+.287,.818,z+.475,.24,.054,.027,0x72d6b7)
  box(x,.346,z+.43,.88,.286,.09,steel)
  box(x,.36,z+.49,.76,.19,.04,0x172b39)
}

function shops(k) {
  const {box,block,sign,beam,cyl,puff}=k
  const fronts=[
    ['山田書店',0x2d8a93,'#236c75',0xf7e8c9,6.34],
    ['こむぎパン',0xe96636,'#b94625',0xffdcac,5.91],
    ['花の青空',0x5fa245,'#3d7732',0xfff1ce,6.6],
    ['喫茶 つき',0xb4433d,'#953335',0xe9cabd,6.01]
  ]
  fronts.forEach(([name,fabric,ink,wall,h],i)=>{
    const x=26.48+i*6.58,z=-47.61
    box(x,h/2,z-3.08,6.36,h,6.16,wall)
    block(x,z-3.08,6.36,6.16,h)
    block(x,z,6.25,.36,3)
    box(x,.19,z,6.4,.38,.21,0xb3aca4)
    box(x,h+.14,z-3.08,6.54,.3,6.44,steel)
    box(x,h+.31,z-3.08,6.59,.09,6.45,0xabbacd)
    const timber=i===2?teal:0x744b3f
    for(const s of [-1,1]) {
      const u=x+s*1.45
      box(u,h-1.09,z+.055,2.29,1.51,.12,timber)
      box(u,h-1.09,z+.124,2.16,1.38,.05,sky)
      box(u,h-1.52,z+.153,2.16,.51,.02,0x679bb3)
      for(const a of [-1,0,1])box(u+a*.87,h-1.09,z+.16,.057,1.41,.053,timber)
      box(u,h-1.84,z+.195,2.47,.124,.43,timber)
      if((i+s)%2!==0) {
        box(u,h-1.65,z+.365,2.26,.28,.3,0xd58c5f)
        for(let j=0;j<7;j++)puff(u-.91+j*.304,h-1.43,z+.39,.22,.188,.181,j%3?0x57863b:0xfb8d8d,true)
      }
    }
    box(x,1.41,z+.065,5.76,2.75,.16,timber)
    for(let j=0;j<5;j++) {
      const u=x+(j-2)*1.105
      box(u,1.53,z+.16,1.018,2.16,.055,glass)
      box(u,2.02,z+.201,1.018,1.15,.038,0x75a4b5)
      if(j===3||j===4)box(u+(j===3?.41:-.41),1.26,z+.249,.044,.69,.081,cream)
      else {
        box(u,1.277,z+.206,1.09,.072,.125,timber)
        for(let n=0;n<5;n++)box(u+(n-2)*.192,1.41+.012*n,z+.226,.156,.22+.024*n,.071,[amber,cream,fabric][(j+n)%3])
      }
    }
    for(let j=0;j<15;j++) {
      const u=x+(j-7)*.406
      const color=j%2 && i!==3?cream:fabric
      box(u,2.923,z+.737,.407,.098,1.48,color,.391)
      box(u,2.51,z+1.408,.404,.318,.091,color)
    }
    for(const s of [-1,1])beam([x+s*2.88,2.26,z],[x+s*2.88,2.65,z+1.36],.038,timber,6)
    box(x,3.62,z+.148,4.34,.849,.249,timber)
    sign(x,3.62,z+.29,4.2,.715,name,ink,'#fff6da')
    if(i===0||i===3) {
      vending(k,x-2.15,z+.703,i===0?0xe14034:0x3e92c1)
    } else if(i===2) {
      for(let j=0;j<5;j++){
        const u=x-2.58+j*.647
        cyl(u,.23,z+.64,.27,.17,.45,0xb76541,8)
        puff(u,.57,z+.64,.354,.3,.284,0x448348,true)
        for(let a=0;a<3;a++)puff(u-.176+a*.174,.737+Math.sin(a)*.095,z+.74,.103,.126,.109,[0xff6163,amber,cream][(j+a)%3],true)
      }
      block(x-1.33,z+.644,3.31,.74,.86)
    } else {
      box(x-1.06,.44,z+.665,3.1,.84,.81,0xc38753)
      block(x-1.06,z+.665,3.1,.81,1.06)
      for(let j=0;j<4;j++) {
        box(x-2.22+j*.77,.983,z+.661,.717,.202,.76,0xe6af6d)
        for(let a=0;a<3;a++)puff(x-2.43+.213*a+j*.77,1.123,z+.694,.134,.126,.307,0xd98836,true)
      }
    }
  })
}

// Geometry is batched in train-local space, independently of the street.
function commuter(scene) {
  const train = new THREE.Group()
  train.name='月見台電車'
  train.position.set(7,6.975,-58)
  scene.add(train)
  const {box,cyl,beam,finish}=kit(train)
  const yellow=0xffc313, black=0x243442, window=0x317096
  for(const s of [-1,0,1]) {
    const x=s*12.32
    box(x,.589,0,11.92,.378,2.55,black)
    box(x,1.998,0,12,2.644,2.91,yellow)
    box(x,3.327,0,12.09,.19,2.968,silver)
    box(x,3.489,0,11.95,.207,2.68,steel)
    box(x,3.647,0,4.416,.236,1.886,silver)
    for(const a of [-1,1]) {
      const u=x+3.942*a
      box(u,.369,0,2.436,.421,2.44,0x45535b)
      for(const j of [-1,1])cyl(u+j*.843,.328,0,.325,.325,2.561,black,10,Math.PI/2)
      box(x,1.155,a*1.461,11.967,.099,.027,0xed8716)
      box(x,3.094,a*1.461,11.99,.077,.027,cream)
      for(const i of [-1,0,1]) {
        const dx=x+3.64*i
        box(dx,1.844,1.463*a,1.403,2.234,.033,steel)
        box(dx,1.844,1.488*a,1.314,2.173,.031,0xc0cad1)
        box(dx,1.844,1.514*a,.046,2.173,.029,black)
        for(const b of [-1,1])box(dx+.324*b,2.236,1.509*a,.471,.983,.04,window)
      }
      for (const i of [-1,1])for (const offset of [1.821,5.139]) {
        const dx=x+i*offset,w=offset>4?1.29:1.89
        box(dx,2.25,1.461*a,w,1.242,.042,black)
        box(dx,2.25,1.49*a,w-.117,1.132,.031,window)
        box(dx,2.635,1.513*a,w-.117,.335,.025,0x61a4bc)
        box(dx,2.25,1.532*a,.051,1.133,.024,silver)
      }
    }
    if(s!==0) {
      const dx=x+6*s
      box(dx,2.28,0,.074,1.664,2.72,black)
      for(const a of [-1,0,1])box(dx+.056*s,2.235,.867*a,.05,1.205,.742,window)
      box(dx+.099*s,3.014,0,.061,.242,.68,cream)
      for(const a of [-1,1]) {
        cyl(dx+.066*s,1.226,.989*a,.147,.147,.104,black,12,0,0,Math.PI/2)
        cyl(dx+.122*s,1.226,.989*a,.105,.105,.029,cream,12,0,0,Math.PI/2)
      }
      box(dx+.125*s,.576,0,.189,.31,2.75,steel)
      box(x-6.168*s,1.921,0,.316,2.488,2.39,black)
    } else {
      for(const a of [-1,1]) {
        beam([x+3.21,3.58,.388*a],[x+4.294,3.959,.388*a],.047,black,6)
        beam([x+4.294,3.959,.388*a],[x+3.36,4.351,.388*a],.047,black,6)
      }
      box(x+3.36,4.351,0,.214,.056,1.981,black)
    }
  }
  finish()
  // Slow gently into the terminal and wait at the station on each return.
  return time => {
    const t=time%56
    const f=THREE.MathUtils.clamp((Math.min(t,56-t)-4)/22,0,1)
    train.position.x=7+101.5*(.5-.5*Math.cos(Math.PI*f))
  }
}

export function transit(k,scene) {
  railway(k)
  station(k)
  vending(k,-5.42,-51.69,0xf34e33)
  shops(k)
  return commuter(scene)
}
