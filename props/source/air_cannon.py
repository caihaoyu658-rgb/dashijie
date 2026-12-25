"""Rounded air cannon shell, with open muzzle and padded rear hand socket."""
from kit import *


def build():
    silver = paint('#C0D1E2', rough=.31, metal=.29)
    blue = paint('#86A7CE', rough=.29, metal=.24)
    seam = paint('#476586', rough=.4)
    bore = paint('#24334D', rough=.53)
    dark = paint('#101B30', rough=.57)
    pad = paint('#384E6B', rough=.49)
    # Profile circles the entire shell, including both ends of the barrel.
    # Every station specifies the material of the strip following it.
    rings = [
        (-.132,.086,blue), (-.131,.0888,blue), (-.129,.0904,blue),
        (-.126,.091,blue), (-.106,.091,blue), (-.103,.0905,blue),
        (-.101,.0885,blue), (-.100,.086,blue), (-.100,.081,blue),
        (-.099,.080,seam), (-.097,.079,seam), (-.095,.079,silver),
        (-.093,.080,silver), (.044,.080,silver), (.047,.0795,seam),
        (.048,.078,seam), (.051,.078,seam), (.052,.0795,silver),
        (.055,.080,silver), (.085,.080,silver), (.088,.079,seam),
        (.091,.079,blue), (.092,.080,blue), (.092,.083,blue),
        (.093,.0855,blue), (.095,.087,blue), (.098,.0875,blue),
        (.126,.0875,blue), (.129,.087,blue), (.131,.085,blue),
        (.132,.082,blue), (.132,.073,blue), (.131,.070,blue),
        (.129,.069,pad), (.129,.063,pad), (.128,.061,pad),
        (.125,.059,pad), (.119,.058,pad), (.108,.058,pad),
        (.102,.059,pad), (.097,.062,bore), (.010,.062,bore),
        (-.040,.062,bore), (-.113,.062,bore), (-.119,.0625,seam),
        (-.122,.064,seam), (-.125,.065,seam), (-.129,.065,blue),
        (-.131,.066,blue), (-.132,.0685,blue),
    ]
    z, n = .091, 56
    verts = [(r*cos(2*pi*k/n), y, z+r*sin(2*pi*k/n)) for y,r,_ in rings for k in range(n)]
    faces = []
    for j in range(len(rings)):
        a, b = j*n, ((j+1)%len(rings))*n
        for i in range(n):
            k = (i+1)%n
            faces.append((a+i, b+i, b+k, a+k))
    cannon = mesh('Barrel and cuffs', verts, faces, blue)
    materials = [blue, silver, seam, pad, bore]
    for mat in materials[1:]:
        cannon.data.materials.append(mat)
    for face in cannon.data.polygons:
        face.material_index = materials.index(rings[face.index//n][2])
    cyl('Pressure chamber', (0,-.018,z), .063, .016, dark, .003, axis='Y', n=n)
    anchor('Grip', (0,.058,z))
    anchor('Muzzle', (0,-.132,z))
