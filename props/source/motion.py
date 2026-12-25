"""Shared timing helpers for baked, portable glTF prop actions."""
from kit import *
FPS = 30
SECONDS = 5
END = FPS * SECONDS


def group(name):
    return anchor(name, (0, 0, 0))


def key(obj, t, loc=None, rot=None, scale=None):
    """Author in seconds, with local TRS channels. Angles are in radians."""
    if isinstance(scale, (float, int)):
        scale = (scale,) * 3
    for path, value in [('location', loc), ('rotation_euler', rot), ('scale', scale)]:
        if value is not None:
            setattr(obj, path, value)
            obj.keyframe_insert(data_path=path, frame=round(t * FPS))
    return obj


def hide(obj, t):
    return key(obj, t, scale=.0001)


def show(obj, t):
    return key(obj, t, scale=1)


def linear(obj):
    for fc in obj.animation_data.action.fcurves:
        for p in fc.keyframe_points:
            p.interpolation='LINEAR'
