"""What-if telephone booth. Coordinates in metres, door facing -Y."""

from kit import *


def _window(name, points, material, parent=None):
    # One sheet per pane keeps layers of alpha to a minimum as the door swings.
    return mesh(name, points, [(0, 1, 2, 3)], material, parent, smooth=False)


def _payphone(ink, silver, white, red):
    lime = paint('#A9DF54', rough=.29)
    teal = paint('#008B69', rough=.25)
    green = paint('#2FCA85', rough=.23)
    cream = paint('#FFF2CA')
    chrome = paint('#ECF8FC', rough=.21, metal=.29)
    # Warm writing shelf and overhead indicator on the back wall.
    box('Shelf', (0, .276, .951), (.932, .394, .053), white, .014)
    box('ShelfRim', (0, .083, .946), (.924, .018, .029), silver, .008)
    box('LightFoot', (0, .443, 1.72), (.257, .076, .167), white, .03)
    cyl('LightRim', (0, .394, 1.72), .081, .037, ink, .009, axis='Y')
    ball('Signal', (0, .374, 1.72), (.070, .058, .070), paint('#FF3136', glow=.38))
    box('CaseBack', (.036, .405, 1.287), (.476, .124, .553), teal, .037)
    box('Case', (.036, .325, 1.287), (.494, .210, .569), lime, .043, seg=5)

    # Three small status lights, coin slot, and the T.P. abbreviation.
    box('Panel', (.039, .220, 1.498), (.389, .020, .082), teal, .009)
    for x, color in zip((.031, .090, .149), ('#FF404D', '#FFC332', '#6AFACA')):
        cyl('LensRim', (x, .206, 1.498), .024, .015, ink, .003, axis='Y', n=20)
        ball('Lens', (x, .194, 1.498), (.017, .010, .017), color, n=14)
    for x, z, w, h in ((-.117, .518, .041, .009), (-.117, .498, .009, .048),
                       (-.089, .480, .009, .009), (-.069, .498, .009, .048),
                       (-.055, .518, .029, .009), (-.041, .506, .009, .023),
                       (-.055, .497, .029, .009), (-.032, .480, .009, .009)):
        box('TP', (x, .207, 1+z), (w, .008, h), white, .001, seg=1)
    box('SlotTrim', (.168, .218, 1.059), (.086, .023, .048), silver, .009)
    box('Slot', (.168, .205, 1.059), (.063, .006, .014), ink, .002)

    x, z = .020, 1.265
    cyl('DialSeat', (x, .218, z), .167, .036, teal, .011, axis='Y', n=48)
    cyl('SpinPlate', (x, .191, z), .148, .034, cream, .009, axis='Y', n=48)
    torus('DialRim', (x, .178, z), .146, .008, chrome, axis='Y')
    for i in range(10):
        a = radians(-18 + i*31)
        p, q = x + cos(a)*.111, z + sin(a)*.111
        cyl('FingerHole', (p, .173, q), .023, .004, ink, .001, axis='Y', n=20)
    cyl('DialCenter', (x, .173, z), .068, .021, silver, .007, axis='Y', n=36)
    cyl('DialLabel', (x, .160, z), .055, .008, cream, .003, axis='Y', n=36)
    cyl('DialButton', (x, .154, z), .025, .010, red, .003, axis='Y', n=24)
    box('FingerStop', (x+.092, .158, z-.101), (.025, .040, .078),
        silver, .008, rot=(0, radians(-44), 0))

    # Handset rests on the side cradle. The loose cord stays with the cabinet.
    box('Cradle', (-.226, .309, 1.393), (.137, .147, .049), teal, .016)
    receiver = anchor('Receiver', (-.337, .297, 1.272))
    tube('Grip', [(-.276, .297, 1.092), (-.333, .297, 1.158),
                  (-.339, .297, 1.272), (-.333, .297, 1.386),
                  (-.276, .297, 1.452)], .040, green, parent=receiver, smooth=True)
    for zz in (1.092, 1.452):
        ball('Earpiece', (-.293, .297, zz), (.075, .067, .065), green, parent=receiver)
        cyl('ReceiverRim', (-.241, .297, zz), .072, .044, teal, .011, axis='X',
            parent=receiver, n=28)
    # Follow the front of the shelf, leaving room for the rotary dial.
    tube('TopLead', [(-.314, .286, 1.055), (-.336, .164, 1.021),
                     (-.313, .058, .971), (-.275, .045, .902)],
         .009, ink, smooth=True)
    turns = 13
    coil = [(-.294+.019*cos(a), .045+.019*sin(a), .902-.260*i/(turns*10))
            for i in range(turns*10+1) for a in [2*pi*i/10]]
    tube('Coil', coil, .007, ink, res=1)
    tube('BottomLead', [coil[-1], (-.253, .048, .596), (-.183, .061, .599),
                        (-.144, .066, .728), (-.120, .050, .942),
                        (-.118, .099, .998), (-.103, .202, 1.042),
                        (-.092, .234, 1.053)], .009, ink, smooth=True)


