"""A soft, slightly wobbly slab with dark flecks through the surface."""
from kit import *
from random import Random
from printwork import printed

def build():
    rng=Random(22)
    marks=['<rect width="1024" height="1024" fill="#D5C3AE"/>']
    for _ in range(370):
        x,y=rng.randrange(1024),rng.randrange(1024)
        diam=rng.uniform(.58,1.45)
        ink=rng.choice(['#827063','#907F6B','#A3917F','#AB9B8A','#AB9B8A','#726358','#F0DFCE'])
        marks.append(f'<path transform="translate({x} {y}) rotate({rng.randrange(360)}) scale({diam})" '
                     f'd="M-4 -4 Q-5 -9 2 -7 Q5 -6 5 1 Q6 6 1 6 Q-5 7 -4 -4" fill="{ink}"/>')
    mat=printed('Konjac',marks,.28,512)
    # Project a shared subdivided box onto a rounded surface. Six continuous
    # patches let the side faces bend with the top without opening any seams.
    half=(.073,.038,.014)
    steps=(26,16,8)
    vertices,faces,tex=[],[],[]
    ids={}
    def index(ix):
        if ix in ids:
            return ids[ix]
        h=.0063
        p=Vector([(k*2/n-1)*r for k,n,r in zip(ix,steps,half)])
        q=Vector([max(h-r,min(r-h,v)) for v,r in zip(p,half)])
        x,y,z=q+(p-q).normalized()*h
        u,v,w=x/.073,y/.038,z/.014
        a=.0015*sin(6*u+2*v)+.0007*cos(6*v+2*u)
        b=.0019*sin(4*u+1.4*v+.7*w)
        c=.008*u*u+.004*sin(u*4+v*.9)-.003*cos(4*v+u)+.0008*w*cos(5*u+3*v)
        ids[ix]=len(vertices)
        vertices.append((x+a,y+b,z+c))
        return ids[ix]
    for k in range(3):
        i,j=(k+1)%3,(k+2)%3
        for side in [0,1]:
            for u in range(steps[i]):
                for v in range(steps[j]):
                    f=[]
                    corners=[(u,v),(u+1,v),(u+1,v+1),(u,v+1)]
                    for x,y in corners[::1 if side else -1]:
                        pos=[0,0,0]
                        pos[i],pos[j],pos[k]=x,y,steps[k]*side
                        f.append(index(tuple(pos)))
                        tex.append((x/steps[i]*half[i]/.15+side*.35,
                                    y/steps[j]*half[j]/.15+k*.29))
                    faces.append(f)
    base=min(z for x,y,z in vertices)
    o=mesh('Konjac',[(x,y,z-base) for x,y,z in vertices],faces,mat)
    layer=o.data.uv_layers.new()
    for t,uv in zip(layer.data,tex):
        t.uv=uv
    smooth=o.modifiers.new('Soft corners','SUBSURF')
    smooth.levels=smooth.render_levels=1
    anchor('Grip',(0,0,-base))
