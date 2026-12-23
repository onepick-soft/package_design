import * as T from 'three'
import {clamp,round} from '../core/types'
import {localSize,toLocal,toPanel,type Net,type Panel} from '../core/net'
import {layerAt,layerBox} from '../art/paint'
import {get,layerOf,setLayer} from '../state/studio'

// Only drag an already selected layer. All other single-pointer gestures stay with OrbitControls.
export function enableLayerDrag(el:HTMLCanvasElement,camera:T.Camera,model:T.Group,net:Net){
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 function cast(e:PointerEvent){
  const r=el.getBoundingClientRect()
  mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
  ray.setFromCamera(mouse,camera)
 }
 type Drag={pointer:number;mesh:T.Object3D;panel:Panel;plane:T.Plane;id:string;x:number;y:number;startX:number;startY:number}
 let drag:Drag|undefined
 let moved=false
 function down(e:PointerEvent){
  const s=get(),l=layerOf(s)
  if(drag||!e.isPrimary||e.button!==0||s.tool!=='design'||!l||s.playing||s.spin||l.hidden||l.locked||s.busy)return
  cast(e)
  const hit=ray.intersectObject(model,true).find(h=>h.object instanceof T.Mesh&&h.object.visible)
  if(!hit?.uv||hit.object.userData.side!==s.side)return
  const o=net.panels[hit.object.userData.panel]
  if(!o||o.face!==s.face)return
  const x=(s.side==='inside'?1-hit.uv.x:hit.uv.x)*o.w,y=(1-hit.uv.y)*o.h
  if(layerAt(s.doc,o,s.side,x,y)!==l.id)return
  const [startX,startY]=toLocal(o,x,y)
  const normal=new T.Vector3(0,0,1).transformDirection(hit.object.matrixWorld)
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,hit.point)
  drag={pointer:e.pointerId,mesh:hit.object,panel:o,plane,id:l.id,x:l.x,y:l.y,startX,startY}
  moved=false
  e.preventDefault();e.stopImmediatePropagation()
  el.setPointerCapture(e.pointerId)
  el.style.cursor='move'
 }
 function move(e:PointerEvent){
  if(!drag||drag.pointer!==e.pointerId)return
  e.stopImmediatePropagation()
  cast(e)
  const point=ray.ray.intersectPlane(drag.plane,new T.Vector3())
  if(!point)return
  drag.mesh.worldToLocal(point)
  const o=drag.panel
  const [a,b]=toLocal(o,(get().side==='inside'?-point.x:point.x)+o.w/2,o.h/2-point.y)
  const {w,h}=localSize(o)
  const dx=(a-drag.startX)*100/w,dy=(b-drag.startY)*100/h
  if(!moved&&Math.abs(dx)+Math.abs(dy)<.4)return
  moved=true
  const snap=(v:number)=>round(clamp(Math.abs(v-50)<.75?50:v,-100,200))
  setLayer({x:snap(drag.x+dx),y:snap(drag.y+dy)},'move',drag.id)
 }
 function end(e:PointerEvent){
  if(!drag||drag.pointer!==e.pointerId)return
  e.stopImmediatePropagation()
  drag=undefined
  if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId)
  el.style.cursor=''
 }
 function click(e:MouseEvent){if(moved){moved=false;e.stopImmediatePropagation()}}
 el.addEventListener('pointerdown',down,true);el.addEventListener('pointermove',move,true)
 el.addEventListener('pointerup',end,true);el.addEventListener('pointercancel',end,true)
 el.addEventListener('lostpointercapture',end,true);el.addEventListener('click',click,true)
 return ()=>{
  el.removeEventListener('pointerdown',down,true);el.removeEventListener('pointermove',move,true)
  el.removeEventListener('pointerup',end,true);el.removeEventListener('pointercancel',end,true)
  el.removeEventListener('lostpointercapture',end,true);el.removeEventListener('click',click,true)
  el.style.cursor=''
 }
}
// An SVG overlay stays out of snapshots, turntables and GLB files.
export function projectSelection(el:SVGPolygonElement,model:T.Group,camera:T.Camera,net:Net,width:number,height:number){
 const s=get(),layer=layerOf(s)
 el.style.display='none'
 if(s.tool!=='design'||!s.panel||!layer||layer.hidden||s.spin||s.playing||s.focus||s.busy||s.doc.box.model==='pillow')return
 const o=net.panels.find(v=>v.face===s.face)
 if(!o)return
 const mesh=model.getObjectByName(o.face+'_'+s.side)
 if(!mesh)return
 mesh.updateWorldMatrix(true,false)
 const center=mesh.getWorldPosition(new T.Vector3())
 const normal=new T.Vector3(0,0,s.side==='outside'?1:-1).transformDirection(mesh.matrixWorld)
 if(normal.dot(camera.position.clone().sub(center))<=0)return
 const {w,h}=localSize(o),b=layerBox(layer,w,h,s.doc.assets)
 const r=layer.rotation*Math.PI/180,c=Math.cos(r),v=Math.sin(r)
 const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([dx,dy])=>{
  const x=b.width*dx/2,y=b.height*dy/2
  const [u,t]=toPanel(o,b.cx+x*c-y*v,b.cy+x*v+y*c)
  const p=new T.Vector3((s.side==='inside'?-1:1)*(u-o.w/2),o.h/2-t,0).applyMatrix4(mesh.matrixWorld).project(camera)
  return round((p.x+1)*width/2)+','+round((1-p.y)*height/2)
 })
 el.style.display=''
 el.setAttribute('points',points.join(' '))
}
