// Coordinates are metres. Facades face south, towards +Z.
export function homes(k) {
  const { box, ball, cyl, beam, tri, block, tree, bush, flowers, sign } = k
  const pi = Math.PI
  const white = 0xfff9e7, timber = 0x774631, wood = 0xb77147, dark = 0x553930
  const iron = 0x49545c, stone = 0xc8c6bc, glass = 0x70b5df
  const blue = [0x2665bd, 0x124181, 0x4889d7]
  const rose = [0xd35261, 0x933848, 0xe87671]
  const brown = [0x94654c, 0x5b3f35, 0xb58260]

  function solid(x, z, w, d, h, col) {
    box(x,h/2,z,w,h,d,col)
    block(x,z,w,d,h)
  }
  function shell(x,z,w,d,h,col) {
    solid(x,z,w,d,h,col)
    box(x,0.19,z,w+0.09,0.38,d+0.09,stone)
  }
  function quad(a,b,c,d,col) {
    tri(a,b,c,col)
    tri(a,c,d,col)
  }

  // Ridge normally runs east/west. Turning it exposes a triangular front gable.
  function roof(x,y,z,w,d,rise,palette,wall,turned=false,overhang=0.4) {
    const [tile,shade,edge] = palette
    const half = (turned?w:d)/2, span = half+overhang
    const length = (turned?d:w)+overhang*2
    const angle = Math.atan(rise/half), fall = rise*span/half, slope = Math.hypot(span,fall)
    const ridge = y+rise, eave = ridge-fall
    const at = (u,v,t) => turned?[x+t,v,z+u]:[x+u,v,z+t]
    function plank(u,v,t,l,h,b,c,f=0) {
      if (turned) box(x+t,v,z+u,b,h,l,c,0,0,-f)
      else box(x+u,v,z+t,l,h,b,c,f)
    }
    for(const s of [-1,1]) {
      const g = s*(length/2-overhang)
      tri(at(g,y,-half),at(g,ridge,0),at(g,y,half),wall)
      plank(g,y,0,0.1,0.14,half*2,shade)
      plank(0,ridge-fall/2,s*span/2,length,0.15,slope,tile,s*angle)
      plank(0,eave-0.08,s*span,length+0.06,0.15,0.16,shade)
      plank(0,eave+0.012,s*span,length+0.09,0.062,0.18,edge)
      for(const j of [-1,1]) {
        plank(j*length/2,ridge-fall/2-0.055,s*span/2,0.115,0.21,slope+0.07,shade,s*angle)
        plank(j*length/2,ridge-fall/2+0.05,s*span/2,0.14,0.065,slope+0.12,edge,s*angle)
      }
      // Raised tile ribs end in a rounded tile cap at the fascia.
      const ribs = Math.round(length/0.35)
      for(let i=1;i<ribs;i++) {
        const u = (i/ribs-0.5)*length
        beam(at(u,ridge+0.092,0),at(u,eave+0.084,s*(span+0.06)),0.046,i%4===0?tile:edge,6)
      }
      const courses = Math.ceil(slope/0.49)
      for(let i=1;i<courses;i++) {
        plank(0,ridge+0.082-fall*i/courses,s*span*i/courses,length,0.024,0.035,shade,s*angle)
      }
    }
    beam(at(-length/2-0.13,ridge+0.12,0),at(length/2+0.13,ridge+0.12,0),0.15,tile,10)
    plank(0,ridge+0.24,0,length+0.22,0.06,0.16,edge)
  }

  function windowPane(x,y,z,w,h,frame=timber,curtain=0xd9f0f8,n=2) {
    const l=x-w/2, r=x+w/2, b=y-h/2, t=y+h/2
    box(x,y,z+0.025,w+0.14,h+0.14,0.09,frame)
    box(x,y,z+0.085,w,h,0.04,glass)
    box(x,t-h*0.09,z+0.11,w,h*0.18,0.02,0x5086b0)
    // Reflected sky fragments, slightly recessed behind the sash.
    for(let i=0;i<n;i++) {
      const a=l+i*w/n, step=w/n
      quad([a+step*0.08,b,z+0.124],[a+step*0.28,b,z+0.124],
           [a+step*0.96,t,z+0.124],[a+step*0.76,t,z+0.124],0x91d0e9)
      if (i) box(a,y,z+0.158,0.052,h,0.065,frame)
    }
    if(curtain) for(const s of [-1,1]) {
      const a=s<0?l:r, width=Math.min(0.48,w/5)*-s
      const point=(u,v)=>[a+u*width,v,z+0.137]
      quad(point(0,t),point(1,t),point(0.49,b+h*0.28),point(0,b+h*0.28),curtain)
      quad(point(0,b+h*0.28),point(0.49,b+h*0.28),point(0.77,b),point(0,b),curtain)
      box(a+width*0.24,b+h*0.28,z+0.149,Math.abs(width*0.52),0.045,0.02,white)
    }
    box(x,b-0.065,z+0.099,w+0.24,0.095,0.25,frame)
    box(x,t+0.105,z+0.1,w+0.24,0.08,0.24,frame)
  }
  function sideWindows(x,z,w,d,levels,frame=timber,firstLevel=0) {
    for(let i=firstLevel;i<levels;i++){
      const y=1.75+3*i
      for(const s of [-1,1]) {
        const a=x+s*w/2, c=z+d*0.18
        box(a,y,c,0.1,1.37,1.84,frame)
        box(a+0.055*s,y,c,0.04,1.22,1.68,glass)
        box(a+0.08*s,y,c,0.04,1.24,0.05,frame)
        box(a+0.08*s,y+0.76,c,0.24,0.08,2,frame)
        box(x+s*w*0.26,y,z-d/2,1.94,1.26,0.12,frame)
        box(x+s*w*0.26,y,z-d/2-0.065,1.8,1.12,0.036,glass)
        box(x+s*w*0.26,y,z-d/2-0.09,0.05,1.14,0.04,frame)
      }
    }
  }
  function rail(x,y,z,w,h,c,pitch=0.24) {
    const n=Math.ceil(w/pitch)
    box(x,y+h,z,w+0.08,0.086,0.092,c)
    box(x,y+0.065,z,w+0.04,0.063,0.066,c)
    for(let i=0;i<=n;i++) box(x-w/2+w*i/n,y+h/2,z,0.038,h,0.045,c)
  }
  function door(x,z,panel,frame) {
    box(x,1.22,z+0.07,1.59,2.44,0.16,frame)
    box(x,1.19,z+0.16,1.36,2.2,0.055,panel)
    box(x,1.84,z+0.2,1.12,0.64,0.042,0x93c7d4)
    for(const dx of [-0.28,0,0.28]) box(x+dx,1.84,z+0.23,0.026,0.66,0.04,frame)
    box(x,0.85,z+0.2,1.06,1.03,0.038,frame)
    box(x,0.85,z+0.226,0.96,0.93,0.03,panel)
    box(x+0.48,1.1,z+0.27,0.055,0.33,0.072,0xecc574)
    box(x,0.09,z+0.46,2.04,0.18,0.9,0xe7dfd2)
    box(x+1,1.96,z+0.12,0.2,0.41,0.21,iron)
    box(x+1,1.96,z+0.225,0.16,0.32,0.046,0xffefaa)
  }
  function aircon(x,z) {
    solid(x,z,1.04,0.44,0.78,0xeae7d8)
    cyl(x-0.14,0.41,z+0.236,0.28,0.28,0.042,0x7c8c91,16,pi/2)
    for(let i=-3;i<=3;i++) box(x-0.14,0.41+i*0.069,z+0.27,0.55-Math.abs(i)*0.041,0.023,0.04,white)
    box(x+0.33,0.57,z+0.237,0.18,0.082,0.032,0x6294b4)
    beam([x+0.39,0.6,z],[x+0.39,2.36,z],0.04,stone)
  }
  function walkway(x,z0,z1,w,colour) {
    const n=Math.round((z1-z0)/0.91), step=(z1-z0)/n
    for(let i=0;i<n;i++) box(x,0.024,z0+(i+0.5)*step,w,0.06,step-0.055,colour)
  }
  function yard(left,right,back,front,gate,opening,h,wall,cap,grass) {
    const width=right-left,depth=front-back
    box((left+right)/2,0.002,(front+back)/2,width,0.028,depth,grass)
    for(const a of [left,right]) {
      solid(a,(front+back)/2,0.19,depth,h,wall)
      box(a,h,(front+back)/2,0.23,0.093,depth,cap)
    }
    solid((left+right)/2,back,width,0.2,h,wall)
    box((left+right)/2,h,back,width,0.093,0.25,cap)
    for(const [a,b] of [[left,gate-opening/2],[gate+opening/2,right]]) {
      solid((a+b)/2,front,b-a,0.2,h,wall)
      box((a+b)/2,h,front,b-a,0.093,0.27,cap)
    }
    for(const a of [gate-opening/2,gate+opening/2]) {
      solid(a,front,0.37,0.35,h+0.58,cap)
      box(a,h+0.59,front,0.42,0.09,0.39,wall)
    }
  }

  // Nobi residence. The sliding gate is retracted behind the left wall.
  {
    const wall=0xffedbd, gate=-13.5, f=32.4
    yard(-18.52,2.32,15.16,f,gate,3.1,1.06,0xc5c4bb,0xe5dfcd,0xb8d687)
    walkway(gate,26.52,32.55,2.14,0xe4d8bf)
    shell(-8.7,22.45,12,8.1,3.17,wall)
    roof(-8.7,3.17,22.45,12,8.1,1.42,blue,wall)
    sideWindows(-8.7,22.45,12,8.1,1)
    box(-10.45,4.65,22.46,7.4,2.98,7.02,wall)
    roof(-10.45,6.14,22.46,7.4,7.02,1.28,blue,wall)
    sideWindows(-10.45,22.46,7.4,7.02,2,timber,1)
    for(const x of [-14.13,-6.77]) box(x,4.67,25.99,0.115,2.95,0.095,wood)
    windowPane(-10.45,4.81,25.98,3.6,1.76,timber,0xb1e0ed)
    box(-10.45,5.9,26.23,4.13,0.11,0.59,blue[1],0.12)
    box(-10.45,3.97,26.38,4,0.12,0.72,0xf1daaf)
    rail(-10.45,4.02,26.73,3.95,0.61,0x974832,0.29)
    for(const x of [-12.415,-8.485]) box(x,4.62,26.4,0.065,0.08,0.71,0x974832)
    for(const x of [-14.65,-12.23,-8.49,-5.04,-2.78]) box(x,1.56,26.54,0.105,3.12,0.1,timber)
    door(gate,26.5,wood,dark)
    box(gate,2.72,26.89,2.54,0.13,1.1,blue[0],0.14)
    for(const x of [-10.38,-6.82]) windowPane(x,1.55,26.51,3.18,2.04,timber,0xc3e9e6)
    windowPane(-3.97,1.75,26.51,1.39,1.03,timber,white)
    box(-8.58,0.31,27.04,7.23,0.17,0.95,wood)
    for(const x of [-11.86,-10.24,-8.55,-6.94,-5.32]) box(x,0.16,27.37,0.13,0.32,0.14,timber)
    for(const x of [-14.79,-2.59]) {
      beam([x,0.07,26.64],[x,2.98,26.64],0.052,0x897766)
      beam([x,2.98,26.64],[x,2.98,26.99],0.059,0x897766)
    }
    aircon(-3.56,26.96)
    // Hanger rail, two towels and a pale short-sleeved shirt.
    for (const x of [-4.98,-1.46]) {
      cyl(x,1.01,28.7,0.04,0.04,2.02,iron)
      cyl(x,0.11,28.7,0.16,0.21,0.2,stone)
    }
    beam([-5.22,1.93,28.7],[-1.23,1.93,28.7],0.039,iron)
    for(const [x,w,h,c] of [[-4.5,0.61,0.91,0xfffbec],[-3.79,0.58,0.8,0x84d0ee],[-1.99,0.66,0.96,0xffc2b1]]) {
      box(x,1.95-h/2,28.72,w,h,0.04,c)
      box(x,2.03-h,28.744,w,0.033,0.016,white)
      for(const s of [-1,1]) box(x+s*w*0.37,1.95,28.75,0.05,0.11,0.059,0x547dc9)
    }
    for(const s of [-1,1]) {
      beam([-2.87,1.92,28.7],[-2.87+s*0.34,1.75,28.7],0.018,iron)
      box(-2.87+s*0.324,1.625,28.7,0.28,0.26,0.08,white,0,0,s*0.65)
    }
    box(-2.87,1.42,28.7,0.52,0.76,0.09,white)
    // Concrete block wall, mortar lines and the characteristic pierced blocks.
    for (const [a,b] of [[-18.52,-15.07],[-11.94,2.32]]) {
      for(let i=1;i<4;i++) box((a+b)/2,i*0.26,f+0.101,b-a,0.012,0.011,0x959997)
      for(let x=a+0.82;x<b;x+=0.82) box(x,0.51,f+0.102,0.013,1.01,0.01,0x9da09d)
    }
    for(const x of [-10.25,-7.79,-5.33,-2.87,-0.41]) {
      box(x,0.65,f+0.111,0.52,0.2,0.02,0x60615a)
      for(const s of [-1,1]) box(x,0.65,f+0.128,0.53,0.046,0.02,stone,0,0,s*0.38)
    }
    for(const x of [-15.03,-11.97]) {
      box(x,1.09,32.31,0.15,2.18,0.16,timber)
      box(x,1.995,32.27,0.17,0.13,0.62,dark)
    }
    box(gate,2.14,32.3,3.55,0.14,0.54,timber)
    roof(gate,2.27,32.10,3.34,0.47,0.13,brown,wall,false,0.16)
    rail(-15.86,0.05,32.15,2.25,1.61,timber,0.113)
    block(-15.86,32.15,2.25,0.09,1.65)
    sign(-11.97,1.39,32.587,0.33,0.19,'野比','#fff3d0','#463022')
    box(-11.42,1.13,32.31,0.54,0.34,0.32,0xce4138)
    box(-11.42,1.18,32.48,0.38,0.043,0.025,0x472d26)
    tree(0.08,24.83,5.7)
    tree(-16.81,19.35,4.8)
    for(const x of [-17.66,-16.3,-11.24,-9.87,-1.13,0.36,1.56]) bush(x,31.28,x< -11&&x> -13?.92:1.26)
    for(const z of [26.6,28,29.3]) bush(1.41,z,0.93)
    flowers(-6.64,31.58,4.85)
    flowers(-15.58,28.85,2.9,'z')
    flowers(-11.57,29.33,2.1,'z')
    // Neighbours set out small pots of hydrangeas against the sunny wall.
    for (const [x,s,petals] of [[-17.5,.96,0xff89ad],[-11.48,.84,0xff82a8],[-10.87,1.06,0x9698ef],[-10.24,.71,0xfff7dc],[-6.32,.95,0xb693ee],[-5.75,.81,0xff98bd],[-2.06,1.12,0x9397ef]]) {
      const z=32.79
      cyl(x,.17*s+.024,z,.222*s,.146*s,.34*s,0xbe6641,12)
      cyl(x,.335*s+.024,z,.25*s,.25*s,.067*s,0xe7875a,12)
      cyl(x,.377*s+.024,z,.209*s,.209*s,.018*s,0x63453a,12)
      block(x,z,.425*s,.425*s,.54*s)
      for(let i=0;i<7;i++){
        const a=i*2.4,dx=Math.cos(a)*s,dz=Math.sin(a)*s
        ball(x+dx*.16,.496*s,z+dz*.16,.165*s,(.11+.05*(i%2))*s,.162*s,i%3===0?0x39824b:0x5aab43)
      }
      for(let i=0;i<3;i++){
        const bx=x+(i-1)*.154*s,bz=z+(i===1?.088:-.028)*s,by=(i===1?.746:.646)*s
        cyl(bx,by-.088*s,bz,.013,.011,.21*s,0x3d863f,5)
        ball(bx,by,bz,.129*s,.117*s,.132*s,petals)
        for(let j=0;j<5;j++){
          const a=j*2.4
          ball(bx+.094*Math.cos(a)*s,by+.09*Math.sin(a)*s,bz+.091*s,.042*s,.04*s,.04*s,j%2?petals:0xffeee9)
        }
      }
    }
  }

  // Minamoto residence. Gabled attic with a cross-mullioned porthole.
  {
    const wall=0xffe0d0, trim=0xfdf6ed, pink=0xec9892
    yard(-45.8,-25.69,15.2,32.38,-34.5,2.68,0.86,0xe5b59c,trim,0xb6d887)
    walkway(-34.5,25.65,32.54,1.86,0xffdfc2)
    shell(-38.46,22.05,7.68,8.1,6.05,wall)
    shell(-32.04,21.81,5.18,7.62,5.94,0xffd1c2)
    roof(-38.46,6.05,22.05,7.68,8.1,2.76,rose,wall,true)
    roof(-32.04,5.94,21.81,5.18,7.62,1.95,rose,0xffd1c2)
    sideWindows(-38.46,22.05,7.68,8.1,2,trim)
    sideWindows(-32.04,21.81,5.18,7.62,2,trim)
    for(const [z,r,c] of [[26.13,0.66,trim],[26.19,0.53,0x5892b2]]) {
      cyl(-38.46,7.22,z,r,r,0.1,c,24,pi/2)
    }
    box(-38.46,7.22,26.26,0.052,1.12,0.06,trim)
    box(-38.46,7.22,26.26,1.12,0.052,0.06,trim)
    windowPane(-38.46,4.53,26.12,3.48,2.13,trim,0xffdbe0,3)
    windowPane(-38.46,1.54,26.12,4.52,1.87,trim,0xffdbe0,4)
    for(const s of [-1,1]) {
      const a=-38.46+s*2.1
      box(a,4.56,26.18,0.51,2.25,0.09,pink)
      for(let i=0;i<9;i++) box(a,3.61+i*0.234,26.245,0.45,0.05,0.05,0xce7175)
      box(a,3.95,26.66,0.06,0.09,1.14,pink)
      box(a,3.55,27.18,0.115,0.99,0.115,trim)
      ball(a,4.09,27.18,0.104,0.104,0.104,trim)
    }
    box(-38.46,3.08,26.61,4.42,0.23,1.25,pink)
    rail(-38.46,3.18,27.2,4.15,0.79,trim,0.19)
    box(-38.46,4,27.2,4.26,0.096,0.13,pink)
    windowPane(-31.61,4.56,25.64,2.33,1.53,trim,0xffdbcc)
    windowPane(-31.52,1.54,25.64,2.5,1.75,trim,0xffdbcc)
    box(-34.5,1.37,26.18,2.24,2.74,1.21,wall)
    block(-34.5,26.18,2.24,1.21)
    door(-34.5,26.79,0x99573e,trim)
    roof(-34.5,2.74,26.49,2.47,1.72,0.8,rose,wall,true,0.18)
    for (const s of [-1,1]) {
      box(-34.5+s*1.03,1.37,27.23,0.14,2.74,0.14,trim)
      ball(-34.5+s*1.34,1.67,32.38,0.17,0.17,0.17,0xffdf90)
      const x=-34.5+s*1.26
      block(x,31.57,0.12,1.36,1.1)
      for(let i=0;i<7;i++) {
        const h=1.12-Math.abs(3-i)*0.058
        box(x,h/2,32.17-i*0.192,0.069,h,0.144,trim)
      }
      for(const y of [0.24,0.79]) box(x,y,31.61,0.098,0.086,1.28,trim)
    }
    sign(-33.16,1.22,32.566,0.25,0.22,'源','#fff8eb','#60322c')
    for(const [x,len] of [[-40.78,9.51],[-29.43,6.66]]) {
      for(let i=0;i<Math.floor(len/1.28);i++) {
        const a=x-len/2+0.68+i*1.28
        bush(a,31.54,0.8)
        for(const [dx,c] of [[-0.26,0xba94f0],[0,0xff9abf],[0.23,0x939fe9]]) ball(a+dx,1.02-Math.abs(dx)*0.46,31.83,0.207,0.19,0.21,c)
      }
    }
    tree(-27.71,25.95,5.23)
    tree(-43.88,22.02,4.38)
    flowers(-39.44,26.82,4.18)
    flowers(-31.61,26.54,2.48)
    flowers(-36.21,29.2,2.8,'z')
    flowers(-32.96,29,3.2,'z')
    // A little cream city bicycle parked parallel to the garden wall.
    const bx=-30.32, bz=29.24
    const bike=(u,v,d=0)=>[bx+u,v,bz+d]
    for(const x of [-0.55,0.55]) {
      const point=i=>bike(x+Math.cos(i*pi/8)*0.32,0.368+Math.sin(i*pi/8)*0.32)
      for(let i=0;i<16;i++) {
        beam(point(i),point(i+1),0.03,0x383d48,6)
        if(i%2===0) beam(point(i),bike(x,0.368),0.006,stone,4)
      }
    }
    for(const [a,b] of [[[-0.55,0.37],[-0.17,0.83]],[[-0.55,0.37],[-0.05,0.34]],
      [[-0.05,0.34],[-0.17,0.83]],[[-0.05,0.34],[0.35,0.75]],
      [[0.55,0.37],[0.3,0.94]],[[-0.15,0.66],[0.34,0.77]]]) {
      beam(bike(...a),bike(...b),0.026,0xe49439)
    }
    ball(bx-0.17,0.86,bz,0.132,0.042,0.084,dark)
    beam(bike(0.3,0.94,-0.22),bike(0.3,0.94,0.22),0.022,iron)
    cyl(bx+0.55,0.871,bz,0.18,0.142,0.21,0xd4a066,9)
    cyl(bx+0.55,0.98,bz,0.16,0.16,0.012,0x886343,9)
    block(bx,bz,1.69,0.28,0.98)
    cyl(-40.37,0.72,29.16,0.65,0.65,0.073,trim,20)
    cyl(-40.37,0.37,29.16,0.045,0.082,0.7,trim)
    block(-40.37,29.16,1,1,0.74)
    for (const s of [-1,1]) {
      const x=-40.37+s
      box(x,0.42,29.16,0.48,0.075,0.56,trim)
      for(const j of [-1,1]) for(const i of [-1,1]) {
        const h=i===s?0.88:0.42
        box(x+i*0.202,h/2,29.16+j*0.23,0.047,h,0.047,trim)
      }
      box(x+s*0.202,0.846,29.16,0.064,0.11,0.54,trim)
    }
  }

  // Goda grocery, open frontage with a striped canvas awning and produce bins.
  {
    const f=-18.75, tan=0xedd0a0, red=0xec5332
    box(-3.73,0.003,-24.25,12.32,0.034,17.41,0xd9cebd)
    shell(-5.25,-25.1,8.54,12.7,3.32,tan)
    box(-5.25,4.73,-25.44,8.53,2.83,11.93,tan)
    roof(-5.25,6.14,-25.44,8.53,11.93,2.04,brown,tan,false,0.33)
    sideWindows(-5.25,-25.1,8.54,12.7,1,dark)
    sideWindows(-5.25,-25.44,8.53,11.93,2,dark,1)
    for(const x of [-7.28,-3.21]) {
      windowPane(x,4.85,-19.46,2.95,1.55,dark,0xe9e5bf)
      rail(x,4.08,-19.12,3.05,0.46,timber,0.42)
    }
    for(const x of [-9.47,-5.26,-1.05]) box(x,4.71,-19.42,0.14,2.95,0.16,timber)
    box(-5.25,3.42,-19.06,9.1,0.16,1.89,brown[0],0.32)
    box(-5.25,3.13,-18.17,9.09,0.14,0.15,dark)
    box(-5.25,3.66,-18.67,3.9,0.81,0.17,timber)
    sign(-5.25,3.66,-18.576,3.72,0.64,'剛田商店','#fff0cd','#9d3320')
    box(-5.25,1.46,f+0.044,8.4,2.85,0.14,0x523e34)
    for(const x of [-9.44,-6.32,-4.18,-1.1]) box(x,1.55,f+0.187,0.18,3.1,0.28,timber)
    for(const x of [-5.72,-4.78]) {
      box(x,1.2,-18.57,0.94,2.39,0.11,wood)
      box(x,1.37,-18.5,0.835,1.72,0.056,0x577a85)
      box(x,1.1,-18.45,0.81,0.077,0.058,timber)
      box(x,0.29,-18.51,0.79,0.36,0.041,timber)
    }
    const goods=[0xf1804b,0xf1c467,0x92bf79,0x6998bc,0xf8e8bd]
    for(const x of [-7.86,-2.64]) {
      for(let i=0;i<3;i++) {
        box(x,0.81+i*0.52,-18.39,2.87,0.066,0.5,wood)
        for(let j=0;j<10;j++) {
          const h=0.21+((i+j)%3)*0.072, a=x-1.243+j*0.273
          box(a,0.845+i*0.52+h/2,-18.37,0.219,h,0.24,goods[(j+2*i)%5])
          box(a,0.905+i*0.52+h/2,-18.243,0.206,0.058,0.025,white)
        }
      }
    }
    // Rounded valance at the lower edge of each stripe.
    for(let i=0;i<19;i++) {
      const x=-9.39+i*0.46, c=i%2?0xfff0ca:red
      box(x,2.884,-17.43,0.46,0.078,2.38,c,0.29)
      box(x,2.448,-16.304,0.46,0.205,0.065,c)
      ball(x,2.349,-16.306,0.23,0.109,0.03,c)
    }
    for(const x of [-9.46,-1.04]) {
      beam([x,2.53,-16.35],[x,1.96,-18.52],0.043,iron)
      beam([x,2.53,-16.35],[x,3.17,-18.46],0.044,iron)
    }
    for(const [x,c] of [[-8.86,0xe54328],[-7.84,0xf89425],[-6.82,0x76b63b],[-3.68,0xf5d760],[-2.66,0xe74e3d],[-1.64,0x93c544]]) {
      solid(x,-17.05,0.96,1.1,0.72,wood)
      for(let i=0;i<3;i++) box(x,0.14+i*0.218,-16.47,0.93,0.18,0.068,0xe2aa63)
      box(x,0.83,-17.06,0.97,0.14,1.14,0x926141,0.24)
      for(const s of [-1,1]) box(x+0.46*s,0.91,-17.06,0.056,0.22,1.13,0xe4b06c,0.24)
      box(x,0.793,-16.48,0.974,0.184,0.077,0xe4b06c)
      for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
        const a=x+0.285*(i-1), b=0.92+j*0.074
        ball(a,b,-16.74-j*0.305,0.152,0.15,0.154,c)
        if((i+j)%2===1) box(a+0.022,b+0.14,-16.74-j*0.305,0.108,0.03,0.065,0x49873c,0,0,0.34)
      }
    }
    // Side stair to the living quarters and a red cold-drink machine.
    block(0.12,-22.07,1.45,5.61,3.25)
    for(let i=0;i<16;i++) box(0.12,0.2+i*0.204,-19.42-i*0.281,1.38,0.123,0.294,0x73858a)
    box(0.01,3.26,-24.34,1.95,0.14,1.31,iron)
    box(-0.944,4.31,-24.34,0.096,2.18,0.94,timber)
    beam([0.83,1.02,-19.41],[0.83,4.12,-23.62],0.055,iron)
    beam([0.83,0.12,-19.41],[0.83,3.21,-23.62],0.073,iron)
    for(let i=0;i<16;i+=3) box(0.827,0.61+i*0.204,-19.42-i*0.281,0.064,0.89,0.067,iron)
    solid(0.47,-17.35,1.29,0.86,1.97,0xd73c2d)
    box(0.47,1.41,-16.9,1.14,0.89,0.053,0xc2e7f6)
    for(let j=0;j<3;j++) for(let i=0;i<6;i++) cyl(0.02+i*0.18,1.14+j*0.267,-16.846,0.054,0.061,0.184,goods[(i+2*j)%5],8)
    box(0.74,0.74,-16.891,0.39,0.26,0.078,iron)
    box(0.47,0.31,-16.891,0.88,0.19,0.078,dark)
    flowers(1.73,-17.33,1.46,'z')
  }

  // Honekawa residence. Set-back second storey, glazed gallery and brick chimney.
  {
    const ivory=0xfffcf0, cool=0xe5edeb, slate=0x344758
    yard(16.2,39.8,-38.8,-15.76,25.5,3.76,1.07,ivory,cool,0x9dd571)
    walkway(25.5,-25.49,-15.57,2.56,0xe6e2d6)
    shell(27.98,-31,19.16,11,3.4,ivory)
    sideWindows(27.98,-31,19.16,11,2,slate)
    box(21.86,5.41,-31,6.92,4.02,11,ivory)
    box(31.44,5.04,-31.86,12.22,3.28,9.28,cool)
    box(21.86,7.48,-31,7.23,0.18,11.25,cool)
    box(31.44,6.84,-31.66,12.75,0.43,10.45,ivory)
    box(31.44,7.09,-31.66,12.82,0.09,10.5,cool)
    box(31.44,3.36,-25.76,13.02,0.41,3.45,ivory)
    box(31.44,3.14,-25.76,13.03,0.049,3.48,0xc9d1cf)
    windowPane(31.49,5.15,-27.21,10.62,2.34,slate,0,7)
    windowPane(32.36,1.63,-25.48,8.28,2.47,slate,0xd9eafa,6)
    windowPane(21.7,1.69,-25.48,3.28,2.48,slate,0xf6f5ec,3)
    windowPane(21.7,5.25,-25.48,2.22,3.08,slate,0,2)
    box(21.7,5.25,-25.28,2.33,0.075,0.08,slate)
    rail(31.46,3.59,-24.15,12.62,0.82,slate,1.04)
    for (const s of [-1,1]) {
      box(31.46+s*6.3,4.41,-25.61,0.08,0.09,3.02,slate)
      box(31.46+s*6.3,3.66,-25.61,0.06,0.074,3.02,slate)
      box(31.46+s*6.3,3.99,-26.65,0.064,0.81,0.064,slate)
    }
    box(29.1,7.58,-32.5,1.1,3.04,1.23,0xc06e46)
    for(let i=0;i<12;i++) box(29.1,7.22+i*0.151,-32.5,1.112,0.017,1.242,0xe59464)
    box(29.1,9.14,-32.5,1.22,0.16,1.34,slate)
    box(25.49,2.88,-24.75,4.09,0.26,2.36,ivory)
    box(25.49,0.15,-24.56,4.05,0.25,2.08,0xe0e5de)
    for(const s of [-1,1]) {
      solid(25.49+s*1.77,-23.85,0.25,0.25,2.83,ivory)
      box(25.49+s*0.55,1.44,-25.41,1.078,2.43,0.204,0x674330)
      box(25.49+s*0.19,1.39,-25.257,0.047,0.72,0.096,0xe1ba72)
      box(25.49+s*1.34,1.44,-25.39,0.44,2.42,0.145,glass)
    }
    // The gate is parked alongside the wall so visitors can walk through.
    for(let i=0;i<10;i++) box(21.91,0.16+0.128*i,-15.99,3.5,0.09,0.07,slate)
    for(const x of [20.19,21.91,23.63]) box(x,0.71,-16,0.085,1.36,0.093,slate)
    for(const x of [23.62,27.38]) {
      box(x,1.27,-15.57,0.19,0.42,0.06,slate)
      box(x,1.27,-15.53,0.13,0.32,0.038,0xfff3bc)
    }
    sign(28.12,0.81,-15.647,0.83,0.27,'骨川','#394451','#f8efe2')
    tree(37.16,-20.35,6.2)
    tree(19.13,-21.63,4.32)
    for(const x of [17.37,18.74,20.14,21.54,22.79,28.29,29.62,30.92,37.23,38.53]) bush(x,-16.87,0.79)
    for(const x of [31.06,34.25,36.28]) {
      const a=x===34.25?-19.16:-20.83
      cyl(x,0.82,a,0.06,0.119,1.62,timber,7)
      ball(x,1.53,a,0.94,0.46,0.77,0x49944b)
      ball(x+0.14,1.8,a,0.74,0.35,0.62,0x70b143)
      bush(x,a,0.68)
      block(x,a,0.44,0.46,1.71)
    }
    for(const [x,z,s] of [[32.3,-20.5,0.54],[32.84,-20.83,0.35],[20.69,-20.72,0.83],[21.53,-20.87,0.49]]) {
      ball(x,0.04,z,s,s*0.65,s*0.74,0x9ca59f)
    }
    flowers(33.45,-16.43,4.72)
    flowers(21.37,-24.42,3.29)
    flowers(32.58,-24.42,7.73)
  }
}
