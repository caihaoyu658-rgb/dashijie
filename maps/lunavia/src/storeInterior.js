import * as T from 'three'
import {seed} from './graphics.js'

// Small reusable indexed solids. part() batches them into the nearby-room
// mesh. No extra draw per flower, ribbon, brass fitting or book spine.
const bead=new T.SphereGeometry(.5,7,5)
const leaf=new T.SphereGeometry(.5,5,3)
const pot=new T.CylinderGeometry(.5,.345,1,12)
const disc=new T.CylinderGeometry(.5,.5,1,12)
const rod=new T.CylinderGeometry(.5,.5,1,6)
const cover=new T.PlaneGeometry(1,1)
const pageEdge=[cover.clone().rotateY(Math.PI*.5),cover.clone().rotateY(-Math.PI*.5)]
const carpet=new T.PlaneGeometry(1,1).rotateX(-Math.PI*.5)
const berry=new T.SphereGeometry(.5,6,4)
const knob=new T.OctahedronGeometry(.5,0)
// The manager expects indexed geometry; the octahedron starts unindexed.
knob.setIndex(Array.from({length:knob.getAttribute('position').count},(_,i)=>i))

const walnut=0x593422,oiled=0x834425,oak=0x9b592e,brass=0xd29a4a
const cream=0xffebcc,bronze=0x86582c,ink=0x191e29,paper=0xefd79f
const ruby=0xb22430, teal=0x1e605e
const TAU=2*Math.PI
const {sin,cos}=Math

