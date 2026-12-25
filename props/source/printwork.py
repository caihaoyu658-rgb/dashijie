"""Generate the original print motifs as SVG and pack them into the model."""
import os
from pathlib import Path
import subprocess
import tempfile
import bpy


def printed(name, elements, rough=.65, size=1024):
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" '
           f'width="{size}" height="{size}">' + ''.join(elements) + '</svg>')
    with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as work:
        png = Path(work)/(name+'.png')
        subprocess.run(['inkscape','--pipe','--export-type=png','--export-filename='+str(png)],
                       env={**os.environ,'INKSCAPE_PROFILE_DIR':work, 'XDG_CACHE_HOME':work},
                       input=svg.encode(),check=True)
        image = bpy.data.images.load(str(png))
        image.pack()
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    surf=tree.nodes.get('Principled BSDF')
    surf.inputs['Roughness'].default_value=rough
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.image=image
    tex.location=(-380,300)
    tex.extension='EXTEND'
    tree.links.new(tex.outputs['Color'],surf.inputs['Base Color'])
    return mat


def uv_by_vertex(o,uv):
    layer=o.data.uv_layers.new()
    for loop in o.data.loops:
        layer.data[loop.index].uv=uv[loop.vertex_index]
