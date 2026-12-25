"""Small light. The curved lens points down the negative Y axis."""
from kit import *


def _shroud(center, material):
    # The curved shoulder keeps the lamp's flared silhouette continuous.
    profile = [(-.069,.0396), (-.067,.0405), (-.062,.0403),
               (-.056,.0395), (-.047,.0374), (-.038,.0340),
               (-.030,.0296), (-.024,.0250), (-.020,.0219),
               (-.017,.0204), (-.014,.0198), (-.010,.0198)]
    n = 48
    verts = [(r*cos(2*pi*k/n), y, r*sin(2*pi*k/n)) for y,r in profile for k in range(n)]
    faces = []
    for j in range(len(profile)-1):
        for k in range(n):
            b, c = j*n+k, j*n+(k+1)%n
            faces.append((b, b+n, c+n, c))
    faces.extend([tuple(range(n)), tuple(reversed(range(len(verts)-n, len(verts))))])
    shell = mesh('Reflector shell', verts, faces, material)
    shell.data.polygons[-1].use_smooth = shell.data.polygons[-2].use_smooth = False
    shell.location.z = center


def build():
    mint = paint('#38C9AD', rough=.29)
    edge = paint('#1A9886', rough=.32)
    bezel = paint('#FFD33E', rough=.3)
    glass = paint('#FF383B', rough=.17, glow=.075)
    red = paint('#ED3344', rough=.23)
    z = .042
    _shroud(z, mint)
    # Lens, recessed gasket, and broad yellow lip
    cyl('Bezel', (0,-.071,z), .042, .012, bezel, .0023, axis='Y', n=48)
    cyl('Lens seat', (0,-.077,z), .036, .0018, '#AD4928', .0006, axis='Y', n=48)
    ball('Red lens', (0,-.0765,z), (.0345,.0175,.0345), glass, n=40)
    # Palm-sized body with a slightly wider cap and one oval switch
    cyl('Neck ring', (0,-.012,z), .0204, .0045, edge, .0011, axis='Y')
    cyl('Barrel', (0,.036,z), .0198, .094, mint, .001, axis='Y')
    cyl('End seam', (0,.083,z), .0196, .003, edge, .0006, axis='Y')
    cyl('End cap', (0,.089,z), .0201, .010, mint, .0026, axis='Y')
    ball('Switch collar', (0,.0175,z+.0182), (.0103,.0148,.0036), edge)
    ball('Red switch', (0,.0175,z+.0205), (.0084,.0125,.0058), red)
    anchor('Grip', (0,.042,z))
    anchor('Muzzle', (0,-.094,z))
