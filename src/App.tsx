import {lazy,Suspense,useEffect,useMemo} from 'react'
import {createNet,type Net} from './core/net'
import {clamp} from './core/types'
import {inspect,type Finding} from './print/checks'
import {saveNow,watchChanges} from './state/db'
import {duplicateLayer,get,layerOf,notify,removeLayer,setLayer,setView,togglePlay,travel,ui,useStudio} from './state/studio'
import {Header,Help,Panel,Rail,Toast} from './ui/Chrome'
import {Workspace} from './ui/Workspace'
import {BoxPanel,CalculatorDialog,Models} from './ui/BoxPanel'
import {CodesDialog,DesignPanel,MediaPanel,uploadFile} from './ui/DesignPanel'
import {TemplatePanel} from './ui/Templates'
import {ScenePanel} from './ui/ScenePanel'
import {ProductionPanel} from './ui/ProductionPanel'
import {Projects} from './ui/Projects'
import {CompareDialog,ShelfDialog,VersionsPanel} from './ui/Versions'
const ExportDialog=lazy(()=>import('./ui/ExportDialog'))

function keyboard(e:KeyboardEvent){
 const s=get()
 if(e.isComposing||s.dialog||e.defaultPrevented)return
 const mod=e.ctrlKey||e.metaKey
 const key=e.key.toLowerCase()
 if(mod&&key==='s'){
  e.preventDefault();void saveNow().then(ok=>{if(ok)notify('저장했습니다.')});return
 }
 if((e.target as Element)?.closest('input,select,textarea,[contenteditable]'))return
 if(e.key==='Escape'){ui(s.focus?{focus:false}:s.selected?{selected:null}:{panel:false});return}
 if(mod&&(key==='z'||key==='y')){e.preventDefault();travel(key==='z'&&!e.shiftKey);return}
 if(mod&&key==='d'&&s.selected){e.preventDefault();duplicateLayer();return}
 if(mod||e.altKey)return
 if('123'.includes(key)&&key.length===1){setView((['3d','split','flat'] as const)[+key-1]);return}
 if(key==='f'){ui({focus:!s.focus});return}
 if(key===' '&&!((e.target as Element)?.closest('button'))&&s.view!=='flat'){e.preventDefault();togglePlay();return}
 const l=layerOf(s)
 if(!l||s.tool!=='design'||l.locked)return
 if(key==='delete'||key==='backspace'){e.preventDefault();removeLayer();return}
 const distance=e.shiftKey?5:.5
 if(key.startsWith('arrow')){
  e.preventDefault()
  const dx=key==='arrowright'?distance:key==='arrowleft'?-distance:0
  const dy=key==='arrowdown'?distance:key==='arrowup'?-distance:0
  setLayer({x:clamp(l.x+dx,-100,200),y:clamp(l.y+dy,-100,200)},'nudge')
 }
}
function paste(e:ClipboardEvent){
 if(get().dialog)return
 const file=e.clipboardData?.files[0]
 if(file&&file.type.startsWith('image/')){e.preventDefault();void uploadFile(file)}
}
function Panels({net,issues}:{net:Net;issues:Finding[]}){
 const tool=useStudio(s=>s.tool)
 switch(tool){
  case 'box':return <BoxPanel/>
  case 'templates':return <TemplatePanel/>
  case 'design':return <DesignPanel/>
  case 'media':return <MediaPanel/>
  case 'scene':return <ScenePanel/>
  case 'print':return <ProductionPanel net={net} issues={issues}/>
  case 'versions':return <VersionsPanel/>
 }
}
function Dialogs({net}:{net:Net}){
 const dialog=useStudio(s=>s.dialog)
 switch(dialog){
 case 'models':return <Models/>
 case 'calculator':return <CalculatorDialog/>
 case 'projects':return <Projects/>
 case 'codes':return <CodesDialog/>
 case 'compare':return <CompareDialog/>
 case 'shelf':return <ShelfDialog/>
 case 'help':return <Help/>
 case 'export':return <Suspense fallback={null}><ExportDialog net={net}/></Suspense>
 default:return null
 }
}
export default function App(){
 const doc=useStudio(s=>s.doc),panel=useStudio(s=>s.panel),focus=useStudio(s=>s.focus),mode=useStudio(s=>s.mode)
 const checking=useStudio(s=>s.tool==='print'&&s.panel)
 const side=useStudio(s=>s.side)
 const net=useMemo(()=>createNet(doc.box),[doc.box])
 const issues=useMemo(()=>checking?inspect(doc,net):[],[checking,doc,net])
 const warnings=issues.filter(i=>i.side===side).map(i=>i.panel)
 useEffect(()=>{document.documentElement.dataset.theme=mode},[mode])
 useEffect(()=>{document.title=doc.title+' · Foldly'},[doc.title])
 useEffect(()=>watchChanges(),[])
 useEffect(()=>{
  window.addEventListener('keydown',keyboard);window.addEventListener('paste',paste)
  return ()=>{window.removeEventListener('keydown',keyboard);window.removeEventListener('paste',paste)}
 },[])
 return <div className={'studio'+(!panel?' collapsed':'')+(focus?' focus':'')}>
  <svg width="0" height="0" style={{position:'absolute'}} aria-hidden><defs>
   <filter id="red-green" colorInterpolationFilters="sRGB"><feColorMatrix values=".57 .43 0 0 0 .56 .44 0 0 0 0 .24 .76 0 0 0 0 0 1 0"/></filter>
   <filter id="blue-yellow" colorInterpolationFilters="sRGB"><feColorMatrix values=".95 .05 0 0 0 0 .43 .57 0 0 0 .47 .53 0 0 0 0 0 1 0"/></filter>
  </defs></svg>
  <Header/><Rail/><Panel><Panels net={net} issues={issues}/></Panel>
  <Workspace net={net} warning={warnings}/>
  <Dialogs net={net}/><Toast/>
 </div>
}
