import {create} from 'zustand'
import {clamp,uid,type Asset,type Design,type DialogName,type Face,type Layer,type Packaging,type Project,type SceneConfig,type Side,type Sim,type Surface,type Tool,type Unit,type View} from '../core/types'
import {availableFaces} from '../core/catalog'
import {imageLayer,makeProject} from '../core/templates'

export interface UI {
 tool:Tool; panel:boolean; view:View; split:number; focus:boolean
 side:Side; face:Face; selected:string|null;unit:Unit
 dialog:DialogName|null;toast:{text:string;error:boolean;key:number}|null
 step:number;lid:number;playing:boolean;spin:boolean;unbox:boolean
 netZoom:number; zoom:number; cameraKey:number; cameraTarget:Face|'home'|'orbit'
 sim:Sim; guides:boolean; labels:boolean; safety:boolean; artVisible:boolean; isolate:boolean
 mode:'light'|'dark';favorites:number[];recent:string[]
 busy:string;deleteId:string
}
type SaveState='loading'|'dirty'|'saving'|'saved'|'error'
type Entry={doc:Project;face:Face;side:Side;selected:string|null}
interface Studio extends UI{
 doc:Project; past:Entry[];future:Entry[]; saved:SaveState;lastGroup:string;lastTime:number
}
function preferences<T>(key:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem('foldly:'+key)??'null')??fallback}catch{return fallback}
}
function rememberPreference(key:string,value:unknown){
 try{localStorage.setItem('foldly:'+key,JSON.stringify(value))}catch{/* Editing remains available in private mode. */}
}
export const isCompact=()=>typeof window!=='undefined'&&window.matchMedia('(max-width: 820px)').matches
const defaults=()=>({
 tool:'box' as const,panel:!isCompact(),view:'3d' as const,split:.5,focus:false,side:'outside' as const,face:'front' as const,
 selected:null,unit:'mm' as const,dialog:null,toast:null,step:4,lid:0,playing:false,spin:false,unbox:false,netZoom:1,zoom:1,
 cameraKey:0,cameraTarget:'home' as const,sim:'normal' as const,guides:true,labels:true,safety:true,artVisible:true,
 busy:'',deleteId:'',isolate:false
})
export const useStudio=create<Studio>(()=>({
 ...defaults(),doc:makeProject(),past:[],future:[],saved:'loading',lastGroup:'',lastTime:0,
 mode:preferences('mode','light'),favorites:preferences('favorites',[]),recent:preferences('recent',[])
}))
export const get=useStudio.getState
export const ui=(patch:Partial<UI>)=>useStudio.setState(patch)
export function notify(text:string,error=false){
 ui({toast:{text,error,key:Date.now()}})
}
export function show(dialog:DialogName|null){ui({dialog,playing:false,spin:false})}
export function toggleTheme(){
 const mode=get().mode==='light'?'dark':'light'
 ui({mode});rememberPreference('mode',mode)
}
export function favorite(id:number){
 const arr=get().favorites
 const favorites=arr.includes(id)?arr.filter(v=>v!==id):[...arr,id]
 ui({favorites});rememberPreference('favorites',favorites)
}
export function recordColor(color:string){
 const recent=[...new Set([color,...get().recent])].slice(0,8)
 ui({recent});rememberPreference('recent',recent)
}
function entry(s:Studio):Entry{
 return {doc:s.doc,side:s.side,face:s.face,selected:s.selected}
}
export function switchProject(doc:Project,saved:SaveState='dirty'){
 const s=get()
 useStudio.setState({...defaults(),cameraKey:s.cameraKey+1,doc,saved,past:[],future:[],lastGroup:'',lastTime:0})
}
// Changes are structurally shared. Slider drags and consecutive keystrokes form a single edit.
export function change(patch:Partial<Project>,group=''){
 const s=get(),now=Date.now()
 if(Object.entries(patch).every(([k,v])=>s.doc[k as keyof Project]===v))return
 const combine=group!==''&&s.lastGroup===group&&now-s.lastTime<800
 const doc={...s.doc,...patch}
 const face=availableFaces(doc.box.model).includes(s.face)?s.face:'front'
 const selected=doc.design[s.side].faces[face].layers.some(l=>l.id===s.selected)?s.selected:null
 useStudio.setState({doc,face,selected,lastTime:now,lastGroup:group,saved:'dirty',future:[],
 past:combine?s.past:[...s.past.slice(-59),entry(s)]})
}
export function travel(back:boolean){
 const s=get(),list=back?s.past:s.future,prev=list.at(-1)
 if(!prev)return
 useStudio.setState({...prev,
  past:back?list.slice(0,-1):[...s.past,entry(s)],
  future:back?[...s.future,entry(s)]:list.slice(0,-1),
  saved:'dirty',lastGroup:'',playing:false,spin:false,
  ...(prev.doc.box.model!==s.doc.box.model?{step:4,lid:0,unbox:false}:{})
 })
}
export const setBox=(patch:Partial<Packaging>,group='')=>change({box:{...get().doc.box,...patch}},group)
export const setScene=(patch:Partial<SceneConfig>,group='')=>change({scene:{...get().doc.scene,...patch}},group)
export function setView(view:View){ui({view,playing:false,spin:false,isolate:false,netZoom:1})}
export function resetView(){
 ui({zoom:1,netZoom:1,cameraKey:get().cameraKey+1,cameraTarget:'home',spin:false})
}
export function selectTool(tool:Tool,canToggle=true){
 const s=get()
 if(canToggle&&s.tool===tool&&s.panel){ui({panel:false});return}
 ui({tool,panel:true,focus:false,playing:false,spin:false,
  ...((tool==='scene'||tool==='box')&&s.view==='flat'?{view:'3d'}:{}),
  ...(tool==='print'&&s.view==='3d'?{view:isCompact()?'flat':'split'}:{}),
 })
}
export const surfaceOf=(s:Studio)=>s.doc.design[s.side].faces[s.face]
export const layerOf=(s:Studio)=>surfaceOf(s).layers.find(l=>l.id===s.selected)
export function pickFace(face:Face,selected:string|null=null,side:Side=get().side,aim=false){
 const s=get()
 ui({tool:'design',panel:true,focus:false,side,face,selected,playing:false,spin:false,
  ...(aim?{cameraTarget:face,cameraKey:s.cameraKey+1,zoom:1}:{}),
  ...(side==='inside'&&s.view==='3d'?{view:isCompact()?'flat':'split',lid:90,step:4}:{})
 })
}
export function setSide(side:Side){
 const s=get()
 ui({side,selected:null,playing:false,
 ...(side==='inside'?{lid:90,step:4,...(s.view==='3d'?{view:isCompact()?'flat':'split'}:{})}:{lid:0})})
}
export function updateDesign(value:Partial<Design>,group='',assets=get().doc.assets){
 const {doc,side}=get()
 change({design:{...doc.design,[side]:{...doc.design[side],...value}},assets},group)
}
export function setSurface(value:Partial<Surface>,group='',assets=get().doc.assets){
 const s=get(),all=s.doc.design[s.side].faces
 updateDesign({faces:{...all,[s.face]:{...all[s.face],...value}}},group?s.side+s.face+group:'',assets)
}
export function addLayer(layer:Layer,asset?:Asset){
 const s=get(),assets=asset?{...s.doc.assets,[asset.id]:asset}:s.doc.assets
 setSurface({layers:[...surfaceOf(s).layers,layer]},'',assets)
 pickFace(s.face,layer.id)
}
export function addImage(asset:Asset){
 addLayer(imageLayer(asset.id,asset.name),asset)
}
export function setLayer(patch:Partial<Layer>,group='',id=get().selected){
 const layers=surfaceOf(get()).layers
 if(!layers.some(l=>l.id===id))return
 setSurface({layers:layers.map(l=>l.id===id?{...l,...patch} as Layer:l)},group?id+group:'')
}
export function moveLayer(id:string,offset:number){
 const layers=[...surfaceOf(get()).layers]
 const i=layers.findIndex(l=>l.id===id),j=clamp(i+offset,0,layers.length-1)
 if(i<0||i===j)return
 const [layer]=layers.splice(i,1)
 layers.splice(j,0,layer)
 setSurface({layers})
}
export function removeLayer(id=get().selected){
 const surface=surfaceOf(get()),l=surface.layers.find(l=>l.id===id)
 if(!l||l.locked)return
 setSurface({layers:surface.layers.filter(l=>l.id!==id)})
}
export function duplicateLayer(){
 const l=layerOf(get())
 if(l)addLayer({...l,id:uid(),locked:false,x:clamp(l.x+4,0,100),y:clamp(l.y+4,0,100),name:l.name+' 복사본'})
}
export function stepTo(n:number){ui({playing:false,lid:0,step:clamp(n,0,4)})}
export function togglePlay(){
 const s=get()
 ui({playing:!s.playing,lid:0,step:s.step>=4?0:s.step,spin:false})
}
export function animateTimeline(){
 let last=performance.now(),frame=0
 function tick(now:number){
  const s=get()
  if(!s.playing)return
  const step=clamp(s.step+Math.max(0,now-last)/950,0,4)
  last=now;ui({step,playing:step<4})
  if(step<4)frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
 return ()=>cancelAnimationFrame(frame)
}
