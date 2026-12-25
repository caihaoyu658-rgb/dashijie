"""Air cannon target practice and the what-if booth's trip into space."""
from motion import *
from mathutils import Euler


def _smooth(t, a=0, b=1):
    u = max(0, min(1, (t-a)/(b-a)))
    return u*u*(3-2*u)


def _star(name, parent, loc, radius, color, points=5):
    outline = [Vector((sin(i*pi/points), 0, cos(i*pi/points))) *
               radius * (.52 if i%2 else 1) for i in range(2*points)]
    vs = [Vector(loc)+v for v in outline]
    vs += [Vector(loc)+Vector((0,side*radius*.34,0)) for side in (-1,1)]
    n = len(outline)
    faces = [(n, (i+1)%n, i) for i in range(n)] + [(n+1, i, (i+1)%n) for i in range(n)]
    return mesh(name, vs, faces, color, parent=parent, bevel=radius*.038, seg=2)


def prepare_booth():
    """Isolate the dial and the short flexible section before mesh batching."""
    dial = anchor('Rotary', (.020,.191,1.265))
    lead = anchor('RestLead', (-.275,.045,.902))
    for o in bpy.context.scene.objects:
        if o.name.startswith(('SpinPlate','DialRim','FingerHole')):
            bind(o,dial)
        if o.name=='TopLead':
            bind(o,lead)


def _lift():
    receiver = bpy.data.objects['Receiver']
    rest = receiver.location.copy()
    original = bpy.data.objects['RestLead']
    show(original, .8)
    hide(original, .833)
    hide(original, 4.1)
    show(original, 4.133)

    # A hinged curve made of short links follows the mouthpiece in world space.
    # This also works in glTF viewers without skinning or spline support.
    links = []
    for i in range(8):
        link = group(f'Cord{i}')
        cyl('Cable', (0,0,.5), .009, 1.03, '#213347', parent=link, n=10)
        links.append(link)
        hide(link,.8)
        hide(link,4.133)
    previous = [None]*len(links)
    for frame in range(24,125):
        t = frame / FPS
        up = _smooth(t,.8,1.28) - _smooth(t,3.75,4.133)
        pull = _smooth(t,.96,1.70) - _smooth(t,3.43,4.02)
        talk = sin(t*15)*.019 * (_smooth(t,1.67,1.91) - _smooth(t,2.47,2.67))
        lift = rest + Vector((-.038*up+.348*pull, -.899*pull, .152*up+.032*pull+talk))
        tilt = Euler((-.15*pull, -.61*pull+talk, -.33*pull))
        key(receiver,t,lift,tilt)
        if frame in (24,124):
            continue
        end = lift + tilt.to_matrix() @ Vector((.023,-.011,-.217))
        start = Vector((-.275,.045,.902))
        c1 = start + Vector((-.065,-.025-.198*pull,.111-.293*pull))
        c2 = end + Vector((-.047,-.192*(1-pull)+.024*pull, -.015-.28*pull))
        a = start
        for i,link in enumerate(links):
            v = (i+1)/len(links)
            b = (1-v)**3*start + 3*v*(1-v)**2*c1 + 3*v*v*(1-v)*c2 + v**3*end
            rot = (b-a).to_track_quat('Z','Y')
            previous[i] = rot.to_euler('XYZ',previous[i]) if previous[i] else rot.to_euler()
            key(link,t,a,previous[i],(1,1,(b-a).length))
            a = b
    linear(receiver)
    for link in links:
        linear(link)


