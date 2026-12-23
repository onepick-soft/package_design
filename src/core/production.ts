import {round,type Packaging,type Size} from './types'

export const limits={min:10,max:800}
export const checkSize=(s:Size)=>[s.width,s.depth,s.height].every(v=>Number.isFinite(v)&&v>=limits.min&&v<=limits.max)
export const unitScale={mm:1,cm:10,in:25.4}

export function innerSize(box:Packaging):Size{
 const m=2*box.thickness
 return {width:round(box.size.width-m,3),depth:round(box.size.depth-m,3),height:round(box.size.height-m,3)}
}
export interface Calculation{
 size:Size; count:number; packing:'row'|'columns'|'stack'|'compact';cushion:number; gap:number; kg:number
}
export function fitProduct(c:Calculation,thickness:number){
 const n=Math.max(1,Math.round(c.count)),{width:w,depth:d,height:h}=c.size
 let columns=c.packing==='row'?n:c.packing==='columns'?Math.min(2,n):1
 const layers=c.packing==='stack'?n:1
 if(c.packing==='compact'){
  let best=Infinity
  for(let i=1;i<=n;i++){
   const width=w*i,depth=d*Math.ceil(n/i)
   const surface=width*depth+(width+depth)*h
   if(surface<best){best=surface;columns=i}
  }
 }
 const rows=Math.ceil(n/columns/layers)
 const allowance=2*(c.gap+c.cushion)
 const inside={width:round(w*columns+allowance,3),depth:round(d*rows+allowance,3),height:round(h*layers+allowance,3)}
 const outside={width:round(inside.width+2*thickness,3),depth:round(inside.depth+2*thickness,3),height:round(inside.height+2*thickness,3)}
 const sum=round(outside.width+outside.depth+outside.height)
 const delivery=sum<=800&&c.kg<=5?'소형':sum<=1200&&c.kg<=15?'중형':sum<=1600&&c.kg<=25?'대형':'별도 확인'
 return {inside,outside,columns,rows,layers,delivery,sum}
}
export interface Quote {
 width:number;height:number;gsm:number;quantity:number;price:number;fee:number;gap:number
}
export function nesting(net:{width:number;height:number},q:Quote){
 const a=net.width+q.gap,b=net.height+q.gap
 const w=q.width+q.gap,h=q.height+q.gap
 // Compare both orientations as well as a 90-degree strip along each edge.
 const fit=(x:number,y:number,rotated:boolean)=>{
   let best=0,split=0
   for(let i=0;i<=Math.floor(w/x);i++){
    const n=i*Math.floor(h/y)+Math.floor((w-i*x)/y)*Math.floor(h/x)
    if(n>best){best=n;split=i}
   }
   return {best,split,rotated,x,y}
 }
 const best=[fit(a,b,false),fit(b,a,true)].sort((p,q)=>q.best-p.best)[0]
 const {split,x,y,best:count}=best
 const zones=[{x:0,width:x-q.gap,height:y-q.gap,cols:split,rows:Math.floor(h/y)},
  {x:split*x,width:y-q.gap,height:x-q.gap,cols:Math.floor((w-split*x)/y),rows:Math.floor(h/x)}]
 const utilization=round(count*net.width*net.height*100/(q.width*q.height),1)
 const sheets=count?Math.ceil(q.quantity/count):0
 const kg=q.gsm*q.width*q.height/1e9
 const unitPrice=kg*q.price
 const prices=[1,1.2,2,1.8].map(r=>round(unitPrice*sheets/q.quantity+q.fee*r,1))
 return {zones,count,sheets,utilization,weight:round(sheets*kg),unitPrice:round(unitPrice),prices}
}
