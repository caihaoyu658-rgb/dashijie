"""Time machine. Its passenger looks along -Y from the round stool."""
from kit import *


def build():
    deck = '#68D3E8'
    blue = '#449EC9'
    blue_shadow = '#326A96'
    cyan = '#83E8F4'
    yellow = '#FFBB14'
    amber = '#E98616'
    red = '#EF4041'
    ivory = '#FFF2D1'
    sand = '#EDBF8B'
    ink = '#34456A'
    bronze = '#BC652D'
    chrome = paint('#D7E6EC', metal=.33)
    gold = paint('#FFB827', metal=.11)
    enamel = paint('#FDB528', rough=.26)
    light = paint('#FBFEFF', glow=.33)
    mint = paint('#7BFFF3', glow=.2)

    # Three concentric layers, with a delicate line at the underside.
    box('Hull', (0, 0, .064), (1.43, 2.17, .128), blue, .052, seg=5)
    box('Hull stripe', (0, 0, .056), (1.437, 2.177, .022), blue_shadow, .010)
    box('Deck', (0, 0, .115), (1.47, 2.21, .112), deck, .046, seg=5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx*.682, sy*1.052
            cyl('Bumper washer', (x, y, .161), .083, .034, blue, .010, n=20)
            ball('Bumper', (x, y, .173), .077, enamel, n=20)

    # Cream curved shell with an angled instrument panel. Extrude the YZ profile
    # along X so that the large rolled edge keeps a constant radius all the way.
    profile = [(-.950, .19), (-.557, .19), (-.557, .707)]
    for i in range(13):
        a = i*pi/24
        profile.append((-.839 - .111*sin(a), .745 + .111*cos(a)))
    count = len(profile)
    verts = [(x, y, z) for x in (-.305, .305) for y, z in profile]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2*count))]
    for i in range(count):
        j = (i + 1) % count
        faces.append((i, j, j + count, i + count))
    mesh('Console', verts, faces, ivory, bevel=.024, seg=4)
    box('Plinth rim', (0, -.755, .209), (.645, .439, .071), sand, .019)
    box('Plinth', (0, -.755, .189), (.667, .459, .048), ivory, .015)
    for sx in (-1, 1):
        x = sx*.306
        for k in range(3):
            box('Air slot', (x, -.765, .325+.035*k), (.006, .21, .013), sand, .003)
        for y in (-.862, -.643):
            cyl('Shell screw', (x, y, .602), .016, .006, sand, .002, 'X', n=12)
            box('Screw slot', (x + sx*.003, y, .602), (.002, .018, .003), bronze)
    # The dashboard and its readout are parallel to the slope of the shell.
    angle = -.4861
    def panel(x, y, z):
        return (x, -.698 + y*cos(angle) - z*sin(angle), .7815 + y*sin(angle) + z*cos(angle))

    def key(name, x, y, z, w, d, h, mat, bevel=.003):
        box(name, panel(x,y,z), (w, d, h), mat, bevel, (angle, 0, 0), seg=2)

    key('Bezel', 0, 0, .006, .523, .242, .022, sand, .010)
    key('Dashboard', 0, 0, .017, .507, .224, .015, ink, .007)
    for x in (-.194, .194):
        for i, color in enumerate((red, yellow, mint)):
            key('Key', x, -.065+.065*i, .03, .065, .042, .019, color, .007)
    key('Screen', 0, -.006, .026, .271, .146, .008, '#16486D')
    # Seven-segment time display spelling 2112.
    for i, number in enumerate((2,1,1,2)):
        x = (i - 1.5)*.061
        if number == 2:
            for y in (-.053, -.006, .041):
                key('Segment', x, y, .031, .035, .007, .002, mint, 0)
        for y in (-.029, .017):
            dx = .019 if number == 2 and y > 0 else -.019
            key('Segment', x+dx, y, .031, .007, .040, .002, mint, 0)

    # Small six-spoked brass helm. Axis inclined towards the seat.
    centre = Vector((0, -.417, .677))
    normal = Vector((0, .866, .5)).normalized()
    rod('Wheel column', centre-normal*.229, centre, .038, chrome, .005)
    wheel = torus('Wheel', centre, .123, .015, gold, n=36)
    wheel.rotation_euler = (-pi/3, 0, 0)
    for k in range(6):
        theta = k*pi/3
        radial = Vector((cos(theta), -.5*sin(theta), .866*sin(theta)))
        rod('Spoke', centre, centre+radial*.158, .011, yellow, .003, n=12)
        ball('Handle', centre+radial*.161, .016, enamel, n=12)
    rod('Boss', centre-normal*.023, centre+normal*.018, .044, gold, .005)
    rod('Hub', centre+normal*.017, centre+normal*.027, .027, red, .004)

    # The two tall levers on the right of the pilot; a plunger on the left.
    for x, y, h, color in [(-.45, -.704, .89, red), (-.565, -.56, .752, yellow)]:
        cyl('Lever foot', (x,y,.19), .081, .049, blue, .012, n=22)
        cyl('Gaiter', (x,y,.235), .065, .080, cyan, .018, n=20)
        rod('Lever', (x,y,.252), (x,y+.082,h), .021, chrome, n=18)
        ball('Lever knob', (x,y+.082,h), .063, color, n=20)
    x, y = .464, -.505
    cyl('Base', (x,y,.195), .113, .058, amber, .013, n=28)
    cyl('Column', (x,y,.434), .088, .47, yellow, .015, n=28)
    cyl('Ring', (x,y,.647), .101, .072, gold, .015, n=28)
    cyl('Switch stem', (x,y,.697), .039, .10, chrome, .005, n=18)
    ball('Plunger', (x,y,.779), (.108,.108,.092), red, n=24)

    # Seat point is at the visual top of the cushion.
    seat_y = .068
    for name, z, r, d, mat, b in [
        ('Base ring', .191, .177, .058, amber, .019),
        ('Foot', .226, .148, .049, yellow, .018),
        ('Stool', .337, .094, .203, gold, .016),
        ('Underseat', .442, .158, .049, amber, .018),
        ('Binding', .480, .231, .086, bronze, .032),
        ('Cushion', .520, .234, .119, '#F39A58', .052),
    ]:
        cyl(name, (0,seat_y,z), r, d, mat, b, n=36)
    torus('Seat piping', (0,seat_y,.497), .231, .006, '#FFBC77', n=36)
    anchor('Seat', (0,seat_y,.580))

    # Gooseneck headlamp. Its forward end has five recessed louvers.
    x, y = -.566, -.059
    cyl('Lamp mount', (x,y,.20), .106, .073, amber, .012, n=28)
    cyl('Lamp socket', (x,y,.248), .081, .066, yellow, .012, n=28)
    path = [(x,y,.261)]
    for i in range(14):
        a = i*pi/26
        path.append((x, y-.210*(1-cos(a)), 1.172+.210*sin(a)))
    path.append((x,-.436,1.382))
    tube('Lamp arm', path, .046, gold, res=4)
    cyl('Socket rim', (x,-.422,1.382), .073, .076, amber, .012, 'Y', n=24)
    box('Lamp housing', (x,-.565,1.382), (.378,.267,.252), yellow, .049, seg=5)
    box('Lamp bezel', (x,-.688,1.382), (.361,.062,.233), ivory, .026, seg=4)
    box('Reflector', (x,-.720,1.382), (.310,.019,.187), '#97C2D4', .009)
    for k in range(5):
        box('Louver', (x,-.732,1.382+(k-2)*.035), (.299,.022,.025), light, .009)
    anchor('Lamp', (x,-.744,1.382))
