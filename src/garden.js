import * as THREE from 'three'

// The crown, stem and accessories of each plant form one pickable garden piece.
// No random state is shared between pieces, so thumbnails and saved gardens match.
const colors = new Map()
function paint(hex) {
  if (!colors.has(hex)) colors.set(hex, new THREE.MeshStandardMaterial({
    color: hex, roughness: 0.88, flatShading: true
  }))
  return colors.get(hex)
}
const cube = new THREE.BoxGeometry()
const leaf = new THREE.IcosahedronGeometry(1, 1)
const bud = new THREE.IcosahedronGeometry(1)
const vertical = new THREE.Vector3(0, 1, 0)
const vec = (a) => new THREE.Vector3(...a)

// Fit to the advertised footprint so rotation and snapping stay predictable.
function piece(id, name, size, draw, cat = '园艺') {
  function make() {
    const group = new THREE.Group()
    function mesh(geometry, color, x, y, z, w = 1, h = 1, d = 1) {
      const item = new THREE.Mesh(geometry, paint(color))
      item.position.set(x, y, z)
      item.scale.set(w, h, d)
      group.add(item)
      return item
    }
    const box = (color, ...args) => mesh(cube, color, ...args)
    const oval = (color, ...args) => mesh(leaf, color, ...args)
    const petal = (color, ...args) => mesh(bud, color, ...args)
    function rod(color, a, b, r0, r1 = r0, sides = 7) {
      const axis = vec(b).sub(vec(a))
      const geometry = new THREE.CylinderGeometry(r1, r0, axis.length(), sides)
      const item = mesh(geometry, color, ...vec(a).lerp(vec(b), 0.5).toArray())
      item.quaternion.setFromUnitVectors(vertical, axis.normalize())
      return item
    }
    draw({ mesh, box, oval, petal, rod })
    const bounds = new THREE.Box3().setFromObject(group, true)
    const midpoint = bounds.getCenter(new THREE.Vector3())
    group.position.set(-midpoint.x, -bounds.min.y, -midpoint.z)
    const root = new THREE.Group()
    root.add(group)
    root.scale.copy(vec(size)).divide(bounds.getSize(new THREE.Vector3()))
    return root
  }
  return { id: 'g-' + id, name, size, cat, make }
}

const deciduous = {
  tree:   [0x508f38, 0x65ad32, 0x7ebf36, 0x93cc3d, 0xb0d849],
  maple:  [0x30784c, 0x3a9645, 0x53a941, 0x6fbc40, 0x92cb43],
  sakura: [0xd38296, 0xe597ac, 0xffb3c5, 0xffc6ce, 0xffd5d7]
}
function canopy(species) {
  return ({ oval, rod }) => {
    const bark = 0x765036
    rod(0x62422c, [0, 0, 0], [0.09, 0.7, 0.07], 0.29, 0.19)
    rod(bark, [0.09, 0.57, 0.07], [-0.14, 2.08, 0.03], 0.21, 0.14)
    rod(bark, [-0.14, 2.0, 0.03], [0.37, 3.65, -0.1], 0.16, 0.072)
    for (const [x, y, z] of [[1.3, 2.93, 0.38], [-1.18, 3.25, 0.5], [-0.5, 3.08, -1.3], [0.2, 3.38, 1.26]]) {
      const elbow = [x * 0.6, y - 0.95, z * 0.8]
      rod(bark, [-0.09, y - 1.47, 0.04], elbow, 0.135, 0.094)
      rod(bark, elbow, [x, y, z], 0.1, 0.06)
    }
    const clumps = [ // position, radii, leaf tone
      [-0.19, 2.98, 0.02, 1.45, 1.09, 1.31, 0],
      [1.14, 2.89, 0.6, 1.23, 0.9, 1.25, 1],
      [1.21, 3.31, -0.88, 0.99, 1, 1.2, 2],
      [-0.46, 3.08, -1.18, 1.4, 1.12, 1.15, 1],
      [-1.36, 3.11, -0.22, 1.12, 0.86, 1.2, 2],
      [-0.95, 3.42, 1.11, 1.17, 1.11, 1.07, 2],
      [0.24, 3.18, 1.29, 1.03, 1.04, 1.08, 1],
      [1.27, 3.52, 0.62, 0.83, 0.7, 1.05, 3],
      [-0.85, 4.02, -0.67, 1.28, 1.02, 1.3, 3],
      [0.53, 4.18, -0.44, 1.24, 1.09, 1.25, 2],
      [-0.26, 4.15, 0.72, 1.09, 0.97, 1.15, 3],
      [-0.21, 4.78, -0.13, 1.11, 0.92, 1.1, 4]
    ]
    clumps.forEach(([x, y, z, w, h, d, tone], i) => {
      if (species === 'maple') {
        x -= 0.3 * Math.sin(1.7 * i)
        y += 0.3 * Math.cos(0.9 * i)
      }
      oval(deciduous[species][tone], x, y, z, w, h, d).rotation.set(i * 0.22, i * 0.87, 0.12 * Math.cos(i))
    })
  }
}

