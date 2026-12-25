"""The food and time-cloth demonstrations, in metres and seconds."""
from motion import *
from printwork import printed, uv_by_vertex


def _bake(node):
    """Keep a single rigid mesh per secondary prop, including its bevels."""
    bpy.ops.object.select_all(action='DESELECT')
    target = bpy.data.objects.new(node.name+' mesh',bpy.data.meshes.new(node.name+' mesh'))
    bpy.context.collection.objects.link(target)
    target.parent = node
    for part in node.children:
        part.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()


def _prism(name, points, z, depth, color, parent):
    n = len(points)
    verts = [(x,y,h) for h in (z,z+depth) for x,y in points]
    faces = [tuple(reversed(range(n))), tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return mesh(name,verts,faces,color,parent=parent,smooth=False)


def _stars(center, radius, time, axis=.9, count=5):
    # Little double pyramids pick up the lighting as they spin.
    for i in range(count):
        a = i*2*pi/count + pi/5
        t = time + (i%3)*.055
        p = Vector(center)
        v = Vector((cos(a),sin(a)*cos(axis),sin(a)*sin(axis))) * radius
        r = radius*(.125 + .052*(i%2))
        verts = [(cos(k*pi/4)*r*s,sin(k*pi/4)*r*s*1.3,0)
                 for k,s in enumerate([1,.35]*4)] + [(0,0,r*.38),(0,0,-r*.38)]
        faces = [(k,(k+1)%8,8) for k in range(8)] + [((k+1)%8,k,9) for k in range(8)]
        star = mesh('Twinkle',verts,faces,paint('#FFBE13',glow=.45),smooth=False)
        hide(star,0)
        key(star,t,p+.68*v,(axis,0,-.7),.0001)
        key(star,t+.18,p+v,(axis,0,0),1)
        key(star,t+.56,p+v*1.18,(axis,0,.6),.0001)


# Monoline calligraphy for legible lettering on any build machine.
_INK = {
    'HELLO': ('M34 384V640 M185 384V640 M34 512H185 M391 384H255V640H391 M255 512H372 '
              'M460 384V640H602 M665 384V640H795 M914 380C800 380 800 644 914 644 '
              'C1028 644 1028 380 914 380Z',42,'#1752A0'),
    '你好': ('M148 302Q109 427 27 482 M97 409V711 M268 309Q245 398 183 456 '
           'M248 374H456L430 439 M325 417V665Q325 700 260 683 M233 487L179 611 '
           'M395 487L460 611 M633 306L556 550Q646 593 701 658 M521 420H713 '
           'Q681 646 540 704 M755 354H956L852 464V658Q852 713 769 686 M728 512H997',39,'#097663'),
    '2×3=6': ('M40 458Q48 362 146 402Q205 442 52 630H176 M238 447L353 567 M353 447L238 567 '
              'M425 414Q541 349 557 445Q561 486 484 502Q579 498 555 589Q509 663 419 603 '
              'M626 480H765 M626 556H765 M954 393Q854 409 847 542 '
              'C846 657 978 669 978 560Q960 463 849 537',40,'#B54E26'),
}


def _speech(label, t, center, tilt, tail=1, end=None):
    node = group('Speech '+label)
    ink, weight, col = _INK[label]
    edge = {'HELLO':'#559BF5','你好':'#23CBA8','2×3=6':'#F69C37'}[label]
    w,h = (.139,.075) if label=='你好' else (.172,.065)
    box('Outline',(0,0,-.002),(w,h,.023),edge,.011,parent=node,seg=5)
    box('Paper',(0,0,.001),(w-.006,h-.006,.021),'#FFFFFF',.010,parent=node,seg=5)
    if tail:
        tx = tail*w*.25
        _prism('Tail',[(tx-.014,-h*.36),(tx+tail*.015,-h*.75),(tx+.014,-h*.36)],
               -.006,.011,edge,node)
    elements = ['<rect width="1024" height="1024" fill="white"/>',
                f'<path d="{ink}" stroke-width="{weight}" fill="none" '
                f'stroke="{col}" stroke-linecap="round" stroke-linejoin="round"/>']
    mat = printed(label+'_ink',elements,size=512)
    ww,hh = w*.41, (.030 if label=='你好' else .022)
    panel = mesh('Ink',[(x*ww,y*hh,.01158) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))],
                 [(0,1,2,3)],mat,parent=node,smooth=False)
    crop = hh/(2*ww)
    uv_by_vertex(panel,[(0,.5-crop),(1,.5-crop),(1,.5+crop),(0,.5+crop)])
    _bake(node)
    p = Vector(center)
    hide(node,0)
    key(node,t,p-Vector((0,0,.018)),(tilt-.3,0,-.09),.0001)
    key(node,t+.26,p,(tilt,0,.04),1.08)
    key(node,t+.42,p,(tilt,0,0),1)
    for j in range(1,5):
        f=t+.42+j*.45
        if f>(end or 5):
            break
        key(node,f,p+Vector((0,0,.005*sin(j*2))), (tilt,0,.018*sin(j*3)),1)
    if end:
        key(node,end,p,(tilt,0,0),1)
        key(node,end+.22,p,(tilt,1.5,0),.0001)
    return node


