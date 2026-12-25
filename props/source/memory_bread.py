"""A thick slice with a rounded, baked crust and four handwritten equations."""
from kit import *
from printwork import printed, uv_by_vertex
from random import Random


def crumb():
    # Hand-drawn monoline glyphs make the print independent of installed fonts.
    glyphs={
      '0':'M41 3 C5 0 6 93 33 97 C72 104 75 2 41 3Z',
      '1':'M12 25 L37 5 L30 96',
      '2':'M8 25 Q24 -9 53 9 C80 34 17 74 5 93 L62 93',
      '3':'M6 14 Q49 -11 59 16 Q63 35 30 47 C94 41 54 124 4 87',
      '4':'M49 5 L2 69 H64 M48 30 L43 98',
      '5':'M64 6 L20 7 L10 42 Q57 24 58 59 C57 97 21 106 3 87',
      '6':'M57 3 Q14 20 10 63 C7 110 55 105 60 69 Q63 30 12 55',
      '8':'M35 48 C-26 10 71 -22 58 24 C54 44 9 57 7 75 C3 110 69 102 61 73 Q59 62 35 48',
      '9':'M12 98 Q59 57 59 27 C62 -7 13 -1 9 27 Q2 63 52 47',
      'x':'M9 21 L61 76 M59 21 L7 76', '=':'M4 36 L66 35 M3 64 L64 63'
    }
    rng=Random(2112)
    elems=['<rect width="1024" height="1024" fill="#ffedbf"/>']
    for _ in range(1050):
        x,y=rng.randrange(1024),rng.randrange(1024)
        r=1.6+5*rng.random()**3
        elems.append(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.7}" fill="#D8934A" opacity=".28"/>'
                     f'<ellipse cx="{x-1}" cy="{y+2}" rx="{r}" ry="{r*.6}" fill="#fff8d6" opacity=".63"/>')
    elems.append('<g stroke="#623A2E" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none">')
    for i,line in enumerate(('2x3=6','5x2=10','3x4=12','9x2=18')):
        for k,c in enumerate(line):
            x=185+k*120 if k<5 else 747
            y=193+173*i+rng.uniform(-4,4)
            a=rng.uniform(-2.6,2.6)
            elems.append(f'<path d="{glyphs[c]}" transform="translate({x} {y}) rotate({a}) scale(1.03 1.09)"/>')
    elems.append('</g>')
    return printed('Arithmetic',elems)


def build():
    # Counterclockwise outline, interpolated by a closed Catmull-Rom spline.
    ctrl=[(-43,-62),(0,-62.7),(42,-62.2),(49,-60),(51,-54),
          (51,5),(51,21),(56,30),(56,42),(50,51),(33,58),(0,61),
          (-30,59),(-48,53),(-56,43),(-56,31),(-51,21),(-51,5),
          (-51,-54),(-49,-60)]
    outline=[]
    for i in range(len(ctrl)):
        a,b,c,d=[Vector(ctrl[(i+k)%len(ctrl)]) for k in (-1,0,1,2)]
        for j in range(5):
            t=j/5
            # Chord lengths keep the small radii at the two corners smooth.
            l,m,r = [(q-p).length**.5 for p,q in ((a,b),(b,c),(c,d))]
            tangent0 = (b-a)*(m/l) - (c-a)*(m/(l+m)) + c-b
            tangent1 = (c-b) - (d-b)*(m/(m+r)) + (d-c)*(m/r)
            pos = b + (c-b)*t*t*(3-2*t) + tangent0*t*(1-t)**2 - tangent1*t*t*(1-t)
            outline.append(pos*.001)
    n=len(outline)
    # The ring heights and scale changes round over the edge and form a
    # caramel-coloured rim around a softer centre. Material 4 is the printed side.
    rings=[(.854,.000,0),(.90,.000,1),(.955,.0003,2),(.988,.0014,3),
           (1,.003,3),(1,.018,3),(.99,.020,2),(.96,.0214,1),
           (.91,.0222,1),(.871,.0226,4),(.844,.0226,4)]
    verts=[(p.x*s,p.y*s,z) for s,z,_ in rings for p in outline]
    faces=[tuple(reversed(range(n)))]
    slots=[0]
    for j,(_,_,index) in enumerate(rings[:-1]):
        for k in range(n):
            a,b=j*n+k,j*n+(k+1)%n
            faces.append((a,b,b+n,a+n))
            slots.append(index)
    faces.append(tuple(range(len(verts)-n,len(verts))))
    slots.append(4)
    o=mesh('Toast',verts,faces,paint('#FFEABA',rough=.65))
    for col in ['#FEC36A','#EB8C3B','#B95920']:
        o.data.materials.append(paint(col,rough=.64))
    o.data.materials.append(crumb())
    for face,index in zip(o.data.polygons,slots):
        face.material_index=index
    uv_by_vertex(o,[(.5+x/.118,.5+y/.135) for x,y,z in verts])
    anchor('Grip',(0,-.038,.011))
