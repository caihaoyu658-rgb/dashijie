// The clouds are painted in layers so they also appear in exported photos.
const bank=new Path2D('M-28 170Q12 162 23 140Q35 111 72 120Q81 76 120 85Q134 40 177 46Q209 -15 277 18Q303 27 310 62Q342 47 370 77Q390 93 389 113Q422 95 445 128Q482 123 490 148Q527 144 536 158Q595 157 633 167Q507 171 480 174Q422 177 393 174Q352 176 333 183L53 183Z')
const shade=new Path2D('M-20 163Q6 145 52 146Q85 105 132 121Q179 77 232 120Q247 119 262 124Q280 96 320 103Q336 104 348 118Q376 113 387 138Q411 129 423 146Q456 141 469 158L547 170L4 191Z')
function gradient(ctx,y1,y2,stops) {
  const g=ctx.createLinearGradient(0,y1,0,y2)
  for(const [s,c] of stops)g.addColorStop(s,c)
  return g
}
export function paintSky(canvas,width,height,night=false,pixelRatio=1){
  canvas.width=width*pixelRatio
  canvas.height=height*pixelRatio
  const ctx=canvas.getContext('2d')
  ctx.scale(pixelRatio,pixelRatio)
  ctx.fillStyle=gradient(ctx,0,height,night?[[0,'#132347'],[.56,'#435692'],[1,'#a6abe0']]:
    [[0,'#8fcffb'],[.51,'#bce5ff'],[1,'#e7f7ff']])
  ctx.fillRect(0,0,width,height)
  const scale=Math.max(550,Math.min(width,height*1.93))/1440
  let seed=41
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  if (night) {
    for(let i=0;i<220;i++){
      ctx.fillStyle='rgba(255,255,255,'+rand()+')'
      ctx.beginPath()
      ctx.arc(rand()*width,rand()*height,rand()*1.34,0,2*Math.PI)
      ctx.fill()
    }
  }
  function cloud(x,y,k,h,alpha) {
    ctx.save()
    ctx.translate(x*width,y*height)
    ctx.scale(k*scale,h*scale)
    ctx.globalAlpha=night?alpha*.24:alpha
    ctx.fillStyle=gradient(ctx,0,187,[[0,'#fff'],[.43,'#ffffffee'],[.84,'#ffffffb0'],[1,'#ffffff22']])
    ctx.fill(bank)
    ctx.clip(bank)
    ctx.fillStyle=gradient(ctx,90,182,[[0,night?'#3d508d75':'#aedbfb4f'],[1,'#a8d7fa00']])
    ctx.fill(shade)
    ctx.restore()
  }
  cloud(.09,.11,.74,.46,.8)
  cloud(1.123,.156,-.96,.72,.94)
  cloud(.56,.032,.29,.131,.78)
  cloud(.11,.5,.49,.26,.72)
  cloud(.9,.45,.48,.27,.78)
  cloud(-.06,.65,1.19,.87,.91)
  cloud(1.075,.66,-1.16,.95,.94)
  cloud(.85,.88,.69,.47,.95)
  if(night)return
  // Three distant swifts.
  const swift=new Path2D('M-13 -3Q-5 -4 0 0Q4 -6 11 -6Q3 -3 0 3Q-5 -2 -13 -3')
  ctx.fillStyle='rgba(65,121,162,.64)'
  for(const [x,y,s,r] of [[.792,.156,.92,.06],[.83,.135,.63,.21],[.85,.174,.52,.18]]){
    ctx.save()
    ctx.translate(width*x,height*y)
    ctx.scale(scale*s,scale*s)
    ctx.rotate(r)
    ctx.fill(swift)
    ctx.restore()
  }
}
