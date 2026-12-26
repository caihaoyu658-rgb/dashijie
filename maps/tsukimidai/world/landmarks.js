import * as THREE from 'three'

const pi = Math.PI, tau = 2 * pi
const { sin, cos, sqrt, abs } = Math

export function landmarks(k) {
  let seed = 28431
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  const { box, ball, beam, block, mesh, cyl, tree, bush, flowers, tri, floor } = k

  // Flat shapes are drawn in X/Z, then turned so the top faces the sky.
  function patch(points, y, color, inside) {
    const path = pts => pts.map(([x, z]) => new THREE.Vector2(x, -z))
    const shape = new THREE.Shape(path(points))
    if (inside) shape.holes.push(new THREE.Path(path(inside)))
    mesh(new THREE.ShapeGeometry(shape), 0, y, 0, color, -pi/2)
  }
  const ellipse = (x, z, rx, rz, n = 64) =>
    Array.from({ length:n }, (_, i) => [x + rx*cos(i*tau/n), z + rz*sin(i*tau/n)])
  function clock(x, y, z, r, a = 0) {
    const face = (u, v, depth) => [x + u*cos(a) + depth*sin(a), y + v, z - u*sin(a) + depth*cos(a)]
    const ring = (offset, size, thick, color) => {
      const geom = new THREE.CylinderGeometry(size, size, thick, 48).rotateX(pi/2)
      mesh(geom, ...face(0, 0, offset), color, 0, a)
    }
    ring(0, r*1.08, .13, 0x324967)
    ring(.073, r, .026, 0xfffcf1)
    for (let i=0; i<12; ++i) {
      const t = i*pi/6
      const mark = f => face(r*f*sin(t), r*f*cos(t), .098)
      beam(mark(i%3 ? .8 : .71), mark(.91), r*(i%3 ? .018 : .03), 0x263c59, 6)
    }
    beam(face(0, 0, .109), face(-r*.4, r*.35, .109), r*.048, 0x2e4057)
    beam(face(0, 0, .127), face(r*.64, r*.37, .127), r*.034, 0x2e4057)
    ball(...face(0,0,.16), r*.07,r*.07,r*.07,0xcd543c)
  }

  function vacantLot() {
    box(19.75, -.04, -.25, 20.5,.12,17.5, 0xeac481)
    // Weathered boards, cross rails and a pair of open entrances.
    function fence(x, z, length, alongZ = false) {
      function plank(u, y, v, w, h, d, color, tilt = 0) {
        if (alongZ) box(x+v,y,z+u,d,h,w,color,-tilt)
        else box(x+u,y,z+v,w,h,d,color,0,0,tilt)
      }
      const n = Math.ceil(length/.305), pitch = length/n
      const timber = [0xb57b4f,0xa06a49,0xbc865e,0xd19867,0xac764b,0xc78e60]
      for (let i=0; i<n; ++i) {
        const u = (i+.5)*pitch, h = 1.71 + .22*rand() - (i%17===5 ? .17 : 0)
        plank(u,h/2,0,pitch-.009,h,.066,timber[Math.floor(rand()*timber.length)],(rand()-.5)*.022)
        if (i%3===0) plank(u+.055,h-.28,.035,.012,.4,.005,0x98613e)
      }
      for (let y of [.38,1.37]) plank(length/2,y,-.075,length,.095,.095,0x855233)
      for (let j=0; j<=Math.ceil(length/2.4); ++j)
        plank(length*j/Math.ceil(length/2.4),.97,-.1,.131,1.94,.129,0x805237)
      block(x+(alongZ?0:length/2),z+(alongZ?length/2:0),alongZ ? .25 : length,alongZ?length:.25,1.89)
    }
    fence(9.69,-8.79,20.12)
    fence(9.69,-8.79,11.83,true)
    fence(29.81,-8.79,17.04,true)
    fence(9.69,8.25,7.4)
    fence(22.38,8.25,7.43)
    tree(13.95,-3.65,7.3)

    // Spun profiles form a continuous hollow bore and chamfered rims at both ends.
    function pipe(x, y) {
      const shell = (profile, color) => mesh(
        new THREE.LatheGeometry(profile.map(([radius,z])=>new THREE.Vector2(radius,z)),48),
        x,y,-2.3,color,pi/2)
      const lip = 1.625, outer = .929, inner = .747
      shell([[outer,-1.59],[outer,1.59]],0xb5b7b6)
      shell([[inner,1.58],[inner,.92],[inner,-.92],[inner,-1.58]],0x76818a)
      for (const dir of [-1,1]) {
        const rim = [[outer,1.59],[.898,lip],[.771,lip],[inner,1.58]].map(([r,d])=>[r,d*dir])
        shell(dir>0 ? rim : rim.reverse(),0xe2dfd5)
        const seam = [[.932,1.46*dir],[.932,1.5*dir]]
        shell(dir>0?seam:seam.reverse(),0x9ca5ab)
      }
    }
    pipe(19.065,.955)
    pipe(20.935,.955)
    pipe(20,2.567)
    block(20,-2.3,3.69,3.24,1.88)
    block(20,-2.3,1.87,3.24,3.5)
    // A baseball forgotten beside the stack.
    ball(17.72,.088,.4,.069,.069,.069,0xfff6e6)
    for (let dz of [-.028,.028]) cyl(17.72,.088,.4+dz,.064,.064,.009,0xc7513f,12,pi/2)

    for (let j=0; j<4; ++j) {
      const x=27.87+.94*(j%2), z=-4.2+Math.floor(j/2)*1.06
      const c=[0x8d8077,0x596e76,0xb45236,0x3582a7][j]
      cyl(x,.585,z,.399,.399,1.13,c,24)
      for (let y of [.066,.43,.87,1.14]) cyl(x,y,z,.414,.414,.041,0x697a80,24)
      cyl(x,1.16,z,.376,.376,.028,c,24)
      cyl(x+.23,1.19,z,.051,.051,.051,0x504846)
    }
    block(28.34,-3.66,1.84,1.93,1.18)
    for (let j=0; j<5; ++j) for(let i=0; i<3; ++i)
      box(12.25+rand()*.24,.14+j*.174,-.62+i*.32,3.16+rand()*.5,.165,.29,
        [0x92623d,0xbf8a54,0xd6a264,0xa46e46][(i+j)%4],0,rand()*.038)
    block(12.38,-.3,3.5,1.01,.97)
    // Thin grass and bare ochre patches break up the sand around the edges.
    for (let j=0; j<83; ++j) {
      const x=10.38+18.71*rand(), z=-8.05+15.36*rand()
      const grass = z< -6.4 || x>27 || (x<12.85&&z<2.7) || (z>6.1&&abs(x-20)>3.6)
      const r=(grass ? .73 : .55)*rand()+.13
      patch(ellipse(x,z,r,r*.53,8),.024+j*.000035,grass?0xbaca6d:(j%2?0xe0b779:0xf1cf91))
      if (grass) for(let i=-1;i<=1;i++) {
        const u = x+i*.074
        tri([u-.066,.031,z],[u+.067,.031,z],[u+.141*i,.14+.24*rand(),z+.074],i===0?0x76a343:0x96b753)
      }
    }
    for(let u of [10.9,12.1,14.7,23.25,24.35,26.6,29]) bush(u,-8.17,.46+.4*rand())
    for(let v of [1.7,2.7,5.3,6.2,7.45]) bush(29.24,v,.61)
    for (let u of [11,14.5,23.41,27]) flowers(u,8.45,1.3)
  }

  function school() {
    const ivory=0xffefbb, apricot=0xe4b568, cream=0xfffcdf, blue=0x427bae, navy=0x42617b
    box(-32.5,-.03,-27.25,39,.1,23.5,0xeac282)
    box(-32.5,.028,-29.62,38.8,.013,2.1,0xe4d7bf)
    const x=-29, z=-34.37
    box(x,5.08,z,28.75,10.12,7.34,ivory)
    block(x,z,28.78,7.38,10.14)
    box(x,.22,z,29,.44,7.52,0xb0a797)
    // Recessed blue classroom windows and sunshades around all four sides.
    for (let row=0; row<3; ++row) {
      const y=2.01+row*3.23
      box(x,y+1.45,z,29.22,.16,7.84,apricot)
      box(x,y+1.53,z,29.36,.124,7.95,cream)
      for (const side of [-1,1]) {
        const pane = (u,offset,v,w,h,d,c) => box(x+u,y+offset,z+(3.67+v)*side,w,h,d,c)
        for (let bay=-3;bay<=3;++bay) {
          if(bay===0 && side===1 && row===0) continue
          const u=bay*4
          pane(u,0,.021,3.67,1.89,.086,navy)
          pane(u,0,.077,3.49,1.72,.04,(bay+row)%2 ? blue : 0x528bc3)
          pane(u,.66,.104,3.47,.388,.026,0x72bde1)
          for(let j of [-1,0,1]) pane(u+j*.88,0,.132,.055,1.84,.064,cream)
          pane(u,.415,.135,3.59,.056,.062,cream)
          pane(u,-.977,.095,3.76,.13,.31,cream)
        }
        for (let i of [-1,1]) {
          box(x+side*14.386,y,z+i*1.59,.09,1.87,2.55,navy)
          box(x+side*14.439,y,z+i*1.59,.056,1.7,2.41,blue)
          box(x+side*14.49,y,z+i*1.59,.055,1.7,.06,cream)
          box(x+side*14.49,y+.44,z+i*1.59,.055,.06,2.41,cream)
        }
      }
    }
    for(let j=-3.5; j<4; j+=1) box(x+j*4,5.23,-30.53,.23,9.97,.296,cream)
    box(x,10.26,z,29.53,.32,8.04,cream)
    box(x,10.444,z,29.36,.067,7.97,0x94a1ab)
    for (let j of [-1,1]) {
      const edgeZ=z+j*3.74, edgeX=x+j*14.29
      for(let y of [10.56,11.23]) {
        box(x,y,edgeZ,28.61,.056,.056,navy)
        box(edgeX,y,z,.056,.056,7.5,navy)
      }
      for (let u=0;u<=18;u++) box(x+(u-9)*1.587,10.87,edgeZ,.052,.824,.052,navy)
      for (let u=-2;u<=2;u++) box(edgeX,10.87,z+1.45*u,.052,.824,.052,navy)
    }
    box(x,11.83,-32.04,3.75,3.26,3.24,ivory)
    box(x,13.51,-32.04,4.14,.179,3.62,cream)
    clock(x,11.94,-30.37,1.207)
    box(x,1.43,-30.603,4.8,2.87,.28,navy)
    for(let n=0;n<4;n++) {
      const u=x+(n-1.5)*1.14
      box(u,1.347,-30.44,1.039,2.3,.05,0x325d85)
      box(u,1.144,-30.396,1.063,.078,.066,0xbdcdd3)
      box(u,.447,-30.396,1.063,.53,.067,0x97aab6)
    }
    for(let u of [-2.56,2.56]) box(x+u,1.51,-29.883,.365,3,.58,cream)
    box(x,3.082,-30,5.95,.27,2.14,cream)
    box(x,.108,-29.78,5.92,.19,1.5,0xc5c4b9)
    block(x,-30.07,5.47,1.26,3.27)

    // Lane markings on the dirt track.
    function track(radius) {
      const points=[]
      for(let i=0;i<=28;i++) points.push([-21.7+radius*sin(i*pi/28),-23.03-radius*cos(i*pi/28)])
      for(let i=0;i<=28;i++) points.push([-36.3-radius*sin(i*pi/28),-23.03+radius*cos(i*pi/28)])
      return points
    }
    for (const r of [3.09,3.97,4.85]) patch(track(r),.037,0xfffbef,track(r-.079))
    for(let i=0;i<4;i++) box(-25+i*.95,.038,-19.08,.077,.009,1.77,0xfffbef)

    // Small fenced pool, tiled lip, lane ropes and two curved ladder handles.
    const px=-47.78,pz=-29.71
    box(px,.097,pz,7.42,.148,16.66,0xcedbd9)
    box(px,.181,pz,6.41,.051,15.45,0x43c2e9)
    block(px,pz,7.49,16.72,1.54)
    for(let j of [-1,1]){
      box(px+j*3.32,.212,pz,.251,.148,15.85,cream)
      box(px,.212,pz+j*7.82,6.72,.148,.26,cream)
      for(let n=0;n<22;n++)
        box(px+j*1.086,.257,pz-7.3+n*.69,.08,.073,.683,n%2 ? 0xff6549:cream)
    }
    for(let n=-1;n<=1;n++)
      box(px+n*2.143,.209,pz,.108,.012,14.56,0x2c95c6)
    for(let i=0;i<21;i++)
      box(px-2.9+rand()*5.81,.222,pz-7.55+rand()*15.1,.13+rand()*.45,.006,.035,0xaff2fa)
    for(let a of [-.37,.37]){
      const geometry=new THREE.TorusGeometry(.289,.038,6,12,pi)
      mesh(geometry,px+a,.712,pz+7.74,0xc1ced6,0,pi/2)
      for(let t of [-.29,.29]) cyl(px+a,.454,pz+7.74+t,.038,.038,.624,0xb8c6c9)
    }
    for(let sign of [-1,1]) {
      for(let j=0;j<=14;j++) cyl(px+sign*3.718,.841,pz-8.32+j*1.19,.033,.033,1.686,0x43858c,8)
      for(let j=0;j<=6;j++) cyl(px-3.72+j*1.24,.841,pz+sign*8.33,.033,.033,1.686,0x43858c,8)
      for(let h of [.72,1.6]){
        box(px+sign*3.718,h,pz,.06,.063,16.67,0x43858c)
        box(px,h,pz+sign*8.33,7.47,.063,.06,0x43858c)
      }
    }
    for(let [u,v] of [[-24.32,-15.94],[-19.68,-15.94]]) {
      box(u,1.014,v,.734,2.004,.784,0xbcb5a7)
      box(u,2.074,v,.851,.165,.896,0xe3dbcd)
      block(u,v,.84,.82,2.15)
    }
    for(let [a,b] of [[-51.96,-24.5],[-19.6,-13.1]]) {
      box((a+b)/2,.276,-15.98,b-a,.49,.77,0xc6bba8)
      box((a+b)/2,.787,-15.98,b-a,.693,.863,0x70a748)
      block((a+b)/2,-15.98,b-a,.891,1.12)
      for(let u=a+.62;u<b;u+=1.19) bush(u,-15.98,.565,.534)
    }
    for (const [u,v] of [[-50,-18.68],[-46.34,-18.45],[-14.7,-18.38],[-14.74,-28.6]]) tree(u,v,4.67)
    for (const u of [-39.86,-35.22,-22.9,-18.31]) flowers(u,-29.88,3.37)
    const pole=-15.68
    cyl(pole,3.89,-24.88,.046,.086,7.78,0x94a3ae)
    ball(pole,7.816,-24.88,.116,.116,.116,0xe5bc65)
    block(pole,-24.88,.23,.23,7.79)
    const corner=(u,v) => [pole-u,7.58-v-.133*sin(u*3),-24.88+.152*sin(u*4)]
    for(let i=0;i<12;i++) {
      const a=i*.16, b=a+.16
      tri(corner(a,0),corner(a,1.22),corner(b,0),0x449de1)
      tri(corner(b,0),corner(a,1.22),corner(b,1.22),0x449de1)
    }
    box(-32.5,.448,-38.788,38.95,.861,.366,0xd7cfc0)
    block(-32.5,-38.788,38.95,.366,.879)
  }

  function park() {
    const cx=31, cz=30, rx=13, rz=9.68
    const lawn=0x9ac754, sand=0xf1d594, stone=[0xb5aba0,0x968f84,0xccc0aa,0xaaa79a]
    box(30,-.04,30,40,.12,30,lawn)
    const oval=(a,b)=>ellipse(cx,cz,a,b,92)
    patch(oval(16.73,13.06),.032,sand,oval(14.31,10.87))
    box(14,.037,30,8,.008,2.88,sand)
    box(48,.037,30,4,.008,2.6,sand)
    box(31,.037,17.16,2.6,.008,4.32,sand)
    box(31,.037,42.84,2.6,.008,4.32,sand)
    patch(oval(rx+.21,rz+.21),.045,0x9ce1cc)
    patch(oval(rx-.56,rz-.56),.051,0x54ccc7)
    patch(oval(rx-1.47,rz-1.47),.056,0x33b6c4)
    patch(oval(5.13,4.82),.062,0x57cfc6)
    patch(oval(4.27,4.06),.133,0xaed25d)
    patch(oval(3.56,3.33),.15,sand)
    floor(26.9,35.15,26.05,33.95,.15)
    // Slice the lake around the island, leaving a clear pedestrian corridor through the west half.
    for(let i=0;i<48;i++) {
      const dz=rz*2/48, v=-rz+(i+.5)*dz
      const edge=rx*sqrt(1-(v/rz)**2)
      // Keep the jetty on the south shore accessible from the circular path.
      const island=v>7.2 ? 1.92 : 4.03*sqrt(Math.max(0,1-(v/3.73)**2))
      for(const s of [-1,1]) {
        if(s<0 && abs(v)<1.3) continue
        block(cx+s*(edge+island)/2,cz+v,edge-island,dz+.008)
      }
    }
    for(let ring of [0,1]) {
      const count=ring?45:108
      for(let i=0;i<count;i++){
        const t=tau*i/count, x=cx+(ring?4.07:rx)*cos(t),z=cz+(ring?3.94:rz)*sin(t)
        if(x<cx && abs(z-cz)<1.77) continue
        if(!ring && z>cz && abs(x-cx)<2.23) continue
        const size=ring ? .28 : .36
        ball(x,.048,z,size+rand()*.134,.152+rand()*.174,size+.052*rand(),stone[i%4])
        if(i%4===2 && abs(z-cz)>1.94) {
          const t2=ring?-.36:.44
          bush(x+t2*cos(t),z+t2*sin(t),.38+.26*rand(),ring ? .125 : .02)
        }
      }
    }
    for(let i=0;i<115;i++) {
      const t=rand()*tau,r=.49+rand()*.45,u=r*rx*cos(t),v=r*rz*sin(t)
      if(u<0 && abs(v)<1.54) continue
      const l=.21+rand()*.86
      patch([[cx+u-l/2,cz+v],[cx+u,cz+v-.024],[cx+u+l/2,cz+v],[cx+u,cz+v+.038]],
         .075+i*.000021,i%3===0?0xc4f5f7:0x82e1df)
    }
    // A footbridge with a walkable curved deck, wood planks, posts and brass finials.
    const start=17.31,end=27.79,length=end-start
    const height=x=>.077+.071*((x-start)/length)+.833*sin(pi*(x-start)/length)
    floor(start,end,28.635,31.365,height)
    const red=0xbd352a, vermilion=0xe74a30
    for(let i=0;i<44;i++) {
      const a=start+i*length/44,b=a+length/44,h=height(a),h2=height(b),slope=Math.atan2(h2-h,b-a)
      box((a+b)/2,(h+h2)/2-.075,30,Math.hypot(b-a,h2-h)+.006,.144,2.79,
         [0xd19056,0xe2a16d,0xd89860,0xdf9962][i%4],0,0,slope)
    }
    for(const z of [28.724,31.276]) {
      block((start+end)/2,z,length+.16,.159,2.105)
      for(let i=0;i<=22;i++){
        const x=start+length*i/22,y=height(x)
        const heavy=!(i%2)
        box(x,y+.469,z,heavy ? .139 : .073,heavy?1.223:.904,heavy ? .139 : .073,red)
        if(heavy){
          box(x,y+1.081,z,.178,.063,.178,0x693b2c)
          ball(x,y+1.137,z,.071,.079,.071,0xf5bf58)
        }
        if(i<22){
          const x2=x+length/22, y2=height(x2)
          for(const h of [-.071,.36,.961])
            beam([x,y+h,z],[x2,y2+h,z],h===.36 ? .041 : .078,h<0?red:vermilion,8)
        }
        if(i===4 || i===18) {
          cyl(x,y*.5,z,.185,.251,y,0x92715a)
          cyl(x,.16,z,.318,.369,.25,0xb6a98e)
        }
      }
    }
    // Four-sided clock tower, open below the clock faces.
    const ivory=0xffecc6,trim=0xd6a774
    for(let [y,size,h,color] of [[.236,2.11,.214,0xb7a597],[.435,1.8,.219,0xe4c18d],[.611,1.68,.188,ivory],
      [4.136,1.87,.211,trim],[4.336,2.14,.21,ivory],[5.366,1.942,1.97,ivory],[6.391,2.17,.134,trim],[6.522,2.46,.176,0xed6f41]])
      box(32,y,30,size,h,size,color)
    block(32,30,2.1,2.1,7.98)
    for (let dx of [-1,1]) for(let dz of [-1,1]) {
      box(32+dx*.628,2.369,30+dz*.628,.301,3.39,.301,ivory)
      box(32+dx*.628,.779,30+dz*.628,.395,.254,.395,trim)
      box(32+dx*.628,3.849,30+dz*.628,.395,.419,.395,trim)
    }
    for(let i=0;i<4;i++) {
      const t=i*pi/2
      clock(32+sin(t),5.36,30+cos(t),.765,t)
      const tip=[32,7.59,30]
      const corner=a=>[32+1.78*sin(a),6.6,30+1.78*cos(a)]
      tri(corner(t-pi/4),corner(t+pi/4),tip,i%2?0xd44630:0xe8502b)
      beam(corner(t-pi/4),tip,.048,0xff9465)
    }
    cyl(32,7.783,30,.027,.063,.497,0xd8aa53)
    ball(32,8.05,30,.118,.118,.118,0xffcc56)
    for(let v of [27.5,32.5]) {
      flowers(31.42,v,2.47)
      bush(33.2,v,.532,.12)
    }

    function bench(x,z,dir) {
      block(x,z,2.24,.678,1)
      for(const u of [-.84,.84]){
        for(const w of [-.22,.22]) box(x+u,.232,z+w,.074,.426,.091,0x374f52)
        box(x+u,.397,z,.088,.076,.634,0x374f52)
        box(x+u,.719,z-dir*.277,.073,.694,.093,0x374f52)
      }
      for(let j of [-1,0,1]) {
        box(x,.457,z+j*.185,2.243,.062,.164,0xc68146)
        box(x,.795+j*.159,z-dir*.216,2.243,.132,.063,0xe49b52)
      }
    }
    bench(20.17,19.45,1)
    bench(20.17,40.58,-1)
    bench(36.72,43,-1)
    bench(40.18,18.27,1)

    // A landing and two little wooden rowing boats on the south bank.
    for(let i=0;i<10;i++) box(31,.219,37.29+i*.334,3.88,.152,.323,i%2?0xc58b58:0xd49c66)
    floor(29.06,32.94,37.13,40.46,.295)
    for(let u of [-1.79,1.79]) for(let v of [37.48,39.86]) {
      cyl(31+u,.334,v,.12,.154,.655,0x845535)
      cyl(31+u,.657,v,.13,.13,.043,0xd7b381)
    }
    function boat(x,z,color) {
      const hull=[[0,-1.286],[.513,-.76],[.64,-.077],[.51,1.094],[-.51,1.094],[-.64,-.077],[-.513,-.76]]
      const bottom=hull.map(([u,v])=>[x+u*.74,z+v*.884])
      patch(bottom,.138,0xb08051)
      for(let i=0;i<hull.length;i++) {
        const j=(i+1)%hull.length
        const point=(n,top)=>top?[x+hull[n][0],n===0?.596:.454,z+hull[n][1]]:[bottom[n][0],.138,bottom[n][1]]
        tri(point(i,true),point(i,false),point(j,true),color)
        tri(point(j,true),point(i,false),point(j,false),color)
        beam(point(i,true),point(j,true),.047,0xfffbee)
      }
      for(let v of [-.61,.645]) box(x,.37,z+v,1.061,.079,.279,0xfad89f)
    }
    boat(30.12,35.928,0x2676bb)
    boat(31.893,35.951,0xde5644)

    for(let [u,v,h] of [[12.3,17.9,5],[17.3,17.3,6],[23.5,16.9,5.3],[27.4,16.45,4.7],
        [35.63,16.57,5.85],[42.7,17.7,6.87],[47.62,19.67,6.5],[48.35,24.96,5.1],[48.4,34,6.91],
        [46.85,38.57,5.43],[42.52,42.2,6.9],[34.1,43.18,4.67],[26.21,43.4,5.35],[22.55,42.54,5.46],
        [17.29,42.5,6.3],[11.86,39.47,6.11],[12.79,34.18,5.2],[12.31,24.91,6.05]])
      tree(u,v,h,.021,v>37&&u>40 || u<18&&v<26)
    for(const [u,v] of [[13.6,22.4],[26,16.74],[37.26,16.34],[44,19.1],[41.89,41.13],
       [25.38,42.65],[15.8,39.33],[12.37,36.25]]) flowers(u,v,3.761)
    for(let v of [21.6,25.8,34.04,37.42]) flowers(48.677,v,2.73,'z')
  }
  vacantLot()
  school()
  park()
}
