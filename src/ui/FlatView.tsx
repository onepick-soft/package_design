import {useEffect,useRef,useState,type PointerEvent as RPointer} from 'react'
import {Focus,Grid2X2,Maximize2,ScanLine,Tag} from 'lucide-react'
import {simFilters} from '../art/background'
import {layerAt,layerBox,panelCanvas} from '../art/paint'
import {stock} from '../core/catalog'
import {lines,localSize,outline,toLocal,toPanel,type Net,type Panel,type Point} from '../core/net'
import {clamp,faceNames,round,type Layer,type Project,type Side} from '../core/types'
import {get,layerOf,pickFace,setLayer,ui,useStudio} from '../state/studio'
import {IconButton,Zoom} from './common'
import {SideSwitch} from './DesignPanel'

function PrintFace({p,o,net,side}:{p:Project;o:Panel;net:Net;side:Side}){
 const ref=useRef<HTMLCanvasElement>(null)
 const face=o.face&&p.design[side].faces[o.face]
 const full=p.design[side].full
 useEffect(()=>{
   const cv=ref.current!,source=panelCanvas(p,net,o,side)
   cv.width=source.width;cv.height=source.height;cv.getContext('2d')!.drawImage(source,0,0)
 },[o,net,side,face,full,p.box.paper])
 return <foreignObject x="0" y="0" width={o.w} height={o.h} pointerEvents="none">
  <canvas ref={ref} style={{display:'block',width:'100%',height:'100%'}}/>
 </foreignObject>
}
function Selection({l,o,p,k}:{l:Layer;o:Panel;p:Project;k:number}){
 const {w,h}=localSize(o),box=layerBox(l,w,h,p.assets)
 const [x,y]=toPanel(o,box.cx,box.cy)
 const a=box.width*.5,b=box.height*.5
 return <g transform={'translate('+x+' '+y+') rotate('+(l.rotation+o.turn)+')'} className="selection" stroke="#6844f6" strokeWidth={1.5*k}>
  <rect x={-a} y={-b} width={a*2} height={b*2} fill="transparent" data-drag="move"/>
  {!l.locked&&<>
   {[-1,1].map(dx=>[-1,1].map(dy=><rect key={dx+','+dy} x={dx*a-4*k} y={dy*b-4*k} width={8*k} height={8*k} rx={k*1.6} data-drag="resize" fill="white"/>))}
   <line x1="0" x2="0" y1={-b} y2={-b-20*k} pointerEvents="none"/>
   <circle cx="0" cy={-b-20*k} r={5*k} fill="white" data-drag="rotate"/>
  </>}
 </g>
}
type Drag={sx:number;sy:number;mode:string;pan:Point;matrix:DOMMatrix; o?:Panel;l?:Layer;from?:Point}
export function FlatView({net,warning=[]}:{net:Net;warning?:number[]}){
 const ref=useRef<SVGSVGElement>(null),drag=useRef<Drag|null>(null)
 const [pan,setPan]=useState<Point>([0,0]),[px,setPx]=useState(1)
 const p=useStudio(s=>s.doc),side=useStudio(s=>s.side),face=useStudio(s=>s.face),l=useStudio(layerOf)
 const zoom=useStudio(s=>s.netZoom),guides=useStudio(s=>s.guides),labels=useStudio(s=>s.labels),safety=useStudio(s=>s.safety)
 const sim=useStudio(s=>s.sim),artVisible=useStudio(s=>s.artVisible),isolate=useStudio(s=>s.isolate)
 const target=net.panels.find(o=>o.face===face)??net.panels[0]
 const b=isolate?{x:target.x,y:target.y,width:target.w,height:target.h}:net.bounds
 const vw=b.width*1.14/zoom,vh=b.height*1.14/zoom
 const vx=b.x+(b.width-vw)/2-pan[0],vy=b.y+(b.height-vh)/2-pan[1]
 const panels=isolate?[target]:net.panels
 function reset(){setPan([0,0]);ui({netZoom:1})}
 useEffect(()=>{setPan([0,0])},[isolate,p.box.model,isolate?face:null])
 useEffect(()=>{
  const svg=ref.current!
  const resize=()=>{const r=svg.getBoundingClientRect();if(r.width&&r.height)setPx(Math.max(vw/r.width,vh/r.height))}
  const obs=new ResizeObserver(resize);obs.observe(svg);resize()
  return ()=>obs.disconnect()
 },[vw,vh])
 useEffect(()=>{
   const svg=ref.current!
   function wheel(e:WheelEvent){
    e.preventDefault()
    const next=clamp(get().netZoom*Math.exp(-.0015*e.deltaY),.55,6)
    const m=svg.getScreenCTM()
    if(m){
     const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse())
     const ratio=1-get().netZoom/next
     setPan(prev=>[prev[0]-(point.x-vx-vw/2)*ratio,prev[1]-(point.y-vy-vh/2)*ratio])
    }
    ui({netZoom:next})
   }
   svg.addEventListener('wheel',wheel,{passive:false})
   return ()=>svg.removeEventListener('wheel',wheel)
 },[vx,vy,vw,vh])
 function down(e:RPointer<SVGSVGElement>){
  const svg=ref.current!,matrix=svg.getScreenCTM()?.inverse()
  if(!matrix)return
  const elem=(e.target as Element).closest<SVGGElement>('[data-panel]')
  const o=elem&&net.panels[Number(elem.dataset.panel)]
  const data:Drag={sx:e.clientX,sy:e.clientY,pan,mode:'pan',matrix}
  if(o&&o.face&&e.button===0&&!e.altKey){
   const start=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix)
   const x=start.x-o.x,y=start.y-o.y
   const action=(e.target as SVGElement).dataset.drag
   const hit=action?l?.id:artVisible?layerAt(p,o,side,x,y):null
   const item=p.design[side].faces[o.face].layers.find(v=>v.id===hit)
   if(item&&!item.locked){
    data.l=item;data.o=o;data.mode=action||'move';data.from=toLocal(o,x,y)
   }
   pickFace(o.face,hit??null,side)
  }
  drag.current=data
  svg.setPointerCapture(e.pointerId)
 }
 function move(e:RPointer<SVGSVGElement>){
  if(!drag.current)return
  const {sx,sy,mode,matrix,o,l,from,pan:base}=drag.current
  const x=e.clientX-sx,y=e.clientY-sy
  if(Math.hypot(x,y)<2)return
  if(mode==='pan'){setPan([base[0]+x*matrix.a,base[1]+y*matrix.d]);return}
  if(!l||!o||!from)return
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix)
  const [a,b]=toLocal(o,point.x-o.x,point.y-o.y)
  const {w,h}=localSize(o)
  const cx=w*l.x/100,cy=h*l.y/100
  if(mode==='move'){
   const snap=(n:number)=>round(clamp(Math.abs(n-50)<.7?50:n,-100,200))
   setLayer({x:snap(l.x+(a-from[0])*100/w),y:snap(l.y+(b-from[1])*100/h)},'move',l.id)
  }else if(mode==='resize'){
   const factor=Math.hypot(a-cx,b-cy)/Math.max(.001,Math.hypot(from[0]-cx,from[1]-cy))
   setLayer({size:round(clamp(l.size*factor,.5,l.kind==='text'?100:220))},'resize',l.id)
  }else if(mode==='rotate'){
   const angle=Math.atan2(b-cy,a-cx)*180/Math.PI+90
   setLayer({rotation:Math.round(angle>180?angle-360:angle)},'rotate',l.id)
  }
 }
 return <div className="flat-space" data-testid="flat-space">
  <div className="flat-controls row">
   <SideSwitch/>
   <div className="row flat-toggles">
    <IconButton label="도안 표시" active={artVisible} onClick={()=>ui({artVisible:!artVisible})}><Grid2X2/></IconButton>
    <IconButton label="칼선 표시" active={guides} onClick={()=>ui({guides:!guides})}><ScanLine/></IconButton>
    <IconButton label="면 이름" active={labels} onClick={()=>ui({labels:!labels})}><Tag/></IconButton>
    <IconButton label={isolate?'전체 도면':'선택한 면 확대'} active={isolate} onClick={()=>{reset();ui({isolate:!isolate})}}>{isolate?<Maximize2/>:<Focus/>}</IconButton>
   </div>
  </div>
  <svg ref={ref} viewBox={[vx,vy,vw,vh].join(' ')} aria-label="패키지 전개도" role="img" className="dieline" style={{filter:simFilters[sim]}}
   onPointerDown={down} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null}} onContextMenu={e=>e.preventDefault()}>
   <defs>
   <pattern id="hatch" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3 L3 0" stroke="#aaa9b5" strokeWidth=".42"/></pattern>
   {panels.map(o=><clipPath key={o.id} id={'panel-'+o.id}><path d={outline(o)} clipRule="evenodd"/></clipPath>)}
   </defs>
   {guides&&panels.map(o=><path key={o.id} transform={'translate('+o.x+' '+o.y+')'} d={outline(o)} fill="none" stroke="#bbd8ff" strokeLinejoin="round" strokeWidth={6}/>)}
   {panels.map(o=>{
    const active=o.face===face
    const hasIssue=warning.includes(o.id)
    const name=o.face?faceNames[o.face]:o.part==='glue'?'풀칠':''
    return <g key={o.id} data-panel={o.id} data-face={o.face} className={o.face?'editable':''} transform={'translate('+o.x+' '+o.y+')'}>
     <g clipPath={'url(#panel-'+o.id+')'}>
      <rect width={o.w} height={o.h} fill={artVisible?stock[p.box.paper].color:'white'}/>
      {artVisible&&(o.face||p.design[side].full)&&<PrintFace p={p} o={o} net={net} side={side}/>}
      {guides&&o.part==='glue'&&<rect width={o.w} height={o.h} fill="url(#hatch)"/>}
      {guides&&safety&&o.face&&Math.min(o.w,o.h)>6&&<rect x={3} y={3} width={o.w-6} height={o.h-6} fill="none" stroke="#159a86" strokeWidth={.85*px} strokeDasharray={3*px+' '+2*px} pointerEvents="none"/>}
     </g>
     {(active||hasIssue)&&<path d={outline(o)} stroke={hasIssue?'#fb613d':'#6844f6'} strokeWidth={2.5*px} fill="none" pointerEvents="none"/>}
     {labels&&name&&!isolate&&<text fontSize={Math.min(10*px,o.w/name.length*.86,o.h*.23)} x={o.w/2} y={Math.min(13*px,o.h/2)} fill="#34354a" fontWeight={670} stroke="white" strokeWidth={3*px} paintOrder="stroke" textAnchor="middle" pointerEvents="none">{name}</text>}
     {active&&l&&artVisible&&!l.hidden&&<Selection l={l} o={o} p={p} k={px}/>}
    </g>
   })}
   {guides&&!isolate&&<g pointerEvents="none" fill="none">
    <path d={lines(net.cut)} stroke={p.scene.cutColor} strokeWidth={px}/>
    <path d={lines(net.crease)} stroke="#ef475f" strokeWidth={1.1*px} strokeDasharray={5*px+' '+3*px}/>
   </g>}
  </svg>
  <div className="net-caption row"><b>{isolate?faceNames[face]+' · ':''}{round(b.width)} × {round(b.height)} mm</b>
    <Zoom value={zoom} onChange={netZoom=>ui({netZoom})} onReset={reset} min={.55} max={6}/>
  </div>
  <div className="legend row">
   <span>재단</span><span>접지</span><span>도련 3mm</span><button onClick={()=>ui({safety:!safety})} aria-pressed={safety}>안전 3mm</button>
  </div>
 </div>
}
