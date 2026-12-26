// Negative-X room of a full residential floor. The entry opens beside
// the foot of the bed. Keep the return hall on the other side of z = -0.51.
export function bedroomAt(h,f){
  return f<h.floors-1&&(f>0||h.style==='home')
}

export function bedroomSolid(h,x,z){
  const dx=Math.abs(x+h.w*.28)
  return (dx<1.10&&z<2.11)||(dx<1.76&&z<.47)||
    (x< -h.w/2+1.07&&z>.38&&z<3.29)
}

export function bedroom({h,f,x,W,box,pad,mould,ball,round,part,shade,tint}){
  const walnut=0x603826,brass=0xb88643,cream=0xffdeb5
  const linen=[0xd1b299,0x91acb1,0xb99f9b,0xe1caae][(h.index+f)%4]
  // A sprung mattress with a piped top, folded coverlet and feather pillows.
  mould(x,.25,.854,1.81,.364,2.16,walnut,2)
  pad(x,.523,.857,1.789,.282,2.128,cream,7)
  mould(x,.72,-.265,2.03,1.36,.166,walnut,2)
  for(let i=-3;i<=3;i++)pad(x+.269*i,.971,-.162,.27,.665,.135,tint,7)
  for(const s of [-1,1]){
    pad(x+s*.434,.753,.19,.754,.176,.459,cream,7)
    pad(x+s*.377,.861,.029,.57,.226,.31,linen,7)
  }
  pad(x,.685,1.168,1.812,.186,1.53,linen,7)
  pad(x,.783,.559,1.826,.105,.26,cream,7)
  pad(x,.778,1.605,1.859,.092,.517,tint,7)
  for(const z of [1.422,1.465,1.727,1.77])box(x,.824,z,1.703,.004,.012,cream)
  for(const s of [-1,1]){
    const X=x+s*1.268
    mould(X,.305,-.087,.511,.529,.495,walnut,2)
    mould(X,.603,-.087,.546,.073,.526,cream)
    for(const y of [.206,.428]){
      box(X,y,.151,.451,.2,.051,0x865137,2)
      ball(X,y,.197,.048,.048,.051,brass)
    }
    round(X,.66,-.092,.207,.036,.207,brass)
    round(X,.804,-.092,.021,.303,.021,brass)
    part(shade,X,1.013,-.092,.336,.257,.336,0xffcc79,5)
    round(X,.884,-.092,.342,.013,.342,brass)
  }
  box(x,2.096,-.384,1.67,1.201,.079,brass)
  box(x,2.096,-.341,1.59,1.12,.023,cream)
  box(x,2.096,-.32,1.465,1.016,.018,0x395767,9)
  box(x,.038,1.65,2.87,.027,2.19,tint)
  box(x,.059,1.65,2.73,.023,2.08,cream)
  box(x,.075,1.65,2.685,.015,2.032,tint,8)
  // Low window seat with two open shelves and a pile of bedside books.
  const end=-W+.57
  box(end,.068,1.95,.619,.105,2.36,walnut,2)
  box(end,.559,1.95,.619,.105,2.36,walnut,2)
  for(const dz of [-1.14,0,1.14])box(end,.318,1.95+dz,.618,.414,.068,walnut,2)
  for(const dz of [-.56,.56])pad(end,.681,1.95+dz,.6,.149,1.086,tint,7)
  for(let i=0;i<6;i++)box(end+.072,.155+i*.058,1.38,.33,.055,.49,i%2?linen:brass,2)
}
