import type {ArtLayer} from '../core/types'

type Ctx=CanvasRenderingContext2D
const TAU=Math.PI*2
function oval(ctx:Ctx,x:number,y:number,w:number,h=w,a=0){
 ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,TAU);ctx.fill()
}
function sprig(ctx:Ctx,ink:string){
 ctx.fillStyle=ink
 ctx.fill(new Path2D('M-23 450 Q-18 150 -123 -34 Q-50 -53 4 152 Q30 -110 169 -308 Q45 -35 24 450 Z'))
 ctx.fill(new Path2D('M-24 203 Q-400 190 -431 -200 Q-38 -173 -24 203M33 47 Q37 -346 437 -360 Q423 -5 33 47'))
}
function citrus(ctx:Ctx,l:ArtLayer){
 const {color,ink,accent}=l
 ctx.fillStyle=color
 ctx.fill(new Path2D('M-94 -258 C110 -270 246 -131 226 77 C214 269 41 366 -159 354 C-384 341 -495 179 -452 -25 C-417 -191 -269 -260 -94 -258Z'))
 // Deterministic flecks remain in the same place at every output resolution.
 let seed=82
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<1530;i++){
  const t=rnd()*TAU,r=Math.sqrt(rnd())
  ctx.fillStyle=rnd()>.57?'#fff2ae71':'#95221331'
  oval(ctx,-115+Math.cos(t)*r*318,48+Math.sin(t)*r*288,1+rnd()*2,1+rnd()*3)
 }
 ctx.fillStyle=ink
 ctx.fill(new Path2D('M-78 -234 Q-134 -290 -144 -340 L-113 -352 Q-94 -292 -58 -259Z'))
 ctx.fill(new Path2D('M-100 -268 Q-37 -517 349 -412 C232 -211 61 -205 -100 -268Z'))
 ctx.fill(new Path2D('M-117 -259 Q-340 -173 -457 -350 Q-271 -459 -117 -259Z'))
 ctx.lineWidth=5;ctx.strokeStyle='#ffefa3b5';ctx.lineCap='round'
 ctx.stroke(new Path2D('M-82 -269 Q68 -347 255 -386 M-121 -259 Q-235 -322 -356 -333'))
 ctx.save()
 ctx.translate(189,176);ctx.rotate(-.37)
 ctx.fillStyle=accent;oval(ctx,0,0,263,255)
 ctx.fillStyle='#fff4d7';oval(ctx,0,0,236,228)
 for(let i=0;i<10;i++){
  ctx.rotate(TAU/10)
  ctx.fillStyle=i%3===0?color:accent
  ctx.fill(new Path2D('M25 -2 Q34 -11 173 -60 Q203 -65 210 -39 Q222 0 208 43 Q200 64 178 55 L36 10 Q26 6 25 -2'))
  ctx.fillStyle='#fff7cc'
  for(let j=0;j<5;j++)oval(ctx,83+Math.sin(j*3)*19+j*21,Math.cos(j*5+i)*21,5,2,.17)
 }
 ctx.restore()
 ctx.save()
 ctx.translate(300,-147);ctx.rotate(.15)
 for(let i=0;i<5;i++){ctx.rotate(TAU/5);ctx.fillStyle=ink;oval(ctx,0,54,27,50)}
 ctx.fillStyle=accent;oval(ctx,0,0,25);ctx.restore()
 ctx.fillStyle=ink;ctx.fill(new Path2D('M-290 360 Q-398 422 -497 298 Q-351 278 -290 360 M-283 364 Q-236 456 -85 431 Q-145 337 -283 364'))
 ctx.fillStyle=accent
 for(const [x,y] of [[418,-31],[-455,217],[-239,-434],[39,422],[179,-185]]){
  ctx.save();ctx.translate(x,y);ctx.fill(new Path2D('M0 -29 Q3 -2 24 0Q3 3 0 27Q-2 2 -24 0Q-2 -2 0 -29'));ctx.restore()
 }
}
export function paintMotif(ctx:Ctx,l:ArtLayer){
 switch(l.art){
  case 'mandarin':citrus(ctx,l);break
  case 'branch':sprig(ctx,l.color);break
  case 'circle':oval(ctx,0,0,490);break
  case 'square':ctx.fillRect(-500,-500,1000,1000);break
  case 'triangle':ctx.fill(new Path2D('M0 -490 L495 490 H-495 Z'));break
  case 'leaf':ctx.fill(new Path2D('M-483 415 Q-530 -480 483 -445 Q466 481 -440 458 L255 -221Z'));break
  case 'heart':ctx.fill(new Path2D('M0 442 C-280 166 -491 8 -487 -174 C-476 -414 -209 -549 0 -241 C223 -560 498 -378 484 -150 Q460 53 0 442'));break
  case 'bean':oval(ctx,0,0,354,482,.6);ctx.strokeStyle=l.ink;ctx.lineWidth=48;ctx.stroke(new Path2D('M275 -384C-420 -173 340 182 -253 414'));break
  case 'bars':for(let i=-1;i<=1;i++)ctx.fillRect(-480,i*154-17,960,34);break
  case 'stripe':for(let i=0;i<6;i++)ctx.fillRect(i*168-480,-390+70*(i%2),115,702);break
  case 'star':case 'sun':case 'seal':{
   const n=l.art==='star'?5:l.art==='sun'?17:32
   ctx.beginPath()
   for(let i=0;i<n*2;i++){
    const a=i*Math.PI/n,r=i%2?l.art==='star'?218:l.art==='sun'?312:452:498
    ctx.lineTo(Math.sin(a)*r,-Math.cos(a)*r)
   }
   ctx.closePath();ctx.fill();break
  }
  case 'wave':{
   ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=75
   for(let i=0;i<5;i++){
    ctx.save();ctx.translate(0,(i-2)*132)
    ctx.stroke(new Path2D('M-452 0 C-202 -387 179 387 452 0'));ctx.restore()
   }break
  }
  case 'diamond':ctx.fill(new Path2D('M0 -495 Q38 -38 495 0 Q38 38 0 495 Q-38 38 -495 0 Q-38 -38 0 -495'));break
  case 'petal':case 'bloom':{
   const n=l.art==='bloom'?9:5
   for(let i=0;i<n;i++){ctx.rotate(TAU/n);oval(ctx,0,241,n===5?165:98,251)}
   ctx.fillStyle=l.accent;oval(ctx,0,0,113);break
  }
 }
}
