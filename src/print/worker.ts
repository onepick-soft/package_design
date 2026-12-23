import type {Net} from '../core/net'
import type {Quote} from '../core/production'
import {nesting} from '../core/production'
import {outline} from '../core/net'

export type PrintedPanel={id:number;bitmap?:ImageBitmap;color:string}
export type PrintWork=
 |{kind:'quote';bounds:{width:number;height:number};quote:Quote}
 |{kind:'cut';net:Net;color:string}
 |{kind:'art';net:Net;printed:PrintedPanel[]}
 |{kind:'zip';files:Record<string,Blob|string>}
export async function processWork(work:PrintWork){
 if(work.kind==='quote')return nesting(work.bounds,work.quote)
 if(work.kind==='zip'){
  const JSZip=(await import('jszip')).default
  const zip=new JSZip()
  for(const [path,file] of Object.entries(work.files))zip.file(path,file)
  return zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:3}})
 }
 const {net}=work
 const {x,y,width:w,height:h}=net.bounds
 const {jsPDF}=await import('jspdf')
 const pdf=new jsPDF({orientation:w>h?'landscape':'portrait',unit:'mm',format:[w,h],compress:true,precision:6})
 if(work.kind==='cut'){
  pdf.setDrawColor(work.color)
  pdf.setLineWidth(.23)
  for(const [[a,b],[c,d]] of net.cut)pdf.line(a-x,b-y,c-x,d-y)
  pdf.setLineDashPattern([3,1.5],0);pdf.setDrawColor('#df2f47')
  for(const [[a,b],[c,d]] of net.crease)pdf.line(a-x,b-y,c-x,d-y)
 }else{
  const scale=Math.min(300/25.4,7200/Math.max(w,h),Math.sqrt(26000000/(w*h)))
  const cv=new OffscreenCanvas(Math.ceil(w*scale),Math.ceil(h*scale))
  const ctx=cv.getContext('2d',{alpha:false})!
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,cv.width,cv.height)
  ctx.scale(cv.width/w,cv.height/h)
  for(const bleed of [true,false]){
   for(const {id,bitmap,color} of work.printed){
    const o=net.panels[id],path=new Path2D(outline(o))
    ctx.save();ctx.translate(o.x-x,o.y-y)
    if(bleed){
      ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=6;ctx.stroke(path)
    }else{
      ctx.clip(path,'evenodd')
      ctx.fillStyle=color;ctx.fillRect(0,0,o.w,o.h)
      if(bitmap){ctx.drawImage(bitmap,0,0,o.w,o.h);bitmap.close()}
    }
    ctx.restore()
   }
  }
  const blob=await cv.convertToBlob({type:'image/jpeg',quality:.988})
  pdf.addImage(new Uint8Array(await blob.arrayBuffer()),'JPEG',0,0,w,h)
 }
 return pdf.output('blob')
}
self.onmessage=async({data}:{data:{id:number;work:PrintWork}})=>{
 try{self.postMessage({id:data.id,result:await processWork(data.work)})}
 catch(error){self.postMessage({id:data.id,error:String(error)})}
}
