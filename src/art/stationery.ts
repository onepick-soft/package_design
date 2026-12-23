import {canvas} from './paint'
import {imageOf} from './assets'
import {fontFamilies,type Project,type TextLayer} from '../core/types'
import {stock} from '../core/catalog'
import {paintMotif} from './motifs'
import {artLayer} from '../core/templates'

export function stationery(p:Project,kind:'card'|'band'|'bottle'){
 const {front,right}=p.design.outside.faces
 const brand=front.layers.filter((l):l is TextLayer=>l.kind==='text'&&!l.hidden&&!!l.text.trim()).sort((a,b)=>b.size-a.size)[0]
 const logo=front.layers.find(l=>l.kind==='image'&&!l.hidden&&!l.code)
 const art=front.layers.find(l=>l.kind==='art'&&!l.hidden)
 const paper=front.color||stock[p.box.paper].color
 const ink=right.color||brand?.color||'#28432c'
 const dark=kind!=='card'
 const w=1024,h=kind==='bottle'?1024:kind==='card'?635:260
 const cv=canvas(w,h),ctx=cv.getContext('2d')!
 ctx.fillStyle=dark?ink:paper;ctx.fillRect(0,0,w,h)
 const fg=dark?paper:ink
 ctx.textAlign='center';ctx.textBaseline='middle'
 const stamp=(x:number,y:number,r:number)=>{
  ctx.save()
  ctx.translate(x,y)
  const im=logo?.kind==='image'?imageOf(p.assets[logo.asset]):undefined
  if(im){
   const k=r/Math.max(im.naturalWidth,im.naturalHeight)
   ctx.drawImage(im,-im.naturalWidth*k/2,-im.naturalHeight*k/2,im.naturalWidth*k,im.naturalHeight*k)
  }else{
   ctx.scale(r/1000,r/1000)
   ctx.fillStyle=fg;paintMotif(ctx,art?.kind==='art'?art:artLayer('branch',50,100,fg))
  }
  ctx.restore()
 }
 const name=(y:number,size:number)=>{
   ctx.font='900 '+size+'px '+fontFamilies[brand?.font||'fraunces']
   ctx.fillStyle=fg
   ctx.fillText(brand?.text.split('\n')[0]||'Foldly',w/2,y,w*.75)
 }
 if(kind==='card'){
  ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(30,30,w-60,h-60)
  stamp(512,145,161)
  ctx.fillStyle=fg;ctx.font='900 122px Fraunces';ctx.fillText('Thank you',512,331)
  name(507,70)
 }else if(kind==='band'){
  name(130,145)
  ctx.fillRect(70,129,163,3);ctx.fillRect(791,129,163,3)
 }else{
  name(208,210)
  stamp(512,578,485)
  ctx.fillStyle=fg;ctx.font='650 49px "DM Sans Variable"';ctx.fillText('ORIGINAL',512,900)
 }
 return cv
}
