"""Air and light effects. All motion uses ordinary glTF node transforms."""
from motion import *


def _child(name, parent):
    child = group(name)
    child.parent = parent
    return child


def _arc(parent, color, r, start, sweep, width, z=0):
    points = [(r*cos(a), r*sin(a), z) for a in
              (start+sweep*i/25 for i in range(26))]
    tube('Sweep', points, width, color, parent=parent, res=1)


def _glint(parent, pos, r, color):
    # Four-pointed sculpted star in the XZ plane.
    x, y, z = pos
    pts = [(x + rx*r, y, z + rz*r) for rx, rz in
           [(0,1), (.16,.2), (.74,0), (.16,-.2),
            (0,-1), (-.16,-.2), (-.74,0), (-.16,.2)]]
    pts.extend([(x,y+.23*r,z), (x,y-.23*r,z)])
    faces = [(8, i, (i+1)%8) for i in range(8)] + [(9, (i+1)%8, i) for i in range(8)]
    mesh('Glint', pts, faces, color, parent=parent, smooth=False)


def _beam(parent, r1, r2, length, mat):
    n = 32
    pts = [(r*cos(i*2*pi/n), y, r*sin(i*2*pi/n))
           for r,y in ((r1,0),(r2,-length)) for i in range(n)]
    faces = [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    mesh('Light cone', pts, faces, mat, parent=parent)


def bamboo_copter(root):
    rotor = bpy.data.objects['Rotor']
    wake = _child('TipTrail', rotor)
    for a in (0, pi):
        _arc(wake, paint('#FFBC27', glow=.36, alpha=.75), .128, a-.06, -1.41, .0021)
        _arc(wake, paint('#FFE870', glow=.3, alpha=.55), .113, a-.12, -1.15, .0016)
    # Lift only after spin-up. The rotor is sampled every frame to preserve
    # multiple complete turns even when the glTF writer uses quaternions.
    for frame in range(151):
        t = min(4.5, max(0, frame/30 - .2))
        distance = (t**2/1.6 if t < .8 else
                    3.7 - (4.5-t)**2/1.6 if t > 3.7 else t-.4)
        key(rotor, frame/30, rot=(0,0,2*pi*18*distance/3.7))
    linear(rotor)
    hide(wake,0)
    hide(wake,.43)
    show(wake,.86)
    show(wake,4.08)
    hide(wake,4.44)
    for t,x,y,z,roll,pitch in [
        (0,0,0,0,0,0), (.78,0,0,0,0,0), (1.33,0,0,.136,1,-3),
        (1.58,-.016,-.012,.157,6,-13), (1.98,-.090,-.036,.126,-5,14),
        (2.34,0,.022,.16,-6,13), (2.72,.103,.012,.144,7,-11),
        (3.16,.01,-.025,.166,-4,-5), (3.48,0,0,.144,0,1),
        (4.08,0,0,0,0,0), (5,0,0,0,0,0)
    ]:
        key(root,t,loc=(x,y,z),rot=(radians(roll),radians(pitch),0))

    # Helical wisps below the rotor contract back to the hub on landing.
    wisps = _child('Downwash', root)
    ice = paint('#6ADAF8', glow=.42, alpha=.76)
    for i in range(3):
        points = []
        for j in range(26):
            u = j/25
            a = 2*pi*i/3 + 2.15*u
            r = .104-.054*u
            points.append((r*cos(a), r*sin(a), -.008-.086*u))
        tube('Air', points, .00175, ice, parent=wisps, res=1)
    wisps.location.z = .12
    hide(wisps,0)
    hide(wisps,.69)
    show(wisps,.95)
    show(wisps,3.85)
    hide(wisps,4.2)
    for i in range(11):
        key(wisps,i/2,rot=(0,0,i*2.7))
    linear(wisps)
    for i, start in enumerate((.62,.94,3.66,4.01)):
        puff = group('Ground gust')
        for a in (0,pi):
            _arc(puff,ice,.129,a,2.42,.0017)
        puff.location.z=.0025
        hide(puff,0)
        hide(puff,start)
        key(puff,start+.37,scale=1,rot=(0,0,i+1))
        key(puff,start+.56,scale=1.12,rot=(0,0,i+2))
        hide(puff,start+.70)
    return {'view':(.28,-1,.44), 'events':{'spin':.2, 'lift':.78, 'bank':1.58, 'land':4.08, 'stop':4.7}}


def _apple():
    apple = group('Apple')
    # Slightly lobed shoulders, with dimples under the stem and at the foot.
    profile = [(.001,.005),(.018,.002),(.033,.002),(.043,.009),
               (.054,.028),(.062,.055),(.063,.077),(.058,.095),
               (.046,.105),(.030,.111),(.016,.107),(.001,.099)]
    pts, faces, n = [], [], 40
    for j,(radius,z) in enumerate(profile):
        for i in range(n):
            a = i*2*pi/n
            r = radius * (1+.026*cos(5*a))
            pts.append((r*cos(a),r*sin(a),z+.002*sin(5*a)))
            if j:
                b, c = (j-1)*n+i, (j-1)*n+(i+1)%n
                faces.append((b,c,c+n,b+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    mesh('Skin',pts,faces,paint('#F13B42',rough=.245),parent=apple)
    tube('Stem',[(0,0,.097),(.002,.002,.12),(-.004,.006,.139)],
         .0037,'#733A28',parent=apple,smooth=True)
    leaf = ball('Leaf',(.008,.023,.128),(.011,.026,.004),'#68C637',parent=apple)
    leaf.rotation_euler=(.45,.6,-.32)
    return apple


def small_light(root):
    apple = _apple()
    apple.location = (0,-.29,0)
    hide(apple,0)
    show(apple,.44)
    show(apple,1.62)
    for t,s in [(1.82,1.055),(2.30,.71),(2.52,.75),(3.08,.41),
                (3.27,.445),(3.80,.22),(4.04,.26),(4.22,.24)]:
        key(apple,t,scale=s)
    # Tilt the lamp down to follow the centre of the shrinking fruit.
    for t, h, tilt in [(0,0,0),(.34,0,0),(.95,.061,.18),(1.25,.055,.133),
                       (1.78,.055,.133),(2.4,.054,.19),(3.12,.055,.25),
                       (3.85,.055,.286),(4.18,.054,.286),(4.8,0,0),(5,0,0)]:
        key(root,t,loc=(0,.042*sin(tilt),h+.042*(1-cos(tilt))),rot=(tilt,0,0))
    cone = _child('Shrink beam',root)
    _beam(cone,.029,.070,.197,paint('#FFCC48',alpha=.28,glow=.57))
    yellow = paint('#FFCF45',glow=.55)
    for i in range(6):
        a = i*pi/3
        rod('Ray',(.03*cos(a),0,.03*sin(a)),(.067*cos(a),-.187,.067*sin(a)),
            .00065,yellow,parent=cone,n=6)
    ball('Hot lens',(0,0,0),(.034,.013,.034),paint('#FFF285',glow=.8),parent=cone)
    # Successive travelling pulses mark the three reductions.
    for start in (1.28,1.99,2.79,3.37):
        pulse = _child('Pulse',cone)
        torus('Ring',(0,0,0),.032,.00135,yellow,axis='Y',parent=pulse,n=24)
        hide(pulse,0)
        key(pulse,start,loc=(0,0,0),scale=.0001)
        key(pulse,start+.09,loc=(0,-.044,0),scale=1.15)
        key(pulse,start+.32,loc=(0,-.154,0),scale=1.8)
        key(pulse,start+.4,loc=(0,-.20,0),scale=.0001)
        linear(pulse)
    cone.location=(0,-.087,.042)
    hide(cone,0)
    hide(cone,1.13)
    key(cone,1.26,scale=(1, .05, 1))
    show(cone,1.52)
    show(cone,3.92)
    key(cone,4.1,scale=(1,.05,1))
    hide(cone,4.17)
    for start, size in ((1.65,1),(2.44,.79),(3.22,.58),(3.82,.44)):
        sparkle = group('Twinkle')
        for i in range(5):
            a = 2*pi*i/5
            _glint(sparkle,(.084*cos(a),.084*sin(a),.036*cos(2*a)),.014,yellow)
        sparkle.location=(0,-.29,.067*size)
        hide(sparkle,0)
        key(sparkle,start,scale=.0001,rot=(0,0,0))
        key(sparkle,start+.15,scale=size,rot=(0,0,.47))
        key(sparkle,start+.3,scale=size*1.13,rot=(0,0,1))
        hide(sparkle,start+.5)
    return {'view':(1,-.46,.42),'events':{'aim':.34,'beam':1.13,'shrink':1.82,'miniature':3.8,'off':4.17}}


def _vortex():
    portal = group('Time gate')
    spiral = _child('Time spiral',portal)
    clock = _child('Hands',portal)
    gold = paint('#FFCF49', glow=.46)
    frost = paint('#CEFEFF', glow=.45)
    cyan = paint('#28D7FF',glow=.32)
    # A deep funnel rather than flat rings. Its mouth has a clock dial,
    # with the hands moving independently of the rotating spiral arms.
    cyl('Night sky',(0,-.36,0),1.17,.018,'#20246D',axis='Y',parent=portal,n=64)
    wall = [(1.17*cos(i*pi/32), y, 1.17*sin(i*pi/32))
            for y in (0, -.36) for i in range(64)]
    mesh('Gate wall',wall,[(i,i+64,(i+1)%64+64,(i+1)%64) for i in range(64)],
         '#2E348D',parent=portal)
    torus('Dial',(0,0,0),1.19,.041,cyan,axis='Y',parent=portal,n=64)
    torus('Inner rim',(0,.008,0),1.15,.015,frost,axis='Y',parent=portal,n=64)
    for k in range(12):
        a = k*pi/6
        box('Hour',(1.036*sin(a),.04,1.036*cos(a)),(.052,.044,.149),
            gold if k%3==0 else frost,.012,rot=(0,a,0),parent=portal,seg=2)
        _glint(portal,(1.32*sin(a),.007,1.32*cos(a)),.07 if k%3 else .128,gold)
    for i,color in enumerate(('#4A6DE7','#D472F8','#23B9FA','#6D57EC')):
        pts, faces = [], []
        for j in range(75):
            u = j/74
            a = i*pi*.5+u*6.5
            for offset in (-1,1):
                r = .11+.89*u + offset*(.014+.066*sin(pi*u))
                pts.append((r*cos(a),-.334+.30*u,r*sin(a)))
            if j:
                p = 2*j
                faces.append((p-2,p,p+1,p-1))
        mesh('Vortex ribbon',pts,faces,paint(color,glow=.22),parent=spiral)
        for k in range(4):
            a = i*pi*.5 + .52*k
            r = .27+.171*k
            _glint(spiral,(r*cos(a),.009,r*sin(a)),.035+.011*k,frost)
    ball('Clock boss',(0,.076,0),.085,gold,parent=clock,n=16)
    rod('Minute',(0,.07,0),(0,.07,.77),.023,frost,parent=clock,n=12)
    rod('Hour',(0,.07,0),(.39,.07,-.29),.035,gold,parent=clock,n=12)
    for t in (0,1,1.75,2.6,3.1,3.7,4.2,5):
        key(spiral,t,rot=(0,-3.38*t,0))
        key(clock,t,rot=(0,5.22*t,0))
    linear(clock)
    linear(spiral)
    portal.location=(0,-1.70,1.405)
    hide(portal,0)
    hide(portal,.82)
    key(portal,1.49,scale=1.08)
    show(portal,1.7)
    show(portal,2.47)
    key(portal,2.76,scale=.81)
    show(portal,3.18)
    show(portal,3.51)
    hide(portal,4.02)


def time_machine(root):
    _vortex()
    # Light at the end of the raised arm and a broad pool of light underneath.
    beam = _child('Headlight',root)
    _beam(beam,.143,.28,.71,paint('#FFFF95',glow=.42,alpha=.35))
    ball('Beam source',(0,0,0),(.179,.098,.111),paint('#FFFF97',glow=.86),parent=beam)
    beam.location=(-.566,-.744,1.382)
    hide(beam,0)
    hide(beam,.23)
    show(beam,.44)
    key(beam,.55,scale=.6)
    show(beam,.71)
    show(beam,3.72)
    hide(beam,4.29)
    thrust = _child('Acceleration',root)
    for x in (-.55,0,.55):
        ball('Trail',(x,.42,0),(.054,.48,.054),paint('#3EEAFF',glow=.68),parent=thrust,n=16)
        ball('Trail core',(x,.265,.031),(.037,.39,.037),paint('#EAFFFF',glow=.78),parent=thrust,n=16)
    thrust.location=(0,.98,.059)
    hide(thrust,0)
    hide(thrust,1.51)
    show(thrust,1.95)
    key(thrust,2.35,scale=(1,1.91,1))
    hide(thrust,2.57)
    # Independent streaks continue into the tunnel after the deck has vanished.
    for i in range(3):
        rays=group('Time streaks')
        for k in range(8):
            a = i*.25+k*pi/4
            x, z = .75*cos(a),.75*sin(a)
            rod('Streak',(x,0,z),(x*1.22,.60,z*1.22),.017,
                paint(('#7DFAFF','#FFE454','#FF9DE9')[i],glow=.48),parent=rays,n=8)
        t = 1.68 + .208*i
        hide(rays,0)
        key(rays,t,loc=(0,-.31,1.405),scale=.0001)
        key(rays,t+.21,loc=(0,-.73,1.405),scale=(1,1.28,1))
        key(rays,t+.46,loc=(0,-1.41,1.405),scale=.81)
        key(rays,t+.67,loc=(0,-1.69,1.405),scale=.0001)
    # Use a centre-of-mass path to keep the portal lined up during scaling.
    for t,y,z,s,tilt,bank in [
            (0,0,.75,1,0,0), (.36,0,.75,1,0,0),
            (1.07,0,1.265,1,-.061,-.07), (1.40,.065,1.21,1,.036,.01),
            (1.69,.12,1.23,1,.085,.07), (2.05,-.39,1.35,.88,-.035,.09),
            (2.37,-1.19,1.42,.404,-.059,-.15),
            (2.62,-1.55,1.405,.0001,0,0), (2.97,-1.55,1.405,.0001,0,0),
            (3.24,-1.05,1.405,.41,-.08,.14), (3.69,.11,1.34,1,.05,-.111),
            (4.08,0,1.141,1,.026,.04), (4.32,0,1.165,1,0,0),
            (4.83,0,.75,1,0,0), (5,0,.75,1,0,0)]:
        key(root,t,loc=(0,y,z-.75*s),rot=(tilt,bank,0),scale=s)
    return {'view':(3.2,5.6,3.26),'events':{'light':.23,'lift':.36,'gate':.82,'warp':1.69,
            'vanish':2.62,'return':2.97,'land':4.83}}
