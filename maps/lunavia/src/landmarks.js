import * as T from 'three'
import { landmarkMaterial, finish as M } from './landmarkFinish.js'
import { towers, towerLevel, radiusAt, storeyHeight, towerRoom, foyer, galleryEntry } from './landmarkRooms.js'
export { towers, towerLevel, roomSolids, obstacle, galleryEntry, galleryFloor } from './landmarkRooms.js'

const { sin, cos, PI, hypot, pow, max, min, exp } = Math
const TAU = PI * 2
const point = (x, y, z) => new T.Vector3(x, y, z)
const tint = hex => new T.Color(hex)
const blend = (a, b, t) => tint(a).lerp(tint(b), Math.min(1, Math.max(t, 0.0)))
const mix = (a, b, t) => a.clone().lerp(b, t)
const shift = (p, dy) => point(p.x, p.y + dy, p.z)

// Each building has a single static mesh. Light gradients and dark joints are
// baked into its vertices so that even the small mullions need no draw calls.
function builder(scene, name, origin, occupied, yaw=0) {
  const positions = [], colors = [], indices = [], panels=[]
  let kind=M.solid, floor=-1
  function coat(value,level=-1){
    kind=value
    floor=level
  }
  function quad(a, b, c, d, c1, c2 = c1, c3 = c2, c4 = c1) {
    const i = positions.length / 3
    for (const p of [a, b, c, d]) positions.push(p.x, p.y, p.z)
    panels.push(0,0,kind,floor,1,0,kind,floor,1,1,kind,floor,0,1,kind,floor)
    for (const col of [c1, c2, c3, c4]) {
      const {r, g, b} = typeof col === 'number' ? tint(col) : col
      colors.push(r, g, b)
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function tube(path, color, width, steps, sides = 5) {
    let prev
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, pos = path(t)
      const dir = path(min(1, t + .001)).sub(path(max(0, t - .001))).normalize()
      const ax = dir.clone().cross(Math.abs(dir.y) < .97 ? point(0,1,0) : point(0,0,1)).normalize()
      const up = dir.clone().cross(ax)
      const ring = []
      for (let j = 0; j < sides; j++) {
        const a = TAU * j / sides
        ring.push(pos.clone().addScaledVector(ax, width * cos(a)).addScaledVector(up, width * sin(a)))
      }
      if (prev) {
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          quad(prev[j], prev[k], ring[k], ring[j], color)
        }
      }
      prev = ring
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('panel', new T.Float32BufferAttribute(panels, 4))
    geo.setIndex(indices)
    const mesh = new T.Mesh(geo, landmarkMaterial(occupied))
    mesh.name = name
    mesh.position.copy(origin)
    mesh.rotation.y=yaw
    scene.add(mesh)
    return mesh
  }
  return { quad, tube, finish, coat }
}

function gallery(scene, glow, random) {
  const { quad, tube, finish, coat } = builder(scene, 'Lunavia • gallery', point(0, 2.5, 0))
  const plinth = 1.5
  const step = (a, i, y) => point((34 + i * .325) * cos(a), y, (25.25 + i * .4) * sin(a))
  coat(M.stone)
  // The lower steps flare gently towards the south esplanade.
  for (let i = 0; i < 9; i++) {
    const y = plinth - i / 6
    for (let j = 0; j < 96; j++) {
      const a = TAU * j / 96, b = TAU * (j + 1) / 96
      const top = step(a,i,y), end = step(b,i,y)
      const warm = (i === 0 || i === 8) && j % 4 !== 3
      quad(top, end, shift(end, -.17), shift(top, -.17), warm ? 0xffe6b1 : 0x604944, warm ? 0xffe6b1 : 0x604944, 0x705142, 0x705142)
      const col = j % 2 === 0 ? 0xaa99a1 : 0xb8a6a9
      if (i === 0) {
        const light = 0xfeb663
        const paver = (angle, radius) => point(34*cos(angle)*radius, y, 25.25*sin(angle)*radius)
        for (let k = 0; k < 7; k++) {
          const outer = 1-k*.045, inner = outer-.045
          const start = paver(a,outer), stop = paver(a+.0016,outer)
          const topColor = blend(col,light,k*.16), bottomColor = blend(col,light,(k+1)*.16)
          const seam = 0x675861
          quad(start,stop,paver(a+.0016,inner),paver(a,inner),seam)
          quad(stop,paver(b,outer),paver(b,outer-.0013),paver(a+.0016,outer-.0013),seam)
          quad(paver(a+.0016,outer-.0013),paver(b,outer-.0013),paver(b,inner),paver(a+.0016,inner),topColor,topColor,bottomColor,bottomColor)
        }
        coat(M.tile)
        quad(paver(a,.685),paver(b,.685),point(0,y,0),point(0,y,0),light)
        coat(M.stone)
      } else {
        quad(top, end, step(b,i-1,y), step(a,i-1,y), col, col, 0x927269, 0x927269)
        quad(shift(top,.003),shift(end,.003),shift(step(b,i-.075,y),.003),shift(step(a,i-.075,y),.003),0xe8c895)
      }
    }
  }

  // Each shell starts at a point on the podium and sweeps up to a high
  // cantilever. The varying width and camber create a double-curved surface.
  function shell(x0, z0, x1, z1, width, height, entry = 0) {
    coat(M.steel)
    const dx = x1 - x0, dz = z1 - z0, l = hypot(dx, dz)
    function roof(t, s) {
      const bow = max(0, sin(PI*t))
      const r = s * width * pow(bow,.78)
      const rise = .81 * t + bow * (.21 + .38 * (1 - s*s))
      return point(x0 + dx*t - r*dz/l, plinth + .57 + height*rise, z0 + dz*t + r*dx/l)
    }
    function finishColor(t, s) {
      const n = roof(min(t+.001,1),s).sub(roof(max(0,t-.001),s))
        .cross(roof(t,s-.001).sub(roof(t,s+.001))).normalize()
      const key = n.dot(point(.56,.72,.41))
      const satin = pow(max(0,n.dot(point(-.04,.865,.5))),13)
      const warm = pow(max(0,s),4) * pow(1 - t,.72)
      return blend(0x38528e,0xb4cefe,.62 * key + .08)
        .lerp(tint(0xe8f4ff), satin*.52)
        .lerp(tint(0xffddca), warm * .85)
    }
    const rows = 30, cols = 20
    const panels = []
    for (let i = 0; i <= rows; i++) {
      const row = [], t = i / rows
      for (let j = 0; j <= cols; j++) {
        const s = 2*j/cols-1
        row.push({p: roof(t,s), c: finishColor(t,s)})
      }
      panels.push(row)
    }
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = panels[i][j], b = panels[i+1][j]
        const c = panels[i+1][j+1], d = panels[i][j+1]
        quad(a.p,b.p,c.p,d.p, a.c,b.c,c.c,d.c)
        if (j % 2 === 0 && j) {
          const g = p => shift(p, .012)
          quad(g(a.p),g(b.p),g(mix(b.p,c.p,.035)),g(mix(a.p,d.p,.035)), 0x6f8fbc)
        }
        if (i % 3 === 0 && i) {
          const g = p => shift(p, .013)
          quad(g(a.p),g(d.p),g(mix(d.p,c.p,.03)),g(mix(a.p,b.p,.03)), 0x6f8fbc)
        }
      }
    }

    for (const side of [-1,1]) {
      const rim = t => roof(t, side)
      const glassEdge = t => shift(roof(.065+.865*t,.82*side),-.37)
      for (let i = 0; i < rows; i++) {
        const a = rim(i/rows), b = rim((i+1)/rows)
        const rimCol = side > 0 ? 0xffede0 : 0xcbf7ff
        quad(a,b,shift(b,-.41),shift(a,-.41),rimCol,rimCol,0x6885ae,0x6885ae)
        quad(shift(a,-.41),shift(b,-.41),glassEdge((i+1)/rows),glassEdge(i/rows),0x554d57,0x554d57,0xdec8b8,0xdec8b8)
      }
      tube(rim, 0xe3fcff, .125, 40)
      tube(t => shift(rim(t),-.39), 0xfff1d0, .064, 40)
      const wallBays = Math.round(l / 1.34)
      for (let i = 0; i < wallBays; i++) {
        const isDoor = side*entry > 0 && Math.abs(i + .5 - Math.round(Math.abs(entry)*wallBays)) < 2
        const open=entry===.56 && side>0 && i>=11 && i<19
        glazing(glassEdge(i / wallBays),glassEdge((i+1)/wallBays), isDoor, side, open)
      }
    }
    for (const t of [.065,.93]) {
      const count = Math.ceil(2 * width * pow(sin(PI*t),.78) / 1.5)
      for (let j = 0; j < count; j++) {
        const edge = k => shift(roof(t,.82*(2*k/count-1)), -.37)
        glazing(edge(j), edge(j+1))
        quad(edge(j),edge(j+1),shift(roof(t<.5?0:1,0),-.41),shift(roof(t<.5?0:1,0),-.41),0xbca581)
      }
    }
  }

  // Horizontal transoms are level across adjacent bays even on the curved
  // facade. Each pane grades from a golden uplight into a warmer soffit.
  function glazing(a,b,door=false,side=1,open=false) {
    const at = (t,h) => {
      const p = mix(a,b,t)
      p.y = min(h, p.y)
      return p
    }
    const frame = 0x33202b
    const outward = point(a.z-b.z,0,b.x-a.x).normalize().multiplyScalar(side)
    const out = (t,y,d)=>at(t,y).addScaledVector(outward,d)
    const rail = (left,bottom,right,top,d,trim) => {
      const pts=[[left,bottom],[right,bottom],[right,top],[left,top]]
      const front=pts.map(([t,y])=>out(t,y,d)), back=pts.map(([t,y])=>out(t,y,0))
      coat(M.metal)
      quad(...front,trim)
      for(let j=0;j<4;j++) {
        const k=(j+1)%4
        quad(front[j],front[k],back[k],back[j],j===2?0xad7945:0x362421)
      }
      coat(M.solid)
    }
    if (door) {
      const doorAt = (t, y, out = 0) => at(t, y+plinth).addScaledVector(outward,out)
      rail(0,plinth+2.38,1,plinth+2.56,.124,0x7e583c)
      if(!open) {
        quad(doorAt(0,0),doorAt(1,0),doorAt(1,2.56),doorAt(0,2.56),0x453446)
        coat(M.gallery)
        quad(doorAt(.078,.16,.02),doorAt(.93,.16,.02),doorAt(.93,2.35,.02),doorAt(.078,2.35,.02),0x80574c,0x8a5a49,0xe3a961,0xffce7a)
        coat(M.metal)
        tube(t=>doorAt(.5,.16+2.19*t,.04),0x63453b,.03,1)
        for (const u of [.42,.58]) tube(t => doorAt(u,.82+.6*t,.11),0xffcb72,.029,1)
      } else {
        const p=doorAt(0,0)
        if(p.x<16.9)rail(0,plinth,.09,plinth+2.4,.16,0xce8a47)
        if(p.x>19.25)rail(.91,plinth,1,plinth+2.4,.16,0xce8a47)
      }
      const st = (t,d,y=0) => doorAt(t,2.72+y,d)
      quad(st(-.1,0),st(1.1,0),st(1.1,1.05),st(-.1,1.05),0x46536c)
      quad(st(-.1,1.05),st(1.1,1.05),st(1.1,1.05,.11),st(-.1,1.05,.11),0xffdf9f)
      tube(t => st(.03,t,.76-.65*t),0x664733,.025,1)
    }
    if(!door)rail(.005,plinth,.075,a.y,.105,0x64493d)
    if(!door)rail(0,plinth,1,plinth+.145,.124,0x654537)
    coat(M.solid)
    for (let y = plinth; y < max(a.y,b.y); y += 2.56) {
      const v = random()
      if (door && y===plinth) continue
      const light = blend(0xc55512,0xffcc52,.12+v*.8)
      const mid = blend(light,0xffef93,.18+random()*.74)
      const upper = y+2.56
      quad(at(0,y), at(.08,y), at(.08,upper), at(0,upper), frame)
      quad(at(.08,y), at(1,y), at(1,y+.13), at(.08,y+.13), frame)
      if(open&&y<plinth+4.9)continue
      coat(M.gallery)
      quad(at(.08,y+.13), at(1,y+.13), at(1,upper), at(.08,upper), light,light,mid,mid)
      coat(M.solid)
    }
  }

  shell(-30,6, -8,-14,10,13)
  shell(-21,11, 19,-16,16,24,-.45)
  shell(-20,18, 12,5,11.5,16,.28)
  shell(-2,22, 30,6,8.5,12,.56)
  for (let i=0; i<20; i++) {
    const theta = (i+.25)*TAU/20
    const post = h => step(theta,7,plinth-7/6+h)
    tube(t => post(t*.69), 0x3b3443,.115,1,8)
    tube(t => post(.69+t*.21), 0xffe6a5,.13,1,8)
    tube(t => post(.90+t*.055), 0x825c3a,.15,1,8)
    const p = post(.82)
    glow(p.x,p.y+2.5,p.z,0xffb455,2.6,.65)
  }
  for (const [x,z] of [[-26,9],[-11,19],[3,20],[15,17],[24,12],[17,-15],[0,-17],[-21,-10]]) {
    glow(x,5.1,z,0xffb349,11,.36)
  }
  finish()
  const {x,y,z,yaw}=galleryEntry
  foyer(builder(scene,'Lunavia • foyer',point(x,y,z),undefined,yaw))
}