def build():
    red = paint('#F3273E', rough=.28)
    cherry = paint('#B80F31')
    white = paint('#FFF6DB')
    silver = paint('#B4C8D9', rough=.25, metal=.35)
    ink = paint('#213347')
    glass = paint('#63D6FB', rough=.18, alpha=.16)
    gleam = paint('#F0FDFF', alpha=.53, glow=.19)

    glass.use_backface_culling = gleam.use_backface_culling = False

    # Ivory plinth with a recessed non-slip mat, red shell and pale lining.
    box('Foot', (0, 0, .023), (1.151, 1.067, .046), ink, .018)
    box('Plinth', (0, 0, .076), (1.210, 1.134, .091), white, .024)
    box('Floor', (0, 0, .133), (1.166, 1.092, .040), silver, .010)
    box('Mat', (0, -.003, .157), (.895, .855, .015), ink, .007)
    box('Back', (0, .509, 1.052), (1.16, .086, 1.840), red, .018)
    box('Lining', (0, .462, 1.052), (1.047, .022, 1.827), white, .008)
    for side in (-1, 1):
        x = side*.534
        box('Stile', (x, -.491, 1.052), (.101, .121, 1.840), red, .014)
        box('SidePost', (x, .423, 1.052), (.101, .122, 1.840), red, .014)
        box('Skirt', (x, -.033, .240), (.099, .817, .205), red, .013)
        box('SideRail', (x, -.033, 1.894), (.099, .817, .144), red, .013)
        for y in (-.428, .358):
            box('SideSeal', (x, y, 1.082), (.035, .024, 1.501), cherry, .007)
        for z in (.342, 1.822):
            box('SideSeal', (x, -.033, z), (.035, .787, .021), cherry, .006)
        yz = [(-.425,.34), (.36,.34), (.36,1.83), (-.425,1.83)]
        _window('SideGlass', [(x, y, z) for y, z in yz[::side]], glass)
        for a, b in ((.00,.088), (.124,.150)):
            _window('Sky', [(x+side*.002, y, z) for y,z in
                           [(-.414, 1.18-a), (.156+a, 1.813),
                            (.156+b, 1.813), (-.414, 1.18-b)]], gleam)

    # Raised cap, wraparound lightbox and the telephone pictogram.
    box('Lintel', (0, 0, 1.917), (1.170, 1.101, .113), red, .012)
    box('UnderSign', (0, 0, 1.973), (1.191, 1.114, .047), cherry, .011)
    box('Lightbox', (0, 0, 2.077), (1.186, 1.111, .182), paint('#FFFBEF', glow=.12), .022)
    box('Roof', (0, 0, 2.198), (1.217, 1.146, .091), red, .032, seg=5)
    tube('Pictogram', [(-.120,-.556,2.066), (-.099,-.556,2.100),
                       (0,-.556,2.119), (.099,-.556,2.100),
                       (.120,-.556,2.066)], .019, ink, smooth=True)
    for s in (-1,1):
        box('Phone', (s*.110,-.558,2.052), (.081,.034,.048), ink, .015,
            rot=(0,s*.18,0))
    _payphone(ink, silver, white, red)

    # Door swings out towards -Y. Knobs, seals and reflections share the pivot.
    hinge = anchor('DoorHinge', (-.488, -.568, .16))
    for z in (.406, 1.610):
        cyl('Barrel', (-.488, -.566, z), .021, .166, silver, .005, n=20)
        cyl('Band', (-.488, -.566, z), .023, .055, cherry, .003, parent=hinge, n=20)
    for x in (-.432, .432):
        box('DoorUpright', (x, -.522, 1.006), (.089, .073, 1.684), red, .011, parent=hinge)
        box('Gasket', (x*.892, -.528, 1.092), (.024, .030, 1.346), cherry, .006, parent=hinge)
    box('Kickplate', (0,-.522,.299), (.803,.072,.267), red, .010, parent=hinge)
    box('DoorCrown', (0,-.522,1.796), (.803,.072,.103), red, .009, parent=hinge)
    for z in (.435,1.744):
        box('Gasket', (0,-.528,z), (.771,.030,.024), cherry, .006, parent=hinge)
    _window('DoorGlass', [(x,-.526,z) for x,z in
                           [(-.385,.433),(.385,.433),(.385,1.744),(-.385,1.744)]],
            glass, hinge)
    for d, w in ((0,.075),(.110,.022)):
        _window('Sky', [(x,-.528,z) for x,z in
                        [(-.376,1.422-d),(-.076+d,1.737),(-.076+d+w,1.737),
                         (-.376,1.422-d-w)]], gleam, hinge)
    for direction in (-1, 1):
        y = -.522+direction*.109
        for z in (.904,1.182):
            cyl('HandleSeat', (.434,-.522+direction*.039,z), .037,.019, cherry,.005,
                axis='Y',parent=hinge,n=20)
            cyl('Stem', (.434, -.522+direction*.076,z), .018,.076,silver,.004,
                axis='Y',parent=hinge,n=20)
        cyl('Pull', (.434,y,1.043), .024,.330, silver,.010,parent=hinge,n=24)