def _bite_mesh(food, threshold, bread):
    """Cut a row of tooth impressions into a duplicate, preserving the print's UVs."""
    cut = food.copy()
    cut.data = food.data.copy()
    cut.name = 'Bitten'
    bpy.context.collection.objects.link(cut)
    edge = []
    for i in range(8):
        for j in range(8):
            u=(i+j/8-4)*.020
            v=threshold-.006*sin(j*pi/8) + 2.6*u*u - .12*u
            edge.append((u,v) if bread else (-v,u))
    edge += [(.08,.13),(-.08,.13)] if bread else [(-.13,.08),(-.13,-.08)]
    tool = _prism('Bite outline',edge,-.06,.15,'#FFD68F' if bread else '#E1CFB8',None)
    mod = cut.modifiers.new('Bite','BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.material_mode = 'TRANSFER'
    mod.object = tool
    bpy.context.view_layer.objects.active = cut
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool,do_unlink=True)
    hide(cut,0)
    return cut


def _eat(root, times, bread):
    food = next(o for o in root.children if o.type=='MESH')
    heights = (.021,-.021) if bread else (.018,-.032)
    stages = [food]+[_bite_mesh(food,h,bread) for h in heights]
    for i,(t,obj) in enumerate(zip(times,stages)):
        if i:
            hide(obj,times[i-1]-1/30)
            show(obj,times[i-1])
        show(obj,t-1/30)
        hide(obj,t)
        for k in range(4):
            x,y = (k-1.5)*.018, .051-i*.04
            p = Vector((x,y,.016) if bread else (-y,x,.018))
            col = ['#D87A38','#F7BB63','#FCE0A2'][k%3] if bread else '#E7D4BB'
            bit = ball('Crumb',(0,0,0),.003+k*.0004,col,parent=root,n=10)
            hide(bit,0)
            key(bit,t-1/30,p,scale=.0001)
            key(bit,t,p,scale=1)
            key(bit,t+.12,p+Vector((x*.8,.017,.013)),scale=.85)
            key(bit,t+.37,p+Vector((x*1.4,-.028,-.008)),scale=.0001)