function tower(scene, glow, random, index, occupied) {
  const spec=towers[index]
  const {x,z,h,r}=spec
  const base = point(x,2.5,z)
  const { quad, tube, finish, coat } = builder(scene, 'Lunavia • tidal tower', base, occupied)
  const count = 48
  const angle = i => TAU * i / count
  const crown = a => h * (.855 + .145 * (.62*cos(a)-.7846*sin(a)))
  const wall = (a, level, scale = 1) => {
    const y = min(level,crown(a))
    const b = scale * radiusAt(spec,y)
    return point(.90*b*cos(a),y,b*sin(a))
  }
  const footprint = (a,y,s) => point(r*cos(a)*s,y,r*sin(a)*s)
  const roof = (a,s=1) => wall(a,h,s)
  const podiumHeight = 4
  const glass=[]
  for (let i = 0; i < count; i++) {
    const a = angle(i), b = angle(i+1)
    const band = (y0,y1,s0,s1,color0,color1=color0) => {
      quad(footprint(a,y0,s0),footprint(b,y0,s0),footprint(b,y1,s1),footprint(a,y1,s1),color0,color0,color1,color1)
    }
    coat(M.stone)
    // The promenade meets the ground level without a step at the doors.
    const door=i>=10 && i<14
    const paverShade=i%2===0?0xc8ab88:0xdbba98
    band(.018,.018,.947,1.048,0x744d34,paverShade)
    band(.017,.017,1.048,1.06,0x67483b)
    band(.014,.014,1.06,1.175,paverShade,0x79665e)
    if(!door) {
      band(.019,.26,.978,.978,0x5a443a,0xa28665)
      band(.26,.32,.978,.95,0xe5c694,0x836550)
      coat(M.metal)
      band(.184,.207,.979,.979,0xffcd7d)
    }
    const lampPost=i%3===0 && !door
    if(!door || i===10) {
      const width=lampPost?.23:.081
      const end=a+(b-a)*width
      const pier=(t,u,v)=>footprint(t,u,.95+v/r)
      const extrusion=lampPost?.36:.12
      const block=(y0,y1,depth,col)=>{
        const p=ph=>[pier(a,ph,-.125),pier(end,ph,-.125),pier(end,ph,depth),pier(a,ph,depth)]
        const low=p(y0),hi=p(y1)
        for(let j=0;j<4;j++){
          const k=(j+1)%4
          const fill=j===2?col:0x60422d
          quad(low[j],low[k],hi[k],hi[j],fill)
        }
      }
      coat(M.metal)
      block(.016,3.72,extrusion,lampPost?0x977556:0x574737)
      if(lampPost) {
        block(.02,.38,extrusion+.044,0xb99e75)
        block(3.28,3.73,extrusion+.044,0xc89f62)
        const p=t=>pier((a+end)/2,1.86+t*.95,extrusion+.034)
        tube(p,0xffd48c,.038,1,5)
        const eye=p(.5)
        glow(x+eye.x,2.5+eye.y,z+eye.z,0xffb64d,2.8,.6)
      }
    }
    if (door) {
      coat(M.metal)
      band(2.76,2.93,.95,.95,0x44373b,0x92603b)
      band(2.93,2.93,.936,1.089,0xc7a77b,0x886644)
      band(2.93,3.016,1.089,1.089,0xffe8ac)
      band(3.016,3.016,1.089,.948,0x6b5945)
      band(2.762,2.797,.956,.956,0xffdd8c)
      tube(t => footprint(a,2.998+t*.54,1.065-t*.119),0xad885d,.023,1)
      if(i===10||i===13) {
        const sign=i===10?1:-1
        const x0=sign*1.71, edge=Math.sqrt((r*.95)**2-1.71**2)
        const v=(j,y,d)=>point(x0+j*.068,y,edge+d*.09)
        for(const d of [-1,1]) {
          quad(v(-1,0,d),v(1,0,d),v(1,2.82,d),v(-1,2.82,d),0xaf8759)
          quad(v(d,0,-1),v(d,0,1),v(d,2.82,1),v(d,2.82,-1),0x4c423a)
        }
        const side=footprint(i===10?a:b,0,.95)
        const p=point(x0,0,edge)
        const u=shift(p,2.76), q=shift(side,2.76)
        for(const vertex of [side,p,u,u,q,side])glass.push(...vertex.toArray())
        tube(t=>point(x0+sign*.18,.84+t*.72,edge+.105),0xffd288,.024,1)
      }
    }
    const a0=footprint(a,door?2.88:.26,.95), b0=footprint(b,door?2.88:.26,.95)
    const a1=footprint(a,3.7,.95), b1=footprint(b,3.7,.95)
    for(const vertex of [a0,b0,b1,b1,a1,a0])glass.push(...vertex.toArray())
    coat(M.metal)
    band(3.7,3.93,1.02,1.02,0x894423,0xffcc72)
    band(3.93,4,1.02,1.02,0xffeed9)
    band(4,4,1.02,.73,0xce9970,0x674b44)
    band(3.70,3.70,1.02,.94,0xb98552)
    coat(M.solid)
    // Curtain wall of reflective cobalt glass with a few warm office floors,
    // champagne mullions and dark blue floor slabs.
    const light = random()
    const surface = (p,y) => {
      const v = y/h
      const reflected = .55 + .45*cos(4*p + .4*v)
      const base = blend(0x0d2347,0x4977af,.33 * reflected * light + .28*pow(v,4))
      const spec = max(0,cos(4*p+1.4+v*.75))
      const c = base.lerp(tint(0x669ce1), .48*pow(spec,9))
      return c.lerp(tint(0xffab5a), (.15 + .18*light) * exp(-(y-4)*.24))
    }
    for (let y = podiumHeight; y < max(crown(a),crown(b)); y += storeyHeight) {
      const lit = random() > .83
      const tintLevel = random()
      const color = blend(0xffae58,0xffeaa0,random())
      const pane = (p,level) => surface(p,level).multiplyScalar(.60 + tintLevel*.60)
      const next = y+storeyHeight, low = y+.27
      const dark = 0x182c49
      const line = blend(0x2c456d,0xc8976c,exp(-(y-4)*.14))
      const high = a+(b-a)*.09
      quad(wall(a,y),wall(b,y),wall(b,y+.17),wall(a,y+.17),dark)
      quad(wall(a,y+.17),wall(b,y+.17),wall(b,low),wall(a,low),line)
      quad(wall(a,low),wall(high,low),wall(high,next),wall(a,next),line)
      quad(wall(high,low),wall(b,low),wall(b,low+.38),wall(high,low+.38),surface(a,y),surface(b,y),surface(b,y),surface(a,y))
      const level=(y-podiumHeight)/storeyHeight+1
      coat(lit?M.office:M.night,level)
      if (lit) {
        quad(wall(high,low+.38),wall(b,low+.38),wall(b,next),wall(high,next),0xc48153,0xc48153,0xffedac,color)
      } else {
        quad(wall(high,low+.38),wall(b,low+.38),wall(b,next),wall(high,next),pane(a,y),pane(b,y),pane(b,next),pane(a,next))
      }
      coat(M.solid)
      if (level<5 || level%5===0) {
        coat(M.metal)
        quad(wall(a,y+.15,1.013),wall(b,y+.15,1.013),wall(b,y+.225,1.013),wall(a,y+.225,1.013),0x735842,0x735842,0xd4b589,0xd4b589)
        quad(wall(a,y+.225,1.013),wall(b,y+.225,1.013),wall(b,y+.225),wall(a,y+.225),0x7c8593)
        coat(M.solid)
      }
    }
    // Sloping light-well and recessed glass crown.
    const center = point(0,h*.855-.28,0)
    const deck = p => shift(mix(center,roof(p),.89),-.18)
    const shade = p => blend(0x254e9d,0x76a5ed,(1+sin(p+.6))*.5)
    quad(roof(a,1.03),roof(b,1.03),deck(b),deck(a),0xece5da,0xece5da,0x657288,0x657288)
    quad(deck(a),deck(b),center,center,shade(a),shade(b),0x5288df,0x5288df)
    if (i%3===0) {
      tube(t => shift(mix(center,deck(a),t),.008),0x426ab2,.026,2,4)
    }
  }
  const middle = point(0,h*.855-.28,0)
  for (const s of [.24,.52,.78]) {
    tube(t => shift(mix(middle,shift(mix(middle,roof(t*TAU),.89),-.18),s),.015),0x416ab5,.026,48,4)
  }
  tube(t => roof(TAU*t,1.03),0xfff6e9,.24,64)
  tube(t => shift(roof(TAU*t,1.03),-.43),0xffc472,.1,64)
  tube(t => footprint(TAU*t,4.06,1.02),0xffd289,.085,64)
  // Crown sweeps into two light strips that rise up the full facade.
  for (const a of [0.20,2.14,PI+.20,PI+2.14]) {
    const strip = t => wall(a,4+t*(crown(a)-4),1.01)
    tube(t => wall(a,4+t*(crown(a)-4),1),0x928575,.29,26)
    tube(t => wall(a,4+t*(crown(a)-4),1.039),0xffe7bc,.145,26)
    const corner = strip(1)
    glow(x+corner.x,2.5+corner.y,z+corner.z,0xfff4cf,5,.37)
    const base = strip(0)
    glow(x+base.x,5.0,z+base.z,0xffb74f,13,.5)
  }
  finish()
  const lobbyGlass = new T.BufferGeometry()
  lobbyGlass.setAttribute('position',new T.Float32BufferAttribute(glass,3))
  const coatGlass=new T.Mesh(lobbyGlass,new T.MeshBasicMaterial({
    side:T.DoubleSide,transparent:true,opacity:.19,depthWrite:false,color:0xffcc8d,
  }))
  coatGlass.position.copy(base)
  coatGlass.name='Lunavia • atrium glass'
  scene.add(coatGlass)
  towerRoom(builder(scene,'Lunavia • lobby',base),index,0)
}

export function landmarks(scene,glow) {
  let seed = 21512
  const random = () => ((seed = Math.imul(1664525,seed)+1013904223 >>> 0) / 4294967296)
  gallery(scene,glow,random)
  const floors = towers.map((_,i)=>{
    const occupied={value:-1}
    tower(scene,glow,random,i,occupied)
    return occupied
  })
  let upper=null, active=-1, level=0
  function setLevel(index,f=0) {
    if(index===active && f===level)return
    if(active>=0)floors[active].value=-1
    if(upper){
      scene.remove(upper)
      upper.geometry.dispose()
      upper.material.dispose()
      upper=null
    }
    active=index>=0&&index<towers.length?index:-1
    level=0
    if(active<0)return
    const {x,y,z,floor}=towerLevel(active,f)
    level=floor
    if(!level)return
    const room=builder(scene,'Lunavia • level '+(level+1),point(x,y,z))
    upper=towerRoom(room,active,level)
    floors[active].value=level
  }
  return {setLevel}
}