function cypress({ rod, oval }) {
  rod(0x78513a, [0, 0, 0], [0, 3.4, 0], 0.15, 0.06)
  oval(0x377649, 0, 1.54, 0, 0.74, 1.02, 0.74)
  for (let i = 0; i < 6; ++i) {
    const x = 0.27 * Math.sin(i * 2.42)
    const z = 0.27 * Math.cos(i * 2.42)
    const r = 0.56 - 0.035 * i
    oval([0x438b45, 0x498d49, 0x54a147, 0x5fa942, 0x75b642, 0x80bd42][i],
      x, 1.59 + i * 0.24, z, r, 0.89, r).rotation.z = x * 0.65
  }
  oval(0x99c946, 0.02, 3.25, 0, 0.38, 0.87, 0.38)
}

function shrub({ oval }) {
  oval(0x4b9335, -0.08, 0.35, -0.12, 0.63, 0.54, 0.55)
  oval(0x64ac30, 0.32, 0.34, 0.08, 0.46, 0.39, 0.48).rotation.y = 0.33
  oval(0x83bd36, -0.29, 0.38, 0.27, 0.5, 0.47, 0.42).rotation.x = 0.55
  oval(0xa2d645, -0.07, 0.63, -0.08, 0.54, 0.45, 0.53)
}

function hedge({ box, oval }) {
  box(0x418835, 0, 0.42, 0, 1.95, 0.8, 0.73)
  box(0x71ad34, 0, 0.88, 0, 1.98, 0.18, 0.8)
  for (let i = 0; i < 4; ++i) {
    oval([0x68a633, 0x5a9c32, 0x69a836, 0x68a938][i], -0.76 + i * 0.49,
      0.56, 0, 0.34, 0.52, 0.48).rotation.y = 2.84 * i
    oval(i % 2 ? 0x89c03a : 0x94c83b, -0.76 + i * 0.49, 0.93, 0, 0.34, 0.14, 0.44)
  }
}

function flowers(palette) {
  return ({ petal, rod }) => {
    for (let i = 0; i < 10; ++i) {
      const x = (i % 5 - 2) * 0.29 + Math.cos(i * 3.14) * 0.046
      const z = (i < 5 ? -0.17 : 0.17) + 0.065 * Math.sin(i * 1.99)
      const y = 0.42 + 0.105 * Math.cos(i * 2.3) - z * 0.28
      petal(i % 3 ? 0x4d972b : 0x64ab26, x, 0.14, z, 0.25, 0.22, 0.24).rotation.z = i
      petal(0x7db632, x + 0.07, 0.19, z + 0.06, 0.085, 0.23, 0.1).rotation.z = -0.7
      rod(0x398032, [x, 0.14, z], [x, y, z], 0.016, 0.016, 4)
      petal(palette[i % palette.length], x, y, z, 0.151, 0.138, 0.149)
      petal(0xffc934, x, y + 0.089, z + 0.045, 0.078, 0.056, 0.074)
    }
  }
}

