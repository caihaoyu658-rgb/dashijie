import * as THREE from 'three'

export function hill(k) {
  const { tree, puff, cyl, box, ball, beam, block, mesh, floor, tri } = k
  const { PI, sin, cos, max, min, abs, hypot } = Math
  const clamp = x => max(0,min(1,x))
  const smooth = x => clamp(x)**2*(3-2*clamp(x))
  const mix = (a,b,t) => a+(b-a)*t
  let seed=78145
  const random = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296

  // Heights along the centre of the winding trail. The shrine sits on a level shelf.
  const path = new THREE.CatmullRomCurve3([
    [-13.2,.023,-52.35],[-15.3,.128,-51.61],[-17.24,.52,-50.46],
    [-18.66,1.44,-47.62],[-20.81,2.56,-46.39],[-23.15,3.82,-46.87],
    [-24.4,4.81,-48.5],[-24.4,6.16,-50.76],[-24.4,6.18,-51.81],
    [-25.05,6.18,-52.83],[-27.64,6.52,-53.29],[-29.03,7.06,-57.61],
    [-31.36,7.62,-60.22],[-34.98,8.26,-61.35],[-39.01,8.92,-61.36],
    [-43.03,9.56,-60.73],[-46.37,10.35,-58.97],[-47.14,11.03,-56.69],
    [-45.88,11.67,-54.35],[-42.62,11.97,-52.43],[-38.7,12.02,-51.9]
  ].map(p=>new THREE.Vector3(...p)))
  const line = path.getSpacedPoints(192)
  function nearest(x,z) {
    let dist = Infinity, y = 0
    for(let i=1;i<line.length;i++) {
      const a=line[i-1], b=line[i], dx=b.x-a.x, dz=b.z-a.z
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz))
      const d=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2
      if(d<dist) {dist=d; y=mix(a.y,b.y,t)}
    }
    return {d:Math.sqrt(dist),y}
  }
  function altitude(x,z) {
    const r=(abs((x+39)/24.86)**2.36+abs((z+54.25)/14.58)**2.36)**(1/2.36)
    const undulation=.023*sin(.55*x+.16*z)*cos(.37*z)+.013*sin(.92*z-.13*x)
    const slope=smooth((1-r+undulation)/.72)
    const trail=nearest(x,z)
    const h=mix(slope*12,trail.y,1-smooth((trail.d-1.15)/2.86))
    const shelf=hypot(max(0,abs(x+24.4)-2.15),max(0,abs(z+54.24)-3.41))
    const edge=min(x+64,-14-x,z+69,-39.5-z)
    return .017+mix(h,6.18,1-smooth(shelf/2.17))*smooth(edge/1.39)
  }

  // Rendering and character movement use the very same triangulation.
  const nx=120,nz=72,dx=50/nx,dz=29.5/nz
  const heights=[],vertices=[],indices=[]
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
    const x=-64+i*dx,z=-69+j*dz,h=altitude(x,z)
    heights.push(h)
    vertices.push(x,h,z)
    const a=i+j*(nx+1)
    if(i<nx&&j<nz) indices.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)
  }
  function ground(x,z){
    const u=clamp((x+64)/50)*nx,v=clamp((z+69)/29.5)*nz
    const i=min(nx-1,Math.floor(u)),j=min(nz-1,Math.floor(v)),a=i+j*(nx+1)
    const p=u-i,q=v-j
    if(p+q<=1) return heights[a]*(1-p-q)+heights[a+1]*p+heights[a+nx+1]*q
    return heights[a+nx+2]*(p+q-1)+heights[a+1]*(1-q)+heights[a+nx+1]*(1-p)
  }
  floor(-64,-14,-69,-39.5,ground)
  function surface(positions,faces,color) {
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    mesh(geo,0,0,0,color)
  }
  surface(vertices,indices,0x8fc849)
  const trailPoints=[],trailFaces=[]
  for(let i=0;i<line.length;i++){
    const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)]
    const length=hypot(b.x-a.x,b.z-a.z)
    const w=1.03+.051*sin(i*.43)+.028*cos(i*1.1)
    for(let j=0;j<=8;j++){
      const offset=w*(j/4-1),x=min(-14.009,line[i].x+offset*(a.z-b.z)/length)
      const z=line[i].z+offset*(b.x-a.x)/length
      trailPoints.push(x,ground(x,z)+.033,z)
      const v=i*9+j
      if(i<line.length-1&&j<8) trailFaces.push(v,v+1,v+9,v+1,v+10,v+9)
    }
  }
  surface(trailPoints,trailFaces,0xeac281)

  // Crooked little guide posts and rails on the outside of the bend.
  function fence(start,end,side) {
    let previous
    for(let i=start;i<=end;i+=5){
      const a=line[i-1],b=line[i+1],r=side*1.32/hypot(b.x-a.x,b.z-a.z)
      const x=line[i].x+(a.z-b.z)*r,z=line[i].z+(b.x-a.x)*r,y=ground(x,z)
      cyl(x,y+.345,z,.075,.107,1.061,0x865833,8)
      cyl(x,y+.875,z,.076,.076,.023,0xd4aa6f,8)
      if(previous) for(let h of [.344,.712]) beam([x,y+h,z],[previous.x,previous.y+h,previous.z],.054,0xb17e49)
      previous={x,y,z}
    }
  }
  fence(13,43,-1)
  fence(97,147,1)

  const red=0xca3922,lacquer=0xea5330,dark=0x2f3540,oak=0x805237
  function shrine() {
    const x=-24.4,z=-56.14,y=6.197,t=-51.2
    box(x,y+.013,-54.09,3.952,.046,5.671,0xeac68c)
    for(let i=0;i<6;i++) box(x,y+.049,t-i*.62,1.32,.048,.576,i%2?0xc4b8a7:0xcec3ad)
    for(let s of [-1,1]){
      const u=x+s*1.446
      cyl(u,y+.136,t,.279,.333,.285,0x9f9b91)
      cyl(u,y+1.832,t,.159,.201,3.336,lacquer,16)
      cyl(u,y+.456,t,.211,.221,.424,dark)
      cyl(u,y+3.32,t,.218,.174,.103,dark)
      block(u,t,.522,.522,3.63)
    }
    box(x,y+2.72,t,3.989,.199,.181,red)
    box(x,y+3.079,t,.234,.545,.179,red)
    for(let i=-5;i<=5;i++){
      const h=.151*(i/5)**2
      box(x+i*.462,y+3.501+h,t,.489,.211,.327,lacquer,0,0,i*.026)
      box(x+i*.462,y+3.659+h,t,.489,.137,.426,dark,0,0,i*.026)
    }
    // Braided rope and folded paper streamers.
    for(let i=-5;i<5;i++){
      const cord=n=>[x+.268*n,y+2.31+.222*(n/5)**2,t+.046]
      beam(cord(i),cord(i+1),.036,0xe1b674)
      if(i%2===0){
        const [a,b,c]=cord(i)
        box(a,b-.076,c,.085,.166,.017,0xfff6e2,0,0,.39)
        box(a+.035,b-.198,c,.093,.148,.017,0xfff6e2,0,0,-.22)
      }
    }
    // Timber sanctuary on a stepped stone plinth.
    box(x,y+.182,z,3.529,.356,2.48,0xb5b0a3)
    box(x,y+.368,z+.16,3.618,.143,2.411,oak)
    for(let i=0;i<3;i++) box(x,y+.065+i*.104,z+1.918-i*.28,1.722,.135,.303,0xb9b2a6)
    block(x,z+.253,3.504,2.882,3.65)
    box(x,y+1.549,z,2.857,2.287,1.954,0xffe3a8)
    for(let i of [-1,1]){
      box(x+i*.543,y+1.437,z+1.013,1.051,1.931,.133,0x6b3c29)
      for(let j=0;j<6;j++) box(x+i*(.101+j*.165),y+1.468,z+1.098,.079,1.768,.055,0xac6736)
      for(let v of [-.997,1.011]) box(x+i*1.402,y+1.551,z+v,.212,2.31,.201,red)
      for(const h of [.579,1.047,2.38]) box(x+i*.561,y+h,z+1.104,1.117,.124,.125,red)
      for(const v of [-.472,.12,.62]) box(x+i*1.443,y+1.55,z+v,.13,2.174,.126,oak)
      box(x+i*.982,y+3.149,z,2.232,.227,3.039,dark,0,0,-i*.448)
      box(x+i*.982,y+3.069,z+1.493,2.231,.23,.116,lacquer,0,0,-i*.448)
      for(let n=0;n<=8;n++)
        box(x+i*.982,y+3.271,z-1.4+n*.35,2.226,.072,.084,0x424656,0,0,-i*.448)
      tri([x-1.56,y+2.574,z+i],[x+1.56,y+2.574,z+i],[x,y+3.67,z+i],0xb96335)
    }
    box(x,y+2.604,z,3.823,.24,2.566,lacquer)
    box(x,y+3.686,z,.193,.158,3.478,dark)
    ball(x,y+2.326,z+1.27,.155,.149,.155,0xd99a38)
    cyl(x,y+1.708,z+1.27,.028,.043,1.033,0xdda960,8)
    for(let v of [-1,1]){
      const u=x+v*1.4,w=z+1.96
      cyl(u,y+.446,w,.126,.18,.76,0x868985,6)
      cyl(u,y+.806,w,.303,.202,.165,0xabaab0,6)
      box(u,y+1.036,w,.321,.387,.329,0xffde89)
      cyl(u,y+1.347,w,.113,.431,.248,0x666b6b,6)
      ball(u,y+1.49,w,.1,.148,.1,0x918b7f)
      block(u,w,.36,.36,1.697)
    }
  }
  shrine()

  // A broad old tree, open towards the overlook to the south-east.
  const summitX=-40.2,summitZ=-55.4
  const top=ground(summitX,summitZ)
  tree(summitX,summitZ,10.68,top)
  cyl(summitX,top+1.544,summitZ,.504,.79,3.181,oak,12)
  block(summitX,summitZ,1.308,1.298,6.32)
  for(let i=0;i<10;i++){
    const a=2*PI*i/10,x=summitX+cos(a)*2.813,z=summitZ+sin(a)*2.813
    const h=top+4.67+.92*sin(i*4)
    beam([summitX,top+2.316,summitZ],[x,h,z],.215,0x885439)
    beam([summitX,top+.52,summitZ],[(summitX+x)*.5,top+.01,(summitZ+z)*.5],.176,oak)
    puff(x,h+1.376,z,2.142,1.927,2.124,i%2?0x4f9939:0x62aa3a)
  }
  const forest=[]
  for(let n=0;n<520 && forest.length<30;n++){
    const x=-61+44*random(),z=-66.2+23.83*random(),h=3.74+2.18*random()
    if(nearest(x,z).d<2.33 || hypot(x+40.2,z+55.4)<6.28) continue
    if(x>-28.1&&x< -20.6&&z> -59.28&&z< -48.31) continue
    if(x> -42.9&&x< -24.4&&z> -53.62&&z< -44.1) continue
    if(forest.some(([u,v])=>hypot(u-x,v-z)<3.65)) continue
    forest.push([x,z])
    const y=ground(x,z)
    tree(x,z,h,y-.143)
    cyl(x,y-.281,z,h*.047,h*.066,.963,oak,8)
  }
  for(let n=0;n<158;n++){
    const x=-62.97+47.85*random(),z=-67.9+27.26*random(),r=.42+.57*random()
    if(nearest(x,z).d<1.68 || hypot(x+40.2,z+55.4)<5.94) continue
    if(x>-27.69&&x< -21.25&&z> -58.61&&z< -49.62) continue
    const y=ground(x,z)
    puff(x,y+.158,z,r,.86*r,r*.914,n%3 ? 0x68ae40 : 0x487f3d)
    puff(x,y+r*.466,z,.73*r,.73*r,.59*r,0x90c741,true)
  }
  for(let i=0;i<185;i++){
    const x=-47.46+14.11*random(),z=-59.26+10.42*random(),h=ground(x,z)
    if(h<10.92||nearest(x,z).d<1.142||hypot(x+40.2,z+55.4)<1.05) continue
    for(const s of [-1,1]) tri([x-.068,h-.024,z],[x+.072,h-.015,z],[x+s*.127,h+.133+.166*random(),z+.079],0x6ca837)
    if(i%2) puff(x,h+.214,z,.086,.068,.086,[0xfffce2,0xffcc48,0xff95a9][i%3],true)
  }
}
