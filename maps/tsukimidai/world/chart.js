// Metre coordinates match the walkable scene; north is at the top of the page.
export function chart(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1400
  const c=canvas.getContext('2d')
  c.setTransform(10,0,0,10,700,700)
  c.lineCap=c.lineJoin='round'
  let seed=193
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const paper='#fff6df',ink='#72685d',green='#addc85',shade='#536a5944',road='#fff5dd'
  function draw(fill,stroke,w=.22){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function rect(x,y,w,h,f,r=0,s,t){
    c.beginPath();c.roundRect(x,y,w,h,r);draw(f,s,t)
  }
  function oval(x,y,w,h,f,s,t){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);draw(f,s,t)
  }
  function line(p,f,w=.2){
    c.beginPath();c.moveTo(...p[0]);for(const point of p.slice(1))c.lineTo(...point);draw(null,f,w)
  }
  function gradient(y,h,a,b){
    let g=c.createLinearGradient(0,y,0,y+h)
    g.addColorStop(0,a);g.addColorStop(1,b);return g
  }
  function tree(x,y,r=1.3,pink=false){
    const pal=pink?['#bd7272','#f38f9b','#ffb7b7','#ffe1d2']:random()>.42?
      ['#488866','#57aa69','#88ce6c','#c7e87a']:['#418670','#51b77a','#76d589','#b3ec87']
    oval(x+.3*r,y+.4*r,r,r*.94,shade)
    oval(x,y,r,r*.94,pal[1],pal[0],.15)
    for(let i=0;i<5;i++){
      const a=i*1.257
      oval(x+Math.cos(a)*r*.49,y-r*.16+Math.sin(a)*r*.43,r*.48,r*.43,pal[2])
    }
    oval(x-r*.22,y-r*.49,r*.4,r*.23,pal[3])
    oval(x+r*.39,y-r*.34,r*.17,r*.16,pal[3])
  }
  function bud(x,y,n){
    for(let i=0;i<n;i++){
      const a=x+i*.62, b=y+random()*.3
      oval(a,b,.44,.39,'#519e5f')
      oval(a,b-.1,.22,.22,['#fff08b','#ff837f','#fffef2'][i%3])
    }
  }
  const roofs=[
    ['#86c0cb','#5a98b5'],['#f99f73','#e57961'],['#a5bfd0','#738eac'],
    ['#8bc8ac','#499b91'],['#69a8f4','#397dd1'],['#ff9699','#ed6170'],
    ['#d4a078','#ad795c'],['#8caabd','#58799c']
  ]
  function house(x,y,w,h,p=0){
    const l=x-w/2,t=y-h/2,b=y+h/2
    rect(l+.46,t+.72,w+.32,h+.36,shade,.54)
    rect(l+.15,b-.18,w-.3,.98,'#ffe8af',.16,ink,.18)
    for(let j=1;j<w-1;j+=2.15) rect(l+j,b,.94,.53,'#6796ab',.04)
    rect(l,t,w,h,roofs[p][0],.28,ink,.29)
    rect(l+.12,y,w-.24,h/2-.13,roofs[p][1],.16)
    for(let i=1;i<w-.4;i+=.81) rect(l+i,t+.19,.1,h-.4,'#fff6f841')
    rect(l-.12,y-.17,w+.24,.43,roofs[p][1],.15,ink,.12)
    line([[l+.15,y-.1],[l+w-.16,y-.1]],'#fff8ed99',.15)
    line([[l+.42,t+.35],[l+w-.42,t+.35]],'#fff8edbb',.19)
  }
  function awning(x,y,w,f){
    rect(x-w/2,y,w,1.76,f,.17,ink)
    for(let i=1;i<9;i+=2)rect(x-w/2+w*i/9,y+.12,w/9,1.56,paper)
  }
  function ripples(x,y,w,h,n){
    for(let i=0;i<n;i++)
      oval(x+random()*w,y+random()*h,.24+random()*.72,.08+random()*.056,i%4?'#a9f3ee':'#fffeef')
  }
  function block(l,t,r,b,f=green){
    rect(l,t,r-l,b-t,f,.62,'#b7b39b',.28)
    rect(l+.24,t+.24,r-l-.48,b-t-.48,null,.42,'#fff2ce',.25)
  }
  rect(-71,-71,142,142,road)
  // Outermost neighbourhoods.
  for(let i=0;i<8;i++){
    let y=-38+i*10.8
    block(-71,y-5.2,-58,y+4.9)
    house(-63,y,8.2,7.4,i%4)
    tree(-59,y+2)
  }
  for(let i=0;i<5;i++){
    let y=-1+i*11
    block(57,y-4.7,73,y+4.6)
    house(62,y,8.3,7,i%4);tree(68,y+1,2);tree(57.8,y+3)
  }
  rect(55,-70,18,23,green)
  for(let i=0;i<3;i++)house(62,-66+i*7,8.8,5.15,i)
  rect(-15,-71,70,7,'#acdc84')
  for(let i=0;i<18;i++)tree(-12+i*3.8,-68+random()*1.4,1.97)
  // Mountain, hill trail and torii.
  rect(-71,-71,57,31.55,'#78bb64',3.2,'#6da165',.36)
  oval(-43,-55,21,12,'#95d267','#6dad59',.4)
  oval(-43,-55,12,8,'#b6df76','#9bc963',.46)
  for(let y=-70;y<-40;y+=2.86)for(let x=-70;x<-14.9;x+=2.8){
    const d=Math.hypot(x+43,y+55)
    if(d>10.6&&random()>.12)tree(x+random(),y+random(),1.55+random())
  }
  const path=[[-13.2,-52.35],[-15.3,-51.61],[-17.24,-50.46],[-18.66,-47.62],
    [-20.81,-46.39],[-23.15,-46.87],[-24.4,-48.5],[-24.4,-51.81],[-25.05,-52.83],
    [-27.64,-53.29],[-29.03,-57.61],[-31.36,-60.22],[-34.98,-61.35],[-39.01,-61.36],
    [-43.03,-60.73],[-46.37,-58.97],[-47.14,-56.69],[-45.88,-54.35],[-42.62,-52.43],[-38.7,-51.9]]
  line(path,'#9f9657',3.05);line(path,'#ffdf9a',2.6)
  line([[-24.4,-48.6],[-24.4,-55]],'#ffe1ac',2.4)
  house(-24.4,-55.5,4.5,3,7)
  for(let y=-53.4;y<-50;y+=.6)rect(-25.4,y,2,.28,'#afa089')
  for(const x of [-25.6,-23.2])rect(x-.24,-52.2,.48,2.05,'#d24428',.06,ink,.13)
  rect(-26.5,-52.44,4.22,.61,'#f65032',.13,'#743e33')
  tree(-40.2,-55.4,3.9)
  // Railway and station square.
  rect(-13,-61.1,85,6.9,shade)
  rect(-13,-61,85,5.9,'#b9c6c6',.29,ink)
  for(let j=-12;j<71;j+=1.1)rect(j,-59.4,.35,2.8,'#95847c')
  for(const z of [-58.87,-57.13])rect(-13,z,84,.26,'#5e6571')
  for(let j=0;j<3;j++){
    const x=23+j*12.5
    rect(x+.2,-59.7,12,4.15,shade,.5)
    rect(x,-60.16,12,4.15,'#ffbf25',.5,ink,.25)
    rect(x+.4,-59.93,11.2,1.57,'#fff098',.26)
    for(let i=0;i<6;i++)rect(x+.61+i*1.83,-58,1.52,1.23,'#386686',.16)
  }
  house(6,-58,27.8,9.98,7)
  rect(.8,-52.55,10.4,2.57,'#6cbeb9',.33,ink)
  for(let j=0;j<4;j++){
    const x=26.48+6.58*j
    house(x,-50.69,6.39,6.02,2)
    awning(x,-47.74,6.3,['#419e97','#ff8951','#78b550','#c46146'][j])
  }
  // School and dirt track.
  block(-52,-39,-13,-15.55,'#f9ce89')
  for(const r of [3.09,3.97,4.85])rect(-36.3-r,-23.03-r,14.6+2*r,r*2,null,r,'#fffce9',.27)
  for(let i=0;i<4;i++)rect(-25+i*.93,-20,.16,1.69,paper)
  rect(-51.52,-38.05,7.5,16.7,'#fffada',.31,ink)
  rect(-51,-37.52,6.43,15.55,'#50c5ed',.19)
  for(let x=-49;x<-46;x+=2.23)for(let i=0;i<21;i++)rect(x,-37+i*.7,.2,.71,i%2?paper:'#ff9666')
  ripples(-50.5,-36.8,5.4,14,27)
  house(-29,-34.53,28.9,7.22,2)
  rect(-31.42,-35.47,4.86,6.26,'#ffe9a4',.35,ink)
  oval(-29,-32.06,1.61,1.61,paper,'#547185',.31)
  line([[-29,-33.11],[-29,-32],[-28.23,-31.73]],'#4e6170',.24)
  for(const [x,y] of [[-50,-18.8],[-46.4,-18.5],[-14.7,-18.4],[-14.7,-28.6]])tree(x,y,1.6)
  for(let x=-51;x<-13;x+=1.3) if(Math.abs(x+22)>2.3)tree(x,-16.11,.74)
  // Grocery and mansion.
  block(-10,-33,2.5,-15.62,'#eee5bc')
  house(-5.25,-25.35,8.69,12.3,6);awning(-5.25,-18.94,8.89,'#f35531')
  for(let i=0;i<8;i++)if(i!==3&&i!==4)rect(-9.35+i*1.06,-17.1,.94,.99,['#f9763a','#ffca43','#64ba55'][i%3],.12,ink,.14)
  rect(.08,-18.15,1.4,1.8,'#ed6453',.1)
  block(9.5,-40,50,-15.6)
  for(let i=0;i<5;i++){tree(13,-19.3-i*4.41,1.85);tree(46,-18-i*4.67,2.17)}
  rect(16,-39,24,23.16,'#c5e584',.36,ink)
  rect(24.02,-26,3,10.56,paper)
  for(const [x,y,w,h] of [[19,-36.3,19.4,12.34],[18.4,-36.72,7.2,11.24],[25.4,-36.94,12.39,10.33]]){
    rect(x+.44,y+.73,w,h,shade,.21);rect(x,y,w,h,'#fffdf0',.25,ink)
    rect(x+.53,y+.55,w-1.06,h-2.44,'#d7e2df',.2)
    rect(x+.75,y+h-1.39,w-1.5,1,'#72a9c2')
  }
  rect(28.4,-33.44,1.76,1.8,'#bd7144',.21,ink)
  for(const x of [19,21,30,33,36,38])tree(x,-19-random()*2,1.38)
  bud(31.26,-16.97,8)
  // Sandlot on the east edge.
  block(54,-44,88,-8)
  oval(69,-25,13.72,13.72,'#efc17b','#e7b567',.32)
  line([[69,-32],[62,-25],[69,-18],[76,-25],[69,-32]],paper,.32)
  for(const [x,y] of [[69,-32],[62,-25],[69,-18],[69,-25]])oval(x,y,.63,.63,paper)
  // Central residential blocks.
  for(const bounds of [[-51,-9,-25.5,8.5],[-19,-9,2.5,8.5],[35,-9,50,8.5]])block(...bounds)
  for(const a of [[-13,-2.4,8.1,9,1],[-2.8,-3.1,7.7,7,2],[42.4,-2.2,10,8.4,3],[-31,-2,8.4,8,1],[-44,-1.9,11.8,10,7]])house(...a)
  rect(-46.85,3,5.7,2.3,'#7188a2',.24,ink)
  oval(-48,-5,1.26,1.26,'#bb714a',ink);oval(-48,-5,.73,.73,'#704e40')
  for(const x of [-48,-28,-16,0,37,48])tree(x,3.7,1.72)
  for(const x of [-9,-7.55])rect(x-.67,6.32,1.32,1.4,x===-9?'#ed624f':'#569de9',.18,ink)
  // Vacant lot: draw the pipes with their mouths visible from the south.
  block(9.5,-9,30,8.5,'#fbd490')
  for(let i=0;i<53;i++)oval(10.2+random()*19,-8+random()*15,.21+random()*.37,.18,'#e9ba76')
  line([[9.7,3],[9.7,-8.8],[29.78,-8.8],[29.78,8.2],[22.38,8.2]],'#ae7646',.57)
  line([[9.7,8.2],[17.09,8.2]],'#ae7646',.57)
  for(let x=11;x<30;x+=2.1)tree(x,-8,.78)
  tree(13.9,-3.76,2.69)
  for(let i=0;i<3;i++)rect(10.8,-1+i*.44,3.33,.41,'#c7955b',.06,ink,.11)
  for(const [x,y] of [[18.68,-.4],[21.32,-.4],[20,-2.49]]){
    rect(x-1.28,y-2.75,2.56,2.93,'#bcc8cf',.44,ink)
    oval(x,y,1.32,1.2,'#e3e7de',ink);oval(x,y,.94,.84,'#68777c')
  }
  for(let i=0;i<4;i++)oval(27.7+i%2,-4+Math.floor(i/2),.54,.54,['#92938d','#b5784f','#bd5941','#6bb8bd'][i],ink,.14)
  // The two home gardens.
  for(const [l,r,x] of [[-51,-25.5,-34.5],[-19,2.5,-13.5]]){
    block(l,15,r,32.68)
    rect(x-1.24,24,2.48,8.9,paper)
    for(let u=l+1;u<r-.4;u+=1.64)if(Math.abs(u-x)>2)tree(u,31.42,.95)
  }
  for(let i=0;i<4;i++)tree(-48.54,17.6+i*4.17,1.96)
  house(-32.04,21.8,5.7,8.3,5);house(-38.46,22.05,8.1,8.65,5)
  house(-34.5,26.48,3,2.27,5)
  tree(-43.7,21.5,2.1);tree(-27.65,25.98,1.95)
  bud(-43,30.95,11);bud(-32.43,30.84,10)
  house(-8.7,22.45,12.56,8.85,4);house(-10.45,21.7,7.8,7.28,4)
  tree(.1,24.83,2.12);tree(-16.7,19.42,1.84)
  rect(-15.34,31.55,3.71,1.17,'#a87954',.19,ink)
  bud(-9.5,31.19,10)
  for(let i=0;i<4;i++)rect(-5+i*.85,28.1,.78,1.02,[paper,'#8ed0e9',paper,'#ffa8a2'][i],.1)
  // Lakeside promenade.
  block(9.52,15,50,45)
  rect(10,28.62,40,2.76,'#ffdea0')
  rect(29.7,15,2.6,30,'#ffdea0')
  oval(31,30,15.53,12,null,'#ffdea0',2.37)
  oval(31,30,13,9.68,gradient(20,20,'#45b9cc','#66dcd7'),'#65a89b',.45)
  for(let i=0;i<86;i++){
    const a=i*2.4, r=.42+random()*.52
    oval(31+12*r*Math.cos(a),30+9.6*r*Math.sin(a),.49,.095,'#bafff1')
  }
  oval(31,30,4.24,4.04,'#b9e581','#519988')
  rect(17.35,28.6,10.5,2.8,'#efa766',.22,ink)
  for(let x=17.9;x<27.5;x+=.72)rect(x,28.76,.13,2.51,'#be8252')
  for(const y of [28.65,31.35])line([[17.39,y],[27.76,y]],'#e84632',.53)
  house(32,30,2.8,2.7,1)
  rect(29.03,37.13,3.92,3.33,'#d68c51',.21,ink)
  oval(30.12,35.92,.61,1.24,'#2574ba',paper)
  oval(31.9,35.92,.61,1.25,'#db5242',paper)
  for(let i=0;i<26;i++){
    const a=i*Math.PI/13,x=30+18.33*Math.cos(a),y=30+13.31*Math.sin(a)
    if(Math.abs(x-31)>2.6&&Math.abs(y-30)>3)tree(x,y,1.8+random()*.57,(x<19&&y<28)||(x>39&&y>36))
  }
  // Riverbanks and two bridges.
  rect(-71,45.52,142,26,'#a5d977');rect(-56,39.5,59,7,'#b2e28b',.52)
  for(let i=0;i<11;i++){
    const x=-52+i*5
    if(Math.abs(x+14)<4)continue
    tree(x,41.46,.97);bud(x-1.5,40.28,6)
  }
  rect(-71,51,142,12,gradient(51,12,'#4bbddd','#75deed'),0,'#559799',.29)
  ripples(-70,51.4,140,11.3,276)
  for(const y of [49,65]){
    rect(-71,y-1.27,142,2.54,'#ffebbb')
    for(let i=-69;i<70;i+=3.64)if(Math.abs(i+14)>4&&Math.abs(i-38)>4)tree(i,y<57?46.4:67.55,1.22+random()*.91,random()>.77)
  }
  for(const x of [-14,38]){
    rect(x-1.59,51,4.83,11.97,shade,.11)
    rect(x-2.14,48,4.28,17.8,'#ffebbb')
    for(let i=0;i<15;i++)rect(x-2.15,51+i*.8,4.3,.13,'#d6b692')
    for(const a of [x-2.14,x+2.14])rect(a-.18,50.87,.38,12.26,'#427974',.08)
  }
  // Crosswalks make the gaps between adjoining street blocks more obvious.
  for(const y of [-46,-34,-28,-22,-4,2,7,21,26,40,46])
    rect(5.86,y-.98,.28,1.96,'#efc987',.08)
  for(const [x,y] of [[.4,36],[11.5,12],[.4,12],[-17.5,12],[11,-12.3],[-27,-12.4],[12,-43.2]])
    for(let i=-3;i<=3;i++)rect(x-.98,y+i*.72-.18,1.96,.36,'#dcd6c2',.06)
  for(const [x,y] of [[6,31],[6,16],[6,-7.5],[-22.25,16.4],[-21.85,-17],[6,-17.2],[6,-38.3],[-22,31]])
    for(let i=-3;i<=3;i++)rect(x+i*.72-.18,y-.98,.36,1.96,'#dcd6c2',.06)
  return canvas
}
