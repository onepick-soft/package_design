import {useEffect,useState} from 'react'
import {Camera,Columns2,RotateCcw} from 'lucide-react'
import {getStage} from '../three/capture'
import {prepare} from '../art/assets'
import {faceThumb} from '../art/paint'
import {templates} from '../core/templates'
import {snapshotVersion,versionsOf,type Version} from '../state/db'
import {change,get,notify,resetView,show,ui,useStudio} from '../state/studio'
import {Dialog,Segments,Select} from './common'
import {TemplatePreview} from './Templates'

function useVersions(){
 const id=useStudio(s=>s.doc.id)
 const [list,set]=useState<Version[]>([])
 async function refresh(){
  try{set(await versionsOf(id))}catch{notify('저장된 시안을 읽을 수 없어요.',true)}
 }
 useEffect(()=>{void refresh()},[id])
 return {list,refresh}
}
async function restore(v:Version){
 try{
  await prepare(v.doc.assets)
  change(v.doc)
  ui({face:'front',side:'outside',step:4,lid:0,unbox:false,playing:false,dialog:null});resetView()
  notify('시안 '+v.slot+'을 복원했습니다.')
 }catch{notify('시안을 복원할 수 없습니다.',true)}
}
function Card({v}:{v:Version}){
 return <div className="version-card">
  <img src={v.preview} alt={'시안 '+v.slot}/><div className="row between"><b>시안 {v.slot}</b><button className="text-action" onClick={()=>restore(v)}><RotateCcw size={14}/>복원</button></div>
  <small>{v.name||new Date(v.stamp).toLocaleString('ko-KR')}</small>
 </div>
}
export function VersionsPanel(){
 const {list,refresh}=useVersions()
 const favorites=useStudio(s=>s.favorites)
 const [memo,write]=useState(''),[slot,set]=useState('A'),[saving,busy]=useState(false)
 const replacing=list.some(v=>v.slot===slot)
 async function save(){
  busy(true)
  try{
   const preview=getStage().capture(1).toDataURL('image/webp',.87)
   await snapshotVersion(slot,memo,preview)
   write('');await refresh();notify('시안 '+slot+'을 저장했어요.')
   const next=['A','B','C'].find(k=>k!==slot&&!list.some(v=>v.slot===k))
   if(next)set(next)
  }catch{notify('3D 로딩과 저장 공간을 확인하세요.',true)}finally{busy(false)}
 }
 return <>
  <section className="section">
   <Segments label="저장 위치" value={slot} items={[[ 'A','시안 A'],['B','시안 B'],['C','시안 C']]} onChange={set}/>
   <textarea aria-label="시안 메모" placeholder="시안 메모 (선택)" maxLength={300} value={memo} onChange={e=>write(e.target.value)} rows={3}/>
   <button className="primary full" disabled={saving} onClick={save}><Camera/>시안 {slot} {replacing?'덮어쓰기':'저장'}</button>
   <button className="secondary full" disabled={list.length<2} onClick={()=>show('compare')}><Columns2/>나란히 비교</button>
   {list.map(v=><Card v={v} key={v.key}/>)}
  </section>
  <section className="section"><h3>무드보드</h3>
   {favorites.length?<div className="template-grid">{favorites.map(i=><div key={i}><TemplatePreview sample={templates[i]}/><small>{templates[i].brand}</small></div>)}</div>:<p className="helper">템플릿의 하트를 눌러 참고할 디자인을 모아 보세요.</p>}
  </section>
 </>
}
export function CompareDialog(){
 const {list}=useVersions()
 return <Dialog title="시안 비교" className="wide"><div className="comparison">{list.map(v=><Card v={v} key={v.key}/>)}</div></Dialog>
}
export function ShelfDialog(){
 const [distance,set]=useState('1'),[filter,mode]=useState('color')
 const [thumb]=useState(()=>{
  try{return getStage().capture(1).toDataURL('image/webp',.9)}
  catch{return faceThumb(get().doc,'outside','front',100,150).toDataURL()}
 })
 return <Dialog title="매대와 썸네일" desc="주변 제품 사이에서 브랜드와 문구가 읽히는지 살펴보세요." className="wide">
  <div className="row"><Select label="매대 거리" value={distance} values={[[ '1','가까이'],['.7','약 1 m'],['.34','약 3 m']]} onChange={set}/>
   <Segments label="채도" value={filter} items={[[ 'color','원본'],['gray','흑백'],['low','저채도']]} onChange={mode}/>
  </div>
  <div style={{filter:filter==='gray'?'grayscale(1)':filter==='low'?'saturate(.32)':'none'}}>
   <div className="shelf" style={{transform:'scale('+distance+')'}}>
    {[3,4,-1,5,7].map(n=>n<0?<img src={thumb} key={n} alt="내 제품"/>:<TemplatePreview key={n} sample={templates[n]}/>)}
   </div>
   <div className="thumb-sizes">{[200,100].map(size=><div key={size}><img src={thumb} alt={size+'px 목업'} style={{width:size,height:size}}/><small>{size} × {size} px</small></div>)}</div>
  </div>
 </Dialog>
}
