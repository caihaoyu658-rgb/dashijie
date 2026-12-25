"""Blender 4.3 helpers. Source coordinates are in metres, +Z up, -Y forward."""
import bpy
from math import pi, cos, sin, radians
from mathutils import Vector

def linear(color):
    raw = bytes.fromhex(color.lstrip('#'))
    return tuple(v / 12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in (k/255 for k in raw))

def paint(color, rough=.34, metal=0, alpha=1, glow=0):
    if isinstance(color, bpy.types.Material):
        return color
    key = f'{color}_{rough}_{metal}_{alpha}_{glow}'
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    rgb = (*linear(color), 1)
    m.diffuse_color = (*rgb[:3], alpha)
    shader = m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgb
    shader.inputs['Roughness'].default_value = rough
    shader.inputs['Metallic'].default_value = metal
    if alpha != 1:
        m.surface_render_method = 'BLENDED'
        shader.inputs['Alpha'].default_value = alpha
        m.use_backface_culling = True
    if glow:
        shader.inputs['Emission Color'].default_value = rgb
        shader.inputs['Emission Strength'].default_value = glow
    return m

def bind(o, parent):
    if parent:
        o.parent = parent
        # Parent anchors have identity rotation in the bind pose.
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

def anchor(name, loc, parent=None):
    o = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(o)
    o.empty_display_size = .025
    o.location = loc
    bind(o, parent)
    bpy.context.view_layer.update()
    return o

def finish(o, name, color, parent, bevel=0, seg=3, smooth=True):
    o.name = name
    o.data.name = name
    o.data.materials.append(paint(color))
    if o.type == 'MESH' and smooth:
        o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
    if bevel:
        mod = o.modifiers.new('Edge', 'BEVEL')
        mod.width = bevel
        mod.segments = seg
        mod.harden_normals = True
        mod.limit_method = 'ANGLE'
        mod.angle_limit = .48
        mod = o.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
        mod.keep_sharp = True
        mod.weight = 50
    return bind(o, parent)

def mesh(name, verts, faces, color, parent=None, bevel=0, seg=3, smooth=True):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.update()
    o = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    return finish(o, name, color, parent, bevel, seg, smooth)

def box(name, loc, size, color, bevel=0, rot=(0,0,0), parent=None, seg=3):
    x,y,z = (a/2 for a in size)
    verts = [(u,v,w) for w in (-z,z) for v in (-y,y) for u in (-x,x)]
    faces = [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]
    o = mesh(name, verts, faces, color, parent, bevel, seg, bool(bevel))
    o.location = loc
    o.rotation_euler = rot
    return o

def axis_rotation(axis):
    return {'X':(0,pi/2,0),'Y':(-pi/2,0,0),'Z':(0,0,0)}[axis.upper()]

def cyl(name, loc, radius, depth, color, bevel=0, axis='Z', parent=None, n=40):
    verts = [(radius*cos(i*2*pi/n),radius*sin(i*2*pi/n),z)
             for z in (-depth/2,depth/2) for i in range(n)]
    faces = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    faces.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
    o = mesh(name, verts, faces, color, parent, bevel)
    o.data.polygons[-1].use_smooth = o.data.polygons[-2].use_smooth = False
    o.location = loc
    o.rotation_euler = axis_rotation(axis)
    return o

def rod(name, a, b, radius, color, bevel=0, parent=None, n=24):
    a,b = Vector(a),Vector(b)
    o = cyl(name, (a+b)*.5, radius, (b-a).length, color, bevel, parent=parent, n=n)
    o.rotation_euler = (b-a).to_track_quat('Z','Y').to_euler()
    return o

def ball(name, loc, radius, color, parent=None, n=24):
    rx,ry,rz = (radius,)*3 if isinstance(radius,(int,float)) else radius
    steps = n//2
    verts = [(rx*cos(2*pi*j/n)*sin(pi*i/steps),ry*sin(2*pi*j/n)*sin(pi*i/steps),
              -rz*cos(pi*i/steps)) for i in range(1,steps) for j in range(n)]
    verts.extend([(0,0,-rz),(0,0,rz)])
    faces = []
    for j in range(n):
        k=(j+1)%n
        faces.append((len(verts)-2,k,j))
        for i in range(steps-2):
            a,b=i*n+j,i*n+k
            faces.append((a,b,b+n,a+n))
        faces.append((a+n,b+n,len(verts)-1))
    o = mesh(name, verts, faces, color, parent)
    o.location = loc
    return o

def tube(name, points, radius, color, parent=None, smooth=False, closed=False, res=2):
    curve = bpy.data.curves.new(name,'CURVE')
    curve.dimensions='3D'
    curve.resolution_u=6
    curve.bevel_depth=radius
    curve.bevel_resolution=res
    curve.use_fill_caps=True
    spline=curve.splines.new('BEZIER' if smooth else 'POLY')
    p = spline.bezier_points if smooth else spline.points
    p.add(len(points)-1)
    for v,pt in zip(p,points):
        if smooth:
            v.co=pt
            v.handle_left_type=v.handle_right_type='AUTO'
        else:
            v.co=(*pt,1)
    spline.use_cyclic_u=closed
    o=bpy.data.objects.new(name,curve)
    bpy.context.collection.objects.link(o)
    return finish(o,name,color,parent)

def torus(name, loc, major, minor, color, axis='Z', parent=None, n=48):
    rings=16
    verts, faces=[], []
    for i in range(n):
        t=i*2*pi/n
        for j in range(rings):
            u=j*2*pi/rings
            r=major+minor*cos(u)
            verts.append((r*cos(t),r*sin(t),minor*sin(u)))
            a,b=i*rings,(i+1)%n*rings
            k=(j+1)%rings
            faces.append((a+j,b+j,b+k,a+k))
    o=mesh(name,verts,faces,color,parent)
    o.location=loc
    o.rotation_euler=axis_rotation(axis)
    return o
