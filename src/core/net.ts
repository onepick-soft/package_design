import { hasHanger, hasNotch } from './catalog'
import { round, type Face, type Packaging, type Size } from './types'

export type Point=[number, number]
export type Segment=[Point,Point]
export type Direction='T'|'R'|'B'|'L'
export type Part='face'|'tab'|'dust'|'glue'|'lock'|'handle'|'lip'|'cap'|'wing'|'gusset'
export type Turn=0|90|180|270
export type Panel={
 id:number; parent:number; dir:Direction; face?:Face; part:Part
 x:number;y:number;w:number;h:number
 border:Point[]; holes:Point[][]; turn:Turn
 angle:number; stage:number; opens:boolean
}
export type Net={
 panels:Panel[];cut:Segment[];crease:Segment[];bounds:{x:number;y:number;width:number;height:number};foldSize:Size
}
export const bleed=3
function rect(w:number,h:number,x=0,y=0):Point[]{return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}
function arc(x:number,y:number,rx:number,ry:number,start:number,angle:number,n=20):Point[]{
 return Array.from({length:n+1},(_,i)=>{const t=start+angle*i/n;return [x+rx*Math.cos(t),y+ry*Math.sin(t)]})
}
function slot(w:number,h:number):Point[]{
 const r=Math.min(h*.16,w*.06),y=h/2
 return [...arc(w*.73,y,r,r,-Math.PI/2,Math.PI),...arc(w*.27,y,r,r,Math.PI/2,Math.PI)]
}
export function localSize(o:Panel){return o.turn===90||o.turn===270?{w:o.h,h:o.w}:{w:o.w,h:o.h}}
export function toLocal(o:Panel,x:number,y:number):Point{
 switch(o.turn){
 case 90:return [y,o.w-x]
 case 180:return [o.w-x,o.h-y]
 case 270:return [o.h-y,x]
 default:return [x,y]
 }
}
export function toPanel(o:Panel,x:number,y:number):Point{
 switch(o.turn){
 case 90:return [o.w-y,x]
 case 180:return [o.w-x,o.h-y]
 case 270:return [y,o.h-x]
 default:return [x,y]
 }
}
export function path(points:Point[]):string{
 return points.map(([x,y],i)=>(i?'L':'M')+round(x,4)+' '+round(y,4)).join('')+'Z'
}
export const outline=(o:Panel)=>[o.border,...o.holes].map(path).join('')
export const lines=(segments:Segment[])=>segments.map(([[x,y],[a,b]])=>'M'+round(x,4)+' '+round(y,4)+'L'+round(a,4)+' '+round(b,4)).join('')
const eps=0.000001
function segments(points:Point[]):Segment[]{return points.map((p,i)=>[p,points[(i+1)%points.length]])}
function hinge(o:Panel):Segment{
 const {dir,x,y,w,h}=o
 switch(dir){
 case 'T':return [[x,y+h],[x+w,y+h]]
 case 'B':return [[x,y],[x+w,y]]
 case 'L':return [[x+w,y],[x+w,y+h]]
 case 'R':return [[x,y],[x,y+h]]
 }
}
// Remove only the shared span, preserving short shoulders on either side of a narrow flap.
export function excludeFold([p,q]:Segment,[a,b]:Segment):Segment[]{
 const axis=a[0]===b[0]?1:0, fixed=1-axis
 if(Math.abs(p[fixed]-a[fixed])>eps||Math.abs(q[fixed]-a[fixed])>eps)return [[p,q]]
 const from=Math.min(p[axis],q[axis]),to=Math.max(p[axis],q[axis])
 if(to<=a[axis]+eps||from>=b[axis]-eps)return [[p,q]]
 const at=(v:number):Point=>axis===0?[v,a[1]]:[a[0],v]
 const result:Segment[]=[]
 if(from<a[axis]-eps)result.push([at(from),a])
 if(to>b[axis]+eps)result.push([b,at(to)])
 return result
}
function border(o:Panel):Point[]{
 const {part,dir,w,h}=o,r=Math.min(4,w*.14,h*.16)
 const tapered:Point[]=[[0,h],[r,r],[2*r,0],[w-2*r,0],[w-r,r],[w,h]]
 const flip=(points:Point[]):Point[]=>points.map(([x,y])=>[x,h-y])
 if(part==='cap'){
   const curved=Array.from({length:33},(_,i):Point=>[w*i/32,h*(2*i/32-1)**2])
   return dir==='T'?curved:flip(curved)
 }
 if(part==='lock')return [[0,0],[w,0],[w*.88,h*.66],[w*.62,h*.66],[w*.54,h],[w*.28,h],[0,h*.4]]
 if(part==='gusset')return [[0,h],[w/2,0],[w,h]]
 if(part==='dust'||part==='tab'||part==='handle')return dir==='T'?tapered:flip(tapered)
 if(part==='glue'||part==='wing')return dir==='L'?[[0,r],[w,0],[w,h],[0,h-r]]:[[0,0],[w,r],[w,h-r],[0,h]]
 return rect(w,h)
}
export function createNet(box:Packaging):Net{
 const {model:m,size,thickness:t}=box
 // Nominal inputs are outer dimensions. The neutral folding plane sits halfway through the sheet.
 const w=size.width-t,d=size.depth-t,h=size.height-t
 const panels:Panel[]=[]
 const extraFolds:Segment[]=[]
 const add=(parent:number,dir:Direction,width:number,height:number,face:Face|undefined,stage:number,
  opts:Partial<Pick<Panel,'part'|'turn'|'angle'|'opens'>>={})=>{
  const u=panels[parent]
  const x=u?u.x+(dir==='L'?-width:dir==='R'?u.w:(u.w-width)/2):0
  const y=u?u.y+(dir==='T'?-height:dir==='B'?u.h:(u.h-height)/2):0
  const panel:Panel={id:panels.length,parent,dir,x,y,w:width,h:height,face,stage,
   angle:90,part:'face',turn:0,opens:stage===4,holes:[],border:[],...opts}
  panel.border=border(panel)
  if(panel.part==='handle')panel.holes=[slot(width,height)]
  panels.push(panel)
  return panel.id
 }
 const front=add(-1,'T',w,h,'front',0,{angle:0})
 const tab=Math.min(16,h*.24,d*.46), dust=Math.min(d*.46,w*.45)
 const glue=(parent:number)=>add(parent,'R',Math.min(15,w*.15,d*.42),h,undefined,3,{part:'glue'})
 if(m==='window'){
  const aperture=box.window/100
  panels[0].holes.push(rect(w*aperture,h*.37,w*(1-aperture)*.5,h*.335))
 }
 if(hasNotch(m)&&box.notch&&!box.hang){
  const r=Math.min(12,w*.115,h*.13)
  panels[0].border=[[0,0],...arc(w/2,0,r,r,Math.PI,-Math.PI),[w,0],[w,h],[0,h]]
 }
 if(m==='mailer'){
  const bottom=add(front,'B',w,d,'bottom',1)
  const back=add(bottom,'B',w,h,'back',2,{turn:180})
  const top=add(back,'B',w,d,'top',4)
  add(top,'B',w,tab,undefined,4,{part:'tab'})
  for(const dir of ['L','R'] as const){
    add(bottom,dir,h,d,dir==='L'?'left':'right',2,{turn:dir==='L'?270:90})
    if(box.dust){
      for(const parent of [front,back,top]){
        add(parent,dir,Math.min(d*.44,h*.8),panels[parent].h,undefined,parent===top?4:3,{part:'wing'})
      }
    }
  }
 }else if(m==='pillow'){
   const back=add(front,'R',w,h,'back',2,{angle:180})
   const flap=glue(back)
   panels[flap].angle=180-Math.atan(1.5*d/w)*180/Math.PI
   for(const parent of [front,back]){
    for(const dir of ['T','B'] as const){
     const i=add(parent,dir,w,d*.5,dir==='T'?'top':'bottom',dir==='T'?4:3,{part:'cap',turn:parent===back?180:0})
     const o=panels[i]
     const arcLine=o.border.map(([x,y]):Point=>[o.x+x,dir==='T'?o.y+2*o.h-y:o.y-y])
     extraFolds.push(...segments(arcLine).slice(0,-1))
    }
   }
 }else{
   const first=m==='auto'?2:1
   const right=add(front,'R',d,h,'right',first)
   const back=add(right,'R',w,h,'back',m==='sleeve'?3:2)
   const left=add(front,'L',d,h,'left',m==='sleeve'?2:first)
   glue(back)
   if(m!=='sleeve'){
    if(m==='gable'){
      for(const parent of [front,back]){
        const roof=add(parent,'T',w,d/Math.SQRT2,'top',4,{angle:45,turn:parent===back?180:0})
        add(roof,'T',w,Math.min(24,w*.25),undefined,4,{angle:-45,part:'handle'})
      }
    }else{
      const top=add(back,'T',w,d,'top',4,{turn:180})
      add(top,'T',w,tab,undefined,4,{part:'tab'})
      if(hasHanger(m)&&box.hang)add(front,'T',w,Math.min(w*.35,26),undefined,2,{angle:0,part:'handle',opens:false})
    }
    if(m==='auto'){
      for(const i of [front,back,left,right]){
        const flap=add(i,'B',panels[i].w,i===front||i===back?d*.72:dust,i===front?'bottom':undefined,1,{part:'lock'})
        if(i===right||i===left){
          const o=panels[flap]
          extraFolds.push([[o.x,o.y],[o.x+o.w*.54,o.y+o.h]])
        }
      }
    }else{
      const base=add(m==='straight'?back:front,'B',w,d,'bottom',3,{turn:m==='straight'?180:0})
      add(base,'B',w,tab,undefined,3,{part:'tab'})
    }
    if(box.dust){
      for(const i of [left,right]){
        if(m==='gable')add(i,'T',d,d/2,undefined,3,{part:'gusset',angle:0})
        else add(i,'T',d,dust,undefined,3,{part:'dust'})
        if(m!=='auto')add(i,'B',d,dust,undefined,2,{part:'dust'})
      }
    }
   }
 }
 const folds=panels.slice(1).map(hinge)
 const cut:Segment[]=[]
 const unique=new Set<string>()
 for(const o of panels){
   for(const contour of [o.border,...o.holes]){
     const edges=segments(contour.map(([x,y])=>[x+o.x,y+o.y]))
     for(const edge of edges){
      const parts=folds.reduce<Segment[]>((list,f)=>list.flatMap(s=>excludeFold(s,f)),[edge])
      for(const segment of parts){
        const key=segment.map(p=>p.map(n=>round(n,5)).join(',')).sort().join(';')
        if(!unique.has(key)){unique.add(key);cut.push(segment)}
      }
     }
   }
 }
 const x=Math.min(...panels.map(o=>o.x))-bleed,y=Math.min(...panels.map(o=>o.y))-bleed
 const width=Math.max(...panels.map(o=>o.x+o.w))+bleed-x,height=Math.max(...panels.map(o=>o.y+o.h))+bleed-y
 return {panels,cut,crease:[...folds,...extraFolds],bounds:{x,y,width,height},foldSize:{width:w,depth:d,height:h}}
}
