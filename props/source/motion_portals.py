"""Miniature beach through the door and a ball passing through a real wall opening."""
from motion import *
from math import sqrt


def _spark(name, pos, r, at, color):
    obj = group(name)
    for i in (-1, 1):
        ball('Flash', (0, 0, 0), (r*(1 if i==1 else .14),.1*r,r*(.14 if i==1 else 1.4)),
             color, parent=obj,n=12)
    key(obj,0,pos,scale=.0001)
    key(obj,at,pos,(0,-.48,0),.0001)
    key(obj,at+.19,(pos[0],pos[1],pos[2]+r*.54),(0,.04,0),1)
    key(obj,at+.53,(pos[0],pos[1],pos[2]+r*1.8),(0,.65,0),.0001)


def _beach():
    # Compress the painted relief into the small gap behind the moving leaf.
    c=group('Destination')
    box('Sky',(0,.08,0),(.899,.02,1.882),'#5DCBFF',.006,parent=c)
    disc=paint('#FFE261',glow=.38)
    cyl('Sun', (.213,.045,.577),.122,.024,disc,axis='Y',parent=c)
    for j in range(10):
        a=j*.2*pi
        rod('Sunbeam',(.213+.151*cos(a),.04,.577+.151*sin(a)),
            (.213+.179*cos(a),.04,.577+.179*sin(a)),.008,disc,.004,parent=c,n=8)
    for x,z,r in [(-.22,.4,.084),(-.09,.76,.045),(.243,.193,.048)]:
        for i in (-1,0,1):
            ball('Cloud',(x+r*i,.04,z-r*abs(i)*.23),(r*1.14,r*.34,r*(.91-.33*abs(i))),
                 '#FFFEEC',c,16)
    for j,col in enumerate(('#1487DD','#12BBDF','#33DDDA','#FFF6DC','#FFCD6C')):
        z=(-.124,-.30,-.43,-.62,-.68)[j]
        box('Beach',(0,.026-j*.028,(z-.94)/2),(.896,.022,z+.94),col,.006,parent=c)
    for j in range(9):
        x=.145 if j%2 else -.144
        x+=cos(2*j)*.112
        z=-.19-.049*j
        ball('Surf',(x,-.047,z),(.05+.026*sin(j),.006,.01),'#B7FFF9',c,12)
    tube('Palm trunk',[(-.287,-.125,-.73),(-.201,-.125,-.19),(-.219,-.125,.069)],.033,
         '#AC592C',c,smooth=True)
    for i,(dx,dz) in enumerate([(-.191,-.122),(.347,-.19),(-.17,.126),(.405,.042),(.211,.219)]):
        pts=[]
        for k in range(9):
            t=k/8
            x=-.219+t*dx
            z=.069+t*dz+.073*sin(pi*t)
            for s in [-1,1]:
                pts.append((x,-.16-.012*i,z+s*.047*sin(pi*t)**.6))
        mesh('Frond',pts,[(k,k+1,k+3,k+2) for k in range(0,16,2)],
             ('#098E53','#14AA62','#72D337','#26C567','#93E63D')[i],c,smooth=False)
    for dx,dz in [(-.041,-.023),(.004,-.064),(.047,-.016)]:
        ball('Coconut',(-.22+dx,-.25,.069+dz),(.041,.02,.042),'#95502B',c,n=14)
    key(c,0,(0,.062,1.016),scale=.0001)
    key(c,.2,scale=.0001)
    key(c,.233,scale=(1,.088,1))
    key(c,4.82,scale=(1,.088,1))
    hide(c,4.86)


def _plane():
    flight=group('PaperPlane')
    # Local forward is -Y. An orange folded keel keeps the nose readable in flight.
    for s in (1,-1):
        mesh('Delta',[(0,-.36,0),(.313*s,.232,.052),(.038*s,.18,0),(.0,.207,-.106)],
             [(0,1,2),(0,2,3)],'#FFFCF2',flight,smooth=False)
        mesh('Stripe',[(0,-.36,.002),(.04*s,.18,.002),(0,.191,-.095)],[(0,1,2)],
             '#F55932',flight,smooth=False)
        mesh('Wingtip',[(.31*s,.229,.055),(.22*s,.06,.038),(.17*s,.199,.028)],
             [(0,1,2)],'#FF4934',flight,smooth=False)
    for t,pos,rot,s in [
        (0,(0,.04,1),(0,0,0),.0001),
        (1.38,(0,.04,1),(0,0,0),.0001),
        (1.81,(.1,-.17,1.05),(-.17,.15,-.2),.45),
        (2.36,(-.008,-.429,1.22),(-.31,-.36,-.83),1),
        (2.92,(-.544,-.68,1.36),(.05,-.65,-1.48),1.03),
        (3.42,(-.922,-.698,1.33),(-.08,-.25,-1.55),.92),
        (3.96,(-1.14,-.67,1.76),(-.92,.32,-1.45),.0001)]:
        key(flight,t,pos,rot,s)


def anywhere_door(root):
    hinge=bpy.data.objects['DoorHinge']
    for t,angle in [(0,0),(.28,0),(1.28,107),(1.55,101),(3.78,101),(4.68,0),(4.79,2.2),(4.92,0)]:
        key(hinge,t,rot=(0,0,radians(angle)))
    _beach()
    _plane()
    gold=paint('#FFCF14',glow=.45)
    white=paint('#FFFDEB',glow=.4)
    for i,(x,y,z,t) in enumerate([(-.39,-.25,1.1,.04),(-.73,-.1,1.58,.79),
                                     (.69,-.53,1.82,1.12),(-.83,-.15,.54,1.27),
                                     (.01,-.39,.86,2.12),(-.26,-.58,1.15,2.51),
                                     (-.52,-.63,1.3,2.86),(-.88,-.66,1.37,3.28),
                                     (-1.041,-.7,1.59,3.62)]):
        _spark('Stardust',(x,y,z),.08 if i<4 else .053,t,gold if i%2==0 else white)
    return dict(view=(-.30,-1,.147),events={'unlock':.16,'open':.28,'cross':1.6,'close':3.78,'latch':4.68})


