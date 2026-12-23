import {useRef,useState} from 'react'
import {Archive,Box,Braces,Download,FileImage,FileText,Film,Image as ImageIcon,Scan, type LucideIcon} from 'lucide-react'
import {round,type Project,type Side} from '../core/types'
import type {Net} from '../core/net'
import {get,show,ui,useStudio} from '../state/studio'
import {getStage,asBlob} from '../three/capture'
import {pdfArt,pdfCut,zipInWorker} from '../print/client'
import {cutSvg,spec} from '../print/vector'
import {checkReport,inspect} from '../print/checks'
import {Dialog,Segments,Toggle} from './common'

function download(blob:Blob,title:string,ext:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=title.replace(/[<>:"/\\|?*]/g,'-')+'_'+ext
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function svg(net:Net,doc:Project,annotate:boolean){
 return new Blob([cutSvg(net,doc.scene.cutColor,annotate)],{type:'image/svg+xml;charset=utf-8'})
}
async function bundle(doc:Project,net:Net,report:(msg:string)=>void){
 const stage=getStage()
 report('목업과 검토 결과 준비 중')
 const mock=await asBlob(stage.capture(2))
 const cut=await pdfCut(net,doc.scene.cutColor)
 report('바깥면 도안 준비 중')
 const outside=await pdfArt(doc,net,'outside')
 report('안쪽면 도안 준비 중')
 const inside=await pdfArt(doc,net,'inside')
 report('전달 파일 압축 중')
 return zipInWorker({
  'cut.svg':svg(net,doc,false),'guides.svg':svg(net,doc,true),'cut.pdf':cut,
  'outside.pdf':outside,'inside.pdf':inside,'mockup.png':mock,
  'spec.txt':spec(doc,net),'checks.txt':checkReport(inspect(doc,net))
 })
}
const formats:[string,LucideIcon,string,string][]=[
 ['png',ImageIcon,'목업 이미지','PNG'],['webm',Film,'회전 영상','WebM'],['glb',Box,'3D 모델','GLB'],['svg',Scan,'벡터 전개도','SVG'],
 ['pdf',FileText,'칼선 도면','PDF'],['art',FileImage,'인쇄 도안','PDF'],['json',Braces,'프로젝트','JSON'],['zip',Archive,'전달 패키지','ZIP']
]
export default function ExportDialog({net}:{net:Net}){
 const [format,setFormat]=useState('png'),[scale,scaleTo]=useState('2')
 const [transparent,setTransparent]=useState(false),[annotate,setAnnotate]=useState(true)
 const [side,pick]=useState<Side>(get().side)
 const [error,fail]=useState(''),[done,complete]=useState(false)
 const record=useRef<AbortController|null>(null)
 const busy=useStudio(s=>s.busy),sim=useStudio(s=>s.sim)
 const dimensions=round(net.bounds.width)+' × '+round(net.bounds.height)+' mm'
 const report=(busy:string)=>ui({busy})
 const supported=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported('video/webm')
 async function save(){
  const doc=get().doc
  fail('');complete(false);report('파일 준비 중')
  try{
   let blob:Blob,name:string
   switch(format){
    case 'png':blob=await asBlob(getStage().capture(+scale,transparent));name='mockup.png';break
    case 'webm':record.current=new AbortController();blob=await getStage().turntable(record.current.signal,i=>report('회전 녹화 중 '+i+'%'));name='spin.webm';break
    case 'glb':blob=new Blob([await getStage().glb()],{type:'model/gltf-binary'});name='model.glb';break
    case 'json':blob=new Blob([JSON.stringify(doc)],{type:'application/json'});name='project.json';break
    case 'svg':blob=svg(net,doc,annotate);name='dieline.svg';break
    case 'pdf':blob=await pdfCut(net,doc.scene.cutColor);name='cut.pdf';break
    case 'art':blob=await pdfArt(doc,net,side);name=side+'.pdf';break
    case 'zip':blob=await bundle(doc,net,report);name='print.zip';break
    default:return
   }
   download(blob,doc.title,name);complete(true)
  }catch(e){
   if(e instanceof DOMException&&e.name==='AbortError')return
   fail(e instanceof Error?e.message:'파일을 생성하지 못했습니다.')
  }finally{report('');record.current=null}
 }
 return <Dialog title="내보내기" desc="원하는 형식으로 이 기기에 저장합니다." locked={!!busy} footer={<>
  {busy&&format==='webm'&&<button className="secondary" onClick={()=>record.current?.abort()}>녹화 취소</button>}
  {!busy&&<button className="secondary" onClick={()=>show(null)}>닫기</button>}
  <button className="primary" disabled={!!busy||format==='webm'&&!supported} onClick={save}><Download/>{busy||'다운로드'}</button></>}>
  <fieldset disabled={!!busy}>
  <div className="format-grid">{formats.map(([id,Icon,n,type])=>
    <button key={id} aria-pressed={format===id} onClick={()=>{setFormat(id);fail('');complete(false)}}><Icon/><strong>{n}</strong><small>{type}</small></button>
  )}</div>
  <div className="export-details">
   {format==='png'&&<>
    <Segments label="해상도" value={scale} items={[[ '1','1×'],['2','2×'],['4','4×']]} onChange={scaleTo}/>
    <Toggle label="투명 배경" checked={transparent} onChange={setTransparent}/>
    <small>현재 3D 시점과 배치를 사용합니다. 그림자와 격자는 장면 설정을 따릅니다.</small>
   </>}
   {format==='webm'&&<p>{supported?'현재 배치를 한 바퀴 회전하며 약 5초간 녹화합니다. MP4는 지원하지 않습니다.':'이 브라우저는 WebM 녹화를 지원하지 않습니다.'}</p>}
   {format==='glb'&&<p>현재 3D 제품과 배치를 텍스처가 포함된 GLB로 저장합니다. 배경과 격자는 제외됩니다.</p>}
   {format==='json'&&<p>치수, 디자인, 이미지, 장면 설정이 포함됩니다. 내 프로젝트에서 다시 열 수 있습니다.</p>}
   {format==='svg'&&<Toggle label="면 이름, 풀칠, 도련, 안전선 포함" checked={annotate} onChange={setAnnotate}/>}
   {format==='art'&&<Segments label="도안 방향" value={side} items={[[ 'outside','바깥면'],['inside','안쪽면']]} onChange={pick}/>}
   {format==='zip'&&<p>칼선 SVG·PDF, 가이드 SVG, 양면 도안 PDF, 목업 PNG, 사양서, 인쇄 검토 보고서를 압축합니다.</p>}
   {['svg','pdf','art','zip'].includes(format)&&<p>실물 크기 {dimensions} · 도련 3 mm 포함<br/>{['art','zip'].includes(format)?'도안 PDF는 최대 300 dpi의 래스터입니다. ':'재단선은 실선, 접는선은 빨간 점선입니다. '}실제 제작 전 인쇄소와 최종 칼선을 확인하세요.</p>}
   {sim!=='normal'&&<small>화면용 색상 필터는 내보내기에 적용되지 않습니다.</small>}
  </div>
  </fieldset>
  {error&&<p className="error" role="alert">{error}</p>}
  {done&&<p className="success" role="status">파일을 생성했습니다. 브라우저의 다운로드를 확인하세요.</p>}
 </Dialog>
}
