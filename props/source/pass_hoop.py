"""Circular wall portal. The centre must stay empty for the portal shader."""
from kit import *


def build():
    yellow=paint('#FFCA1C',rough=.235,metal=.12)
    ring=torus('Hoop',(0,0,.531),.490,.041,yellow,axis='Y',n=112)
    # Use a warm inner lip where the tubular section joins the opening.
    ring.data.materials.append(paint('#FFAD13',rough=.26,metal=.10))
    for p in ring.data.polygons:
        if p.index%16 in (7,8):
            p.material_index=1
    anchor('Portal',(0,0,.531))
    anchor('WallContact',(0,.041,.531))
