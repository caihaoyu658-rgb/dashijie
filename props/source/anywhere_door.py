"""Freestanding pink door. The knob and latch swing with the leaf."""
from kit import *


def build():
    rose = '#F16690'
    shell = '#FF89AE'
    light = '#FFA0BE'
    seam = '#BF3E6B'
    apricot = paint('#FFB22D',metal=.20,rough=.26)
    brass = paint('#FFD351',metal=.26,rough=.24)
    dark = paint('#B65724',metal=.14)
    hinge = anchor('DoorHinge',(.470,-.061,0))
    anchor('Portal',(0,0,1.016))
    # The frame has a wide flush face, deeper inner reveal and a stop on its back.
    for side in (-1,1):
        box('Jamb',(.517*side,0,1.002),(.122,.164,2.004),rose,.010)
        box('Stop',(.46*side,.047,1.025),(.049,.037,1.902),seam,.004)
        for s in (-1,1):
            box('Casing',(.514*side,.078*s,1.009),(.123,.032,2.011),shell,.007)
            box('Inner bead',(.463*side,.09*s,1.014),(.023,.018,1.963),light,.006)
    box('Header',(0,0,2.029),(1.183,.197,.123),shell,.014,seg=4)
    box('Under header',(0,0,1.967),(.927,.177,.026),rose,.006)
    box('Sill',(0,0,.037),(1.137,.171,.074),rose,.012)
    box('Sill lip',(0,0,.068),(.936,.159,.022),shell,.005)
    box('Leaf',(0,-.01,1.017),(.901,.074,1.863),shell,.011,parent=hinge)
    for k in (.327,1.710):
        cyl('Hinge',(.470,-.061,k),.021,.172,rose,.0055,n=20)
        cyl('Knuckle',(.470,-.061,k),.022,.080,light,.003,parent=hinge,n=20)
        box('Tab',(.442,-.047,k),(.061,.012,.073),rose,.004,parent=hinge)
    x,z=-.313,.996
    # Decorative backplate and matching round handles on both sides.
    for side in (-1,1):
        def pos(d):
            return (x,-.01+side*d,z)
        for name, d, r, h, mat in [('Shadow',.040,.080,.012,'#DD5977'),
                                   ('Rosette',.050,.074,.019,apricot),
                                   ('Face',.060,.064,.008,brass),
                                   ('Neck',.093,.035,.074,apricot)]:
            cyl(name,pos(d),r,h,mat,.0035,axis='Y',parent=hinge)
        torus('Trim',pos(.063),.049,.004,apricot,axis='Y',parent=hinge)
        ball('Knob',pos(.170),(.078,.074,.078),brass,parent=hinge,n=36)
    box('Lock',(-.451,-.010,z),(.004,.049,.141),apricot,.0018,parent=hinge)
    box('Latch',(-.454,-.010,z),(.009,.028,.044),brass,.004,parent=hinge)
    for dz in (-.050,.050):
        cyl('Bolt',(-.454,-.01,z+dz),.005,.003,dark,.001,axis='X',parent=hinge,n=12)
    anchor('KnobGrip',(x,-.180,z),parent=hinge)
