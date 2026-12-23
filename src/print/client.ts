import type {PrintWork,PrintedPanel} from './worker'
import type {Net} from '../core/net'
import type {Project,Side} from '../core/types'
import {stock} from '../core/catalog'
import {panelCanvas} from '../art/paint'
import type {nesting} from '../core/production'
let worker:Worker|undefined,seq=0
const requests=new Map<number,{ok:(result:unknown)=>void;fail:(reason:Error)=>void}>()
function run<T>(work:PrintWork,transfer:Transferable[]=[]):Promise<T>{
 if(!worker){
  worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
  worker.onmessage=e=>{
   const {id,result,error}=e.data,task=requests.get(id)
   if(!task)return
   if(error)task.fail(new Error(error));else task.ok(result)
   requests.delete(id)
  }
  worker.onerror=()=>{
    for(const task of requests.values())task.fail(new Error('인쇄 처리를 시작할 수 없습니다.'))
    requests.clear();worker?.terminate();worker=undefined
  }
 }
 const id=++seq
 return new Promise<T>((resolve,fail)=>{
  requests.set(id,{ok:result=>resolve(result as T),fail})
  worker!.postMessage({id,work},transfer)
 })
}
export const quoteInWorker=(work:Extract<PrintWork,{kind:'quote'}>)=>run<ReturnType<typeof nesting>>(work)
export const pdfCut=(net:Net,color:string)=>run<Blob>({kind:'cut',net,color})
export const zipInWorker=(files:Record<string,Blob|string>)=>run<Blob>({kind:'zip',files})
export async function pdfArt(project:Project,net:Net,side:Side){
 const printed:PrintedPanel[]=[],transfer:ImageBitmap[]=[]
 for(const o of net.panels){
   const design=project.design[side],face=o.face&&design.faces[o.face]
   const color=face?.color||stock[project.box.paper].color
   let bitmap:ImageBitmap|undefined
   if(design.full||face&&(face.layers.length||face.pattern!=='solid')){
    const res=Math.min(3600,Math.ceil(Math.max(o.w,o.h)*300/25.4))
    bitmap=await createImageBitmap(panelCanvas(project,net,o,side,res))
    transfer.push(bitmap)
   }
   printed.push({id:o.id,bitmap,color})
 }
 return run<Blob>({kind:'art',net,printed},transfer)
}
