import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const stone = 0xfbf5e9, white = 0xffffff, trim = 0x536474, iron = 0x303946
const cedar = 0xc37b45, amber = 0xffcc73, silver = 0xc6dbe0
const tau = Math.PI * 2, right = Math.PI / 2
const materials = new Map()
const up = new T.Vector3(0, 1, 0)
function material(color) {
  if (color.isMaterial) return color
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }))
  return materials.get(color)
}
function mesh(parent, geometry, color, x, y, z) {
  const m = new T.Mesh(geometry, material(color))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
// Local y values refer to the bottom of each component.
function box(g, c, w, h, d, x, y, z) {
  return mesh(g, new T.BoxGeometry(w, h, d), c, x, y + h / 2, z)
}
function round(g, c, r, h, x, y, z, top = r, n = 24) {
  return mesh(g, new T.CylinderGeometry(top, r, h, n), c, x, y + h / 2, z)
}
function rod(g, c, r, a, b, n = 7) {
  const v = new T.Vector3().subVectors(b, a)
  const m = mesh(g, new T.CylinderGeometry(r, r, v.length(), n, 1, true), c, 0, 0, 0)
  m.position.lerpVectors(a, b, 0.5)
  m.quaternion.setFromUnitVectors(up, v.normalize())
  return m
}
function globe(g, c, x, y, z, rx, ry, rz) {
  return mesh(g, new T.SphereGeometry(1, 12, 8), c, x, y, z).scale.set(rx, ry, rz)
}
export const landmarkParts = []
function part(id, name, cat, size, build) {
  landmarkParts.push({ id: 'l-' + id, name, cat, size, make() {
    const g = new T.Group()
    build(g)
    // Normalize decorative projections as well as structural geometry for grid placement.
    const bounds = new T.Box3().setFromObject(g, true)
    const center = bounds.getCenter(new T.Vector3())
    const extent = bounds.getSize(new T.Vector3())
    for (const child of g.children) {
      child.position.x -= center.x
      child.position.z -= center.z
      child.position.y -= bounds.min.y
    }
    g.scale.set(size[0] / extent.x, size[1] / extent.y, size[2] / extent.z)
    return g
  } })
}
function layout() {
  const list = []
  const add = (id, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => {
    list.push({ id: id.startsWith('g-') ? id : 'l-' + id, x, y, z, ry, sx, sy, sz })
  }
  // Scale in local axes before rotating facade modules into place.
  const fit = (id, x, y, z, w, h, d, ry) => {
    const [a, b, c] = landmarkParts.find(p => p.id === 'l-' + id).size
    add(id, x, y, z, ry, w/a, h/b, d/c)
  }
  return { list, add, fit }
}

// Canton Tower. Corresponding points of two rotated ellipses are linked by straight
// columns. Every section shares its end ellipse with the following section.
const turn = 2.29, columns = 24, decks = 42, sectionHeight = 5.4
const spectrum = new T.DataTexture(new Uint8Array([
  255,12,109,255, 255,26,58,255, 255,105,6,255, 255,199,20,255,
  5,231,94,255, 0,240,223,255, 6,106,255,255, 66,30,255,255,
  162,21,255,255, 250,9,206,255, 255,28,80,255
]),1,11)
spectrum.magFilter = spectrum.minFilter = T.LinearFilter
spectrum.colorSpace = T.SRGBColorSpace
spectrum.needsUpdate = true
const towerLights = new T.MeshStandardMaterial({
  vertexColors:true, emissive:white, emissiveMap:spectrum, emissiveIntensity:0
})
const mastLight = new T.MeshStandardMaterial({color:white,emissive:0xff3969,emissiveIntensity:0})
const beacon = new T.MeshStandardMaterial({color:0xe75342,emissive:0xff2149,emissiveIntensity:0})
const wallLight = new T.MeshStandardMaterial({color:0xffe99a,emissive:0xffbb59,emissiveIntensity:0})
const windowLight = new T.MeshStandardMaterial({color:0x41768d,emissive:0xff9e4c,emissiveIntensity:0})
const reflection = new T.MeshStandardMaterial({color:0x6997a7,emissive:0xffbc6f,emissiveIntensity:0})
const poolLight = new T.MeshStandardMaterial({color:0x1bc5dd,emissive:0x07c2e9,emissiveIntensity:0})
export function landmarkLighting(night) {
  towerLights.color.set(night ? 0x182143 : white)
  towerLights.emissiveIntensity = night ? 1.5 : 0
  mastLight.emissiveIntensity = night ? 1.3 : 0
  beacon.emissiveIntensity = night ? 1.6 : 0
  wallLight.emissiveIntensity = night ? 1.7 : 0
  windowLight.emissiveIntensity = night ? .59 : 0
  reflection.emissiveIntensity = night ? .72 : 0
  poolLight.emissiveIntensity = night ? .62 : 0
}
// Bake one lattice mesh per segment. Vertices sample a single strip of LEDs
// by tower height so the lighting is continuous across independent modules.
function latticeMesh(frame, section) {
  const parts = frame.children.map(m => {
    m.updateMatrix()
    const geo = m.geometry
    geo.applyMatrix4(m.matrix)
    const {position,uv} = geo.attributes
    const rgb = new Float32Array(position.count*3)
    for (let i=0; i<position.count; i++) {
      m.material.color.toArray(rgb,3*i)
      uv.setXY(i,.5,(section+position.getY(i)/sectionHeight)/6)
    }
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    return geo
  })
  return new T.Mesh(mergeGeometries(parts),towerLights)
}
function column(i, t, y, s = 1) {
  const a = i * tau / columns, u = Math.cos(a), v = Math.sin(a)
  const x = 2.72 * u * Math.cos(turn) - 2.28 * v * Math.sin(turn)
  const z = 2.72 * u * Math.sin(turn) + 2.28 * v * Math.cos(turn)
  return new T.Vector3(s * (4.1*u*(1-t) + t*x), y, s * (3.55*v*(1-t) + t*z))
}
function sectionSize(j) {
  let x = 0, z = 0
  for (let i = 0; i < columns; i++) {
    for (const t of [j / 6, (j + 1) / 6]) {
      const p = column(i, t, 0)
      x = Math.max(x, Math.abs(p.x))
      z = Math.max(z, Math.abs(p.z))
    }
  }
  return [2*x + .144, sectionHeight, 2*z + .144]
}
const segmentNames = ['塔基斜柱', '塔身下段', '塔身收束段', '塔身细腰', '空中餐厅', '观光塔冠']
const glazes = [0x317ba5, 0x46a1b6, 0x3f808d, 0x406f9a, 0x345483, 0x2869a2]
segmentNames.forEach((name, j) => part('tower-' + j, name, '塔楼', sectionSize(j), g => {
  const height = sectionHeight / 7
  const point = (i, k) => column(i, (j * 7 + k) / decks, k * height)
  const frame = new T.Group()
  for (let i = 0; i < columns; i++) {
    rod(frame, white, .072, point(i,0), point(i,7), 8)
    for (let k = 0; k < 7; k++) {
      rod(frame, 0xe4eff5, .038, point(i,k), point(i+1,k), 6)
      rod(frame, 0xb7d8eb, .026, point(i+1,k), point(i,k+1), 5)
    }
    if (j === 5) rod(frame, white, .08, point(i,7), point(i+1,7))
  }
  g.add(latticeMesh(frame,j))
  const radii = [2.38, 1.7, .79, .77, .77, 1.34, 2.12]
  const radius = k => T.MathUtils.lerp(radii[j], radii[j+1], k / 7)
  const band = [0x75dbe6,0x84e4cb,0x94cbbb,0x91d0ed,0xffbd65,0x9deded][j]
  for (let k = 0; k < 7; k++) {
    round(g, glazes[j], radius(k), height, 0, k*height, 0, radius(k+1))
    round(g, k % 3 ? trim : band, radius(k) + .045, .105, 0, k*height, 0)
    if ((j === 0 || j >= 4) && k % 3 === 1) {
      round(g, stone, radius(k) + .055, .062, 0, k*height + .1, 0)
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = i*tau/12
    const edge = k => new T.Vector3(radius(k)*Math.cos(a), k*height, radius(k)*Math.sin(a))
    rod(g, 0x73b8ce, .024, edge(0), edge(7), 5)
  }
}))
part('wheel', '摩天轮观景台', '塔楼', [5.66, 1.24, 5.14], g => {
  round(g, trim, 2.27, .19, 0, 0, 0, 2.4).scale.z = .9
  round(g, white, 2.51, .14, 0, .19, 0).scale.z = .91
  round(g, 0x347a96, 1.73, .4, 0, .33, 0, 1.4)
  round(g, stone, 1.47, .09, 0, .73, 0)
  const wheel = new T.Group()
  for (let i = 0; i < 16; i++) {
    const x = Math.cos(i*tau/16)*2.39, z = Math.sin(i*tau/16)*2.16
    round(wheel, white, .19, .16, x, .22, z, .24, 10)
    globe(wheel, 0x2c809f, x, .51, z, .292, .267, .292)
    round(wheel, white, .26, .115, x, .66, z, .136, 10)
    rod(wheel, silver, .054, new T.Vector3(x,.27,z), new T.Vector3(0,.27,0))
  }
  wheel.rotation.z = -.102
  wheel.position.y = .2
  g.add(wheel)
})
part('antenna', '广播天线', '塔楼', [2.45, 11, 2.45], g => {
  round(g, 0x698fa7, .68, 4.9, 0, 0, 0, .38)
  for (const [y,r] of [[0,1.22],[.68,1.12],[1.36,1],[2.04,.925],[2.72,.85],[3.34,.765],[3.93,.68],[4.58,.615]]) {
    round(g, mastLight, r, .15, 0, y, 0, r*.92)
    round(g, trim, r*.95, .067, 0, y+.15, 0)
  }
  for (let i = 0; i < 12; i++) {
    const a = i*tau/12, x = Math.cos(a), z = Math.sin(a)
    rod(g, stone, .057, new T.Vector3(x,0,z), new T.Vector3(x*.5,4.8,z*.5))
  }
  for (const [base, end, r] of [[4.8,7.3,.345],[7.3,9.6,.21],[9.6,11,.1]]) {
    const h = (end - base)/5
    for (let i = 0; i < 5; i++) {
      round(g, i % 2 ? beacon : white, r, h, 0, base + h*i, 0, r, 12)
    }
    round(g, white, r*1.4, .12, 0, base, 0)
  }
  globe(g, beacon, 0, 11, 0, .16, .167, .16)
})
part('podium', '环形展馆', '塔楼', [12, 1, 10], g => {
  for (let i=0; i<3; i++) round(g, i===2 ? stone : 0xd1d6d5, 6-i*.24, .092, 0, .092*i, 0, 6-i*.24, 48)
  round(g, 0x316d83, 4.87, .56, 0,.27,0, 4.87,48)
  for (let i=0; i<48; i++) {
    const a=i*tau/48
    box(g, i%3 ? silver : amber, .077, .58, .11, 4.88*Math.sin(a), .26, 4.88*Math.cos(a)).rotation.y = a
  }
  round(g, silver, 5.07, .076, 0, .826, 0, 5.27,48)
  round(g, stone, 5.27, .098, 0,.902,0,5.27,48)
})
part('plaza', '广场铺装', '结构', [4, .08, 4], g => {
  box(g, 0xbcc1c0, 4, .056, 4, 0, 0, 0)
  for (let i=0; i<4; i++) for (let k=0;k<4;k++) {
    box(g, (i+k)%3 ? 0xe8e4dc : 0xd9dcd7, .984, .024, .984, i-1.5, .056, k-1.5)
  }
})
part('fountain', '叠水喷泉', '园艺', [2.4, 1.28, 2.4], g => {
  round(g, 0x9babb3, 1.16, .17, 0,0,0)
  round(g, stone, 1.2, .08, 0,.17,0)
  round(g, 0x54c9de, 1.07, .035, 0,.25,0)
  round(g, 0x94efff, .09, .94, 0,.285,0,.048,8)
  for (let i = 0; i < 8; i++) {
    const a = i*tau/8
    const point = t => new T.Vector3(Math.sin(a)*.72*t, .28 + 2.22*t*(1-t), Math.cos(a)*.72*t)
    for (let k=0; k<6; k++) rod(g, 0xaffbff, .036, point(k/6), point((k+1)/6), 5)
    globe(g, 0xc6ffff, .735*Math.sin(a), .281, .735*Math.cos(a), .126,.055,.126)
  }
})
export function tower() {
  const { list, add, fit } = layout()
  add('podium', 0, .08, -1.5)
  for (let i=0; i<6; i++) add('tower-' + i, 0, 1.08+sectionHeight*i, -1.5)
  add('wheel', 0, 33.48, -1.5)
  add('antenna', 0, 34.31, -1.5)
  fit('plaza', 0, 0,-1.5, 14,.08,12)
  fit('plaza', 0, 0,6.74, 5,.08,4.48)
  for (const s of [-1,1]) {
    fit('plaza', 9*s, 0,-1.5, 4,.08,2.35)
    add('fountain', 4.78*s, .08, 3.15)
    add('g-hedge', 4.95*s,0,5.03,0,2.2,.67,.8)
    add('g-bloom', 4.95*s,0,5.68,0,2.2,.8,.8)
    for (const z of [5.2,8]) add('g-lamp', 2.24*s,.08,z,0,.5)
    for (const z of [-6.8,-4.05,1,3.65,6.45]) {
      add('g-maple', 8.56*s,0,z,0,.58)
      add('g-shrub', 9.82*s,0,z+.65,0,.66)
    }
    for (const z of [-5.15,2.8]) add('g-hedge', 10.43*s,0,z,right,2.43,.57,.72)
    for (const x of [3.65, 6]) add('g-tree', x*s,0,7.35,0,.43)
    add('g-bloom', 8.66*s,0,8.05,0,1.8,.8,.9)
  }
  return list
}

// Villa modules. Facades, cladding, walls and floor slabs remain separate
// so either wing can be extended or redecorated independently.
part('ivory', '象牙白墙体', '结构', [4,3,.3], g => {
  box(g, stone,4,3,.3,0,0,0)
})
part('travertine', '洞石墙柱', '结构', [1,3,.5], g => {
  box(g, 0xcab79f,.98,3,.48,0,0,0)
  for (let i=0; i<6; i++) box(g,i%2?0xe2d2b9:0xeadac3,1,.485,.5,0,.5*i,0)
})
part('canopy', '悬挑平顶', '屋顶', [5,.45,3], g => {
  box(g, 0x754428,4.92,.086,2.96,0,0,0)
  box(g, iron,5,.08,3,0,.086,0)
  box(g, white,5,.284,3,0,.166,0)
})
part('solar', '光伏板', '屋顶', [4.6,.61,1.83], g => {
  const panel = new T.Group()
  panel.rotation.x = .21
  panel.position.y = .323
  g.add(panel)
  box(panel, trim,4.6,.115,1.86,0,-.076,0)
  for (let i=0; i<9; i++) for (let j=0; j<4; j++) {
    box(panel, i%3 ? 0x30548a : 0x395e90,.473,.024,.412,(i-4)*.502,.038,(j-1.5)*.445)
  }
  for (const x of [-2.204,0,2.204]) {
    box(panel,silver,.042,.058,1.829,x,.036,0)
    box(g, trim,.088,.465,.096,x,0,-.784)
    box(g, trim,.088,.145,.096,x,0,.784)
  }
})
part('skylight', '玻璃天窗', '屋顶', [2.6,.31,4.7], g => {
  box(g,stone,2.6,.18,4.7,0,0,0)
  box(g,trim,2.415,.104,4.531,0,.18,0)
  for (let i=0; i<2; i++) for (let j=0; j<5; j++) {
    box(g, (i+j)%3 ? 0x6499b8 : 0x73a7c1,1.083,.026,.805,(i-.5)*1.17,.284,(j-2)*.88)
  }
})
part('screen', '柚木格栅', '装饰', [2,3,.2], g => {
  for (const y of [.16,2.74]) box(g, 0x7f5234,2,.1,.09,0,y,-.05)
  for (let i = 0; i<12; i++) box(g, i%3?cedar:0xd89252, .106,3,.16,(i-5.5)*.172,0,.02)
})
part('curtain', '落地玻璃幕墙', '门窗', [5,3,.2], g => {
  box(g, iron, 5,3,.1,0,0,-.05)
  for (let i=0; i<4; i++) {
    const x=(i-1.5)*1.23
    const center=i===1 || i===2
    box(g, center ? windowLight : 0x39647e,1.16,2.8,.08,x,.1,0)
    box(g, i%2 ? 0x80b5c5 : 0x78aabb,1.16,.52,.088,x,2.38,0)
    box(g, trim, 1.22,.075,.18,x,2.31,0)
    if (!center) {
      const s=i===0?-1:1
      for (let j=0; j<3; j++) {
        box(g, j%2 ? 0xcbc7b5 : 0xeeebd8, .105,2.2,.094,x+s*(.51-j*.106),.102,0)
      }
    }
    const glint=center ? reflection : 0x6799ad
    box(g, glint, .055, 1.54, .093,x-.06,.405,0).rotation.z = -.25
    box(g, glint, .025, 1.54, .093,x+.082,.405,0).rotation.z = -.25
  }
  for (let i=0;i<5;i++) box(g,iron,.076,3,.2,(i-2)*1.23,0,0)
  for (const y of [0,2.91]) box(g,iron,5,.09,.2,0,y,0)
})
part('glassrail', '玻璃护栏', '结构', [4,1,.1], g => {
  const glass = new T.MeshStandardMaterial({ color:0x50b7d4, transparent:true, opacity:.36, depthWrite:false })
  box(g, glass,3.98,.84,.035,0,.092,0)
  for (let i=0;i<5;i++) box(g, trim,.042,.98,.065,(i-2)*.984,0,0)
  box(g, silver,4,.067,.1,0,.933,0)
  box(g, trim,4,.072,.1,0,0,0)
})
part('garage', '车库卷帘门', '门窗', [5.6,2.88,.23], g => {
  box(g, iron,5.6,2.88,.18,0,0,0)
  for (let i=0; i<13; i++) {
    if (i===10) {
      for (let j=0; j<6; j++) box(g,0x83bbce,.81,.177,.174,(j-2.5)*.872,.21*i+.06,.012)
    } else {
      box(g, 0x505565,5.24,.191,.18,0,.21*i+.06,.042)
    }
  }
  box(g, silver,.42,.046,.12,0,.361,.09)
})
part('entry', '双开木门', '门窗', [2.85,3.14,.32], g => {
  box(g, 0x512f22,2.85,3.14,.18,0,0,-.07)
  for (const s of [-1,1]) {
    for (let k=0; k<11; k++) box(g,k%3?0xad6031:0xb86a35,.966,.256,.16,s*.507,.076+k*.27,0)
    box(g, 0x5b8992,.29,2.91,.12,s*1.192,.11,0)
    box(g, amber,.056,1.04,.13,s*.121,.867,.081)
    box(g, 0x854523,.041,2.95,.084,s*.9,.081,.042)
  }
})
part('sconce', '黄铜壁灯', '装饰', [.24,.72,.22], g => {
  box(g, iron, .22,.56,.11,0,.08,0)
  box(g, wallLight,.16,.62,.145,0,.05,.089)
  for (const y of [0,.644]) box(g, iron,.24,.076,.19,0,y,.075)
})
part('deck', '户外木地板', '结构', [4,.16,4], g => {
  box(g, 0x844628,4,.1,4,0,0,0)
  for (let i=0; i<16; i++) box(g,i%4?0xcf955f:0xd99c62,4,.06,.233,0,.1,.25*(i-7.5))
})
part('pool', '露天泳池', '园艺', [7.5,.9,4.5], g => {
  box(g, 0xc7e6dc,7.5,.16,4.5,0,0,0)
  box(g, poolLight,7.18,.045,4.18,0,.16,0)
  for (const s of [-1,1]) {
    box(g, white,7.5,.12,.29,0,.16,2.105*s)
    box(g, white,.29,.12,3.92,s*3.605,.16,0)
    box(g, 0x8cf4f0,.13,.05,3.92,s*3.392,.161,0)
    box(g, 0x8cf4f0,6.7,.05,.125,0,.161,s*1.89)
  }
  // Sun glints in overlapping arcs, with shallow entry steps at one end.
  for (let i=0; i<4; i++) box(g,[0x81eaee,0x65e6e9,0x5edfe7,0x33d0df][i],.303,.01,2.87,2.99-i*.334,.205,.135)
  for (let i=0; i<22; i++) {
    const x=2.55*Math.cos(i*65.6), z=1.55*Math.sin(i*14.32)
    box(g,i%4?0x6aebeb:0xe3ffff,.19+(i%5)*.091,.008,.037,x,.212,z).rotation.y = -.29
  }
  for (const x of [-2.3,-1.59]) {
    const v=(y,z)=>new T.Vector3(x,y,z)
    rod(g, silver,.044,v(.27,2.11),v(.72,2.11))
    rod(g, silver,.044,v(.18,1.5),v(.72,1.5))
    const curve = new T.CatmullRomCurve3([v(.72,1.5),v(.89,1.61),v(.89,1.985),v(.72,2.11)])
    mesh(g,new T.TubeGeometry(curve,12,.045,6,false),silver,0,0,0)
  }
  box(g, stone,.71,.05,.12,-1.945,.26,1.5)
})
part('lounger', '池畔躺椅', '装饰', [.88,.93,2], g => {
  for (const s of [-1,1]) {
    for (const z of [-.74,.734]) box(g, 0x8e512e,.08,.24,.09,s*.344,0,z)
    box(g, cedar,.09,.11,1.89,s*.394,.22,0)
  }
  box(g, stone,.8,.145,1.27,0,.296,.33)
  box(g, white,.806,.135,.89,0,.579,-.64).rotation.x = .683
  box(g, 0xe96843,.807,.03,.46,0,.433,.324)
})
part('parasol', '条纹遮阳伞', '装饰', [2.8,2.7,2.8], g => {
  round(g,white,.31,.1,0,0,0)
  round(g,cedar,.049,2.58,0,0,0)
  const fabric = [0xff7544, white].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide}))
  for (let i=0;i<16;i++) {
    const a = i*tau/16
    for (const [r,R,y,h] of [[1.4,1.4,1.99,.109],[1.4,.45,2.099,.4],[.45,0,2.499,.096]]) {
      mesh(g, new T.CylinderGeometry(R,r,h,1,1,true,a,tau/16),fabric[i%2],0,y+h/2,0)
    }
  }
  globe(g, amber,0,2.614,0,.087,.087,.087)
})
part('palm', '棕榈树', '园艺', [4.5,6,4.5], g => {
  for(let i=0; i<18; i++) {
    const r=.234-.006*i
    round(g, i%3?0xa36d41:0x8c5d39, r+.025,.266,0,.26*i,0,r-.022,8)
  }
  for (let i=0; i<4; i++) globe(g,0x815230,.19*Math.cos(i*right),4.39,.19*Math.sin(i*right),.131,.18,.131)
  // Each leaf follows a shallow arch, with a raised rib and tapered side blades.
  for (let i=0;i<15;i++) {
    const ring=Math.floor(i/5)
    const vertices=[]
    const p=(u,s)=>{
      const r=Math.sin(u*Math.PI)**.58
      return [s*.415*r, 4.51 + u*(.76*ring-.81) + (1-.16*ring)*r - Math.abs(s)*.165*r, u*(2.32-.27*ring)]
    }
    for (const s of [-1,1]) for (let j=0;j<7;j++) {
      const a=j/7,b=(j+1)/7
      vertices.push(...p(a,0),...p(a,s*.85),...p(b-.016,s),...p(b-.016,s),...p(b,0),...p(a,0))
    }
    const leaf = new T.BufferGeometry()
    leaf.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    leaf.computeVertexNormals()
    const color=[0x3b9146,0x5eaa37,0x97cb3b][ring]
    mesh(g,leaf,new T.MeshStandardMaterial({color,side:T.DoubleSide}),0,0,0).rotation.y = i*tau/5 + ring*.625
  }
})
part('coupe', '红色跑车', '装饰', [2.48,1.44,4.53], g => {
  const red = 0xe7372f, window = 0x344f69
  // Longitudinal stations define roofline, bonnet and wheel arches.
  function body(stations, color) {
    const points = []
    for (const [z,w,b,h] of stations) {
      const ring = [[-w*.9,b],[-w,b+.1],[-w,h-.117],[-w*.79,h],[w*.79,h],[w,h-.117],[w,b+.1],[w*.9,b]]
      for (const [x,y] of ring) points.push(x,y,z)
    }
    const indices = []
    for (let i=0; i<stations.length-1; i++) {
      for (let j=0; j<8; j++) {
        const a=i*8+j, b=i*8+(j+1)%8
        indices.push(a,a+8,b,b,a+8,b+8)
      }
    }
    const last=(stations.length-1)*8
    for (let j=1;j<7;j++) indices.push(0,j,j+1,last,last+j+1,last+j)
    const shape=new T.BufferGeometry()
    shape.setAttribute('position',new T.Float32BufferAttribute(points,3))
    shape.setIndex(indices)
    const flat=shape.toNonIndexed()
    flat.computeVertexNormals()
    mesh(g,flat,color,0,0,0)
  }
  body([[-2.21,.89,.28,.79],[-1.79,1.01,.197,.92],[-.89,.988,.189,.85],[1.26,1.04,.189,.86],[2.09,.946,.239,.65],[2.23,.872,.273,.571]],red)
  body([[-1.68,.865,.787,1],[-.82,.872,.79,1.391],[.246,.833,.79,1.374],[1.16,.943,.789,.949]],window)
  box(g, red,1.41,.079,1.14,0,1.352,-.293)
  for(const s of [-1,1]) {
    const p=(x,y,z)=>new T.Vector3(x*s,y,z)
    rod(g, red,.044,p(.853,.846,1.18),p(.68,1.361,.25))
    rod(g, red,.097,p(.814,.87,-1.71),p(.646,1.325,-.817))
    rod(g, iron,.056,p(.872,.846,-.3),p(.823,1.32,-.29))
    globe(g, red,1.083*s,.954,.612,.157,.098,.142)
    box(g, white,.465,.138,.27,s*.66,.562,2.076).rotation.x=.451
    box(g, 0xfd9635,.437,.11,.08,s*.62,.566,-2.197)
    box(g, iron,.084,.092,1.83,1.015*s,.169,0)
    box(g, silver,.025,.055,.29,1.001*s,.726,-.275)
    for(const z of [-1.381,1.385]) {
      for(const [x,r,d,color] of [[.978,.389,.241,0x222633],[1.086,.267,.045,silver],[1.12,.189,.019,trim],[1.139,.077,.02,silver]]) {
        mesh(g,new T.CylinderGeometry(r,r,d,16),color,x*s,.39,z).rotation.z=right
      }
    }
  }
  box(g, iron,.89,.218,.119,0,.312,2.199)
  box(g, stone,.427,.139,.045,0,.351,2.255)
  box(g, trim,1.68,.082,.136,0,.217,2.166)
})
part('gate', '庭院大门', '门窗', [2.97,1.55,.2], g => {
  for (const y of [.093,1.294]) box(g, iron,2.97,.094,.178,0,y,0)
  for(let i=0; i<22; i++) box(g, i%2?cedar:0xaf6838,.096,1.55,.13,(i-10.5)*.133,0,0)
  for(const x of [-1.446,-.046,.046,1.446]) box(g,iron,.076,1.55,.16,x,0,0)
  for(const x of [-.156,.156]) box(g,amber,.037,.39,.088,x,.649,.079)
})