// One shallow cupped corolla with radial petals, formed as two tapered
// faces per petal. Slightly curled tips catch the light from the pendants.
function makeFlower(n,phase){
  const positions=[],indices=[]
  for(let i=0;i<n;i++){
    const a=phase+TAU*i/n,b=2*Math.PI/n
    const start=positions.length/3
    function add(theta,r,h){positions.push(r*cos(theta),h,r*sin(theta))}
    add(a,.023,-.117)
    add(a-.46*b,.289,.015)
    add(a-.21*b,.463,.179)
    add(a+.21*b,.471,.199)
    add(a+.46*b,.286,.015)
    add(a,.267,.098)
    for(let j=0;j<5;j++){
      const a0=start+j,a1=start+(j+1)%5,mid=start+5
      indices.push(mid,a1,a0,mid,a0,a1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const normals=positions.map((v,i)=>i%3===1?.75:v*1.14)
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setIndex(indices)
  return g
}
const flowers=[makeFlower(5,.3),makeFlower(7,.11)]
// Stems diverge only above the vase mouth, so even the outermost flowers
// in each arrangement connect to the water rather than floating in space.
const stems=Array.from({length:13},(_,i)=>{
  const a=i*2.399,dr=.95*Math.sqrt(i/13)
  const stem=new T.CylinderGeometry(.014,.017,1,5)
  const p=stem.attributes.position
  for(let j=0;j<p.count;j++){
    const offset=p.getY(j)*dr*.78
    p.setXYZ(j,p.getX(j)+offset*cos(a),p.getY(j),p.getZ(j)+offset*sin(a))
  }
  return stem
})

// All three room programmes share the same protected footprints. The two
// retail rooms have a central case, side case, and shallow rear wall. The
// display windows themselves are fitted by houses.js.
export function fitShop({h,box,part,shade,side,x,W,D,ceiling}){
  const rng=seed(h.index*149+51+side)
  const book=h.style==='book',bread=h.style==='bakery'
  const accent=book?(side===1?0x194649:0x793d37):bread?0x9d5245:0x356255
  const porcelain=bread?0xfdd5a5:book?0xd49d60:0xe6cf99
  const center=1.675
  const cylinder=(X,Y,Z,w,t,r,c,m=3)=>part(disc,X,Y,Z,w,t,r,c,m)
  const small=(X,Y,Z,w,t,r,c,m=3)=>part(rod,X,Y,Z,w,t,r,c,m)
  const orb=(X,Y,Z,w,t,r,c,m=3,a=0)=>part(bead,X,Y,Z,w,t,r,c,m,a)
  const line=(x0,y0,x1,y1,z,d,c,t=3)=>{
    const angle=Math.atan2(y1-y0,x1-x0)
    box((x0+x1)*.5,(y0+y1)*.5,z,Math.hypot(x1-x0,y1-y0),d,d,c,t,angle)
  }

  function readingLamp(X,Y,Z){
    cylinder(X,Y+.025,Z,.196,.046,.196,bronze)
    cylinder(X,Y+.052,Z,.141,.023,.141,brass)
    small(X,Y+.245,Z,.022,.382,.022,brass)
    orb(X,Y+.304,Z,.094,.136,.094,accent)
    part(shade,X,Y+.422,Z,.323,.194,.323,book?0xffcf75:0xffdc92,6)
    cylinder(X,Y+.328,Z,.33,.013,.33,brass)
    cylinder(X,Y+.517,Z,.187,.013,.187,brass)
    orb(X,Y+.556,Z,.049,.058,.049,bronze)
  }
  function pendant(X,Z,base,finish){
    const end=ceiling-.15
    cylinder(X,end-.036,Z,.164,.057,.164,bronze)
    small(X,(base+end)*.5,Z,.014,end-base,.014,ink)
    cylinder(X,base+.021,Z,.073,.117,.073,brass)
    orb(X,base-.127,Z,.296,.257,.296,0xffe4a1,6)
    part(shade,X,base-.034,Z,.398,.132,.398,finish)
    cylinder(X,base-.103,Z,.406,.015,.406,brass)
  }
  // The patterned rug sits 12 mm above the floor. Woven borders and corner
  // motifs keep the open aisle distinct from the central display footprint.
  const rugWidth=book?2.73:2.29
  for(const [inset,y,c] of [[0,.035,walnut],[.063,.038,brass],[.101,.041,accent],
    [.21,.044,porcelain],[.25,.047,accent]]){
    part(carpet,x,y,center,rugWidth-inset,1,2.246-inset,c)
  }
  for(let i=-5;i<=5;i++)for(const s of [-1,1]){
    part(knob,x+i*(rugWidth-.55)/10,.052,center+s*.915,.092,.008,.087,porcelain)
  }
  // A visible walnut architrave returns around the partition. No freestanding
  // prop is added in the central corridor or the route to the stair.
  const inner=side*1.449
  const end=D-.19,strip=(end-2.24)*.5
  box(inner,ceiling-.305,end-strip,.08,.244,strip*2,walnut,2)
  box(inner+side*.035,ceiling-.423,end-strip,.078,.039,strip*2,brass)
  box(inner,.557,end-strip,.063,.794,strip*2,accent,2)
  box(inner+side*.014,.958,end-strip,.093,.058,strip*2,oak,2)
  for(let i=0;i<5;i++){
    const z=2.27+(D-2.45)*i/4
    box(inner+side*.048,.557,z,.043,.778,.039,brass)
  }
  for(const z of [2.66,4.345])pendant(x+.07*side,z,2.971,z<3?accent:walnut)

  // The street displays are seen from behind here. Add the inset panels,
  // brass trim and drawer pulls on their room-facing sides.
  const windowWidth=W-2.235
  const windowCenter=side*(1.479+windowWidth*.5)
  const windowZ=D-.954
  box(windowCenter,.12,windowZ,windowWidth,.139,.071,walnut,2)
  box(windowCenter,.59,windowZ,windowWidth,.024,.065,brass)
  for(let i=0;i<4;i++){
    const X=windowCenter+windowWidth*(i-1.5)/4
    const span=windowWidth*.25-.037
    box(X,.381,windowZ,span,.374,.051,accent,2)
    box(X,.377,windowZ-.027,span-.094,.302,.017,brass)
    box(X,.377,windowZ-.039,span-.111,.281,.013,accent)
    box(X,.448,windowZ-.069,.153,.027,.049,brass)
  }
  const curtainLine=D-.283
  box(windowCenter,3.269,curtainLine,windowWidth+.176,.332,.093,accent,2)
  box(windowCenter,3.086,curtainLine,windowWidth+.224,.049,.118,brass)
  box(windowCenter,3.455,curtainLine,windowWidth+.331,.092,.162,walnut,2)
  for(let j=0;j<=16;j++){
    const px=windowCenter+(j/16-.5)*windowWidth
    part(knob,px,3.265,curtainLine-.054,.113,.129,.035,brass)
  }

  // Gilded frame facing the central room. A gilt sun and narrow vertical
  // ribs echo the half-round transoms above the front window.
  function panel(col){
    const X=inner+side*.053,z=3.79
    box(X,2.073,z,.063,1.582,1.144,walnut,2)
    box(X+side*.034,2.073,z,.02,1.521,1.084,brass)
    box(X+side*.048,2.073,z,.021,1.467,1.038,porcelain)
    box(X+side*.062,2.073,z,.018,1.327,.92,col)
    orb(X+side*.081,2.361,z,.017,.396,.396,0xf8c785)
    for(let i=-8;i<=8;i++){
      const tall=.237+Math.abs(cos(i*.673))*.246+rng()*.1
      box(X+side*.085,1.446+tall/2,z+i*.05,.017,tall,.04,i%2?0x518383:0x356565)
    }
  }
  panel(bread?0x8e3f39:0x205055)

  // Build tall, trim-lined cases along either wall. Unscaled unit positions
  // for the side case are transformed to the inward-facing end of each room.
  function cabinet(along){
    const span=along?2.146:W-1.998
    const middle=along?2:side*(1.592+span*.5)
    const plane=along?W-.247:-.395
    const depth=along?.487:.372
    const X=(u,v)=>along?side*(plane-v):middle+u
    const Z=(u,v)=>along?middle+u:plane+v
    const plank=(u,y,v,a,b,d,t,m=2)=>{
      box(X(u,v),y,Z(u,v),along?d:a,b,along?a:d,t,m)
    }
    const edge=(u,y,v,a,b,t,m=3)=>{
      const geo=along?pageEdge[side===1?1:0]:cover
      part(geo,X(u,v),y,Z(u,v),along?1:a,b,along?a:1,t,m)
    }
    const top=book?3.31:bread?2.77:2.436
    const shelves=book?6:bread?4:3
    const bays=along?2:3
    const w=span/bays
    const base=.819
    plank(0,top*.5,.019,span,top,.04,walnut)
    plank(0,.422,(depth+.021)*.5,span,.758,depth-.04,accent)
    plank(0,.094,depth*.537,span+.082,.12,depth,walnut)
    plank(0,.791,depth*.553,span+.116,.092,depth+.094,oak)
    plank(0,.739,depth+.027,span+.069,.032,.043,brass,3)
    for(let j=0;j<=bays;j++){
      const u=-span*.5+j*w
      plank(u,top/2,depth*.5,.087,top,depth+.022,oak)
      plank(u,top/2,depth+.023,.055,top-.097,.03,porcelain,3)
      plank(u,top-.095,depth+.02,.13,.087,.09,brass,3)
      if(j===bays)continue
      const mid=u+w*.5
      for(let k of [-1,1]){
        const center=mid+k*w*.228
        plank(center,.446,depth+.003,w*.409,.501,.045,walnut)
        plank(center,.446,depth+.032,w*.372,.461,.027,accent)
        plank(center-k*.118,.491,depth+.067,.043,.043,.06,brass)
      }
    }
    plank(0,top+.021,depth*.514,span+.13,.15,depth+.102,oak)
    plank(0,top+.101,depth*.541,span+.196,.059,depth+.139,brass)
    plank(0,top+.16,depth*.51,span+.219,.076,depth+.162,walnut)
    for(let row=0;row<shelves;row++){
      const pitch=(top-base)/shelves
      const y=base+row*pitch
      plank(0,y,depth*.51,span,.035,depth,oak)
      plank(0,y-.027,depth-.039,span-.044,.009,.052,0xffc476,6)
      for(let j=0;j<bays;j++){
        const u=(j+.5)*w-span*.5
        if(book){
          // Hardbacks with individual bindings, spine bands, labels and
          // staggered thickness. No billboard or flat shelf texture.
          const hues=[0x631f1c,0x754028,0xb86536,0x974324,0x486469,0x426360,0x344853,0x90453b,0xac8050,0x859061]
          const count=Math.floor((w-.096)/.081),gap=(w-.118)/count
          for(let k=0;k<count;k++){
            const spine=u+gap*(k+.5-count/2)
            const H=.211+rng()*(pitch-.257)
            const width=gap-.005
            const face=depth-.037-.044*rng()
            const jacket=hues[Math.floor(rng()*hues.length)]
            plank(spine,y+.02+H*.5,face-.125,width,H,.247,jacket,3)
            edge(spine,y+H-.026,face+.001,width*.9,.008,porcelain)
            edge(spine,y+.06,face+.001,width*.913,.008,brass)
            if(k%4!==0)edge(spine,y+.019+.61*H,face+.002,width*.633,.049,k%3===0?ink:paper)
          }
        }else if(bread){
          const end=y+.022
          const count=3+Math.round(w*.42)
          for(let k=0;k<count;k++){
            const m=u+(k+.5-count*.5)*(w-.145)/count
            const px=X(m,depth*.506),pz=Z(m,depth*.506)
            if(row<2){
              // Individual bakery boxes tied with a satin cross-ribbon.
              const wrapper=(k+j+row)%2?0xe5aa79:0xdbab97
              const r=.184
              box(px,end+.082,pz,r,.166,r,wrapper)
              box(px,end+.16,pz,.201,.029,.201,cream)
              box(px,end+.091,pz,.028,.184,.205,accent)
              box(px,end+.093,pz,.206,.182,.031,accent)
            }else{
              const H=.207+.096*rng(),tone=(row+j)%2?0xc67933:0x8e4324
              small(px,end+.5*H,pz,.173,H,.173,tone)
              small(px,end+H,pz,.182,.038,.182,brass)
              small(px,end+.53*H,pz,.177,.079,.177,paper)
              small(px,end+H+.034,pz,.046,.046,.046,walnut)
            }
          }
        }else{
          const count=2
          for(let k=0;k<count;k++){
            const u1=u+(k===0?-.21:.21)*w
            const px=X(u1,depth*.5),pz=Z(u1,depth*.5)
            part(pot,px,y+.127,pz,.228,.219,.228,(k+row)%2?0xd77b4a:cream)
            cylinder(px,y+.238,pz,.238,.027,.238,0xa9653c)
            small(px,y+.248,pz,.215,.023,.215,walnut)
            for(let l=0;l<5;l++){
              const a=l*TAU/5,scale=.12+.082*rng()
              part(leaf,px+sin(a)*.072,y+.313,pz+cos(a)*.061,.087,scale,.087,l%2?0x3c7354:0x719443,3,-.77*sin(a))
            }
            part(flowers[k],px,y+.417,pz,.125,.101,.125,(row+k+j)%2?0xf77f65:0xffba63,3,.54)
          }
        }
      }
    }
    // Two little brass goosenecks above the case.
    for(const u of [-.296*span,.296*span]){
      const H=top+.259
      plank(u,H,depth*.611,.034,.028,depth+.087,brass,3)
      const px=X(u,depth+.097),pz=Z(u,depth+.097)
      small(px,H-.077,pz,.028,.156,.028,brass)
      part(shade,px,H-.183,pz,.208,.083,.208,bronze)
      cylinder(px,H-.23,pz,.152,.02,.152,0xffd88d,6)
    }
  }
  cabinet(false)
  cabinet(true)

  if(!book&&!bread) {
    // Trailing vines hang from the plant room ceiling above the clear aisle.
    const X=side*(W-1.37),Z=3.65
    for(const dir of [-1,1]){
      const delta=.119*dir
      line(X+delta,3.015,X+delta*.5,ceiling-.132,Z,.019,bronze)
    }
    part(pot,X,2.941,Z,.409,.271,.409,0xb26e45)
    cylinder(X,3.069,Z,.427,.053,.427,brass)
    for(let i=0;i<8;i++) {
      const angle=i*TAU/8,xx=X+.221*cos(angle),zz=Z+.221*sin(angle)
      const count=5+Math.floor(rng()*6)
      small(xx,3.137-count*.034,zz,.012,count*.069,.012,0x486638)
      for(let j=0;j<count;j++){
        const sign=j%2?1:-1
        part(leaf,xx+.031*sign,3.151-.067*j,zz,.086,.143,.059,
          j%3?0x55774b:0x61853d,3,sign*.623)
      }
    }
  }

  // Common display island, made to fit inside the table collision boundary.
  const surface=.878
  box(x,.141,center,1.206,.188,.907,walnut,2)
  box(x,.448,center,1.253,.582,.963,accent,2)
  for(const dir of [-1,1]){
    box(x,.451,center+.483*dir,1.137,.431,.033,bronze,2)
    box(x,.451,center+.502*dir,1.051,.372,.021,accent,2)
    box(x+.632*dir,.451,center,.039,.452,.814,brass)
    box(x+.653*dir,.451,center,.014,.395,.762,accent,2)
    for(const j of [-1,1])box(x+.626*dir,.476,center+j*.468,.062,.631,.059,oak,2)
  }
  box(x,.758,center,1.358,.089,1.064,brass)
  box(x,.831,center,1.411,.094,1.086,book?0xae7049:cream,book?2:3)
  if(book){
    const binding=[0x8b3442,teal,0x24485b,0x803a23,0x6a3328]
    const bookPile=(sx,sz,count)=>{
      for(let i=0;i<count;i++){
        const Y=surface+i*.055,X=x+sx+rng()*.027,Z=center+sz+rng()*.034
        box(X,Y+.028,Z,.312,.053,.235,binding[(i+count)%5])
        box(X,Y+.027,Z+.006,.305,.039,.237,paper)
        box(X,Y+.028,Z-.103,.315,.051,.029,binding[(i+count)%5])
        box(X-.012,Y+.055,Z,.176,.002,.131,brass)
        box(X-.012,Y+.057,Z,.166,.002,.123,binding[(i+count)%5])
      }
    }
    bookPile(.44*side,.329,6)
    bookPile(-.426*side,.329,3)
    bookPile(.433*side,-.012,2)
    readingLamp(x-.478*side,surface,center+.018)
    // Open volume: angled gilt-edged covers and two blocks of pages.
    for(const direction of [-1,1]){
      const px=x+direction*.127,pz=center-.226
      box(px,surface+.039,pz,.261,.022,.341,walnut,2,.142*direction)
      box(px,surface+.064,pz,.243,.035,.319,cream,3,.142*direction)
      for(let i=0;i<13;i++){
        const length=.124+.048*rng()
        box(px,surface+.083,pz-.122+i*.019,length,.0025,.004,0x815032,3,.142*direction)
      }
    }
    box(x+.009,surface+.084,center-.351,.011,.004,.219,ruby)
  }else if(bread){
    function gateau(X,Z,base,r,flavor){
      const icing=[0x56231a,0xffebcb,0xe9ac88][flavor]
      const filling=flavor===1?0xd6544a:0x733321
      const H=r*.461
      cylinder(X,base+.019,Z,r*1.25,.038,r*1.25,brass)
      cylinder(X,base+.045,Z,r*1.285,.019,r*1.285,cream)
      const y=base+.055
      for(let k=0;k<3;k++){
        cylinder(X,y+(k+.5)*H/3,Z,r,H/3,r,icing)
        cylinder(X,y+(k+.166)*H/3,Z,r+.002,.038*H,r+.002,filling)
      }
      for(let k=0;k<10;k++){
        const a=k*TAU/10,px=X+r*.386*cos(a),pz=Z+r*.386*sin(a)
        part(berry,px,y+H+.024,pz,.069,.067,.069,cream)
        if(k%2===0)part(berry,px,y+H+.067,pz,.055,.068,.055,flavor===0?0x67203e:0xd52435)
      }
      cylinder(X,y+H+.023,Z,r*.537,.046,r*.537,icing)
      box(X,y+H+.086,Z,r*.338,.097,.022,flavor===0?brass:walnut,3,.223)
    }
    gateau(x-.349*side,center-.251,surface,.362,1)
    gateau(x+.328*side,center-.262,surface,.335,0)
    cylinder(x,surface+.171,center+.21,.084,.342,.084,brass)
    cylinder(x,surface+.035,center+.21,.297,.069,.297,bronze)
    gateau(x,center+.21,surface+.336,.454,2)
    for(const s of [-1,1]){
      const px=x+s*.521,pz=center+.326
      part(pot,px,surface+.101,pz,.182,.198,.182,0xffd2b1)
      for(let i=0;i<5;i++){
        const dx=.037*(i-2)
        orb(px+dx,surface+.344+rng()*.045,pz+.025*sin(i),.062,.452,.087,0xe4a851,3,-dx*4)
      }
    }
  }else{
    function bouquet(X,Z,r,H,base,theme){
      part(pot,X,base+r*.488,Z,r,r*.976,r,theme===0?0x3c6060:0xe3ba77)
      cylinder(X,base+r*.963,Z,r*1.034,.029,r*1.034,brass)
      const petal=[0xffac8d,0xec5574,0xf4b937,0xa27dc7,0xffedf2]
      for(let j=0;j<13;j++){
        const a=j*2.399,dr=r*.95*Math.sqrt(j/13)
        const px=X+cos(a)*dr,pz=Z+sin(a)*dr
        const h=H-r*.52*j/13+r*rng()*.135
        const mid=base+(h+r*.786)*.5
        const len=h-r*.786
        part(stems[j],X+(px-X)*.61,mid,Z+(pz-Z)*.61,r,len,r,0x497139)
        const tilt=.753*cos(a)
        part(leaf,X+(px-X)*.809,base+h*.761,Z+(pz-Z)*.809,
          r*.289,r*.971,r*.212,j%2?0x627b3b:0x347042,3,tilt)
        const w=.504*r
        part(flowers[j%2],px,base+h,pz,w,w,w,petal[(theme+j%2)%5],3,tilt)
        part(flowers[1-j%2],px,base+h+.018,pz,w*.69,w,w*.69,petal[(theme+j%2)%5],3,tilt)
        part(berry,px,base+h+.033,pz,.034,.027,.034,0xffbe39)
      }
    }
    bouquet(x-.364,center-.249,.244,.652,surface,1)
    bouquet(x+.374,center-.235,.224,.61,surface,3)
    bouquet(x+.029,center+.164,.357,.916,surface,0)
    // Folded wrapping paper bound with a single brass-coloured ribbon.
    for(let i=0;i<3;i++){
      const px=x+.49,py=surface+.039+.072*i
      box(px,py,center+.315,.242,.065,.334,i===1?accent:0xe3b470)
      box(px,py+.003,center+.315,.047,.069,.337,brass)
    }
  }
}
