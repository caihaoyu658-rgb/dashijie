"""Reversible time cloth with a recurved corner and a clock print on both sides."""
from kit import *
from printwork import printed, uv_by_vertex
from math import sqrt

def clocks(front):
    ground,dial,ink,seam=('#E72837','#FFE563','#382D43','#FFAB67') if front else (
                          '#1686D2','#F3FCFF','#163F6C','#76D6FF')
    elements=[f'<rect width="1024" height="1024" fill="{ground}"/>']
    for j in range(5):
        for i in range(5):
            x=129+i*254-127*(j%2)
            y=80+j*218
            angle=(i*4+j*3)*30+15
            minute=0 if (i+j)%2==0 else 180
            elements.append(f'''<g transform="translate({x} {y})">
              <circle r="85" fill="{dial}"/>
              <path stroke="{ink}" stroke-width="12" d="M0 5 V-63" stroke-linecap="round" transform="rotate({minute})"/>
              <path stroke="{ink}" stroke-width="14" d="M0 3 V-42" stroke-linecap="round" transform="rotate({angle})"/>
              <circle r="10" fill="{ink}"/>
            </g>''')
    elements.append(f'<rect x="4" y="4" width="1016" height="1016" fill="none" stroke="{ground}" stroke-width="25"/>')
    elements.append(f'<rect x="11" y="11" width="1002" height="1002" fill="none" stroke="{seam}" stroke-width="3.5"/>')
    return printed('Advance' if front else 'Reverse',elements,.72)

def build():
    n=60
    width=.92
    pts=[]
    uv=[]
    faces=[]
    for j in range(n+1):
        for i in range(n+1):
            u,v=i/n,j/n
            uv.append((u,v))
            # Curl the near right corner upwards along a diagonal crease.
            x,y=(u-.5)*width,(v-.5)*width
            s=(x-y)/sqrt(2)
            along=(x+y)/sqrt(2)
            fold=0
            radius=.064
            if s>.325:
                t=s-.325
                theta=min(2.86,t/radius)
                extra=t-theta*radius
                s=.325+radius*sin(theta)+extra*cos(theta)
                fold=radius*(1-cos(theta))+extra*sin(theta)
                x,y=(along+s)/sqrt(2),(along-s)/sqrt(2)
            z=(.035*sin(x*11+y*5)+.021*cos(12*y-x*4)+.013*sin(17*x-9*y)
               +.027*sin(x*5-1)*sin(10*y)+.073*(x*x+y*y)+fold)
            pts.append(Vector((x,y,z)))
            if i<n and j<n:
                a=j*(n+1)+i
                faces.append((a,a+1,a+n+2,a+n+1))
    bottom=min(p.z for p in pts)
    # Solidify assigns the reverse material and closes the entire hem.
    o=mesh('Warp',[(p.x,p.y,p.z-bottom+.00125) for p in pts],faces,clocks(True))
    uv_by_vertex(o,uv)
    o.data.materials.append(clocks(False))
    o.data.materials.append(paint('#FFB671',rough=.7))
    mod=o.modifiers.new('Two sides','SOLIDIFY')
    mod.thickness=.0025
    mod.offset=0
    mod.material_offset=1
    mod.material_offset_rim=2
    anchor('WrapCenter',(0,0,pts[len(pts)//2].z-bottom+.00125))
