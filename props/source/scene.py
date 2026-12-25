"""Create the editable asset library, with each collection instancing at its root."""
import sys
import importlib
from pathlib import Path
import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode = True
from build import ASSETS, OUT, animate, anchor

# These translations only affect the overview, not the GLB assets.
positions = {
    'anywhere_door':(-1.94,0,0),
    'what_if_booth':(1.98,0,0),
    'time_machine':(0,.66,0),
    'pass_hoop':(-1.16,-1.10,0),
    'time_cloth':(.97,-1.21,0),
    'bamboo_copter':(-.47,-1.15,0),
    'air_cannon':(-.13,-1.15,0),
    'small_light':(.111,-1.15,0),
    'translation_konjac':(-.22,-1.48,0),
    'memory_bread':(.052,-1.48,0),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name='秘密道具 · 01'
scene.world=bpy.data.worlds.new('Studio')
scene.unit_settings.system='METRIC'
scene.render.fps=30
for i,(key,(label,view)) in enumerate(ASSETS.items(),1):
    col=bpy.data.collections.new(f'{i:02}  {label}  |  {key}')
    scene.collection.children.link(col)
    layer=bpy.context.view_layer
    layer.active_layer_collection=layer.layer_collection.children[col.name]
    root=anchor(key,(0,0,0))
    root['中文名']=label
    importlib.import_module(key).build()
    parts=list(col.objects)
    nodes={o.name.split('.')[0]:o for o in parts if o.type=='EMPTY'}
    for o in parts:
        if o!=root and not o.parent:
            o.parent=root
    anim=animate(key,nodes)
    for obj in nodes.values():
        if obj.animation_data and obj.animation_data.action:
            action=obj.animation_data.action
            action.name=key+'_'+anim
            if anim=='Spin':
                for fc in action.fcurves:
                    fc.modifiers.new('CYCLES')
    root.location=positions[key]
    col.instance_offset=root.location
    col.asset_mark()
    col.asset_data.description=label+' · '+key
    layer.update()
scene.frame_start=0
scene.frame_end=60
scene.frame_set(0)
scene.timeline_markers.new('Closed',frame=0)
scene.timeline_markers.new('Open',frame=27)
bpy.context.view_layer.active_layer_collection=bpy.context.view_layer.layer_collection
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            viewport=area.spaces.active
            viewport.shading.color_type='TEXTURE'
            viewport.shading.show_cavity=True
            viewport.shading.cavity_type='BOTH'
            viewport.shading.show_specular_highlight=True
            viewport.overlay.show_extras=False
            viewport.overlay.show_relationship_lines=False
            viewport.overlay.show_cursor=False
            rv=viewport.region_3d
            rv.view_location=(0,0,.72)
            rv.view_rotation=Vector((-.31,1,-.47)).to_track_quat('-Z','Y')
            rv.view_distance=5.8
            rv.view_perspective='ORTHO'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'props.blend'),compress=True)
