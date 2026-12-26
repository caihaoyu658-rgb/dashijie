import * as T from 'three'

// A single baked mesh for the copper rotunda. All heights are relative to
// the upper terrace, and the viewing step faces back toward the island.
export function pavilion(scene, glow, y) {
  const {sin,cos,PI}=Math, tau=2*PI, bays=12, step=tau/bays
  const view=Math.atan2(2.8,-6.4)
  const positions=[],colors=[],indices=[],palette=new Map()
  const point=(a,r,h)=>[cos(a)*r,h,sin(a)*r]
  const amber=0xffab47, light=0xffdf92, ivory=0xfbd6a2, gold=0xe79b4d
  const bronze=0x97613b,coffee=0x523737,patina=0x266676,iron=0x233040
  function vertex(p,c,k=1){
    if(!palette.has(c))palette.set(c,new T.Color(c))
    const tint=palette.get(c)
    positions.push(...p)
    colors.push(tint.r*k,tint.g*k,tint.b*k)
  }
  function face(a,b,c,d,col,k=1) {
    const i=positions.length/3
    vertex(a,col,k);vertex(b,col,k);vertex(c,col,k)
    indices.push(i,i+1,i+2)
    if(c!==d){vertex(d,col,k);indices.push(i,i+2,i+3)}
  }
  // Cornice and capital profiles. Each row gives the end radius, height
  // and material of a turned moulding.
  function turned(x,z,n,rows,flute=0){
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n
      const shade=.78-.18*cos(a)+.15*sin(a)
      const at=(angle,r,h)=>[x+cos(angle)*r,h,z+sin(angle)*r]
      let l=at(a,...rows[0]),r=at(b,...rows[0])
      for(let j=1;j<rows.length;j++){
        const [rad,h,col]=rows[j],fl=flute&&j>4&&j<9?flute:0
        const L=at(a,rad+(i%2?fl:0),h),R=at(b,rad+(i%2?0:fl),h)
        face(l,r,R,L,col,(col===light||col===amber)?1:shade*(fl&&i%2?.81:1))
        l=L;r=R
      }
    }
  }
  // A ribbon of rectangular section wrapped around the circular plan.
  function strip(a,b,r,thick,h1,h2,depth,col,n=1){
    for(let i=0;i<n;i++){
      const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n
      const H=h1+(h2-h1)*i/n,K=h1+(h2-h1)*(i+1)/n
      const l=point(u,r,H),ll=point(u,r,H+depth),L=point(u,r-thick,H+depth)
      const q=point(v,r,K),qq=point(v,r,K+depth),Q=point(v,r-thick,K+depth)
      face(l,q,qq,ll,col,.74)
      face(ll,qq,Q,L,col)
      face(point(u,r-thick,H),point(v,r-thick,K),Q,L,col,.62)
    }
  }
  // Marble steps, bronze inlays, compass rose.
  turned(0,0,72,[
    [8.51,-1.24],[8.51,.099,0x8d796b],[8.54,.15,ivory],[8.13,.15,0xbba388],
    [8.13,.26,0x9a7053],[8.16,.33,light],[7.77,.33,ivory],
    [7.77,.47,0xb37b4e],[7.82,.53,ivory],[7.38,.53,0xc59c77],
    [7.38,.644,bronze],[7.44,.714,light],[6.93,.714,ivory],
    [6.88,.714,bronze],[4.74,.714,0xcdab79],[4.58,.714,coffee],
    [4.36,.714,0xe4a751],[4.24,.714,iron],[0,.714,0x957458]
  ])
  for(let i=0;i<24;i++){
    const a=i*tau/24
    const tip=point(a,i%2?2.39:4.08,.722),c=[0,.722,0]
    face(c,point(a-.13,1.37,.722),tip,tip,ivory)
    face(c,point(a+.13,1.37,.722),tip,tip,gold)
  }
  const column=[
    [.54,.72],[.54,.91,0xc29468],[.57,.965,ivory],[.465,1.04,gold],
    [.45,1.39,ivory],[.48,1.45,bronze],[.44,1.53,light],[.321,1.634,0xffce83],
    [.275,5.91,0xffd596],[.329,5.97,bronze],[.351,6.086,light],
    [.47,6.28,ivory],[.555,6.37,gold],[.59,6.454,ivory],[.577,6.544,bronze]
  ]
  for(let j=0;j<bays;j++){
    const middle=view+step*j
    const a=middle-step/2,b=middle+step/2
    const [x,,z]=point(a,6.14,0)
    turned(x,z,18,column,.045)
    const [lx,,lz]=point(middle,6.13,0)
    // Gold fillets on twin concentric arches between the columns.
    for(let i=0;i<10;i++){
      const u=a+step*i/10,v=a+step*(i+1)/10
      const H=t=>5.48+.99*Math.sin(Math.PI*t/10)**.58
      const h=H(i),k=H(i+1)
      for(const r of [6.006,6.369]){
        face(point(u,r,h),point(v,r,k),point(v,r,6.55),point(u,r,6.55),0xd99c60)
      }
      strip(u,v,6.41,.44,h-.073,k-.073,.112,light)
    }
    // Small hanging lantern in each arch.
    turned(lx,lz,6,[
      [.029,6.462],[.026,5.813,coffee],[.201,5.697,gold],[.164,5.627,coffee],
      [.138,5.306,light],[.158,5.248,gold],[.07,5.15,bronze],[0,5.069,light]
    ])
    glow(154+lx,y+5.48,-61+lz,amber,5.21,1.28)
    glow(154+x,y+1.85,-61+z,amber,3.1,.72)
    // Open bays for the panorama and path; low rail elsewhere.
    if(j%3===0)continue
    const left=a+.045,right=b-.045
    strip(left,right,6.23,.161,.81,.81,.102,bronze,6)
    strip(left,right,6.23,.161,1.625,1.625,.079,iron,6)
    strip(left,right,6.25,.19,1.704,1.704,.064,gold,6)
    for(let k=0;k<5;k++){
      const U=left+(right-left)*k/5,V=left+(right-left)*(k+1)/5,M=(V+U)/2
      strip(U-.004,U+.004,6.2,.09,.891,.891,.787,iron)
      for(const sign of [-1,1]){
        strip(U,M,6.187,.041,1.247,1.247+sign*.323,.051,gold)
        strip(M,V,6.187,.041,1.247+sign*.323,1.247,.051,gold)
      }
      strip(M-.011,M+.011,6.223,.087,1.219,1.219,.093,light)
    }
  }
  turned(0,0,72,[
    [0,7.363],[5.652,7.14,0xba7135],[5.72,6.634,0xfbb368],[5.627,6.536,light],
    [6.721,6.536,ivory],[6.721,6.636,bronze],[6.931,6.796,light],
    [6.89,7.202,0x855138],[7.283,7.39,ivory],[7.4,7.456,gold],
    [7.44,7.56,coffee],[8.06,7.66,light],[8.326,7.834,bronze],
    [8.396,7.952,0xd69b55],[8.12,8.049,iron],[7.901,8.121,gold]
  ])
  for(let j=0;j<72;j++) {
    const a=tau*j/72
    strip(a-.018,a+.018,6.985,.108,6.878,6.878,.266,ivory)
    strip(a-.015,a+.015,7.994,.466,7.539,7.539,.132,bronze)
  }
  // Curved, oxidised copper panels with raised bronze ribs and seam lines.
  const roof=(a,t,lip=0)=>point(a,7.956*cos(t)+lip,8.111+2.992*sin(t)+lip*.68)
  for(let i=0;i<96;i++){
    const a=tau*i/96,b=tau*(i+1)/96
    for(let k=0;k<14;k++){
      const t=k*.103,u=(k+1)*.103
      const shade=.86+.23*sin(a)-.33*cos(a)+.163*sin(t*2)
      const col=[0x265f74,0x31747d,0x2e7386,0x377989][i%4]
      face(roof(a,t),roof(b,t),roof(b,u),roof(a,u),col,shade)
      if(k%3===0)face(roof(a,t,.027),roof(b,t,.027),roof(b,t+.012,.027),roof(a,t+.012,.027),iron)
      if(i%4===0) {
        face(roof(a-.008,t),roof(a,t,.108),roof(a,u,.108),roof(a-.008,u),gold,.94)
        face(roof(a,t,.108),roof(a+.008,t),roof(a+.008,u),roof(a,u,.108),bronze)
      }
    }
  }
  turned(0,0,32,[
    [1.207,10.95],[1.224,11.136,bronze],[1.29,11.206,gold],[.94,11.301,patina],
    [.75,11.624,gold],[.557,11.698,iron],[.416,12.09,light],[.397,12.238,gold],
    [.225,12.302,bronze],[.128,12.823,gold],[.251,13.029,light],[0,13.398,gold]
  ])
  glow(154,y+11.99,-61,amber,4.26,1.02)
  glow(154,y+4.21,-61,amber,16.4,.61)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.name='Lunavia / Moon pavilion'
  mesh.position.set(154,y,-61)
  scene.add(mesh)
}