def _perforated_wall():
    # Each radial strip extends from the passage to the rectangular perimeter.
    # Faces form a real hollow cylinder, so a ball disappears behind the wall.
    pts=[]
    faces=[]
    n=96
    for i in range(n):
        a=2*pi*i/n
        x,z=cos(a),sin(a)
        r=min(1.10/max(abs(x),.0001),.785/max(abs(z),.0001))
        for radius,y in [(.45,0),(r,0),(r,.192),(.45,.192)]:
            pts.append((radius*x,y,radius*z))
        a,b=i*4,(i+1)%n*4
        for j in range(4):
            k=(j+1)%4
            faces.append((a+j,a+k,b+k,b+j))
    wall=group('Wall')
    o=mesh('Plaster',pts,faces,'#EF9A76',parent=wall,smooth=False)
    o.data.materials.append(paint('#954F43'))
    o.data.materials.append(paint('#D77A54'))
    for f in o.data.polygons:
        f.material_index=[0,2,2,1][f.index%4]
    box('Cap',(0,.096,.793),(2.259,.24,.091),'#FFD28D',.019,parent=wall)
    box('Foot',(0,.096,-.753),(2.225,.206,.088),'#D76B50',.009,parent=wall)
    for row in range(-3,4):
        for col in range(-3,4):
            x=col*.338+(row%2)*.169
            z=row*.188
            if abs(x)>.972 or max(0,abs(x)-.15)**2+max(0,abs(z)-.08)**2<.501**2:
                continue
            box('Brick',(x,.001,z),(.311,.035,.153),
                ['#F5B181','#DC7D57','#E88A5C'][(row+col)%3],.016,parent=wall,seg=2)
    key(wall,0,(0,.048,.815),scale=.0001)
    key(wall,.17,scale=.0001)
    show(wall,.66)
    cap=cyl('PortalCover',(0,.138,.815),.451,.18,'#EF9A76',axis='Y')
    hide(cap,0);hide(cap,.17);show(cap,.66);show(cap,1.236)
    key(cap,1.72,scale=(.0001,.0001,1))
    for i in range(3):
        obj=torus('InnerLight',(0,.066+i*.075,.815),.446,.008,paint('#83F9FF',glow=.52),axis='Y')
        hide(obj,0);hide(obj,1.18+i*.12);show(obj,1.35+i*.12)
    key(wall,4.5,scale=1)
    hide(wall,4.91)


def _beach_ball():
    body=group('BeachBall')
    radius=.196
    for band,color in enumerate(('#FC393F','#FFF4DA','#1387EC','#FFEFDD','#FECA17','#FFFAEE')):
        v=[]
        for i in range(9):
            a=pi*(band+i/8)/3
            for j in range(17):
                b=pi*(.043+.914*j/16)
                v.append((radius*cos(a)*sin(b),radius*sin(a)*sin(b),radius*cos(b)))
        mesh('Panel',v,[(i*17+j,i*17+j+1,i*17+j+18,i*17+j+17) for i in range(8) for j in range(16)],color,body)
    for s in (-1,1):
        ball('End',(0,0,s*.194),(.028,.028,.008),'#FF6635',body,n=14)
    # Free flight on a parabolic arc with reduced restitution after each bounce.
    def pose(t,x,y,z,s):
        key(body,t,(x,y,z),(3.4*(t-2.1),-2.7*(t-2.1),.6+t),s)
    pose(0,.21,1.04,1.138,.0001)
    pose(1.68,.21,1.04,1.138,.0001)
    pose(2.06,.16,.808,1.196,1)
    for a,b,start,end,height in [
      (2.06,2.94,(.16,.808,1.196),(-.026,-.532,.196),.126),
      (2.94,3.61,(-.026,-.532,.196),(-.41,-.917,.196),.447),
      (3.61,4.04,(-.41,-.917,.196),(-.653,-1.126,.196),.146)]:
        for k in range(11):
            u=k/10
            x,y,z=Vector(start).lerp(Vector(end),u)
            pose(a+(b-a)*u,x,y,z+4*height*u*(1-u),1)
    pose(4.36,-.78,-1.203,.196,1)
    pose(4.79,-.84,-1.225,.012,.0001)
    linear(body)


def pass_hoop(root):
    _perforated_wall()
    for t,loc,rot in [(0,(0,0,0),(0,0,0)),(.5,(0,-.398,.215),(0,0,-.56)),
                      (.87,(0,-.26,.322),(0,0,-.28)),(1.17,(0,.007,.284),(0,0,0)),
                      (4.32,(0,.007,.284),(0,0,0)),(4.7,(0,-.18,.19),(0,0,-.23)),(5,(0,0,0),(0,0,0))]:
        key(root,t,loc,rot)
    for i in range(8):
        a=i*pi/4
        _spark('Contact',(.585*cos(a),-.052,.815+.574*sin(a)),.056,1.075+i*.048,paint('#FFF79F',glow=.37))
    _beach_ball()
    return dict(view=(.43,-1,.32),events={'attach':1.17,'open':1.28,'cross':2.51,'bounce':2.94,'remove':4.32})
