"""Head-mounted twin rotor. The base of the suction pad is the origin."""
from kit import *


def _blade(name, sign, pivot, material):
    # Each cross-section gives span, half chord, half thickness and pitch.
    # The twist reverses at the opposite blade so both lift in the same direction.
    stations = [
        (.005, .0050, .0035, 25), (.014, .0060, .0033, 24),
        (.035, .0088, .0029, 20), (.062, .0118, .0026, 16),
        (.089, .0145, .0024, 12), (.108, .0158, .0023, 10),
        (.117, .0159, .0023, 9), (.122, .0153, .0023, 9),
        (.127, .0135, .0023, 9), (.131, .0106, .0022, 9),
        (.134, .0062, .0018, 9), (.135, .0030, .0013, 9),
        (.1353, .0012, .0007, 9),
    ]
    n = 16
    verts, faces = [], []
    for r, w, h, pitch in stations:
        a = radians(pitch)
        for k in range(n):
            t = 2*pi*k/n
            y, z = w*cos(t), h*sin(t)
            verts.append((sign*r, sign*(y*cos(a) - z*sin(a)), y*sin(a) + z*cos(a)))
    for j in range(len(stations)-1):
        for k in range(n):
            b, c = j*n+k, j*n+(k+1)%n
            faces.append((b, c, c+n, b+n))
    faces.extend([tuple(reversed(range(n))), tuple(range(len(verts)-n, len(verts)))])
    blade = mesh(name, verts, faces, material, parent=pivot)
    blade.location = pivot.location


def build():
    sunshine = paint('#FFCA28', rough=.29)
    gold = paint('#F8A916', rough=.32)
    amber = '#CE7113'
    cyl('Pad seal', (0, 0, .0015), .029, .003, amber, .0012)
    cyl('Rounded foot', (0, 0, .0048), .030, .0065, gold, .0026)
    dome = ball('Suction cap', (0, 0, .0067), (.0287, .0287, .0225), sunshine, n=36)
    # Flatten the unseen lower hemisphere into the foot.
    for v in dome.data.vertices:
        if v.co.z < 0:
            v.co.z *= .1
    cyl('Socket', (0, 0, .0285), .0081, .008, gold, .0021)
    cyl('Shaft', (0, 0, .074), .0046, .088, sunshine, .0012)
    cyl('Top bearing', (0, 0, .116), .008, .009, gold, .0018)
    cyl('Bearing seam', (0, 0, .121), .0065, .003, amber, .0005)
    rotor = anchor('Rotor', (0, 0, .128))
    _blade('Blade R', 1, rotor, sunshine)
    _blade('Blade L', -1, rotor, sunshine)
    cyl('Rotor hub', (0, 0, .128), .011, .012, gold, .0026, parent=rotor)
    ball('Rotor cap', (0, 0, .132), (.010, .010, .0065), sunshine, parent=rotor)