def what_if_booth(root):
    door = bpy.data.objects['DoorHinge']
    dial = bpy.data.objects['Rotary']
    for t, angle in [(0,0),(.13,0),(.78,-110),(.95,-106),(4,-106),(4.8,0)]:
        key(door,t,rot=(0,0,radians(angle)))
    _lift()
    for t, angle in [(1.02,0), (1.29,-125), (1.61,0), (1.82,-76), (2.02,0)]:
        key(dial,t,rot=(0,radians(angle),0))
    gold = paint('#FFCA33',glow=.22)
    blue = paint('#13C7F6',glow=.27)
    # Expanding curved glyphs convey the spoken wish.
    for i in range(3):
        sound = group(f'Wave{i}')
        tube('Voice', [(.218*cos(j*.14),0,.218*sin(j*.14)) for j in range(-5,6)],
             .019, blue if i==1 else gold, parent=sound)
        t = 1.68+.136*i
        key(sound,t,(.094,-.71,1.56),scale=.0001)
        key(sound,t+.25,(.156,-.71,1.56),scale=.84)
        key(sound,t+.48,(.287,-.71,1.56),scale=1.18)
        key(sound,t+.62,(.571,-.71,1.56),scale=.0001)

    # A ring of starlight reveals a floating, striped Saturn and a little moon.
    for i in range(2):
        wave=group(f'Wish{i}')
        torus('Light', (0,0,0), 1, .020, gold if i else blue, parent=wave, n=56)
        t = 2.33+i*.125
        key(wave,t,(0,0,1.64),scale=.0001)
        key(wave,t+.39,(0,0,1.26),(.16,-.18,0),1.08)
        key(wave,t+.7,(0,0,.57),(.16,-.18,0),1.24)
        hide(wave,t+.91)

    planet = group('Saturn')
    ball('World',(0,0,0),.356,'#8044DB',parent=planet,n=36)
    for z, thickness, color in [(.186,.035,'#FF82A0'), (.123,.013,'#FFB9DB'),
                                 (-.124,.021,'#AE92FF'), (-.188,.014,'#AE92FF')]:
        torus('Stripe',(0,0,z),(.356**2-z*z)**.5-.007,thickness,
              color,parent=planet,n=44)
    torus('Halo',(0,0,0),.499,.032,gold,parent=planet,n=56)
    torus('Halo',(0,0,0),.572,.013,'#FF8F3F',parent=planet,n=60)
    key(planet,2.65,(.19,.45,1.36),(.66,.68,0),.0001)
    key(planet,3.38,(1.20,.23,1.894),(.21,-.32,0),1.06)
    key(planet,4,(1.172,.24,1.762),(.15,-.24,0),1)
    key(planet,5,(1.18,.24,1.829),(.24,-.37,0))
    moon = group('Moon')
    ball('Satellite',(0,0,0),.206,'#40D6FC',parent=moon)
    for p,r in [((.08,-.164,.067),.070), ((-.094,-.166,-.043),.038),
                ((.014,-.16,-.122),.026)]:
        ball('Dapple',p,r,'#4A95F0',parent=moon,n=14)
    key(moon,2.74,(0,.735,1.55),scale=.0001)
    key(moon,3.51,(-1.041,.36,2.068),(.12,.24,.23),1.1)
    key(moon,4.1,(-1.002,.332,1.89),(.12,.18,.56),1)
    key(moon,5,(-1.055,.19,1.97),(.12,.2,.82))

    for i,(x,z,r) in enumerate([(-1.26,1.32,.155),(-.834,2.37,.090),(-1.37,2.17,.072),
                                 (.82,1.03,.125),(1.285,.693,.095),(1.57,1.126,.070),
                                 (.668,2.485,.153),(-1.079,.79,.077),(-.374,2.51,.074)]):
        star=group(f'Star{i}')
        _star('Sparkle',star,(0,0,0),r, gold if i%3!=1 else blue, 5 if i%2==0 else 4)
        t=2.71+.063*i
        key(star,t,(0,.60,1.75),rot=(0,2,0),scale=.0001)
        key(star,t+.55,(x,.22,z+.14),rot=(0,-.28,.27),scale=1.21)
        key(star,t+.87,(x,.18,z-.05),rot=(0,.19,.27),scale=.85)
        key(star,5,(x,.06,z),rot=(0,-.10,.27),scale=1.03)
    return {'view':(.226,-1,.146), 'events':{'open':.13,'lift':.8,'dial':1.02,'wish':1.68,
                                            'transform':2.54,'hangup':4.1,'close':4.8}}