def memory_bread(root):
    _eat(root,(2.10,2.60,3.10),True)
    page=group('Notebook')
    box('Blue cover',(0,0,-.003),(.158,.185,.005),'#2387DD',.002,parent=page)
    box('Page',(0,0,0),(.153,.179,.003),'#FFF8DA',.0014,parent=page)
    paper = next(o for o in root.children if o.name!='Bitten' and o.type=='MESH')
    textmat = next(m for m in paper.data.materials if m and 'Arithmetic' in m.name)
    face = mesh('Lesson',[(x*.058,y*.066,.00165) for x,y in ((-1,-1),(1,-1),(1,1),(-1,1))],
                [(0,1,2,3)],textmat,parent=page,smooth=False)
    uv_by_vertex(face,[(0,0),(1,0),(1,1),(0,1)])
    for i in range(8):
        torus('Wire',(-.074,(i-3.5)*.021,.002),.007,.0012,'#2D5A81',axis='Y',parent=page,n=12)
    _bake(page)
    hide(page,0)
    key(page,.05,(.05,.04,-.006),scale=.0001)
    key(page,.49,(0,0,0),scale=1)
    key(page,1.22,(0,0,0),scale=1)
    key(page,1.70,(-.03,.05,0),scale=.0001)
    for t,h,rx,ry,s in [
        (0,0,0,0,1),(.31,.093,.2,1.46,1),(.57,.066,0,pi,1),
        (.78,.0244,0,pi,1),(.90,.0187,0,pi,.75),(1.03,.0244,0,pi,1),
        (1.31,.112,.18,1.65,1),(1.64,.074,.92,0,1),
        (1.87,.075,.90,0,1),(2.07,.092,1,.08,.89),(2.24,.076,.92,-.08,1),
        (2.56,.107,1,.10,.86),(2.78,.090,.94,-.06,1),(3.07,.122,1,.12,.85),
        (3.36,.094,.9,0,1)]:
        key(root,t,(0,0,h),(rx,ry,0),(1,1,s))
    _stars((0,0,.023),.080,.86,axis=0,count=6)
    _speech('2×3=6',3.21,(0,0,.078),.91,tail=0)
    _stars((0,0,.078),.095,3.40,count=6)
    _stars((0,0,.078),.085,4.21,count=4)
    return dict(view=(0,-1,.78),events={'press':.78,'lift':1.31,'bite':2.10,'learn':3.21})


def translation_konjac(root):
    _eat(root,(1.18,1.87,2.52),False)
    _speech('HELLO',.08,(-.017,.012,.179),.95,-1,2.74)
    _speech('你好',2.91,(.010,0,.090),.95,1)
    for i in range(39):
        t=i/15
        f=cos(9*t)
        w=sin(18*t)
        key(root,t,(.004*sin(6*t),0,.036*min(1,t/.42)+.012*(1-f)),
            (.50*min(1,t/.55),.095*w,.095*sin(12*t)),
            (1-.075*w,1-.032*w,1+.125*w))
    _stars((.01,0,.09),.088,3.08,axis=.95,count=6)
    _stars((.01,0,.09),.085,4.20,axis=.95,count=4)
    return dict(view=(0,-1,.715),events={'listen':.08,'bite':1.18,'translate':2.91})


def _garden():
    pot = group('Flowerpot')
    # A terracotta pot with a rolled lip and dark soil.
    n = 32
    verts = [(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z)
             for z,r in [(0,.078),(.008,.083),(.137,.108),(.155,.108)] for i in range(n)]
    faces = [(i+j*n, (i+1)%n+j*n, (i+1)%n+(j+1)*n, i+(j+1)*n)
             for j in range(3) for i in range(n)]
    faces.append(tuple(reversed(range(n))))
    mesh('Clay',verts,faces,'#E16B3F',parent=pot)
    cyl('Lip',(0,0,.14),.118,.034,'#F68A56',.007,parent=pot)
    cyl('Loam',(0,0,.157),.102,.006,'#6D432D',.003,parent=pot)
    cyl('Stripe',(0,0,.108),.1045,.009,'#FFD380',.002,parent=pot)
    shoot = group('Seedling')
    z = .160
    cyl('Stem',(0,0,.105),.009,.22,'#348B40',.003,parent=shoot,n=16)
    for sign, height in [(-1,.055),(1,.105)]:
        leaf = ball('Leaf',(sign*.060,0,height),(.075,.028,.032),
                    '#78C946' if sign==1 else '#5EBC43',parent=shoot,n=16)
        leaf.rotation_euler.y = -sign*.52
    bloom = group('Sunflower')
    for i in range(13):
        a = 2*pi*i/13
        petal = ball('Petal',(.090*cos(a),.008,.090*sin(a)),(.065,.024,.028),
                     '#FFBA13' if i%2 else '#FFD522',parent=bloom,n=16)
        petal.rotation_euler.y = -a
    ball('Heart',(0,-.006,0),(.069,.041,.069),'#974B27',parent=bloom,n=20)
    for i in range(17):
        r = .012*(i**.5)
        a = i*2.4
        ball('Seed',(r*cos(a),-.047+r*r*4,r*sin(a)),.006,'#E78830',parent=bloom,n=8)
    for part in (pot,shoot,bloom):
        _bake(part)
    hide(pot,0)
    key(pot,.32,(0,-.095,0),scale=.0001)
    key(pot,.71,(0,-.095,0),scale=1.05)
    key(pot,.84,(0,-.095,0),scale=1)
    hide(shoot,0)
    key(shoot,.69,(0,-.095,z),scale=.0001)
    key(shoot,1.03,(0,-.095,z),scale=(.75,.79,.45))
    key(shoot,2.42,(0,-.095,z),scale=(.75,.79,.45))
    key(shoot,2.91,(0,-.095,z),scale=(1,1,.84))
    key(shoot,3.78,(0,-.095,z),scale=(1,1,1.26))
    key(shoot,4.04,(0,-.095,z),scale=(1,1,1.20))
    hide(bloom,0)
    key(bloom,2.56,(0,-.095,.272),(.31,0,0),.0001)
    key(bloom,2.91,(0,-.095,.332),(.31,.16,0),.29)
    key(bloom,3.78,(0,-.095,.424),(.31,-.08,0),1.08)
    key(bloom,4.04,(0,-.095,.410),(.31,.06,0),.98)
    key(bloom,4.42,(0,-.095,.410),(.31,-.025,0),1)
    key(bloom,5,(0,-.095,.41),(.31,0,0),1)