// Editable roadside residence, with a separate garage and roof garden.
export function villa() {
  const { list, add, fit } = layout()
  const wall = (x,y,z,w,h,d) => fit('ivory',x,y,z,w,h,d)
  const glazing = (x,y,z,w,h,ry=0) => fit('curtain',x,y,z,w,h,.224,ry)
  const screen = (x,y,z,w,h,ry=0) => fit('screen',x,y,z,w,h,.181,ry)
  const railing = (x,y,z,w,ry=0) => fit('glassrail',x,y,z,w,.928,.092,ry)
  const roof = (x,y,z,w,d,h=.44) => fit('canopy',x,y,z,w,h,d)
  const pillar = (x,y,z,w,h,d) => fit('travertine',x,y,z,w,h,d)

  // Main floor, three stepped volumes from garage to pool.
  wall(-6.33,0,-1.93,5.94,.23,8.66)
  wall(-6.33,.23,-1.93,5.94,3.43,8.66)
  add('garage',-6.33,.23,2.496)
  glazing(-6.317,1.83,-6.361,4.14,1.395,Math.PI)
  glazing(-9.406,1.83,-1.731,4.78,1.395,-right)
  roof(-6.52,3.66,-1.885,6.89,9.98)
  wall(-1.19,0,-2.87,4.34,8.19,8.46)
  screen(-1.15,0,-7.209,1.621,8.19,Math.PI)
  for (const x of [-2.629,.319]) add('g-cypress',x,0,-8.437)
  wall(4.996,0,-3.355,8.04,.276,8.71)
  wall(4.996,.276,-3.355,8.04,3.384,8.71)
  glazing(4.81,.274,1.087,6.71,3.39)
  glazing(9.102,.274,-1.77,5.28,3.39,right)
  glazing(9.102,.274,-6.19,2.26,3.39,right)
  screen(8.49,.276,1.1,.966,3.384)
  screen(9.125,.276,.473,.97,3.384,right)
  for (const x of [2.84,7.06]) glazing(x,.271,-7.796,3.33,3.396,Math.PI)
  roof(5.06,3.66,-3.027,9.514,10.3)

  // A tall glazed entrance with a cedar screen between wings.
  fit('entry',-1.61,.348,1.525,2.72,3.152,.313)
  wall(-1.61,0,1.833,3.75,.355,.95)
  wall(-1.61,0,2.58,3.75,.218,.54)
  glazing(-1.67,3.492,1.444,2.996,4.42)
  pillar(-3.342,0,1.565,.481,8.196,.715)
  pillar(.736,0,1.459,1.274,8.196,.609)
  screen(.73,.01,1.828,1.401,8.19)
  roof(-1.62,3.476,2.138,3.55,1.587,.283)
  roof(-1.126,8.18,-2.693,5.27,9.451,.436)
  for(const x of [-3.33,.42]) add('sconce',x,1.639,2)

  // Overlooking the driveway, a sheltered balcony and a louvered pergola.
  wall(-6.171,4.10,-3.06,5.615,3.04,6.53)
  glazing(-6.126,4.10,.299,4.81,3.04)
  glazing(-9.068,4.10,-3.276,4.628,3.04,-right)
  glazing(-6.207,4.10,-6.411,4.27,3.04,Math.PI)
  roof(-6.489,7.14,-2.849,6.699,7.511)
  railing(-6.617,4.1,2.764,5.859)
  railing(-9.524,4.1,1.303,2.855,right)
  for (const x of [-9.548,-3.688]) pillar(x,4.1,2.595,.168,2.962,.168)
  for (const z of [.763,2.592]) wall(-6.621,7.032,z,6.148,.178,.165)
  for (let i=0;i<15;i++) fit('deck',-9.453+.404*i,7.21,1.83,.159,.128,2.011)
  add('g-hedge',-6.564,4.1,2.37,0,2.729,.577,.675)
  for (const x of [-8.26,-6.53,-4.8]) add('g-rose',x,4.56,2.38,0,1.16,.65,.62)

  // Upper lounge and projecting glass balcony.
  wall(4.646,4.1,-3.922,7.333,3.278,7.576)
  glazing(4.498,4.1,-.042,6.019,3.278)
  glazing(8.404,4.1,-3.402,5.539,3.278,right)
  glazing(4.688,4.1,-7.798,5.918,3.278,Math.PI)
  pillar(8.016,4.1,-.281,.911,3.278,.72)
  screen(8.453,4.1,-6.667,1.68,3.278,right)
  roof(5.013,7.378,-3.481,8.457,9.163,.467)
  railing(5.415,4.1,1.939,8.181)
  railing(9.487,4.1,-3.004,9.91,right)
  for(const x of [2.013,7.915]) {
    wall(x,4.1,1.367,1.25,.316,.696)
    add('g-bloom',x,4.405,1.36,0,.841)
  }
  add('g-pot',9.016,4.1,-.664)
  for (const z of [-1.398,-7.035]) add('sconce',8.622,5.49,z,right)
  // Shallow parapet crowns on both roofs.
  for(const [x,y,z,w,d] of [[-6.49,7.58,-2.849,6.493,7.31],[5.01,7.845,-3.481,8.279,8.985],[-1.126,8.616,-2.693,5.058,9.25]]) {
    for (const s of [-1,1]) {
      wall(x,y,z+s*(d-.117)/2,w,.183,.117)
      wall(x+s*(w-.117)/2,y,z,.117,.183,d-.235)
    }
  }
  for (const z of [-4.31,-1.83]) add('solar',-6.731,7.58,z)
  add('skylight',-1.13,8.616,-2.445)

  // Paved drive, front walk, terrace and pool.
  fit('plaza',-6.303,0,6.186,5.661,.173,7.576)
  add('coupe',-6.116,.173,5.332,.139,1.047)
  for(let i=0;i<8;i++) add('g-path',-1.61,0,3.254+i*.897,0,1.25,1.09,.813)
  fit('deck',5.574,0,4.999,9.754,.156,7.634)
  fit('pool',6.431,.156,5.601,7.425,.876,4.747)
  for (const z of [4.322,6.75]) add('lounger',1.794,.156,z,right,.961)
  add('parasol',1.603,.156,5.55,0,.796)
  // Low street wall lets the garden remain visible, with a taller privacy wall behind.
  wall(0,0,-9.69,23.487,1.684,.324)
  wall(5.935,0,9.616,11.619,.753,.332)
  wall(-10.42,0,9.616,2.618,.753,.332)
  for (const s of [-1,1]) wall(s*11.575,0,.011,.335,1.127,19.086)
  for (const x of [-9.246,-3.252,.082,5.851,11.558,-11.558]) {
    const height=x<1 && x>-10?1.961:1.08
    pillar(x,0,9.561,.469,height,.544)
    if(height>1.5) add('sconce',x,1.03,9.889,0,.702)
  }
  fit('gate',-1.587,.077,9.574,2.881,1.397,.175)
  for (const x of [2.97,8.72]) {
    add('g-hedge',x,0,9.102,0,2.824,1.145,.602)
    for(const dx of [-1.78,0,1.78]) add('g-rose',x+dx,.912,9.094,0,1.125,.677,.644)
  }
  for (const z of [3.672,6.562,8.291]) {
    add('g-shrub',-3.151,0,z,0,.541)
    add('g-bloom',.225,0,z,0,.832,.83,.891)
  }
  for(const z of [2.54,5.057,7.574]) add('g-hedge',10.933,0,z,right,1.227,.723,.866)
  add('g-tree',-9.424,0,-7.293,.473,1.109)
  add('g-maple',9.795,0,-7.389,0,1.054)
  add('palm',-10.184,0,4.375,0,.79,1.05,1.075)
  add('palm',10.4,0,-2.352,0,.7,1.26,1.075)
  for (const z of [-4.9,-2.621,-.451,6.58,8.544]) add('g-cypress',-10.294,0,z,0,.793)
  for(const [x,z] of [[-10.183,4.377],[10.193,-2.664],[10.469,-5.379],[10.612,.379]]) {
    add('g-shrub',x,0,z,0,1.118)
    add('g-bloom',x,0,z+.801)
  }
  return list
}
