"""blender -b --factory-startup --python-exit-code 1 -P source/build_motion.py -- [id ...]"""
import importlib
import json
import os
import sys
import struct
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build import ASSETS, OUT, combine, coords
from motion import bpy, FPS, END, SECONDS, Vector, group

# The plain models and their Open/Spin animations remain independent.
GROUPS = {
    'motion_portals': ('anywhere_door','pass_hoop'),
    'motion_flight': ('bamboo_copter','time_machine','small_light'),
    'motion_effects': ('what_if_booth','air_cannon'),
    'motion_magic': ('memory_bread','translation_konjac','time_cloth')
}
LABELS = ['打开任意门','起飞','穿越时空','照射缩小','发射空气炮','印题记忆','翻译对话',
          '加速生长','穿过墙壁','拨打电话']


def finish_glb(file,events):
    data=file.read_bytes()
    n=struct.unpack_from('<I',data,12)[0]
    gltf=json.loads(data[20:20+n])
    assert len(gltf['animations'])==1
    clip=gltf['animations'][0]
    clip['name']='Use'
    clip['extras']={'events':events}
    stop=max(gltf['accessors'][s['input']]['max'][0] for s in clip['samplers'])
    assert abs(stop-SECONDS)<.001,stop
    doc=json.dumps(gltf,ensure_ascii=False,separators=(',',':')).encode()
    doc+=b' '*(-len(doc)%4)
    file.write_bytes(data[:8]+struct.pack('<II',len(data)-n+len(doc),len(doc))+data[16:20]+doc+data[20+n:])


def create(asset):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name='Use'
    sc.frame_start=0
    sc.frame_end=END
    sc.frame_set(0)
    sc.render.fps=FPS
    sc.unit_settings.system='METRIC'
    module=importlib.import_module(next(m for m,v in GROUPS.items() if asset in v))
    importlib.import_module(asset).build()
    if asset=='what_if_booth' and hasattr(module,'prepare_booth'):
        module.prepare_booth()
    combine(asset)
    root=bpy.data.objects[asset]
    original={root,*root.children_recursive}
    info=getattr(module,asset)(root)
    events=info['events']
    for name,t in events.items():
        assert 0 <= t <= SECONDS
        sc.timeline_markers.new(name,frame=round(t*FPS))
    sc.frame_set(0)
    # Bake rigid-object bevels separately to retain the animated fabric's shape keys.
    for o in list(sc.objects):
        if o.type=='MESH' and o.modifiers and not o.data.shape_keys:
            bpy.context.view_layer.objects.active=o
            for m in list(o.modifiers):
                bpy.ops.object.modifier_apply(modifier=m.name)
    # Keep stage pieces separate so a host can attach everything at one origin.
    stage=group('Demo')
    for obj in list(sc.objects):
        if not obj.parent and obj not in original and obj!=stage:
            obj.parent=stage
    action=group('Action_'+asset)
    stage.parent=root.parent=action
    bpy.context.view_layer.update()
    view=Vector(info['view'])
    out=dict(id=asset, name=ASSETS[asset][0], label=LABELS[list(ASSETS).index(asset)],
             glb=f'animations/{asset}.glb',clip='Use',seconds=SECONDS,view=coords(view),events=events)
    if os.environ.get('BLEND_OUT'):
        directory=Path(os.environ['BLEND_OUT'])
        directory.mkdir(parents=True,exist_ok=True)
        bpy.context.preferences.filepaths.save_version=0
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='TEXTURE'
                space.overlay.show_extras=False
                space.overlay.show_relationship_lines=False
                space.overlay.show_cursor=False
                rv=space.region_3d
                rv.view_perspective='ORTHO'
                rv.view_rotation=(-view).to_track_quat('-Z','Y')
                coords3=[o.matrix_world@Vector(c) for o in original if o.type=='MESH' for c in o.bound_box]
                lo,hi=[Vector(f(axis) for axis in zip(*coords3)) for f in (min,max)]
                rv.view_distance=3.5*(hi-lo).length
                rv.view_location=(lo+hi)/2
                space.clip_start=.0005
        bpy.ops.object.select_all(action='DESELECT')
        bpy.ops.wm.save_as_mainfile(filepath=str(directory/(asset+'.blend')),compress=True)
    dest=OUT/out['glb']
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_animations=True,export_animation_mode='SCENE',export_anim_scene_split_object=False,
        export_frame_range=True,export_force_sampling=True,export_optimize_animation_size=True,
        export_current_frame=True,export_cameras=False,export_lights=False)
    finish_glb(dest,events)
    print('BUILT',json.dumps(out,ensure_ascii=False),flush=True)
    return out


def main():
    (OUT/'animations').mkdir(exist_ok=True,parents=True)
    ids=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    items=[create(name) for name in ids or ASSETS]
    if not ids:
        (OUT/'actions.json').write_text(json.dumps(items,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__':
    main()
