"""blender -b --factory-startup --python-exit-code 1 -P source/build.py -- [id ...]"""
import bpy
import sys, json, importlib, os
from pathlib import Path
from mathutils import Vector
from math import radians
from collections import defaultdict

HERE = Path(__file__).resolve().parent
OUT = Path(os.getenv('PROP_OUT', HERE.parent))
sys.path.insert(0,str(HERE))
sys.dont_write_bytecode = True
from kit import anchor, linear

# Chosen hero angles are in Blender coordinates. The catalogue stores glTF XYZ.
ASSETS = {
    'anywhere_door': ('任意门', (.46,-1,.24)),
    'bamboo_copter': ('竹蜻蜓', (.32,-1,.68)),
    'time_machine': ('时光机', (3.7,4,3.95)),
    'small_light': ('缩小灯', (1,-.75,.64)),
    'air_cannon': ('空气炮', (1,-.88,.62)),
    'memory_bread': ('记忆面包', (.32,-.62,1.65)),
    'translation_konjac': ('翻译魔芋', (.72,-1,.91)),
    'time_cloth': ('时光包袱巾', (.42,-1,1.53)),
    'pass_hoop': ('穿透环', (.77,-1,.41)),
    'what_if_booth': ('如果电话亭', (.34,-1,.18))
}

def combine(key):
    # Bake modifiers once and keep one mesh for each moving part.
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects:
        if o.type != 'EMPTY':
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    root = anchor(key, (0,0,0))
    parts=defaultdict(list)
    for o in list(bpy.context.scene.objects):
        if o.type=='MESH':
            parts[o.parent or root].append(o)
        elif o != root and not o.parent:
            o.parent = root
    for parent, objects in parts.items():
        bpy.ops.object.select_all(action='DESELECT')
        layer = bpy.data.meshes.new(parent.name+'_mesh')
        target = bpy.data.objects.new(layer.name,layer)
        target.parent = parent
        bpy.context.collection.objects.link(target)
        bpy.context.view_layer.update()
        for o in objects+[target]:
            o.select_set(True)
        bpy.context.view_layer.objects.active = target
        bpy.ops.object.join()
    bpy.context.view_layer.update()

def animate(key, nodes=None):
    scene = bpy.context.scene
    scene.render.fps=30
    scene.frame_start=0
    if key=='bamboo_copter':
        node, clip, angle, duration='Rotor', 'Spin', 360, 12
    elif key in ('anywhere_door','what_if_booth'):
        node, clip, angle, duration='DoorHinge', 'Open', 104 if key=='anywhere_door' else -104, 27
    else:
        return
    part = (nodes if nodes is not None else bpy.data.objects)[node]
    scene.frame_end=duration
    for f in range(duration+1):
        t=f/duration
        if clip=='Open':
            t=t*t*(3-2*t)
        part.rotation_euler.z=radians(angle)*t
        part.keyframe_insert('rotation_euler', frame=f)
    part.animation_data.action.name=clip
    for fc in part.animation_data.action.fcurves:
        for pt in fc.keyframe_points:
            pt.interpolation='LINEAR'
    scene.frame_set(0)
    return clip

def coords(v):
    x,y,z=v
    return [round(k,6) or 0.0 for k in (x,z,-y)]

def vertices():
    return [o.matrix_world@v.co for o in bpy.context.scene.objects if o.type=='MESH'
            for v in o.data.vertices]

def export(key):
    title, view = ASSETS[key]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    importlib.import_module(key).build()
    combine(key)
    clip=animate(key)
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    points=vertices()
    low,high=[Vector(func(a) for a in zip(*points)) for func in (min,max)]
    info=dict(id=key, name=title, glb='models/'+key+'.glb', icon='icons/'+key+'.png',
              size_m=[abs(v) for v in coords(high-low)], view=coords(view),
              nodes={o.name:coords(o.matrix_world.translation) for o in scene.objects
                     if o.type=='EMPTY' and o.name!=key})
    if clip:
        info['animation'] = dict(clip=clip, seconds=scene.frame_end/scene.render.fps,
                                 loop=clip=='Spin')
    print('BUILD',info,flush=True)
    bpy.ops.export_scene.gltf(filepath=str(OUT/info['glb']),export_format='GLB',
                              export_yup=True, export_animations=bool(clip),
                              export_animation_mode='ACTIONS', export_frame_range=True,
                              export_optimize_animation_size=True,
                              export_force_sampling=True, export_cameras=False,export_lights=False)
    return info

def render(key):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.use_denoising = False
    scene.cycles.samples = int(os.getenv('SAMPLES','48'))
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = .04
    scene.cycles.sample_clamp_indirect=2
    scene.render.resolution_x = scene.render.resolution_y = int(os.getenv('RES','1024'))
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.filepath=str(OUT/'icons'/(key+'.png'))
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.world=bpy.data.worlds.new('Softbox')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=(.87,.91,1,1)
    bg.inputs[1].default_value=.56
    if key=='what_if_booth':
        scene.frame_set(scene.frame_end)
    view=Vector(ASSETS[key][1]).normalized()
    rot=(-view).to_track_quat('-Z','Y')
    right, up=rot@Vector((1,0,0)), rot@Vector((0,1,0))
    pts=[rot.inverted()@v for v in vertices()]
    low,high=[Vector(func(a) for a in zip(*pts)) for func in (min,max)]
    mid=rot@((high+low)*.5)
    dim=max((high-low)[:2])
    bpy.ops.object.camera_add(location=mid+view*dim*5)
    cam=bpy.context.object
    scene.camera=cam
    cam.rotation_euler=rot.to_euler()
    cam.data.clip_start=.001
    cam.data.type='ORTHO'
    cam.data.ortho_scale=dim*1.115
    for x,y,z,power,size,tint in [
        (-1.7,2.55,2.3,125,2.55,'#FFF2E0'),
        (2.35,.35,1.4,42,2.4,'#DCF0FF'),
        (.4,2.3,-1.8,140,1.75,'#FFF9EC')
    ]:
        offset=(right*x+up*y+view*z)*dim
        bpy.ops.object.light_add(type='AREA',location=mid+offset)
        light=bpy.context.object
        light.rotation_euler=(-offset).to_track_quat('-Z','Y').to_euler()
        light.data.shape='DISK'
        light.data.size=size*dim
        light.data.color=linear(tint)
        light.data.energy=power*dim**2
    bpy.ops.render.render(write_still=True)

def main():
    for folder in ('icons','models'):
        (OUT/folder).mkdir(exist_ok=True,parents=True)
    keys=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    catalogue=[]
    for key in keys or ASSETS:
        catalogue.append(export(key))
        if not os.getenv('SKIP_RENDER'):
            render(key)
    if not keys:
        (OUT/'catalog.json').write_text(json.dumps(catalogue,ensure_ascii=False,indent=2)+'\n')


if __name__ == "__main__":
    main()