def _contact(name):
    # Soft contact ellipses are useful on viewers with no ground plane.
    g=group(name)
    for i,r in enumerate((.084,.106)):
        mesh('Contact', [(r*cos(a*pi/12),r*sin(a*pi/12),.0003*(i+1))
                         for a in range(24)], [tuple(range(24))],
             paint('#27335A',alpha=.115 if i==0 else .056), parent=g, smooth=False)
    return g


def _blocks():
    # x, stack level, resting place after impact, airtime and roll.
    targets = [
        (-.15,0,-.37,-.780,.40, -1, 18, '#FF604B'),
        (   0,0, .028,-.945,.47,  1,-42, '#FFBD12'),
        ( .15,0, .383,-.704,.43,  1, 12, '#217CE8'),
        (-.075,1,-.376,-1.080,.66, 2, 67, '#17C9A6'),
        ( .075,1, .372,-1.114,.64,-2,-47, '#A666F6'),
        (    0,2,-.037,-1.236,.83, 3, 96, '#FF445D'),
    ]
    for i,(x,row,ex,ey,duration,turns,yaw,color) in enumerate(targets):
        g = group(f'Block{i}')
        r=.074
        box('Block', (0,0,0), (2*r,)*3, color, .013, parent=g)
        # Contrasting recessed-looking side medallions.
        cyl('Inset', (0,0,0), .043, .149, '#FFF4CE', .002, axis='X', parent=g,n=24)
        cyl('Spot', (0,0,0), .024, .151, color, .002, axis='X', parent=g,n=20)
        pos=Vector((x,-.63,(row*2+1)*r))
        t=.17+row*.16+.032*(i%3)
        key(g,t,pos,scale=.0001)
        key(g,t+.22,pos,scale=1.025)
        key(g,t+.32,pos,scale=1)
        shadow=_contact(f'Contact{i}')
        key(shadow,t,(x,pos.y,0),scale=.0001)
        if row==0:
            show(shadow,t+.22)
        # Each impact follows a ballistic arc, two progressively smaller
        # bounces, and a brief slide. Use rotated cube support at each contact.
        hit=2.36+abs(x)*.45+.016*abs(row-1)
        d1, d2 = duration*.40,duration*.17
        settle = duration+d1+d2
        initial=round(hit*FPS)
        for f in range(initial,initial+int(settle*FPS)+3):
            dt=(f-initial)/FPS
            u=min(dt/settle,1.)
            progress=1-(1-u)**1.64
            spin = .90*min(1,dt/duration)+.10*_smooth(dt,duration,settle)
            angles = Euler((spin*turns*pi/2, sin(pi*spin)*x*4, progress*radians(yaw)))
            support=(r-.013)*sum(abs(a) for a in angles.to_matrix()[2])+.013
            if dt<duration:
                air = (pos.z-r)*(1-dt/duration) + 2.24*dt*(duration-dt)
            elif dt<duration+d1:
                air = 2.24*(dt-duration)*(duration+d1-dt)
            elif dt<settle:
                air = 2.24*(dt-duration-d1)*(settle-dt)
            else:
                air=0
            newpos=(x+(ex-x)*progress, pos.y+(ey-pos.y)*progress, support+air)
            key(g,f/FPS,newpos,angles)
            key(shadow,f/FPS,(*newpos[:2],0),scale=max(.0001,1-air*3.38))
        linear(g)
        linear(shadow)


