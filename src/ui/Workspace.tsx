import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {Box,ChevronLeft,ChevronRight,Columns2,Expand,Focus,Grid2X2,GripVertical,Minimize,MousePointer2,PackageOpen,Pause,Play,Rotate3D,RotateCcw,Scan,SkipBack,SkipForward,X} from 'lucide-react'
import {FlatView} from './FlatView'
import {IconButton,Segments,Zoom} from './common'
import {animateTimeline,get,isCompact,pickFace,resetView,setScene,setView,stepTo,togglePlay,ui,useStudio} from '../state/studio'
import {clamp,faceNames,mmLabel,type Face,type Side} from '../core/types'
import {availableFaces,models,modelSteps,unboxSteps} from '../core/catalog'
import {type Net,localSize} from '../core/net'
import {faceThumb} from '../art/paint'
import {uploadFile} from './DesignPanel'
import {simulationNames} from '../art/background'
const Stage=lazy(()=>import('../three/Stage'))

function FaceThumb({net,face,side}:{net:Net;face:Face;side:Side}){
 const ref=useRef<HTMLCanvasElement>(null)
 const f=useStudio(s=>s.doc.design[side].faces[face])
 const o=net.panels.find(p=>p.face===face)
 useEffect(()=>{
  if(!o)return
  const {w,h}=localSize(o)
  const source=faceThumb(get().doc,side,face,w,h,120)
  const el=ref.current!
  el.width=source.width;el.height=source.height
  el.getContext('2d')!.drawImage(source,0,0)
 },[side,face,f,o])
 return <canvas ref={ref} aria-hidden/>
}
function FaceStrip({net}:{net:Net}){
 const current=useStudio(s=>s.face),side=useStudio(s=>s.side)
 const isEditing=useStudio(s=>s.tool==='design'||s.tool==='media')
 const model=useStudio(s=>s.doc.box.model)
 return <div className="face-strip floating" role="group" aria-label="면 바로 편집">
  {availableFaces(model).map(key=><button key={key} aria-label={faceNames[key]+' 편집'} title={faceNames[key]+' 편집'} aria-pressed={current===key&&isEditing}
  onClick={()=>{ui({step:4,lid:side==='inside'?90:0});pickFace(key,null,side,true)}}>
   <div className="mini-face"><FaceThumb net={net} side={side} face={key}/></div><span>{faceNames[key]}</span>
  </button>)}
 </div>
}
function Playback(){
 const model=useStudio(s=>s.doc.box.model)
 const spinning=useStudio(s=>s.spin),playing=useStudio(s=>s.playing),unbox=useStudio(s=>s.unbox)
 const step=useStudio(s=>s.step),lid=useStudio(s=>s.lid)
 const [expanded,timeline]=useState(false)
 const open=unbox||expanded||step!==4||playing
 useEffect(()=>{if(playing)return animateTimeline()},[playing])
 const names=unbox?unboxSteps:modelSteps[model]
 return <div className="playback floating">
  {open&&<div className="timeline">
   <div className="row between timeline-title"><b>{unbox?'언박싱':'접기 과정'}</b>
    <span>{Math.floor(step)+1} / 5 · {names[Math.floor(step)]}</span>
    <IconButton label="단계 닫기" onClick={()=>{timeline(false);ui({unbox:false});stepTo(4)}}><X/></IconButton>
   </div>
   <input aria-label="조립 단계" type="range" min="0" max="4" step=".01" value={step} style={{'--amount':step*25+'%'} as React.CSSProperties}
   onChange={e=>stepTo(e.target.valueAsNumber)}/>
   <div className="row timeline-buttons">
    <IconButton label="처음 단계" onClick={()=>stepTo(0)}><SkipBack/></IconButton>
    <IconButton label="이전 단계" disabled={step<=0} onClick={()=>stepTo(Math.ceil(step)-1)}><ChevronLeft/></IconButton>
    <IconButton className="play-main" label={playing?'일시정지':'재생'} onClick={togglePlay}>{playing?<Pause/>:<Play/>}</IconButton>
    <IconButton label="다음 단계" disabled={step>=4} onClick={()=>stepTo(Math.floor(step)+1)}><ChevronRight/></IconButton>
    <IconButton label="마지막 단계" onClick={()=>stepTo(4)}><SkipForward/></IconButton>
   </div>
  </div>}
  {!unbox&&<div className="row lid-control">
   <button className="fold-button" title="접기 과정 재생" onClick={()=>{if(!open){timeline(true);togglePlay()}else{timeline(false);stepTo(4)}}}>
    {open?<X/>:<Play/>}<span>{open?'닫기':'접기 재생'}</span>
   </button><i className="divider"/>
   <label className="row"><PackageOpen/><span>{model==='sleeve'?'트레이 열기':'뚜껑 열기'}</span>
    <input type="range" aria-label="열기 비율" min="0" max="100" value={lid} style={{'--amount':lid+'%'} as React.CSSProperties}
     onChange={e=>ui({playing:false,lid:e.target.valueAsNumber,step:4})}/>
    <output>{lid}%</output>
   </label>
   <i className="divider"/>
   <IconButton label={spinning?'회전 중지':'자동 회전'} active={spinning} onClick={()=>ui({spin:!spinning,playing:false})}><Rotate3D/></IconButton>
  </div>}
 </div>
}
function CanvasTools(){
 const view=useStudio(s=>s.view),grid=useStudio(s=>s.doc.scene.grid),focus=useStudio(s=>s.focus)
 return <div className="viewport-bar">
   <Segments value={view} label="작업 화면" onChange={setView} className="view-switch floating" items={[
    ['3d',<><Box/>3D 목업</>],['split',<><Columns2/>분할 보기</>],['flat',<><Scan/>전개도</>]]}/>
   <div className="view-tools row">
    {view!=='flat'&&<IconButton label="바닥 격자" active={grid} onClick={()=>setScene({grid:!grid})}><Grid2X2/></IconButton>}
    <IconButton label={focus?'집중 모드 종료':'집중 모드'} onClick={()=>ui({focus:!focus})}>{focus?<Minimize/>:<Expand/>}</IconButton>
   </div>
 </div>
}
function Status(){
 const box=useStudio(s=>s.doc.box),view=useStudio(s=>s.view)
 const zoom=useStudio(s=>s.zoom)
 return <footer className="workspace-status">
  <div className="row"><Box size={15}/><span className="model-status">{models[box.model].name}</span><i className="divider"/>{mmLabel(box.size)}</div>
  <div className="hint row"><MousePointer2 size={13}/>{view==='flat'?'드래그로 이동 · 휠로 확대':'드래그로 회전 · 면을 클릭해 편집'}</div>
  {view!=='flat'?<div className="row"><Zoom value={zoom} onChange={zoom=>ui({zoom})} onReset={resetView}/><i className="divider"/><IconButton label="시점 초기화" onClick={resetView}><RotateCcw/></IconButton></div>
   :<span className="print-note">실제 제작 전 인쇄소와 최종 칼선을 확인하세요.</span>}
 </footer>
}
export function Workspace({net,warning}:{net:Net;warning:number[]}){
 const view=useStudio(s=>s.view),split=useStudio(s=>s.split),sim=useStudio(s=>s.sim)
 const ref=useRef<HTMLDivElement>(null)
 const [dropping,setDropping]=useState(false)
 return <main className={'workspace mode-'+view}
  onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();setDropping(true)}}}
  onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))setDropping(false)}}
  onDrop={e=>{e.preventDefault();setDropping(false);const f=e.dataTransfer.files[0];if(f)void uploadFile(f)}}>
   <div className="work-area" ref={ref} style={{'--split':(split*100)+'%'} as React.CSSProperties}>
    <CanvasTools/>
    {view!=='3d'&&<FlatView net={net} warning={warning}/>}
    {view==='split'&&<div className="splitter" role="separator" aria-label="작업 영역 비율" tabIndex={0} aria-valuenow={Math.round(split*100)}
     onKeyDown={e=>{if(e.key.startsWith('Arrow')){e.preventDefault();ui({split:clamp(split+(['ArrowLeft','ArrowUp'].includes(e.key)?-.05:.05),.24,.76)})}}}
     onDoubleClick={()=>ui({split:.5})}
     onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
     onPointerMove={e=>{
       if(!e.currentTarget.hasPointerCapture(e.pointerId))return
       const b=ref.current!.getBoundingClientRect()
       ui({split:clamp(isCompact()?(e.clientY-b.top)/b.height:(e.clientX-b.left)/b.width,.24,.76)})
     }}><GripVertical size={15}/></div>}
    <div className="model-space" aria-hidden={view==='flat'}>
     <Suspense fallback={<div className="starting"><Box/>3D 준비 중</div>}><Stage net={net}/></Suspense>
     {view==='3d'&&<FaceStrip net={net}/>}
     {view!=='flat'&&<Playback/>}
    </div>
    {sim!=='normal'&&<button className="sim-badge" onClick={()=>ui({sim:'normal'})}>{simulationNames[sim]} 미리보기<X size={14}/></button>}
    {dropping&&<div className="drop-overlay"><Focus/>선택한 면에 이미지 추가</div>}
   </div>
   <Status/>
 </main>
}
