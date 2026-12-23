import {useEffect,useRef,useState} from 'react'
import {Copy,FolderOpen,Plus,Trash2,Upload} from 'lucide-react'
import {mmLabel} from '../core/types'
import {models} from '../core/catalog'
import {makeProject} from '../core/templates'
import {deleteProject,duplicateProject,listProjects,openProject,readProject,saveNow,type Summary} from '../state/db'
import {get,show,toggleTheme,useStudio} from '../state/studio'
import {Dialog,IconButton} from './common'

export function Projects(){
 const [items,set]=useState<Summary[]>([]),[error,report]=useState(''),[busy,lock]=useState(false)
 const [deleting,remove]=useState<string|null>(null)
 const ref=useRef<HTMLInputElement>(null)
 const current=useStudio(s=>s.doc.id),theme=useStudio(s=>s.mode)
 async function run(task:()=>Promise<void>,message='프로젝트를 처리할 수 없습니다. 저장 공간과 브라우저 권한을 확인해 주세요.'){
  report('');lock(true)
  try{await task()}catch{report(message)}finally{lock(false)}
 }
 async function refresh(){set(await listProjects())}
 useEffect(()=>{void run(async()=>{await saveNow();await refresh()})},[])
 return <Dialog title="내 프로젝트" desc="이 브라우저에 자동으로 저장된 프로젝트입니다." locked={busy} className="wide"
 footer={<><button className="quiet-link" onClick={toggleTheme}>{theme==='light'?'다크':'라이트'} 모드</button>
 <button className="quiet-link" onClick={()=>show('help')}>도움말</button>
 <button className="secondary" disabled={busy} onClick={()=>ref.current?.click()}><Upload/>JSON 가져오기</button>
 <button className="primary" disabled={busy} onClick={()=>run(async()=>{await openProject(makeProject(true))})}><Plus/>새 프로젝트</button></>}>
 <input type="file" hidden ref={ref} accept="application/json,.json" onChange={e=>{
  const file=e.target.files?.[0];e.target.value=''
  if(!file)return
  void run(async()=>{const {importData}=await import('../state/import');await openProject(await importData(file))},'가져오지 못했어요. Foldly에서 내보낸 JSON 파일인지 확인하세요.')
 }}/>
 {error&&<p className="error">{error}</p>}
 {get().saved==='error'&&<p className="error">현재 작업을 저장하지 못했습니다. 먼저 JSON으로 내보내세요.</p>}
 <div className="project-grid">
 {items.map(item=><div className="project-card" key={item.id}>
  <button className="project-open" disabled={busy} onClick={()=>item.id===current?show(null):run(async()=>{await openProject(await readProject(item.id))})}>
   <div><img src={item.thumb} alt={item.title}/>{item.id===current&&<span>작업 중</span>}</div>
   <strong>{item.title}</strong><small>{models[item.model].name} · {mmLabel(item.size)}</small>
  </button>
  {deleting===item.id?<div className="row"><span>삭제할까요?</span><button className="danger" onClick={()=>run(async()=>{await deleteProject(item.id);remove(null);await refresh()})}>삭제</button><button onClick={()=>remove(null)}>취소</button></div>:
  <div className="row">
   <small>{new Date(item.stamp).toLocaleDateString('ko-KR')}</small>
   <IconButton label="프로젝트 복제" disabled={busy} onClick={()=>run(async()=>{await duplicateProject(item.id);await refresh()})}><Copy/></IconButton>
   <IconButton label={item.id===current?'작업 중인 프로젝트':'프로젝트 삭제'} disabled={busy||item.id===current} onClick={()=>remove(item.id)}><Trash2/></IconButton>
  </div>}
 </div>)}
 </div>
 {!busy&&!items.length&&<p className="empty"><FolderOpen/> 저장된 프로젝트가 없습니다.</p>}
 </Dialog>
}