def air_cannon(root):
    _blocks()
    blue = paint('#17ABFF',glow=.23)
    cold = paint('#81F9FF',glow=.32)
    gold = paint('#FFAE19',glow=.26)

    foot = _contact('BarrelFoot')
    # Lift the barrel to the middle row, pull back on firing, then lower it.
    for t,y,z,pitch,yaw in [
        (0,0,.091,0,0),(.22,0,.091,0,0),(.73,.01,.279,-17,-22),
        (1.18,0,.214,3,-4),(1.58,0,.225,0,0),(1.9,-.008,.225,0,0),
        (2.04,.108,.269,-19,-3),(2.31,.045,.219,2,2),(2.64,.001,.23,-1,0),
        (3.13,0,.225,0,0),(3.72,0,.21,2,-9),(4.42,0,.11,1,-8),
        (4.70,0,.091,0,0),(5,0,.091,0,0)
    ]:
        e = Euler((radians(pitch),0,radians(yaw)))
        key(foot,t,(0,y,0), (0,0,radians(yaw)), (1-z,1.55-z,1) if t else .0001)
        key(root,t,Vector((0,y,z))-e.to_matrix() @ Vector((0,0,.091)),e)

    # Compression bands race toward the muzzle before the air column escapes.
    for i in range(3):
        g=group(f'Compress{i}')
        torus('Charge',(0,0,0),.082,.005,blue if i!=1 else cold,axis='Y',parent=g,n=32)
        t=1.12+i*.165
        key(g,t,(0,.082,.225),scale=.0001)
        key(g,t+.16,(0,.016,.225),scale=1.16)
        key(g,t+.36,(0,-.099,.225),scale=1.29)
        key(g,t+.47,(0,-.144,.225),scale=.0001)

    for i in range(4):
        g=group(f'Pressure{i}')
        torus('Pulse',(0,0,0),.095,.008,blue if i%2==0 else cold,axis='Y',parent=g,n=36)
        t=1.90+.052*i
        key(g,t,(0,-.123,.225),scale=.0001)
        key(g,t+.07,(0,-.160+.016*i,.225),scale=.81)
        key(g,t+.42,(0,-.562,.225),scale=1.87-.15*i)
        key(g,t+.49,(0,-.62,.225),scale=2.03-.18*i)
        key(g,t+.57,(0,-.661,.225),scale=.0001)
        linear(g)

    # Thin streaks follow the projectile. Round white puffs disperse on contact.
    jet=group('Jet')
    for i in range(8):
        a=i*pi/4
        ball('Slipstream',(.067*cos(a),.016*(i%2),.067*sin(a)),
             (.005,.091,.005), cold if i%2==0 else blue,parent=jet,n=12)
    key(jet,1.95,(0,-.16,.225),scale=.0001)
    key(jet,2.09,(0,-.258,.225),scale=.95)
    key(jet,2.34,(0,-.509,.225),scale=(1.72,.86,1.72))
    key(jet,2.43,(0,-.568,.225),scale=.0001)
    for i in range(7):
        a=2*pi*i/7+.38
        puff=group(f'Cloud{i}')
        ball('Foam',(0,0,0),.057,'#C5F7FF',parent=puff,n=12)
        ball('Foam',(.028,-.034,.008),.041,'#F1FFFF',parent=puff,n=12)
        key(puff,2.32,(0,-.547,.224),scale=.0001)
        key(puff,2.48,(.174*cos(a),-.535,.24+.159*sin(a)),scale=1.12)
        key(puff,2.79,(.307*cos(a),-.612,.27+.208*sin(a)),scale=.0001)
    for i in range(5):
        flash=group(f'Flash{i}')
        _star('Pop',flash,(0,0,0),.062,gold if i%2==0 else blue,4)
        a=.16+pi*i/5
        key(flash,2.35,(0,-.55,.203),(0,0,-.91),.0001)
        key(flash,2.58,(.353*cos(a),-.48,.255+.304*sin(a)),(0,.53,-.94),1)
        key(flash,2.96,(.456*cos(a),-.54,.247+.419*sin(a)),(0,1.7,-.97),.0001)
    return {'view':(-1,-.56,.6),'events':{'aim':.22,'charge':1.12,'shoot':1.9,
                                            'hit':2.36,'bounce':2.82,'land':3.72}}
