import {useEffect, useRef, useState,type ReactNode} from 'react'
import {Box,Check,ChevronLeft,CircleHelp,CloudCheck,CloudOff,Download,FolderOpen,GalleryVerticalEnd,ImagePlus,Layers3,Moon,Palette,PanelLeftOpen,PencilLine,PrinterCheck,Redo2,Save,Sun,Undo2,Wallpaper,X} from 'lucide-react'
import {change,notify,selectTool,show,toggleTheme,travel,ui,useStudio} from '../state/studio'
import {saveNow} from '../state/db'
import type {Tool} from '../core/types'
import {IconButton,Dialog} from './common'
const tools:[Tool,typeof Box,string,string][]=[
 ['box',Box,'패키지','패키지 설정'],['templates',GalleryVerticalEnd,'템플릿','디자인 템플릿'],['design',Palette,'디자인','면 디자인'],
 ['media',ImagePlus,'업로드','이미지 업로드'],['scene',Wallpaper,'장면','장면 설정'],['print',PrinterCheck,'인쇄','인쇄 검토'],['versions',Layers3,'시안','시안 비교']
]
function Title(){
 const title=useStudio(s=>s.doc.title)
 const [editing,set]=useState(false)
 const [text,write]=useState(title)
 const input=useRef<HTMLInputElement>(null)
 function commit(){
  const value=text.trim()
  if(value&&value!==title)change({title:value})
  set(false)
 }
 useEffect(()=>{if(editing)input.current?.select()},[editing])
 return editing?<input ref={input} aria-label="프로젝트 이름" className="title-input" maxLength={80} value={text} onChange={e=>write(e.target.value)}
  onBlur={commit} onKeyDown={e=>{if(e.nativeEvent.isComposing)return;if(e.key==='Enter')commit();if(e.key==='Escape'){e.stopPropagation();set(false)}}}/>:
  <button className="project-title" title="프로젝트 이름 바꾸기" onClick={()=>{write(title);set(true)}}><span>{title}</span><PencilLine/></button>
}
export function Header(){
 const status=useStudio(s=>s.saved),past=useStudio(s=>!!s.past.length),future=useStudio(s=>!!s.future.length)
 const text={saved:'저장됨',saving:'저장 중',error:'저장 실패',dirty:'수정됨',loading:'불러오는 중'}[status]
 return <header className="app-header">
  <button className="brand" title="내 프로젝트 열기" onClick={()=>show('projects')}><img src="./foldly.svg" alt=""/>Foldly</button>
  <i className="divider"/>
  <Title/>
  <button className={'save-status '+status} aria-label="지금 저장" title="이 브라우저에 저장 · Ctrl+S" onClick={async()=>{if(await saveNow())notify('이 브라우저에 저장했습니다.')}}>
  {status==='saved'?<CloudCheck/>:status==='error'?<CloudOff/>:<Save/>}<span>{text}</span></button>
  <div className="header-spacer"/>
  <div className="row undo-actions">
   <IconButton label="실행 취소 (Ctrl+Z)" disabled={!past} onClick={()=>travel(true)}><Undo2/></IconButton>
   <IconButton label="다시 실행 (Ctrl+Shift+Z)" disabled={!future} onClick={()=>travel(false)}><Redo2/></IconButton>
  </div>
  <i className="divider"/>
  <button className="project-link" aria-label="내 프로젝트" onClick={()=>show('projects')}><FolderOpen/><span>내 프로젝트</span></button>
  <button className="primary export-cta" onClick={()=>show('export')}><Download/><span>내보내기</span></button>
 </header>
}
export function Rail(){
 const tool=useStudio(s=>s.tool),mode=useStudio(s=>s.mode),panel=useStudio(s=>s.panel)
 return <nav className="tool-rail" aria-label="편집 도구">
  {tools.map(([id,Icon,n,title])=><button key={id} aria-pressed={panel&&tool===id} onClick={()=>selectTool(id)} title={title}><Icon/><span>{n}</span></button>)}
  <div className="rail-end">
   <IconButton label={mode==='light'?'다크 모드':'라이트 모드'} onClick={toggleTheme}>{mode==='light'?<Moon/>:<Sun/>}</IconButton>
   <IconButton label="도움말 및 단축키" onClick={()=>show('help')}><CircleHelp/></IconButton>
  </div>
 </nav>
}
export function Panel({children}:{children:ReactNode}){
 const tool=useStudio(s=>s.tool),panel=useStudio(s=>s.panel),selected=useStudio(s=>s.selected)
 const content=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(content.current)content.current.scrollTop=0},[tool,selected])
 if(!panel)return <IconButton label="패널 열기" className="restore-panel" onClick={()=>ui({panel:true})}><PanelLeftOpen/></IconButton>
 return <aside className="property-panel">
  <div className="panel-head"><h2>{tools.find(([id])=>id===tool)?.[3]}</h2>
  <IconButton label="패널 접기" onClick={()=>ui({panel:false})}><ChevronLeft/></IconButton></div>
  <div className="panel-scroll" ref={content}>{children}</div>
 </aside>
}
export function Toast(){
 const value=useStudio(s=>s.toast)
 useEffect(()=>{
  if(!value)return
  const t=setTimeout(()=>ui({toast:null}),value.error?5400:2600)
  return ()=>clearTimeout(t)
 },[value])
 return value?<div className={'toast'+(value.error?' failure':'')} role="status">{!value.error&&<Check size={16}/>}{value.text}<IconButton label="알림 닫기" onClick={()=>ui({toast:null})}><X/></IconButton></div>:null
}
export function Help(){
 return <Dialog title="빠른 사용법">
  <h3>패키지 디자인</h3>
  <ol className="guide">
   <li>패키지에서 구조와 크기를 정하거나 템플릿을 적용합니다.</li>
   <li>3D에서 글자나 그림을 누르면 레이어를 바로 편집합니다. 면의 빈 곳을 누르면 배경을 바꿀 수 있습니다.</li>
   <li>분할 보기에서 요소를 드래그합니다. 모서리로 크기를 조절하고 원형 핸들로 회전합니다.</li>
   <li>인쇄 검토 후 내보내기에서 목업과 도면을 저장합니다.</li>
  </ol>
  <h3>단축키</h3>
  {['마우스 드래그|3D 회전','휠 또는 두 손가락|3D 확대·축소','오른쪽 버튼 드래그|이동','Ctrl + S|저장','Ctrl + Z / Ctrl + Shift + Z|취소 / 다시 실행','Ctrl + D|레이어 복제','방향키 / Shift + 방향키|레이어 이동','Delete|레이어 삭제','1 / 2 / 3|3D / 분할 / 전개도','F|집중 모드','Esc|닫기 또는 선택 해제'].map(row=>{
   const [key,n]=row.split('|');return <div key={n} className="field-row"><span>{n}</span><kbd>{key}</kbd></div>
  })}
  <p className="helper">프로젝트는 이 기기의 브라우저에 자동 저장됩니다. 장기 보관에는 JSON 파일을 사용하세요.</p>
 </Dialog>
}
