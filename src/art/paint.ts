import {fontFamilies,type Assets,type Layer,type Project,type Side,type Surface,type TextLayer} from '../core/types'
import {localSize,toLocal,toPanel,type Net,type Panel} from '../core/net'
import {stock} from '../core/catalog'
import {imageOf} from './assets'
import {paintMotif} from './motifs'

export function canvas(w:number,h:number){
 const cv=document.createElement('canvas')
 cv.width=Math.max(1,Math.round(w));cv.height=Math.max(1,Math.round(h))
 return cv
}
export function configureText(ctx:CanvasRenderingContext2D,l:TextLayer){
 ctx.font=l.weight+' 100px '+fontFamilies[l.font]
 ctx.textAlign=l.align
 ctx.textBaseline='alphabetic'
 ctx.letterSpacing=(100*l.tracking)+'px'
}
let measureCtx:CanvasRenderingContext2D
const textCache=new WeakMap<TextLayer,number>()
function textWidth(l:TextLayer){
 const previous=textCache.get(l)
 if(previous!==undefined)return previous
 measureCtx??=canvas(1,1).getContext('2d')!
 configureText(measureCtx,l)
 let width=.2
 for(const line of l.text.split('\n'))width=Math.max(width,measureCtx.measureText(line).width/100)
 textCache.set(l,width)
 return width
}
// Share fitted dimensions with hit-testing, selection handles, previews and print checks.
export function physicalSize(l:Layer,w:number,h:number){
 const basis=l.fitRatio?Math.min(w,h/l.fitRatio):w
 const size=basis*l.size/100
 if(l.kind!=='text'||!l.autoFit)return size
 const rows=l.text.split('\n').length
 return Math.min(size,w*.9/textWidth(l),h*.9/(1+1.2*(rows-1)))
}
export function layerExtent(l:Layer,w:number,h:number,assets:Assets){
 const size=physicalSize(l,w,h)
 if(l.kind==='image'){
  const a=assets[l.asset]
  return {width:size,height:a?size*a.height/a.width:size}
 }
 if(l.kind==='art')return {width:size,height:size}
 const lines=l.text.split('\n')
 return {width:textWidth(l)*size,height:size*(1+(lines.length-1)*1.2)}
}
export function layerBox(l:Layer,w:number,h:number,assets:Assets){
 const {width,height}=layerExtent(l,w,h,assets)
 const r=l.rotation*Math.PI/180,c=Math.cos(r),s=Math.sin(r)
 return {cx:w*l.x/100,cy:h*l.y/100,width,height,dx:(Math.abs(c)*width+Math.abs(s)*height)/2,dy:(Math.abs(c)*height+Math.abs(s)*width)/2}
}
export function layerAt(p:Project,o:Panel,side:Side,x:number,y:number){
 if(!o.face)return
 const {w,h}=localSize(o)
 const [a,b]=toLocal(o,x,y)
 const items=p.design[side].faces[o.face].layers
 for(let i=items.length-1;i>=0;i--){
  const l=items[i]
  if(l.hidden||l.locked)continue
  const {cx,cy,width,height}=layerBox(l,w,h,p.assets)
  const r=l.rotation*Math.PI/180
  if(Math.abs((a-cx)*Math.cos(r)+(b-cy)*Math.sin(r))<=width/2+w*.008&&
    Math.abs((b-cy)*Math.cos(r)-(a-cx)*Math.sin(r))<=height/2+w*.008)return l.id
 }
}
function paintLayer(ctx:CanvasRenderingContext2D,l:Layer,w:number,h:number,assets:Assets){
 if(l.hidden)return
 ctx.save()
 const scale=physicalSize(l,w,h)
 ctx.translate(l.x*w/100,l.y*h/100);ctx.rotate(l.rotation*Math.PI/180)
 ctx.scale(scale/1000,scale/1000)
 ctx.globalAlpha=l.opacity
 ctx.fillStyle=l.color
 if(l.effect==='gold'||l.effect==='silver'){
  const g=ctx.createLinearGradient(-470,120,465,-70)
  const colors=l.effect==='gold'?['#99611f','#ffe7a2','#d5a24b','#ffefbb','#875d1d']:['#797e89','#fcfcf8','#aeb1b8','#fffef9','#858789']
  colors.forEach((c,i)=>g.addColorStop(i/4,c))
  ctx.fillStyle=g
 }
 if(l.effect==='emboss'){
  const px=Math.max(1,ctx.canvas.width/480)
  ctx.shadowBlur=px*1.5;ctx.shadowColor='#2c23397a';ctx.shadowOffsetY=px
 }
 if(l.kind==='art')paintMotif(ctx,l)
 if(l.kind==='image'){
  const im=imageOf(assets[l.asset])
  if(im){const height=1000*im.naturalHeight/im.naturalWidth;ctx.drawImage(im,-500,-height/2,1000,height)}
 }
 if(l.kind==='text'){
   ctx.scale(10,10)
   configureText(ctx,l)
   const lines=l.text.split('\n')
   const width=textWidth(l)*100
   const x=l.align==='left'?-width/2:l.align==='right'?width/2:0
   const metrics=ctx.measureText(l.text.replaceAll('\n','')||'Aa')
   const baseline=(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2
   lines.forEach((v,i)=>ctx.fillText(v,x,(i-(lines.length-1)/2)*120+baseline))
 }
 ctx.restore()
}
export function fillSurface(ctx:CanvasRenderingContext2D,F:Surface|undefined,w:number,h:number,paper:string){
 const bg=F?.color||paper
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
 if(!F||F.pattern==='solid')return
 if(F.pattern==='gradient'){
  const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,bg);g.addColorStop(1,F.secondary)
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);return
 }
 ctx.fillStyle=F.secondary
 const s=Math.max(w,h)/20
 for(let x=0;x<w;x+=s){
  if(F.pattern==='stripes'){ctx.fillRect(x,0,s*.42,h);continue}
  for(let y=0;y<h;y+=s){
   if(F.pattern==='checks'){ctx.fillRect(x,y,s/2,s/2);ctx.fillRect(x+s/2,y+s/2,s/2,s/2)}
   else{ctx.beginPath();ctx.arc(x+s*.5,y+s*.5,s*.133,0,Math.PI*2);ctx.fill()}
  }
 }
}
export function paintFace(ctx:CanvasRenderingContext2D,F:Surface,w:number,h:number,assets:Assets={},paper='#fff'){
 fillSurface(ctx,F,w,h,paper)
 for(const l of F.layers)paintLayer(ctx,l,w,h,assets)
}
// The canvas lives only as long as the immutable surface. Bound the variants when scrubbing a dimension.
const cache=new WeakMap<Surface,Map<string,HTMLCanvasElement>>()
export function panelCanvas(p:Project,net:Net,o:Panel,side:Side,resolution=1152){
 const design=p.design[side]
 const surface=o.face?design.faces[o.face]:undefined
 const paper=stock[p.box.paper].color
 const full=design.full&&p.assets[design.full]
 const {bounds}=net
 const key=[o.w,o.h,o.turn,paper,resolution,full?[full.id,bounds.x,bounds.y,bounds.width,bounds.height,o.x,o.y]:null].join('/')
 const previous=surface&&cache.get(surface)?.get(key)
 if(previous)return previous
 const ratio=resolution/Math.max(o.w,o.h)
 const cv=canvas(o.w*ratio,o.h*ratio),ctx=cv.getContext('2d')!
 ctx.scale(cv.width/o.w,cv.height/o.h)
 const {w,h}=localSize(o)
 function orient(){
  ctx.translate(...toPanel(o,0,0));ctx.rotate(o.turn*Math.PI/180)
 }
 ctx.save();orient();fillSurface(ctx,surface,w,h,paper);ctx.restore()
 if(full){
  const im=imageOf(full)
  if(im)ctx.drawImage(im,bounds.x-o.x,bounds.y-o.y,bounds.width,bounds.height)
 }
 if(surface){
  orient()
  for(const layer of surface.layers)paintLayer(ctx,layer,w,h,p.assets)
  let variants=cache.get(surface)
  if(!variants){variants=new Map();cache.set(surface,variants)}
  if(variants.size>=4)variants.delete(variants.keys().next().value!)
  variants.set(key,cv)
 }
 return cv
}
export function faceThumb(p:Project,side:Side,face:keyof Project['design']['outside']['faces'],w:number,h:number,max=240){
 const s=max/Math.max(w,h)
 const cv=canvas(w*s,h*s),ctx=cv.getContext('2d')!
 ctx.scale(cv.width/w,cv.height/h)
 paintFace(ctx,p.design[side].faces[face],w,h,p.assets,stock[p.box.paper].color)
 return cv
}
