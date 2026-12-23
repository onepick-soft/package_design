import * as T from 'three'
import type {Project} from '../core/types'
import {canvas} from '../art/paint'
import {paintBackground} from '../art/background'

export type CaptureApi={
 capture:(scale:number,transparent?:boolean)=>HTMLCanvasElement
 glb:()=>Promise<ArrayBuffer>
 turntable:(signal:AbortSignal,report:(v:number)=>void)=>Promise<Blob>
}
export let stageApi:CaptureApi|undefined
export function expose(value?:CaptureApi){stageApi=value}
export function getStage(){
 if(!stageApi)throw new Error('3D 보기를 먼저 열어 주세요.')
 return stageApi
}
export async function asBlob(cv:HTMLCanvasElement,type='image/png',quality?:number){
 return new Promise<Blob>((ok,fail)=>cv.toBlob(blob=>blob?ok(blob):fail(new Error('이미지 변환 실패')),type,quality))
}
export function capture(gl:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,project:Project,scale:number,transparent=false){
 const dims=gl.getSize(new T.Vector2())
 const ratio=gl.getPixelRatio()
 const bound=Math.min(8192,gl.capabilities.maxTextureSize)
 const w=Math.round(dims.x*scale),h=Math.round(dims.y*scale)
 if(Math.max(w,h)>bound||w*h>34000000)throw new Error('이 화면에서는 해상도를 한 단계 낮춰 주세요.')
 const cv=canvas(w,h),ctx=cv.getContext('2d')!
 if(!transparent)paintBackground(ctx,project,w,h)
 try{
  gl.setDrawingBufferSize(w,h,1)
  gl.render(scene,camera)
  ctx.drawImage(gl.domElement,0,0,w,h)
 }finally{
  gl.setDrawingBufferSize(dims.x,dims.y,ratio)
  gl.render(scene,camera)
 }
 return cv
}
export async function exportModel(group:T.Group){
 const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js')
 const target=new T.Group()
 const copy=group.clone(true)
 const tempMaterials:T.Material[]=[]
 copy.traverse((obj)=>{
  if(obj instanceof T.Mesh&&obj.material instanceof T.MeshStandardMaterial){
    const mat=obj.material.clone();mat.bumpMap=null;obj.material=mat;tempMaterials.push(mat)
  }
  if(obj instanceof T.LineSegments)obj.visible=false
 })
 target.scale.setScalar(.001);target.add(copy)
 try{
  const data=await new GLTFExporter().parseAsync(target,{binary:true,onlyVisible:true,maxTextureSize:2048})
  if(!(data instanceof ArrayBuffer))throw new Error('GLB 생성 실패')
  return data
 }finally{tempMaterials.forEach(mat=>mat.dispose())}
}
export async function recordTurn(gl:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,center:T.Vector3,doc:Project,signal:AbortSignal,report:(v:number)=>void){
 if(!window.MediaRecorder||!MediaRecorder.isTypeSupported('video/webm'))throw new Error('WebM 녹화가 지원되지 않습니다.')
 const cam=camera.clone()
 const size=gl.getSize(new T.Vector2())
 const factor=Math.min(1,1920/Math.max(size.x,size.y))
 const cv=canvas(Math.floor(size.x*factor*.5)*2,Math.floor(size.y*factor*.5)*2)
 const ctx=cv.getContext('2d')!
 const bg=canvas(cv.width,cv.height)
 paintBackground(bg.getContext('2d')!,doc,cv.width,cv.height)
 const stream=cv.captureStream(30)
 const media=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:6000000})
 const chunks:Blob[]=[]
 media.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 const finish=new Promise<Blob>((ok,fail)=>{
   media.onstop=()=>ok(new Blob(chunks,{type:'video/webm'}))
   media.onerror=()=>fail(new Error('녹화 실패'))
 })
 const offset=camera.position.clone().sub(center)
 const axis=new T.Vector3(0,1,0)
 try{
  media.start()
  const start=performance.now()
  for(;;){
   const t=Math.min(1,(performance.now()-start)/5000)
   if(signal.aborted)break
   cam.position.copy(offset).applyAxisAngle(axis,Math.PI*2*t).add(center)
   cam.lookAt(center)
   gl.render(scene,cam)
   ctx.drawImage(bg,0,0);ctx.drawImage(gl.domElement,0,0,cv.width,cv.height)
   report(Math.round(t*100))
   if(t===1)break
   await new Promise(r=>setTimeout(r,33))
  }
  media.stop()
  const blob=await finish
  if(signal.aborted)throw new DOMException('취소','AbortError')
  return blob
 }finally{
  if(media.state==='recording')media.stop()
  stream.getTracks().forEach(t=>t.stop())
  gl.render(scene,camera)
 }
}