function rock({ petal, oval }) {
  oval(0x9e9d8e, -0.2, 0.18, -0.11, 0.58, 0.35, 0.43).rotation.z = -0.27
  petal(0xb5b5a2, 0.37, 0.06, -0.13, 0.4, 0.33, 0.41).rotation.z = 0.12
  petal(0xc5c2ab, -0.04, -0.02, 0.34, 0.43, 0.21, 0.27)
}

function pot({ rod, petal }) {
  rod(0xc96d49, [0, 0, 0], [0, 0.44, 0], 0.225, 0.31, 12)
  rod(0xe58957, [0, 0.35, 0], [0, 0.47, 0], 0.327, 0.33, 12)
  rod(0x72442c, [0, 0.47, 0], [0, 0.483, 0], 0.29, 0.29, 12)
  for (let i = 0; i < 9; ++i) {
    const a = i * 2.39
    const top = 0.66 + 0.13 * Math.cos(i * 1.6)
    const x = 0.185 * Math.sin(a)
    const z = 0.185 * Math.cos(a)
    const item = petal(i % 2 ? 0x7ebc43 : 0x4b983a, x, top, z, 0.09, 0.29, 0.117)
    item.rotation.set(z * 3.7, 0, -x * 3.7)
    if (i % 2) petal(i % 4 === 1 ? 0xff6473 : 0xffda53, x, top + 0.25, z, 0.13, 0.13, 0.13)
  }
}

function tuft({ petal }) {
  for (let i = 0; i < 6; ++i) {
    petal([0x96c849, 0x7cbb32, 0xb9d958][i % 3], i * 0.08, 0.07, 0.1 * Math.cos(i * 4),
      0.063, 0.12 + 0.04 * Math.cos(i * 1.8), 0.046).rotation.z = 0.82 * Math.cos(i * 2)
  }
}

function wall({ box }) {
  box(0x959996, 0, 0.11, 0, 2, 0.22, 0.32)
  box(0xb2b5b0, 0, 0.63, 0, 2, 0.84, 0.223)
  for (let row = 0; row < 3; ++row) {
    const breaks = row === 1 ? [-1, -0.5, 0.5, 1] : [-1, 0, 1]
    for (let i = 1; i < breaks.length; ++i) {
      box((row + i) % 2 ? 0xd7d8d1 : 0xd4d4cd,
        (breaks[i - 1] + breaks[i]) / 2, 0.355 + row * 0.28, 0,
        breaks[i] - breaks[i - 1] - 0.014, 0.265, 0.255)
    }
  }
  box(0x666e77, 0, 1.075, 0, 2, 0.093, 0.34)
  box(0x868d95, 0, 1.16, 0, 1.994, 0.08, 0.3)
}

function post({ box }) {
  box(0x909699, 0, 0.15, 0, 0.53, 0.3, 0.53)
  box(0xb6bbb7, 0, 0.84, 0, 0.454, 1.12, 0.454)
  for (let i = 0; i < 4; ++i) {
    box(i % 2 ? 0xdedcd1 : 0xd5d5cf, 0, 0.42 + 0.28 * i, 0, 0.48, 0.262, 0.48)
  }
  box(0x5d6674, 0, 1.44, 0, 0.535, 0.08, 0.535)
  box(0x747e89, 0, 1.51, 0, 0.56, 0.08, 0.56)
  box(0x808a93, 0, 1.57, 0, 0.526, 0.06, 0.526)
  box(0x3d444c, 0, 1.19, 0.255, 0.32, 0.172, 0.027)
  box(0xd2be92, 0, 1.19, 0.271, 0.267, 0.115, 0.012)
}

function mailbox({ box }) {
  box(0x9b302a, 0, 0.25, 0, 0.53, 0.46, 0.215)
  box(0xe33a29, 0, 0.237, 0.11, 0.55, 0.447, 0.048)
  box(0xff5131, 0, 0.487, 0, 0.6, 0.076, 0.32).rotation.x = 0.08
  box(0x653c34, 0, 0.371, 0.14, 0.43, 0.058, 0.025)
  box(0xf35235, 0, 0.424, 0.16, 0.493, 0.051, 0.105).rotation.x = 0.25
  box(0xffebc8, 0, 0.27, 0.14, 0.132, 0.026, 0.02)
  box(0xffebc8, 0, 0.206, 0.14, 0.132, 0.026, 0.02)
  box(0xffebc8, 0, 0.164, 0.14, 0.026, 0.11, 0.02)
}

