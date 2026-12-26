import * as T from 'three'
export function streets(k,scene){
 const {box,cyl,ball,beam,tri,block,tree,bush,sign,flowers,rand,floor,puff}=k
 const pi=Math.PI
 const dark=0x4a5760, white=0xfffbef
 // A continuous surface keeps small curb details from snagging the walker.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(512,512)
 for(let i=0;i<pixels.data.length;i+=4){
   const v=rand()*14-7
   pixels.data.set([151+v,157+v,166+v,255],i)
 }
 ctx.putImageData(pixels,0,0)
 const pavement=new T.CanvasTexture(canvas)
 pavement.wrapS=pavement.wrapT=T.RepeatWrapping;pavement.repeat.set(34,25)
 pavement.colorSpace=T.SRGBColorSpace;pavement.anisotropy=4
 const road=new T.Mesh(new T.PlaneGeometry(226,140),new T.MeshLambertMaterial({map:pavement}))
 road.rotation.x=-pi/2;road.position.set(0,-.018,-19);road.receiveShadow=true;scene.add(road)
 function stripe(x,z,w,d,c=white,y=-.006){box(x,y,z,w,.011,d,c)}
 function lawn(x1,x2,z1,z2,c=0x9ec86a){
   box((x1+x2)/2,-.026,(z1+z2)/2,x2-x1,.064,z2-z1,c)
 }
 function curb(l,r,t,b){
   for(const s of [-1,1]){
     const x=s<0?l:r,z=s<0?t:b
     box(x,.014,(t+b)/2,.31,.067,b-t,0xced0c8)
     box((l+r)/2,.014,z,r-l+.3,.067,.31,0xced0c8)
     stripe(x+s*.52,(t+b)/2,.085,b-t-.4)
     stripe((l+r)/2,z+s*.52,r-l-.4,.085)
     for(let i=t+2;i<b-1;i+=3.5)box(x,.048,i,.3,.004,.019,0x959ca1)
     for(let i=l+2;i<r-1;i+=3.5)box(i,.048,z,.019,.004,.3,0x959ca1)
   }
 }
 function cross(x,z,rotate=false){
   for(let i=-4;i<=4;i++){
     if(rotate)stripe(x,z+i*.59,2.02,.32,white,.003)
     else stripe(x+i*.59,z,.32,2.02,white,.003)
   }
 }
 for(const a of [[-19,2.5,15,32.7],[-51,-25.5,15,32.7],[9.45,50,15,45],[-52,-13,-39,-15.6],[-10,2.5,-40,-15.6],[9.5,50,-40,-15.6],[9.45,30,-9,8.5],[-19,2.5,-9,8.5],[-51,-25.5,-9,8.5],[35,50,-9,8.5]])curb(...a)
 for(const p of [[6,31],[6,16],[6,-7.5],[-22.25,16.4],[-21.85,-17],[6,-17.2],[6,-38.3],[-22,31]])cross(...p)
 for(const p of [[.4,36],[11.5,12],[.4,12],[-17.5,12],[11,-12.3],[-27,-12.4],[12,-43.2]]) cross(...p,true)
 for(const z of [-46,-34,-28,-22,-4,2,7,21,26,40,46])stripe(6,z,.12,1.9,0xffcf66)
 for(const [x,z] of [[-1,34.3],[-25,11],[21,10],[5,-10],[16,-14],[-15,-14],[4,20],[-20,22],[-32,37],[43,13]]){
   cyl(x,-.009,z,.396,.396,.03,0x545d69,20)
   cyl(x,.009,z,.338,.338,.011,0x828289,20)
   for(let i=-2;i<=2;i++)box(x,.017,z+i*.105,.47,.01,.032,0x5b6171)
 }
 // Wood and ceramic tile family homes, with shutters, fences and antennae.
 function cottage(x,z,width=8,depth=7,option=0){
   const h=option%5===1?3.3:5.52+rand()*.6,half=depth*.5,roof=1.54
   const tone=[0xfff0cf,0xe2eee7,0xf3d4a6,0xffe9da,0xe9e4d0][option%5]
   const tile=[0x47717b,0x627996,0xb8573a,0x508c96,0x776d73,0x485977][option%6]
   box(x,h/2,z,width,h,depth,tone);block(x,z,width,depth,h+1)
   box(x,.27,z,width+.14,.54,depth+.14,0xb3b3aa)
   const len=Math.hypot(roof,half+.48)
   for(const s of [-1,1]){
     const side=x+s*(width*.5+.012)
     tri([side,h,z-half],[side,h,z+half],[side,h+roof,z],tone)
     box(x,h+.69,z+s*(half+.48)*.5,width+1,.19,len,tile,Math.atan2(roof,half+.48)*s)
     box(x,h-.09,z+s*(half+.46),width+1,.21,.18,dark)
     box(x+s*(width*.5-.1),h/2,z+s*(half+.06),.1,h,.1,dark)
     for(let f=1.68;f<h;f+=2.7){
       for(let j=-1;j<=1;j+=2){
         const wx=x+j*width*.285,wz=z+s*(half+.031)
         box(wx,f,wz,2,1.48,.06,0x5c514b)
         box(wx,f,wz+.043*s,1.82,1.3,.05,0x77b3ce)
         box(wx,f,wz+.081*s,.065,1.36,.045,white)
         box(wx,f+.8,wz+.12*s,2.29,.102,.5,tile)
         box(side,f,z+j*depth*.22,.07,1.32,1.44,dark)
         box(side+s*.045,f,z+j*depth*.22,.04,1.2,1.29,0x70a7bd)
       }
     }
   }
   box(x,h+roof,z,width+1,.23,.25,tile)
   box(x,1.11,z+half+.04,1.35,2.24,.098,0x84533e)
   box(x,2.34,z+half+.34,2.32,.16,1.09,tile)
   box(x+.4,1,z+half+.12,.055,.31,.065,0xe2bf81)
   if(option%2===0){
     cyl(x+2,h+1.94,z+.55,.024,.024,2.65,dark,6)
     box(x+2,h+3.2,z+.55,1.65,.03,.03,dark)
     for(let i=-2;i<=2;i++)box(x+2+i*.27,h+3.2,z+.55,.027,.04,.58,dark)
   }
 }
 function fence(x,z,w,h=1.02){
   box(x,h/2,z,w,h,.2,0xd1ccc0);box(x,h,z,w+.05,.116,.29,0x878991);block(x,z,w,.22,h)
   for(let j=.27;j<h-.1;j+=.26)box(x,j,z+.102,w,.014,.012,0xaeafa9)
 }
 lawn(-19,2.5,-9,8.5,0xc0d588);lawn(-51,-25.5,-9,8.5)
 lawn(35,50,-9,8.5);lawn(-51,-46,15,32.7)
 cottage(-13,-2.4,8.1,9,2);cottage(-2.8,-3.1,7.7,7,0)
 cottage(42.4,-2.2,10,8.4,5)
 cottage(-31,-2,8.4,8,3)
 for(const [x,z,w] of [[-16.9,7.8,3.8],[-8,7.8,7],[.7,7.8,3.4],[-28.05,7.8,4.8],[38,8.15,5.6],[47.1,8.15,5.3]])fence(x,z,w)
 for(const [x,z,h] of [[-16,4,5.1],[.55,3,5],[-28,3,6],[37,4.2,6.4],[48.2,5,5.8],[-48,21,7.8],[-49,28,5.4],[-47.8,17,6.2]]){
   tree(x,z,h);bush(x+1,z-.7,1);flowers(x,z+1.5,3.4)
 }
 // The sento with a tiled entrance and flared brick smokestack.
 cottage(-44,-1.9,11.8,10,1)
 for(let i=0;i<33;i++)cyl(-48,.21+i*.43,-5,.67-i*.009,.68-i*.009,.434,i%3===0?0xb55e3e:0xc6734c,12)
 cyl(-48,14.23,-5,.52,.52,.28,0x834b3f)
 box(-44,2.85,4.3,5.7,.29,2.3,0x415878)
 for(const i of [-1,1])cyl(-44+2.42*i,1.45,5,.12,.12,2.9,0x744533)
 sign(-44,2.06,5.13,4.45,1.14,'ゆ','#254f88','#fff')
 block(-44,4.22,5,.9)
 // Shop arcade extension and a neighbourhood baseball diamond.
 lawn(9.5,16,-40,-15.6,0xc1ce89)
 lawn(40,50,-40,-15.6)
 for(let i=0;i<5;i++){tree(46+rand(),-18-i*4.6,5.4);bush(44,-18-i*4.6)}
 for(let i=0;i<4;i++)tree(13,-20-i*4.5,4.7)
 lawn(54,87,-44,-8,0xb1cc72);cyl(69,.018,-25,13.7,13.7,.03,0xe9bd7b,48)
 for(let i=0;i<4;i++){
   const a=i*pi*.5+pi*.25
   box(69+Math.sin(a)*4.95,.044,-25+Math.cos(a)*4.95,.09,.01,9.9,white,0,a+pi*.5)
   box(69+Math.sin(i*pi*.5)*7,.055,-25+Math.cos(i*pi*.5)*7,.49,.024,.49,white)
 }
 for(let j=0;j<=14;j++){
   const x=55+2*j
   cyl(x,3,-39,.048,.048,6,0x388d78,6)
   if(j<14) for(let i=0;i<7;i++)box(x+1,.5+i*.87,-39,2,.018,.025,0x579991)
 }
 // Backdrop beyond the walkable neighbourhood.
 for(let i=0;i<8;i++){
   cottage(-63,-38+i*10.8,8.2,7.4,i);cottage(62,-1+i*11,8.3,7,i+3)
   tree(-58,-34+i*10.5,5+rand()*2)
   if(i<4)tree(56,4+i*10.8,6)
 }
 for(let i=0;i<12;i++)cottage(-64+i*11.9,76,9,7.5,i+3)
 for(let i=0;i<7;i++)cottage(-7+i*11.7,-73,9,7.5,i+2)
 for(let i=0;i<62;i++){
   const a=i*.618*pi*2,dist=100+rand()*38
   const x=Math.cos(a)*dist,z=Math.sin(a)*dist,h=7+rand()*18
   box(x,h/2-2,z,11,h,10,[0xf4eddb,0xd5dddc,0xd7dfed,0xe3d8c0][i%4])
   for(let y=3;y<h-2;y+=3)box(x,y,z,11.06,1.22,10.08,0x799eb5)
   box(x,h-1,z,4,2,3,0xdadede)
 }
 for(let i=0;i<25;i++){
   const a=i*pi*2/25,r=160+rand()*36
   puff(Math.cos(a)*r,-7,Math.sin(a)*r,51,30+rand()*21,53,0x7ca698)
 }
 // Street hardware and winding overhead distribution lines.
 function pole(x,z,alongX=false){
   cyl(x,4.45,z,.095,.18,8.9,0x858583,10)
   cyl(x,.99,z,.178,.196,1.6,0x38434b,10)
   for(let i=0;i<4;i++)cyl(x,.38+.35*i,z,.195,.198,.16,0xf9bf31,10)
   for(let i=0;i<2;i++)box(x,7.2+i*1.06,z,alongX?.12:2.34,.15,alongX?2.34:.12,dark)
   for(const s of [-1,0,1]){
     cyl(x+(alongX?0:s),8.51,z+(alongX?s:0),.076,.076,.35,0xdee6db,7)
   }
   cyl(x+.24,6.45,z,.256,.24,.99,0x959da3)
   box(x+.43,4.4,z,1.02,.11,.23,0x5f7283)
   box(x+.96,4.35,z,.64,.12,.3,white)
   block(x,z,.34,.34,9)
 }
 function line(a,b){
   for(let i=0;i<4;i++){
     const u=i===3?.6:i-1
     const at=t=>[a[0]+(b[0]-a[0])*t+(a[0]===b[0]?u:0),(i===3?7.27:8.67)-2.7*t*(1-t),a[1]+(b[1]-a[1])*t+(a[1]===b[1]?u:0)]
     for(let j=0;j<7;j++)beam(at(j/7),at((j+1)/7),.015,0x323c52,4)
   }
 }
 for(const [base,points,horizontal] of [[32.97,[-60,-39,-18.4,1.8],true],[9.08,[-62,-48.9,-26,-4,14,33,55],true],[9.12,[-63,-41,-22,-4,16,35,55],false],[-19.45,[-14,4,23,45],false],[50.55,[-48,-27,-5,15,35],false]]){
   let prev
   for(const p of points){
     const pos=horizontal?[p,base]:[base,p]
     pole(...pos,horizontal)
     if(prev)line(prev,pos)
     prev=pos
   }
 }
 // Japanese stop signs and mirrors.
 for(const [x,z,a] of [[2,15.5,pi],[10,8,0],[-25.5,31,0],[-18.8,-8.9,pi],[2,-16,0],[49,8,0]]){
   cyl(x,1.46,z,.053,.061,2.92,white)
   cyl(x,2.66,z,.531,.531,.075,0xeb4e3d,3,pi/2,pi,0)
   sign(x,2.68,z+(a===0?.047:-.047),.66,.24,'止まれ','#da4233','#ffffff',a)
   block(x,z,.15,.15,3)
 }
 // Vending machines with glass, coloured cans, a payment panel and a dispenser.
 function drinks(x,z,col){
   box(x,.97,z,1.31,1.94,.74,col);block(x,z,1.32,.74,1.94)
   box(x,1.35,z+.38,1.16,.91,.038,0xd9f2fa)
   for(let i=0;i<3;i++){
     box(x,1.001+i*.282,z+.414,1.16,.052,.1,0x28537a)
     for(let j=0;j<8;j++){
       cyl(x-.49+.14*j,1.121+i*.282,z+.44,.047,.047,.17,[0x5598bf,0xff6365,0x76bc74,0xffc43e,0xb59ed1][(j+i*2)%5],8)
       cyl(x-.49+.14*j,1.213+i*.282,z+.44,.042,.044,.028,white,8)
     }
   }
   box(x+.43,.68,z+.382,.26,.33,.06,dark)
   box(x+.44,.74,z+.42,.16,.08,.02,0x94efcb)
   box(x,.27,z+.39,.94,.24,.06,0x303e4c)
   sign(x-.18,.63,z+.381,.77,.23,'SODA',col===0xd93d43?'#cf292d':'#1953af','#fff')
 }
 drinks(-9,7,0xd93d43);drinks(-7.61,7,0x255ab3);drinks(-48.2,31,0xd93d43);drinks(11.8,-16.3,0x255ab3)
 function bike(x,z,a=0){
   const frame=0x39a5ba
   const point=(xx,y)=>[x+xx*Math.cos(a),y,z+xx*Math.sin(a)]
   for(const s of [-1,1]){
     const p=point(s*.55,.33)
     for(let j=0;j<16;j++){
       const r=t=>point(s*.55+.31*Math.cos(t),.336+.31*Math.sin(t))
       beam(r(j*pi/8),r((j+1)*pi/8),.024,0x353946,6)
       if(j%2===0)beam(p,r(j*pi/8),.006,0xaab5b8,4)
     }
     beam(p,point(0,.33),.022,frame);beam(p,point(.27*s,.77),.022,frame)
     beam(point(0,.33),point(.27*s,.77),.022,frame)
   }
   beam(point(-.27,.77),point(.27,.77),.026,frame)
   beam(point(-.26,.77),point(-.26,.92),.024,dark)
   ball(...point(-.26,.93),.135,.043,.08,0x634d3f)
   beam(point(.27,.77),point(.35,1.02),.024,dark)
   box(...point(.35,1.02),.038,.038,.38,dark,0,-a)
   block(x,z,1.5,.32,1.08)
 }
 bike(-15.9,32.94,-.17);bike(39.4,8.62,.13);bike(-34,8,.12)
 // River promenade, balustrades and two pedestrian bridges.
 lawn(-108,108,45.32,51,0xa1c959);lawn(-108,108,63,72,0x91c165)
 lawn(-55,3,39.48,45.38,0xb6cf74)
 box(0,-.18,57,220,.15,12.1,0x3dbbe1)
 for(let i=0;i<320;i++)box(rand()*167-82,-.097,51.2+rand()*11.6,rand()*1.3+.21,.012,rand()*.079+.035,i%5?0x87e0ed:0xf2ffff)
 for(const s of [-1,1]){
   const z=s<0?50.95:63
   for(const [a,b] of [[-85,-16.2],[-11.8,35.8],[40.2,85]]){
     block((a+b)/2,z,b-a,.22,1.28)
     box((a+b)/2,.077,z,b-a,.17,.3,0xc7c5ab)
     for(const h of [.51,.98])box((a+b)/2,h,z,b-a,.061,.059,0x4a8681)
     for(let j=a;j<b;j+=2)box(j,.5,z,.094,1.05,.095,0x456f71)
   }
   for(let j=-60;j<60;j+=5){
     if(Math.abs(j+14)<5||Math.abs(j-38)<4||Math.abs(j-6)<3)continue
     const zz=z+s*2
     if(j%3===0)tree(j,zz,4+rand()*2,0,j%2===0)
     bush(j,zz,1.03);bush(j+1,zz,.83)
   }
 }
 for(const x of [-14,38]){
   box(x,-.04,57,4.4,.14,12.2,0xdecbb2)
   for(const s of [-1,1]){
     block(x+s*2.14,57,.14,12.2,1.34)
     for(let j=0;j<=10;j++)box(x+s*2.14,.57,51+j*1.2,.119,1.18,.119,0x377f7f)
     for(let j=0;j<3;j++)box(x+s*2.14,.49+j*.31,57,.116,.075,12.2,0x4b9c97)
   }
 }
 for(let i=0;i<11;i++){
   const x=-52+i*5
   if(Math.abs(x+14)<4)continue
   flowers(x,40.12,3.9);bush(x,41.33,.89)
 }
}
