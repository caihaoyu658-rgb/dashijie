import * as THREE from 'three'

const tau = Math.PI * 2
const { sin, cos, sqrt, atan2, acos } = Math
const { clamp, lerp, smoothstep, damp } = THREE.MathUtils
const skin = 0xffbf8a, ink = 0x251d28, hair = 0x362838, tuft = 0x483342
const ivory = 0xfff6dc, milk = 0xfffdfa, navy = 0x243861, dark = 0x112847
const red = 0xf74124, orange = 0xff792c, gold = 0xffc337, blue = 0x087dcc
const sea = 0x00aff0, piping = 0x74e4ff, trim = 0x104a89
const shinLength = .239, thighLength = .236, ankleHeight = .098

// Smooth cross sections, with a squarer profile for cloth and shoes.
function profile(rows, power = 1, count = 24) {
  const pts = [], indices = []
  const shape = t => Math.sign(t) * Math.pow(Math.abs(t), power)
  rows.forEach(([y, w, d, offset = 0], j) => {
    for (let i = 0; i < count; i++) {
      const angle = i / count * tau
      pts.push(w * shape(sin(angle)), y, offset + d * shape(cos(angle)))
      if (!j) continue
      const a = (j - 1) * count + i, b = (j - 1) * count + (i + 1) % count
      indices.push(a,b,b + count, a,b + count,a + count)
    }
  })
  for (const top of [false, true]) {
    const start = top ? (rows.length - 1) * count : 0
    for (let i = 1; i < count - 1; i++) {
      if (top) indices.push(start, start + i, start + i + 1)
      else indices.push(start, start + i + 1, start + i)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function makeHero() {
  const root = new THREE.Group()
  root.name = '夏日探险员'
  const cloth = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.84 })
  const parts = new Map()
  function joint(parent, name, x = 0, y = 0, z = 0) {
    const part = new THREE.Group()
    part.name = name
    part.position.set(x,y,z)
    parent.add(part)
    parts.set(part, { pos:[], normals:[], colors:[], triangles:[] })
    return part
  }

  // Batch the decorations per rigid limb so seams and badges cost no extra draws.
  function add(part, color, geo, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) {
    const dst = parts.get(part), base = dst.pos.length / 3
    if (rx || ry || rz) geo.rotateX(rx).rotateZ(rz).rotateY(ry)
    geo.translate(x,y,z)
    const {r,g,b} = new THREE.Color(color)
    for (const val of geo.attributes.position.array) dst.pos.push(val)
    for (const val of geo.attributes.normal.array) dst.normals.push(val)
    for (let i = 0; i < geo.attributes.position.count; ++i) dst.colors.push(r,g,b)
    for (const idx of geo.index.array) dst.triangles.push(idx + base)
    geo.dispose()
  }
  const ball = (part, color, x,y,z, w,h,d, rz,ry,rx) => {
    const n = Math.max(w,h,d) >= .17 ? 28 : Math.max(w,h,d) > .06 ? 16 : 12
    add(part,color,new THREE.SphereGeometry(1,n,n/2 + 1).scale(w,h,d), x,y,z,rz,ry,rx)
  }
  const cord = (part, color, radius, path) => add(part,color,new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))),
    Math.max(6, (path.length - 1) * 3), radius, 7, false
  ))

  const hips = joint(root,'Hips'), body = joint(hips,'Spine')
  const head = joint(body,'Neck',0,.46,.009)
  const eyes = joint(head,'Blink',0,.16,0)
  const pack = joint(body,'Backpack',0,.346,-.145)

  // Soft cheeks, ears, curved features, and short locks below the cap.
  add(head,skin,profile([
    [.001,.024,.025],[.012,.09,.112],[.038,.161,.17],[.08,.212,.204],
    [.13,.24,.223],[.19,.25,.23],[.26,.245,.223],[.333,.225,.202],[.39,.12,.13]
  ],1,36),0,0,.018)
  for (const s of [-1,1]) {
    ball(head,skin,.246*s,.122,0,.046,.055,.037)
    ball(head,0xef9068,.258*s,.122,.029,.023,.033,.01)
    ball(head,0xff9879,.159*s,.103,.169,.035,.014,.008,0,.72*s)
    ball(eyes,ink,.088*s,0,.229,.025,.044,.014,0,.35*s)
    ball(eyes,milk,.088*s-.004,.014,.242,.008,.011,.004,0,.35*s)
    cord(head,hair,.008,[[.052*s,.222,.241],[.084*s,.233,.232],[.122*s,.226,.212]])
    ball(head,hair,.231*s,.242,.035,.048,.111,.109,-.15*s)
    ball(head,tuft,.217*s,.262,.132,.033,.078,.061,.34*s,.5*s)
    ball(head,hair,.192*s,.195,-.144,.09,.132,.108,-.36*s)
    ball(head,tuft,.131*s,.127,-.18,.077,.082,.07,-.25*s)
  }
  ball(head,0xffae77,0,.121,.24,.017,.014,.012)
  cord(head,0x913c35,.0055,[[-.049,.085,.219],[-.024,.071,.218],[0,.067,.217],[.027,.072,.218],[.05,.087,.22]])
  ball(head,hair,0,.221,-.064,.274,.198,.216)
  for (let i = -3; i <= 3; i++) {
    const x = i*.066
    ball(head,i%2 ? hair : tuft,x,.141+.008*Math.abs(i),-.222+.022*i*i*.53,
      .062,.084+.014*cos(i*2),.058,.23+.16*sin(i))
  }
  for (const [x,y,z,tilt] of [[-.174,.292,.17,-.55],[-.111,.293,.208,-.6],[-.035,.31,.227,-.68],[.064,.293,.226,-.72],[.152,.292,.184,-.67]]) {
    ball(head,hair,x,y,z,.055,.078,.037,tilt,x*3.6)
  }

  // Six-panel cap, stitched visor, back adjustment tab and a tiny mountain motif.
  add(head,red,profile([
    [.306,.29,.287],[.33,.294,.289],[.373,.287,.281],[.421,.264,.255],
    [.463,.221,.215],[.5,.16,.156],[.524,.089,.088],[.531,.014,.014]
  ],1,40))
  add(head,0xd72a20,profile([[.3,.286,.285],[.303,.294,.291],[.322,.295,.292],[.326,.292,.29]],1,40))
  for (let i = 0; i < 6; ++i) {
    const a = tau*(i+.5)/6
    const line = [[.324,.295],[.373,.288],[.421,.265],[.463,.222],[.5,.161],[.524,.09],[.531,.018]]
    cord(head,0xff8961,.0026,line.map(([y,r]) => [r*sin(a),y,r*.983*cos(a)]))
  }
  ball(head,0xe22f18,0,.533,0,.034,.015,.034)
  ball(head,0xff6333,0,.54,0,.027,.01,.027)
  ball(head,0xce251a,0,.296,.23,.253,.026,.211,0,0,.105)
  ball(head,0xff5730,0,.307,.23,.252,.022,.211,0,0,.105)
  cord(head,0xffb777,.0025,Array.from({length:15},(_,i) => {
    const a=(i-7)*.19
    return [.233*sin(a),.317-.02*cos(a),.23+.195*cos(a)]
  }))
  ball(head,ivory,0,.403,.264,.072,.064,.011,0,0,-.43)
  cord(head,trim,.009,[[-.05,.383,.286],[-.017,.426,.269],[.011,.394,.283],[.026,.411,.276],[.049,.383,.286]])
  ball(head,gold,.021,.434,.265,.013,.012,.006,0,0,-.43)
  ball(head,hair,0,.319,-.281,.103,.057,.014)
  cord(head,0xff7943,.014,[[-.112,.315,-.269],[-.058,.315,-.295],[0,.315,-.3],[.058,.315,-.295],[.112,.315,-.269]])
  for(let i=-3;i<=0;i++) ball(head,0xb63326,i*.021,.315,-.313+.00052*i*i,.005,.005,.003)
  cord(head,gold,.006,[[.037,.291,-.3],[.037,.337,-.3],[.072,.337,-.296],[.072,.291,-.296],[.037,.291,-.3]])

  // Raglan shirt over cuffed shorts.
  ball(body,skin,0,.437,0,.078,.088,.077)
  add(hips,navy,profile([[-.067,.146,.104],[-.03,.185,.125],[.024,.184,.128],[.086,.163,.115]],.88))
  add(body,ivory,profile([
    [.043,.175,.121],[.05,.193,.14],[.083,.195,.144],[.164,.18,.132],
    [.267,.186,.135],[.329,.201,.134],[.365,.189,.124],[.39,.15,.106],[.414,.084,.078]
  ],.93))
  add(body,orange,profile([[.072,.196,.145],[.099,.194,.145],[.162,.182,.134]],.93))
  add(body,gold,profile([[.178,.183,.134],[.195,.183,.135]],.93))
  add(body,trim,profile([[.394,.112,.097],[.407,.111,.098],[.422,.089,.081]],.93))
  ball(body,0xffb429,-.083,.292,.126,.032,.032,.009,0,-.27)
  cord(body,ivory,.005,[[-.1,.282,.13],[-.084,.302,.136],[-.067,.282,.14]])
  for (const s of [-1,1]) {
    const path = [[.129,.108,.109],[.138,.208,.105],[.136,.321,.115],[.138,.387,.064],
      [.139,.408,-.011],[.138,.377,-.105],[.13,.281,-.168]]
    cord(body,trim,.027,path.map(([x,y,z]) => [x*s,y,z]))
    cord(body,sea,.016,path.map(([x,y,z]) => [(x+.011)*s,y+.01,z+.008]))
    cord(body,trim,.021,[[.117*s,.141,.111],[.186*s,.109,.036],[.187*s,.1,-.089],[.151*s,.114,-.192]])
    ball(body,dark,.14*s,.225,.127,.033,.027,.01,0,.29*s)
    ball(body,gold,.14*s,.226,.137,.02,.008,.005,0,.29*s)
  }

  // The rear view stays in frame while walking. Give the pack a separate
  // front pocket, welt, zipper teeth, hanging pull, side bottle and badge.
  cord(pack,trim,.014,[[-.06,.01,-.07],[-.047,.053,-.065],[0,.06,-.064],[.047,.053,-.065],[.06,.01,-.07]])
  add(pack,blue,profile([
    [-.355,.124,.061],[-.341,.161,.091],[-.31,.18,.105],[-.114,.181,.106],
    [-.056,.17,.099],[-.019,.14,.083],[.008,.088,.054],[.013,.037,.03]
  ],.68),0,0,-.064)
  add(pack,trim,profile([[-.359,.131,.073],[-.348,.161,.092],[-.324,.177,.106],[-.305,.181,.106]],.68),0,0,-.064)
  const zipper = [[-.181,-.273,-.073],[-.181,-.112,-.073],[-.161,-.042,-.073],[-.086,.008,-.073],[0,.014,-.073],
    [.086,.008,-.073],[.161,-.042,-.073],[.181,-.112,-.073],[.181,-.273,-.073]]
  cord(pack,dark,.009,zipper)
  cord(pack,piping,.004,zipper.map(([x,y,z]) => [x,y,z-.011]))
  add(pack,sea,profile([
    [-.313,.114,.034],[-.302,.139,.048],[-.273,.148,.054],[-.199,.148,.053],
    [-.172,.139,.049],[-.159,.113,.043],[-.154,.074,.037]
  ],.57),0,0,-.162)
  cord(pack,trim,.007,[[-.143,-.214,-.197],[-.116,-.193,-.211],[0,-.189,-.218],[.116,-.193,-.211],[.143,-.214,-.197]])
  for(let i=-8;i<=8;i++) ball(pack,piping,i*.013,-.19-.004*(i/8)**2,-.224+.006*(i/8)**2,.003,.003,.0025)
  ball(pack,gold,-.084,-.197,-.223,.014,.012,.008)
  cord(pack,gold,.005,[[-.084,-.199,-.225],[-.071,-.231,-.229],[-.09,-.234,-.229],[-.084,-.199,-.225]])
  for (const s of [-1,1]) {
    cord(pack,ivory,.006,[[s*.032,-.275,-.216],[s*.104,-.275,-.212]])
    ball(pack,trim,s*.158,-.268,-.075,.051,.067,.064)
  }
  add(pack,orange,profile([[-.247,.036,.043],[-.212,.039,.039],[-.164,.038,.038],[-.15,.029,.029]],1,14),.172,0,-.071)
  add(pack,gold,profile([[-.154,.032,.032],[-.129,.031,.031],[-.127,.024,.024]],1,14),.172,0,-.071)
  ball(pack,trim,0,-.093,-.16,.063,.063,.014)
  ball(pack,gold,0,-.093,-.167,.055,.055,.014)
  ball(pack,ivory,0,-.093,-.174,.045,.045,.013)
  cord(pack,orange,.007,[[.033,-.103,-.184],[0,-.069,-.19],[-.033,-.103,-.184]])
  cord(pack,blue,.006,[[.025,-.113,-.185],[0,-.089,-.19],[-.025,-.113,-.185]])

  const limbs = [-1,1].map(s => {
    const side = s === 1 ? 'Left' : 'Right'
    const arm = joint(body,side+'Shoulder',s*.198,.329,0)
    const elbow = joint(arm,side+'Elbow',0,-.18)
    ball(arm,skin,0,-.135,0,.053,.097,.056)
    add(arm,ivory,profile([[-.124,.07,.073],[-.09,.078,.08],[-.026,.083,.087],[.025,.074,.076],[.056,.048,.049],[.065,.013,.013]]))
    add(arm,orange,profile([[-.127,.072,.076],[-.118,.073,.077],[-.104,.077,.08]]))
    ball(elbow,skin,0,-.075,0,.049,.116,.052)
    ball(elbow,skin,0,-.191,.005,.054,.068,.061)
    ball(elbow,skin,-.032*s,-.179,.044,.028,.039,.026,.26*s)
    if (s === 1) {
      add(elbow,trim,profile([[-.159,.046,.047],[-.126,.051,.052]]))
      ball(elbow,gold,.047,-.142,0,.013,.026,.026)
      ball(elbow,ivory,.054,-.142,0,.009,.018,.018)
    }

    const thigh = joint(hips,side+'Hip',s*.097)
    const knee = joint(thigh,side+'Knee',0,-thighLength)
    const foot = joint(knee,side+'Ankle',0,-shinLength)
    ball(thigh,skin,0,-.175,0,.067,.125,.069)
    add(thigh,navy,profile([[-.172,.091,.094],[-.144,.096,.099],[-.066,.095,.111],[.002,.086,.115],[.04,.061,.087]],.88))
    add(thigh,0x385482,profile([[-.183,.093,.094],[-.178,.097,.098],[-.151,.098,.101]],.9))
    cord(thigh,0x46608a,.003,[[.088*s,.003,0],[.096*s,-.069,0],[.097*s,-.15,0]])
    ball(knee,skin,0,-.048,0,.059,.107,.063)
    add(knee,ivory,profile([[-.246,.047,.049],[-.168,.049,.053],[-.089,.061,.063],[-.08,.058,.06]]))
    add(knee,blue,profile([[-.115,.059,.062],[-.1,.061,.064]]))
    add(knee,orange,profile([[-.132,.056,.06],[-.124,.058,.061]]))
    add(foot,dark,profile([[-.098,.065,.116,.036],[-.088,.073,.133,.041],[-.079,.074,.134,.041]],.74))
    add(foot,milk,profile([[-.089,.074,.134,.041],[-.074,.076,.137,.041],[-.055,.075,.135,.041]],.75))
    add(foot,red,profile([[-.061,.075,.133,.041],[-.04,.074,.131,.041],[-.016,.071,.107,.024],[.015,.066,.084,.005],[.031,.058,.063,-.006]],.77))
    ball(foot,ivory,0,-.044,.132,.069,.03,.047)
    ball(foot,trim,0,-.015,-.071,.058,.04,.023)
    for(let i=0;i<3;i++) cord(foot,ivory,.006,[[-.035,.019-.012*i,.062+.022*i],[0,.024-.011*i,.063+.022*i],[.035,.019-.012*i,.062+.022*i]])
    cord(foot,milk,.007,[[s*.073,-.038,-.041],[s*.074,-.044,.004],[s*.071,-.022,.054]])
    return {s,arm,elbow,thigh,knee,foot}
  })

  for (const [part, data] of parts) {
    const geo = new THREE.BufferGeometry()
    const attr = a => new THREE.Float32BufferAttribute(a,3)
    geo.setAttribute('position',attr(data.pos))
    geo.setAttribute('normal',attr(data.normals))
    geo.setAttribute('color',attr(data.colors))
    geo.setIndex(data.triangles)
    const mesh = new THREE.Mesh(geo,cloth)
    mesh.castShadow = true
    part.add(mesh)
  }
  parts.clear()

  let phase = 0, pace = 0, airborne = 0
  function update(dt, speed, air, time) {
    dt = clamp(dt,0,.1)
    pace = damp(pace,clamp(speed,0,8),14,dt)
    airborne = damp(airborne,air ? 1 : 0,air ? 12 : 20,dt)
    const move = smoothstep(pace,0,1.4), run = smoothstep(pace,1.75,6.1)
    const ground = 1 - airborne
    const cadence = .94 + .126*pace
    phase = (phase + dt * cadence * move * ground) % 1
    const p = tau*phase, wave = cos(p), breathe = sin(time*2.7)
    const stance = lerp(.55,.31,run)
    const reach = move*(.181 + .051*run)
    const lean = move*(.063 + .18*run)
    let height = .569 + ((.004*breathe-.002)*(1-move))
    height += move*lerp(-.041 * wave*wave, -.069+.078*sin(p-stance*Math.PI)**2, run)

    // A ground-relative stance followed by a high heel recovery. Limit the
    // pelvis height before solving both knees to prevent overextended legs.
    for (const limb of limbs) {
      const t = (phase+(limb.s<0 ? .5 : 0)) % 1
      const ramp = clamp(t/stance,0,1), swing = clamp((t-stance)/(1-stance),0,1)
      const angle = Math.PI*swing
      const lift = move*sin(angle)*(.062+.098*run) * (1+.32*cos(angle))
      const strike = -.12+.095*run, release = .39+.5*run
      const pitch = move*(t < stance
        ? strike*(1-smoothstep(ramp,0,.28)) + release*smoothstep(ramp,.61,1)
        : lerp(release,strike,smoothstep(swing,.25,.94))+.32*sin(angle))
      const z = t < stance ? reach*(1-2*ramp)
        : -reach*cos(angle) - move*(.049+.053*run)*sin(2*angle)
      const y = lift + ankleHeight*cos(pitch) + (pitch>0 ? .16 : -.078)*sin(pitch)
      limb.pitch = pitch
      limb.z = z
      limb.y = y
      height = Math.min(height,y+sqrt((shinLength+thighLength-.001)**2-z*z))
    }
    hips.position.set(.018*sin(p)*move*ground,lerp(height,.565,airborne),0)
    body.rotation.set(lean*ground+.1*airborne, -.168*wave*move*ground, -.042*sin(p)*move*ground)
    body.scale.y = 1 + .008*breathe*(1-move)
    head.rotation.set(-lean*.78*ground-.06*airborne+.017*sin(time*2.7-.4),
      .132*wave*move*ground+.072*sin(time*.81)*(1-move), .033*sin(p)*move*ground)
    eyes.scale.y = 1 - .93*smoothstep(Math.cos(time*1.79+.5),.994,1)
    pack.rotation.x = .018+.04*move*(1+sin(2*p-.4))+.12*airborne
    pack.position.y = .346+.008*move*sin(2*p+.35)
    for (const {s,thigh,knee,foot,arm,elbow,y,z,pitch} of limbs) {
      const dy = height-y
      const bend = acos(clamp((dy*dy+z*z-thighLength**2-shinLength**2)/(2*thighLength*shinLength),-1,1))
      const hip = -atan2(z,dy) - atan2(shinLength*sin(bend),thighLength+shinLength*cos(bend))
      thigh.rotation.x = lerp(hip,s===1 ? -1.03 : .08,airborne)
      knee.rotation.x = lerp(bend,s===1 ? .87 : 1.08,airborne)
      foot.rotation.x = lerp(pitch-hip-bend,s===1 ? .34 : -.44,airborne)
      const armPhase = s*cos(p-.08)
      arm.rotation.x = lerp(.107 + move*(armPhase*(.49+.38*run)+.34*run) + .034*s*breathe*(1-move),
        s===1 ? .79 : -1.05,airborne)
      arm.rotation.z = s*(.152+.036*move+.018*breathe+.67*airborne)
      elbow.rotation.x = lerp(-.22-move*(.14+.81*run-.12*armPhase),-.43,airborne)
    }
  }
  update(0,0,false,0)
  return {root,update}
}