function path({ box }) {
  box(0xb4aea0, 0, 0.04, 0, 2, 0.08, 1)
  box(0xe4decc, 0, 0.09, 0, 1.971, 0.02, 0.971)
}

function lantern({ box, rod }) {
  const metal = 0x3d4854
  rod(metal, [0, 0, 0], [0, 0.1, 0], 0.195, 0.17)
  rod(metal, [0, 0.08, 0], [0, 0.48, 0], 0.11, 0.09)
  rod(metal, [0, 0.48, 0], [0, 2.06, 0], 0.078, 0.051)
  box(metal, 0, 2.09, 0, 0.33, 0.088, 0.33)
  box(0xffde87, 0, 2.32, 0, 0.28, 0.43, 0.28)
  for (const x of [-0.14, 0.14]) {
    for (const z of [-0.14, 0.14]) box(metal, x, 2.32, z, 0.028, 0.43, 0.028)
  }
  box(metal, 0, 2.54, 0, 0.44, 0.06, 0.44)
  rod(0x51616b, [0, 2.56, 0], [0, 2.7, 0], 0.284, 0.056, 4).rotation.y = Math.PI / 4
}

function utilityPole({ box, rod }) {
  const metal = 0x55616b
  rod(0xa5a7a2, [0, 0, 0], [0, 7.65, 0], 0.16, 0.11, 10)
  rod(0x535861, [0, 0, 0], [0, 1.26, 0], 0.179, 0.161, 10)
  for (const y of [0.13, 0.55, 0.97]) {
    rod(0xf4af2a, [0, y, 0], [0, y + 0.17, 0], 0.186, 0.182, 10)
  }
  for (const y of [4.1, 5.6, 6.0, 7.21]) rod(metal, [0, y, 0], [0, y + 0.108, 0], 0.163, 0.164, 9)
  for (const [y, w] of [[7.16, 1.12], [6.02, 0.83]]) {
    box(metal, 0, y, 0.14, w * 2, 0.12, 0.104)
    for (const side of [1, -1]) {
      rod(metal, [0, y - 0.53, 0.14], [side * 0.78 * w, y, 0.14], 0.039)
      for (const x of [0.51 * w * side, 0.925 * w * side]) {
        rod(metal, [x, y, 0.14], [x, y + 0.38, 0.14], 0.038)
        rod(0xd9e6e8, [x, y + 0.115, 0.14], [x, y + 0.232, 0.14], 0.089, 0.069)
        rod(0xc9dfe6, [x, y + 0.238, 0.14], [x, y + 0.312, 0.14], 0.089, 0.072)
      }
    }
  }
  rod(0x78848f, [-0.32, 4.67, 0], [-0.32, 5.49, 0], 0.24, 0.24, 12)
  rod(metal, [-0.32, 5.44, 0], [-0.32, 5.53, 0], 0.268, 0.27, 12)
  rod(metal, [0, 4.04, 0], [0.19, 4.61, 0], 0.052)
  rod(metal, [0.19, 4.61, 0], [0.65, 4.73, 0], 0.052)
  box(metal, 0.68, 4.69, 0, 0.5, 0.086, 0.19)
  box(0xfef3d4, 0.68, 4.61, 0, 0.43, 0.094, 0.15)
}