def time_cloth(root):
    from math import hypot, atan2, tanh
    fabric = next(o for o in root.children if o.type=='MESH')
    fabric.shape_key_add(name='Basis')
    drape = fabric.shape_key_add(name='Gather')
    # Recover the original square from the UVs, unfolding its tucked corner.
    # Map each ray over the top and down the pleated sides of the canopy.
    uv = fabric.data.uv_layers.active
    used = set()
    for loop in fabric.data.loops:
        k = loop.vertex_index
        if k in used:
            continue
        used.add(k)
        u,v = uv.data[loop.index].uv
        x,y = (u-.5)*.92,(v-.5)*.92
        a,r = atan2(y,x),hypot(x,y)
        side = 1 if k<len(drape.data)//2 else -1
        fall = max(0,r-.09)
        wave = (sin(9*a+2*r)+.5*cos(14*a-4*r)) * min(1,r*4)**3
        rad = .18*tanh(r/.18) + fall*.11 + .019*wave + .0013*side*min(r*6,1)
        h = -.98*fall + .016*wave + .0013*side
        if h<-.38:
            rad += (-.38-h)*.65
            h = -.38+.008*wave+.0013*side
        drape.data[k].co = (rad*cos(a),rad*sin(a),h)
    for t,value in [(0,0),(.95,0),(1.44,.4),(1.85,1),(2.99,1),(3.38,.60),(3.9,0)]:
        drape.value = value
        drape.keyframe_insert(data_path='value',frame=round(t*FPS))
    _garden()
    for t,y,z,pitch,yaw,s in [
        (0,0,0,0,0,1),(.53,.336,.236,.43,.22,.90),(.95,.362,.354,.19,.07,.91),
        (1.35,-.092,.52,.06,.0,1),(1.86,-.095,.389,0,.12,1),
        (2.28,-.095,.381,0,-.28,1),(2.70,-.095,.388,0,.25,1),
        (2.99,-.095,.390,0,.19,1),(3.30,-.056,.631,.0,-.21,.89),
        (3.72,.23,.625,-.26,-.4,.54),(4.03,.29,.51,-.35,-.8,.0001)]:
        key(root,t,(0,y,z),(pitch,0,yaw),s)
    _stars((0,-.095,.21),.309,2.13,axis=.11,count=7)
    _stars((0,-.12,.402),.202,3.65,axis=1.19,count=6)
    return dict(view=(0,-1,.62),events={'cover':1.85,'advance':2.13,'reveal':3.30,'bloom':3.78})
