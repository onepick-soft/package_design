import {useEffect,useLayoutEffect,useMemo,useRef,useState,Component,type ReactNode} from 'react'
import {Canvas,useFrame,useThree,type ThreeEvent} from '@react-three/fiber'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {pickFace,get,ui,useStudio} from '../state/studio'
import {clamp,round,type Face,type Side} from '../core/types'
import type {Net} from '../core/net'
import {layerAt} from '../art/paint'
import {paintBackground,simFilters} from '../art/background'
import {studioObjects} from './scene'
import {capture,exportModel,expose,recordTurn} from './capture'
import {Box} from 'lucide-react'
import {enableLayerDrag,projectSelection} from './interaction'

const views:Record<Face|'home'|'orbit',[number,number]>={
 home:[.55,.285],front:[0,0],back:[Math.PI,0],left:[-Math.PI/2,0],right:[Math.PI/2,0],
 top:[0,Math.PI*.499],bottom:[0,-Math.PI*.499],orbit:[.55,.285]
}
export function StageContent({net,selection}:{net:Net;selection:React.RefObject<SVGPolygonElement|null>}){
 const {camera,gl,invalidate,scene,size}=useThree()
 const doc=useStudio(s=>s.doc),unbox=useStudio(s=>s.unbox),spin=useStudio(s=>s.spin)
 const camKey=useStudio(s=>s.cameraKey)
 const {box,scene:settings}=doc
 const layout=unbox?'set':settings.layout
 const objects=useMemo(()=>studioObjects(net,box,layout,unbox),[net,box,layout,unbox])
 const ctrl=useMemo(()=>new OrbitControls(camera),[camera])
 const distance=useRef(1),appliedKey=useRef(-1)
 const target=useRef(new T.Vector3())
 const desired=useRef<T.Spherical|null>(null)
 const aspect=size.width/Math.max(size.height,1)
 const view=useStudio(s=>s.view)
 const compact=size.height<540||size.width<520
 useLayoutEffect(()=>{
   ctrl.connect(gl.domElement)
   ctrl.enableDamping=true;ctrl.dampingFactor=.16;ctrl.zoomSpeed=.72
   ctrl.enablePan=true;ctrl.rotateSpeed=.75;ctrl.screenSpacePanning=true
   const update=()=>{invalidate();const value=round(distance.current/ctrl.getDistance(),2);if(Number.isFinite(value)&&Math.abs(get().zoom-value)>.01)ui({zoom:clamp(value,.32,4)})}
   const begin=()=>{desired.current=null;if(get().spin)ui({spin:false})}
   ctrl.addEventListener('change',update)
   ctrl.addEventListener('start',begin)
   return ()=>{ctrl.removeEventListener('change',update);ctrl.removeEventListener('start',begin);ctrl.dispose()}
 },[gl,ctrl,invalidate])
 useLayoutEffect(()=>()=>objects.dispose(),[objects])
 useEffect(()=>enableLayerDrag(gl.domElement,camera,objects.root,net),[gl,camera,objects,net])
 useEffect(()=>useStudio.subscribe((s,prev)=>{
  if(s.selected!==prev.selected||s.tool!==prev.tool||s.busy!==prev.busy||s.side!==prev.side||s.panel!==prev.panel||s.focus!==prev.focus)invalidate()
 }),[invalidate])
 useLayoutEffect(()=>{
   for(const rig of objects.rigs)rig.update(doc)
   invalidate()
 },[doc,objects,invalidate])
 useLayoutEffect(()=>{
  const {width:w,height:h,depth:d}=net.foldSize
  const {bounds}=net
  function pose(){
    const s=get()
    for(const rig of objects.rigs)rig.pose(s.step,s.lid,unbox)
    const flat=unbox?0:1-clamp(s.step/3.75)
    const opening=unbox?clamp(s.step-1):s.lid/100
    const extra=box.model==='gable'?d*.5+Math.min(w*.25,24):box.hang?Math.min(w*.35,26):0
    const raised=box.model==='sleeve'?h*.72:box.model==='pillow'?d*.5:d+Math.min(16,h*.24,d*.46)
    const top=Math.max(extra,opening*raised,unbox?clamp(s.step-3)*h*.7:0,layout==='set'?h*.19+w*.26:0)
    const count=layout==='trio'?3:layout==='pair'?2:layout==='set'?2.9:1
    const high=h*(layout==='stack'?2:1)+top
    const wide=w*count+(layout==='set'?w*.48:0)
    const d3=Math.max((high+d*.29)*(compact?3.43:3.1),(wide+d*.56)*2.72/aspect)+Math.max(w*count*.2,d*.145)
    const d2=Math.max(bounds.height,bounds.width/aspect)*(compact?3:2.77)
    const base=T.MathUtils.lerp(d3,Math.max(d2,d3),flat)
    const aim=new T.Vector3(
      (bounds.x+bounds.width*.5-w*.5)*flat,
      (top*.5-(compact?.045:.069)*h)*(1-flat)+(h*.5-bounds.y-bounds.height*.5)*flat,
      flat*d*.5)
    const offset=ctrl.target.clone().sub(target.current)
    const dir=camera.position.clone().sub(ctrl.target).normalize()
    const first=appliedKey.current===-1
    const reset=appliedKey.current!==s.cameraKey
    const [yaw,pitch]=views[s.cameraTarget]
    if(reset){
     appliedKey.current=s.cameraKey
     offset.set(0,0,0)
     desired.current=first?null:new T.Spherical(1,Math.PI/2-pitch,yaw)
    }
    if(first||s.step===0&&!unbox){
      dir.setFromSphericalCoords(1,Math.PI*.5-(first?pitch:0),first?yaw:0)
    }
    target.current.copy(aim)
    ctrl.target.copy(aim).add(offset)
    distance.current=base
    ctrl.minDistance=base/4;ctrl.maxDistance=base/.32
    camera.position.copy(ctrl.target).addScaledVector(dir,base/s.zoom)
    ctrl.update()
    objects.updateGround(settings,s.step>3.8||unbox)
    invalidate()
  }
  pose()
  const unsubscribe=useStudio.subscribe((s,prev)=>{
    if(s.step!==prev.step||s.lid!==prev.lid)pose()
    else if(s.zoom!==prev.zoom&&Math.abs(distance.current/ctrl.getDistance()-s.zoom)>.013){
      const dir=camera.position.clone().sub(ctrl.target).normalize()
      camera.position.copy(ctrl.target).addScaledVector(dir,distance.current/s.zoom)
      ctrl.update();invalidate()
    }
  })
  expose({
   capture:(scale,transparent)=>capture(gl,scene,camera,get().doc,scale,transparent),
   glb:()=>exportModel(objects.root),
   turntable:(signal,report)=>recordTurn(gl,scene,camera,ctrl.target.clone(),get().doc,signal,report)
  })
  return ()=>{unsubscribe();expose()}
 },[net,objects,aspect,box,camera,ctrl,unbox,layout,compact,camKey,settings,gl,scene,invalidate])
 useEffect(()=>{ctrl.autoRotate=spin&&view!=='flat';ctrl.autoRotateSpeed=2.8;invalidate()},[spin,view,ctrl,invalidate])
 useFrame((_,dt)=>{
  const goal=desired.current
  if(goal){
   const sph=new T.Spherical().setFromVector3(camera.position.clone().sub(ctrl.target))
   const da=Math.atan2(Math.sin(goal.theta-sph.theta),Math.cos(goal.theta-sph.theta))
   const db=goal.phi-sph.phi
   const fraction=1-Math.exp(-Math.min(dt,.08)*15)
   sph.theta+=da*fraction;sph.phi+=db*fraction
   camera.position.setFromSpherical(sph).add(ctrl.target)
   if(Math.abs(da)+Math.abs(db)<.003)desired.current=null
   invalidate()
  }
  ctrl.update(Math.min(.1,dt))
  if(selection.current)projectSelection(selection.current,objects.root,camera,net,size.width,size.height)
  if(ctrl.autoRotate)invalidate()
 })
 const choose=(event:ThreeEvent<MouseEvent>)=>{
  if(event.delta>4||event.button!==0||get().busy)return
  const value=event.object.userData
  if(value.panel===undefined)return
  const o=net.panels[value.panel]
  if(!o?.face||!event.uv)return
  event.stopPropagation()
  const side=value.side as Side
  const hit=layerAt(doc,o,side,(side==='inside'?1-event.uv.x:event.uv.x)*o.w,(1-event.uv.y)*o.h)
  pickFace(o.face,hit??null,side)
 }
 return <>
  <hemisphereLight args={['#fffefd','#e5e2f3',1.92]}/>
  <directionalLight position={[(settings.light-66)*.037,1.3,1.62]} intensity={2.1} color="#fffcf6"/>
  <directionalLight position={[.75,1.8,-1]} intensity={.61} color="#eeefff"/>
  <primitive object={objects.root} dispose={null} onClick={choose}/>
  <primitive object={objects.floor} dispose={null}/>
 </>
}
function Background(){
 const ref=useRef<HTMLCanvasElement>(null)
 const settings=useStudio(s=>s.doc.scene)
 useLayoutEffect(()=>{
  const el=ref.current!
  function resize(){
   const w=el.clientWidth,h=el.clientHeight
   if(!w||!h)return
   el.width=w;el.height=h
   paintBackground(el.getContext('2d')!,get().doc,w,h)
  }
  const obs=new ResizeObserver(resize);obs.observe(el);resize()
  return ()=>obs.disconnect()
 },[settings])
 return <canvas className="stage-background" ref={ref} aria-hidden/>
}
function Fallback(){
 return <div className="stage-error"><Box size={30}/><b>이 환경에서 3D를 시작할 수 없습니다.</b><p>브라우저의 그래픽 가속을 확인하거나 전개도에서 편집해 주세요.</p><button className="primary" onClick={()=>ui({view:'flat'})}>전개도 열기</button></div>
}
class Boundary extends Component<{children:ReactNode},{error:boolean}>{
 state={error:false}
 static getDerivedStateFromError(){return {error:true}}
 render(){return this.state.error?<Fallback/>:this.props.children}
}
export default function Stage({net}:{net:Net}){
 const sim=useStudio(s=>s.sim)
 const selection=useRef<SVGPolygonElement>(null)
 const [lost,setLost]=useState(false)
 return <div className="stage" data-testid="stage" style={{filter:simFilters[sim]}} onContextMenu={e=>e.preventDefault()}>
  <Background/>
  <Boundary>
  {lost?<Fallback/>:<Canvas frameloop="demand" dpr={[1,2]} fallback={<Fallback/>}
   camera={{position:[220,120,440],fov:27,near:.35,far:90000}}
   flat gl={{antialias:true,alpha:true,powerPreference:'high-performance'}}
   onCreated={({gl})=>{gl.domElement.setAttribute('aria-label','3D 패키지 목업');gl.domElement.addEventListener('webglcontextlost',()=>setLost(true),{once:true})}}
  ><StageContent net={net} selection={selection}/></Canvas>}
  </Boundary>
  <svg aria-hidden style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}}>
   <polygon ref={selection} fill="none" stroke="#7754ff" strokeWidth={1.5} strokeLinejoin="round" style={{filter:'drop-shadow(0 0 1px #fff)'}}/>
  </svg>
 </div>
}