function bicycle({ mesh, rod, box, oval }) {
  const tire = 0x373e44, silver = 0xaeafb3, frame = 0xcc472b, leather = 0x613324
  for (const x of [-0.58, 0.58]) {
    mesh(new THREE.TorusGeometry(0.343, 0.036, 6, 24), tire, x, 0.38, 0)
    mesh(new THREE.TorusGeometry(0.309, 0.014, 4, 20), silver, x, 0.38, 0)
    for (let i = 0; i < 6; ++i) {
      const a = i * Math.PI / 6
      const dx = 0.307 * Math.cos(a), dy = 0.307 * Math.sin(a)
      rod(silver, [x - dx, 0.38 - dy, 0], [x + dx, 0.38 + dy, 0], 0.006, 0.006, 4)
    }
    rod(silver, [x, 0.38, -0.045], [x, 0.38, 0.045], 0.057)
  }
  const rear = [-0.58, 0.38, 0], front = [0.58, 0.38, 0]
  const pedal = [-0.07, 0.35, 0], seat = [-0.24, 0.8, 0], head = [0.386, 0.861, 0]
  for (const [a, b] of [[rear, pedal], [rear, seat], [pedal, seat], [pedal, head], [front, head], [[-0.16, 0.569, 0], head]]) {
    rod(frame, a, b, 0.027)
  }
  rod(silver, [-0.24, 0.8, 0], [-0.283, 0.956, 0], 0.025)
  oval(leather, -0.25, 0.977, 0, 0.155, 0.048, 0.114)
  rod(silver, head, [0.316, 1.09, 0], 0.026)
  rod(silver, [0.316, 1.09, -0.255], [0.316, 1.09, 0.255], 0.024)
  for (const z of [0.255, -0.255]) rod(leather, [0.316, 1.09, z], [0.17, 1.104, z], 0.036)
  rod(tire, [-0.07, 0.35, -0.057], [-0.07, 0.35, 0.057], 0.107)
  rod(silver, [-0.07, 0.35, 0.07], [0, 0.21, 0.128], 0.018)
  box(tire, 0, 0.21, 0.136, 0.105, 0.033, 0.103)
  rod(0xb77b42, [0.607, 0.83, 0], [0.607, 1.072, 0], 0.149, 0.206, 10)
  rod(0xe0a75b, [0.607, 1.046, 0], [0.607, 1.086, 0], 0.222, 0.224, 10)
  rod(0x83512d, [0.607, 1.086, 0], [0.607, 1.093, 0], 0.174, 0.174, 10)
}

export const gardenParts = [
  piece('tree', '香樟树', [4.5, 5.5, 4.5], canopy('tree')),
  piece('maple', '青枫', [3.5, 4.4, 3.5], canopy('maple')),
  piece('sakura', '樱花树', [4.5, 5.5, 4.5], canopy('sakura')),
  piece('cypress', '塔柏', [1.6, 4, 1.6], cypress),
  piece('shrub', '黄杨球', [1.5, 1, 1.4], shrub),
  piece('hedge', '绿篱', [2, 1, 0.9], hedge),
  piece('bloom', '雏菊花丛', [1.5, 0.6, 0.8], flowers([0xfffaf3, 0xffac11, 0xfff5d4, 0xffcc24])),
  piece('rose', '蔷薇花丛', [1.5, 0.6, 0.8], flowers([0xff7285, 0xfc3544, 0xff8493, 0xff4758])),
  piece('pot', '陶土花盆', [0.7, 1, 0.7], pot),
  piece('rock', '景观石', [1.4, 0.65, 1], rock),
  piece('tuft', '青草丛', [0.5, 0.25, 0.3], tuft),
  piece('path', '铺路石板', [2, 0.1, 1], path),
  piece('wall', '庭院围墙', [2, 1.2, 0.34], wall, '结构'),
  piece('post', '庭院门柱', [0.56, 1.6, 0.56], post, '结构'),
  piece('mail', '红色信箱', [0.6, 0.54, 0.34], mailbox, '装饰'),
  piece('lamp', '庭院灯', [0.44, 2.7, 0.44], lantern, '装饰'),
  piece('pole', '电线杆', [2.24, 7.65, 0.54], utilityPole, '装饰'),
  piece('bike', '城市单车', [1.92, 1.15, 0.58], bicycle, '装饰')
]

// Front faces +Z. The house's entry axis is x=2.4 and its last step ends at z=4.5.
export function garden() {
  const items = []
  const side = Math.PI / 2
  function add(id, x, z, scale = 1, ry = 0, y = 0) {
    const [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale]
    items.push({ id: 'g-' + id, x, y, z, ry, sx, sy, sz })
  }

  function fence(x1, z1, x2, z2, n) {
    const dx = (x2 - x1) / n
    const dz = (z2 - z1) / n
    for (let i = 0; i < n; ++i) {
      add('wall', x1 + dx * (i + 0.5), z1 + dz * (i + 0.5),
        [Math.hypot(dx, dz) / 2, 0.96, 1], dz ? side : 0)
    }
  }
  fence(-8.57, 7.04, 0.72, 7.04, 5)
  fence(4.08, 7.04, 8.57, 7.04, 2)
  fence(-8.57, -7.35, 8.57, -7.35, 8)
  for (const x of [-8.4, 8.4]) fence(x, -7.18, x, 6.87, 7)
  add('post', 0.94, 7.04)
  add('post', 3.86, 7.04)
  add('mail', 0.94, 7.405, 1, 0, 0.52)
  for (let i = 0; i < 4; ++i) {
    add('path', 2.4, 4.95 + i * 0.861, [1.12, 1, 0.798])
  }

  // Tall silhouettes are staggered to keep the windows and entry visible.
  add('tree', -7.09, 1.65, [0.82, 1.06, 1.06], -0.13)
  add('maple', -7.12, -4.65, [0.93, 1.06, 1.18], -0.08)
  add('cypress', -7.02, -1.63, 0.9, 0.46)
  add('pole', -7.33, 5.14)
  add('tree', 7.07, -5.71, [0.83, 1.11, 0.96], 3.03)
  add('cypress', 7.08, -2.27, 0.91, 0.25)
  add('maple', 6.48, 4.15, [0.76, 0.65, 0.76], -1.71)
  add('bike', 6.04, -0.35, 1.045, -1.4)
  add('pot', 4.53, 3.18)
  add('pot', 0.22, 3.52, 0.89)
  add('pot', -0.37, 3.37, 0.67, 2.1)

  for (const x of [-6.92, -5.04, -3.16, -1.28]) add('hedge', x, 6.25, [0.92, 1.38, 1.05])
  for (const x of [5.68, 7.27]) add('hedge', x, 6.29, [0.784, 1.31, 1])
  for (const z of [-0.04, 1.78]) add('hedge', 7.57, z, [0.89, 1.29, 0.88], side)
  for (const [x, z, s] of [
    [-7.21, 3.58, 1.07], [-6.18, 3.27, 0.76], [-5.37, 4.12, 0.89],
    [-4.76, 2.93, 0.7], [-1.19, 3.25, 0.97], [-0.12, 6.02, 0.74],
    [6.85, 5.11, 0.93], [7.48, 4.49, 0.83], [5.4, 4.12, 0.72],
    [6.23, -2.17, 0.86], [7.39, -3.76, 1.1], [6.83, -6.29, 1.04],
    [4.63, -6.15, 0.87], [3.51, -6.33, 1.15], [-5.25, -6.13, 0.79]
  ]) add('shrub', x, z, s, x)
  add('rock', -5.66, 3.12, 0.86)
  add('rock', 5.81, 4.78, 0.66, 0.3)
  add('rock', 6.27, -3.64, 0.71, -0.6)
  add('bloom', -4.03, 3.2)
  add('rose', -2.56, 3.16)
  add('bloom', 0.69, 5.53, [0.98, 0.94, 0.82], side)
  add('rose', 4.16, 5.41, [1.07, 1.04, 1], side)
  add('rose', -6.18, 4.44, 0.85, 0.42)
  add('bloom', 7.44, -1.08, 0.76, side)
  add('bloom', 5.91, 3.04, 0.77)
  add('bloom', 4.73, 7.53, [0.81, 0.87, 0.73])
  add('rose', 6.02, 7.53, [0.91, 0.9, 0.74])
  add('rose', -0.04, 7.53, [0.81, 0.84, 0.73])
  add('bloom', -1.29, 7.53, [0.83, 0.91, 0.72])
  for (const [x, z] of [[-4.02, 4.85], [-3.62, 4.63], [-1.81, 5.29], [0.48, 4.56],
    [4.58, 4.22], [6.86, 2.58], [-4.75, 7.58], [7.19, 7.57], [8.73, 4.18], [8.72, -1.32]]) {
    add('tuft', x, z, 0.8, x > 8 ? side : z)
  }
  return items
}
