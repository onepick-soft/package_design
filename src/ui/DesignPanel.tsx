import {useEffect,useRef,useState,type DragEvent} from 'react'
import {ArrowDown,ArrowUp,ChevronLeft,Copy,Eye,EyeOff,Focus,ImagePlus,Layers,LockKeyhole,LockKeyholeOpen,Plus,QrCode,Shapes,Trash2,Type,Upload,X} from 'lucide-react'
import {availableFaces,stock} from '../core/catalog'
import {artKeys,faceNames,fontLabels,fonts,type ArtKey,type Asset,type Layer,type Pattern,type Treatment} from '../core/types'
import {artLayer,imageLayer,motifs,textLayer} from '../core/templates'
import {addImage,addLayer,duplicateLayer,get,layerOf,moveLayer,notify,removeLayer,setLayer,setSide,setSurface,show,surfaceOf,ui,updateDesign,useStudio} from '../state/studio'
import {readImage} from '../art/assets'
import {layerExtent} from '../art/paint'
import {createNet,localSize} from '../core/net'
import {paintMotif} from '../art/motifs'
import {ColorField,Dialog,IconButton,NumericInput,Palette,Range,Segments,Select,Toggle} from './common'

const swatches=['#ffffff','#191b20','#144837','#ff671f','#ffd343','#d4efbd','#9eb9f8','#745aed']
export function SideSwitch(){
 const side=useStudio(s=>s.side)
 return <Segments label="인쇄 방향" value={side} onChange={setSide} items={[[ 'outside','바깥면'],['inside','안쪽면']]}/>
}
export function FaceChoice(){
 const model=useStudio(s=>s.doc.box.model),face=useStudio(s=>s.face),side=useStudio(s=>s.side)
 const isolate=useStudio(s=>s.isolate),view=useStudio(s=>s.view)
 return <>
 <SideSwitch/>
 <div className="face-choice row">
  <Select label="편집할 면" value={face} values={availableFaces(model).map(k=>[k,faceNames[k]])} onChange={face=>{
    ui({face,selected:null,...(side==='outside'?{cameraTarget:face,cameraKey:get().cameraKey+1,step:4,lid:0,spin:false,playing:false}:{})})
   }}/>
   <button className="secondary slim" onClick={()=>ui({isolate:!(isolate&&view!=='3d'),netZoom:1,view:view==='3d'?'split':view})}>
    <Focus size={15}/>{isolate&&view!=='3d'?'전체 도면':'면 확대'}</button>
 </div>
 </>
}
function ArtIcon({art}:{art:ArtKey}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const ctx=ref.current!.getContext('2d')!
  ctx.clearRect(0,0,80,80);ctx.save()
  ctx.translate(40,40);ctx.scale(.072,.072);ctx.fillStyle='#6252c2'
  paintMotif(ctx,artLayer(art,50,70,art==='mandarin'?'#f77724':'#6252c2'))
  ctx.restore()
 },[art])
 return <canvas ref={ref} width={80} height={80}/>
}
function LayerList(){
 const f=useStudio(surfaceOf),selected=useStudio(s=>s.selected)
 return <section className="section">
  <div className="row between"><h3>레이어 <span className="count">{f.layers.length}</span></h3><Layers size={16} className="muted"/></div>
  {!f.layers.length&&<p className="helper">텍스트나 이미지를 추가하세요. 위쪽 레이어가 앞에 표시됩니다.</p>}
  <div className="layer-list">
  {[...f.layers].reverse().map(l=><div className={'layer-row'+(selected===l.id?' active':'')} key={l.id}>
   <button className="layer-title" title={l.name} onClick={()=>ui({selected:l.id})}>
   {l.kind==='text'?<Type/>:l.kind==='image'?<ImagePlus/>:<Shapes/>}<span>{l.kind==='text'?l.text||'빈 텍스트':l.name}</span></button>
   <IconButton label={l.locked?'잠금 해제':'레이어 잠금'} onClick={()=>setLayer({locked:!l.locked},'',l.id)}>{l.locked?<LockKeyhole/>:<LockKeyholeOpen/>}</IconButton>
   <IconButton label={l.hidden?'레이어 표시':'레이어 숨기기'} onClick={()=>setLayer({hidden:!l.hidden},'',l.id)}>{l.hidden?<EyeOff/>:<Eye/>}</IconButton>
  </div>)}
  </div>
 </section>
}
const patterns: [Pattern,string][]=[['solid','단색'],['gradient','그라데이션'],['dots','도트'],['stripes','줄무늬'],['checks','체크']]
export function DesignPanel(){
 const selected=useStudio(layerOf)
 const f=useStudio(surfaceOf),side=useStudio(s=>s.side)
 const stockColor=useStudio(s=>stock[s.doc.box.paper].color)
 const [shapes,expand]=useState(false)
 const [editAll,setAll]=useState(false)
 const mainColor=f.color||stockColor
 function chooseColor(color:string|null){
  if(!editAll){setSurface({color},'face-color');return}
  const faces={...get().doc.design[side].faces}
  for(const key of Object.keys(faces) as (keyof typeof faces)[])faces[key]={...faces[key],color}
  updateDesign({faces},'all-color')
 }
 return <>
 <section className="section"><FaceChoice/></section>
 {selected?<LayerEditor layer={selected}/>:<>
 <section className="section">
   <h3>요소 추가</h3>
   <div className="quick-add">
    <button onClick={()=>addLayer(textLayer('텍스트','새 텍스트',50,11,'#152722','pretendard',700))}><Type/>텍스트</button>
    <button onClick={()=>ui({tool:'media'})}><ImagePlus/>이미지</button>
    <button aria-pressed={shapes} onClick={()=>expand(!shapes)}><Shapes/>도형</button>
    <button onClick={()=>show('codes')}><QrCode/>표기</button>
   </div>
   {shapes&&<div className="art-library">{artKeys.map(k=><button key={k} aria-label={motifs[k]} title={motifs[k]} onClick={()=>addLayer(artLayer(k,50,42,k==='mandarin'?'#ff671f':'#5646ad'))}><ArtIcon art={k}/></button>)}</div>}
 </section>
 <section className="section">
   <div className="row between"><h3>배경 채우기</h3><button className="quiet-link" onClick={()=>chooseColor(null)}>종이색으로</button></div>
   <ColorField label="배경색" color={mainColor} onChange={chooseColor}/>
   <Palette colors={swatches} value={mainColor} onChange={chooseColor}/>
   <Toggle label={side==='outside'?'바깥면 전체에 색 적용':'안쪽면 전체에 색 적용'} checked={editAll} onChange={setAll}/>
   <div className="field-row"><span>패턴</span><Select label="패턴" values={patterns} value={f.pattern} onChange={pattern=>setSurface({pattern})}/></div>
   {f.pattern!=='solid'&&<ColorField label="보조색" color={f.secondary} onChange={secondary=>setSurface({secondary},'secondary')}/>}
 </section>
 </>}
 <LayerList/>
 </>
}
function LayerEditor({layer:l}:{layer:Layer}){
 const layers=useStudio(surfaceOf).layers
 const index=layers.findIndex(v=>v.id===l.id)
 function alignText(align:'left'|'right'|'center'){
  const s=get()
  const panel=createNet(s.doc.box).panels.find(o=>o.face===s.face)
  if(!panel||l.kind!=='text')return
  const {w,h}=localSize(panel)
  const edge=5+50*layerExtent(l,w,h,s.doc.assets).width/w
  setLayer({align,x:align==='left'?edge:align==='right'?100-edge:50})
 }
 const effects:[Treatment,string][]=[['none','기본'],['gold','금박'],['silver','은박'],['emboss','엠보싱']]
 return <section className="section layer-editor">
  <div className="row between"><button className="back-button" onClick={()=>ui({selected:null})}><ChevronLeft size={16}/>면 편집</button>
    <div className="row"><IconButton label="앞으로" disabled={l.locked||index===layers.length-1} onClick={()=>moveLayer(l.id,1)}><ArrowUp/></IconButton>
    <IconButton label="뒤로" disabled={l.locked||index===0} onClick={()=>moveLayer(l.id,-1)}><ArrowDown/></IconButton>
    <IconButton label="레이어 복제" onClick={duplicateLayer}><Copy/></IconButton>
    <IconButton label="레이어 삭제" disabled={l.locked} className="danger" onClick={()=>removeLayer()}><Trash2/></IconButton></div>
  </div>
  {l.locked&&<button className="secondary full" onClick={()=>setLayer({locked:false})}><LockKeyholeOpen/>편집하려면 잠금 해제</button>}
  <fieldset disabled={l.locked}>
   {l.kind==='text'?<>
     <textarea aria-label="텍스트 내용" maxLength={2500} value={l.text} rows={3} onChange={e=>setLayer({text:e.target.value},'content')}/>
     <div className="row text-options">
      <Select label="글꼴" value={l.font} values={fonts.map(k=>[k,fontLabels[k]])} onChange={font=>setLayer({font})}/>
      <Select label="굵기" value={String(l.weight)} values={Array.from(new Set([400,500,600,650,700,720,750,760,800,900,l.weight])).sort().map(n=>[String(n),String(n)])} onChange={n=>setLayer({weight:+n})}/>
     </div>
     <Segments label="정렬" value={l.align} onChange={alignText} items={[[ 'left','왼쪽'],['center','가운데'],['right','오른쪽']]}/>
     <Toggle label="긴 글자 자동 맞춤" checked={!!l.autoFit} onChange={autoFit=>setLayer({autoFit})}/>
     <Range label="자간" value={Math.round(l.tracking*1000)/10} min={-10} max={35} step={.5} onChange={v=>setLayer({tracking:v/100},'track')}/>
   </>:<h3>{l.name}</h3>}
   {l.kind!=='image'&&<>
    <ColorField label="색상" color={l.color} onChange={color=>setLayer({color},'ink')}/>
    {l.kind==='art'&&['mandarin','bean'].includes(l.art)&&<ColorField label="두 번째 색" color={l.ink} onChange={ink=>setLayer({ink},'accent')}/>}
    {l.kind==='art'&&['mandarin','petal','bloom'].includes(l.art)&&<ColorField label="강조색" color={l.accent} onChange={accent=>setLayer({accent},'accent2')}/>}
    <div className="field-row"><span>마감 효과</span><Select label="마감 효과" values={effects} value={l.effect} onChange={effect=>setLayer({effect})}/></div>
   </>}
   <Range label={l.kind==='text'?'글자 크기':'크기'} value={l.size} min={.5} max={l.kind==='text'?100:220} step={.1} onChange={size=>setLayer({size},'size')}/>
   <div className="coords row">
    <span>X</span><NumericInput label="가로 위치" value={l.x} min={-100} max={200} suffix="%" onChange={x=>setLayer({x},'x')}/>
    <span>Y</span><NumericInput label="세로 위치" value={l.y} min={-100} max={200} suffix="%" onChange={y=>setLayer({y},'y')}/>
   </div>
   <Range label="회전" value={l.rotation} min={-180} max={180} suffix="°" onChange={rotation=>setLayer({rotation},'rotation')}/>
   <Range label="불투명도" value={Math.round(l.opacity*100)} onChange={v=>setLayer({opacity:v/100},'opacity')}/>
   <p className="helper">선택한 요소를 3D나 전개도에서 드래그해 옮기세요. 전개도에서는 모서리로 크기를 조절할 수 있어요.</p>
  </fieldset>
 </section>
}
export async function uploadFile(file:File,full=false){
 const before=get()
 try{
  const asset=await readImage(file)
  if(before.doc.id!==get().doc.id)return
  if(full){
   updateDesign({full:asset.id},'',{...get().doc.assets,[asset.id]:asset})
   ui({view:'split',isolate:false})
  }else addImage(asset)
  notify(full?'전체 전개도에 이미지를 적용했어요.':'이미지를 추가했습니다.')
 }catch(e){notify(e instanceof Error?e.message:'파일을 읽지 못했습니다.',true)}
}
export function MediaPanel(){
 const ref=useRef<HTMLInputElement>(null)
 const [mode,setMode]=useState<'face'|'all'>('face')
 const assets=useStudio(s=>s.doc.assets)
 const full=useStudio(s=>s.doc.design[s.side].full)
 function onDrop(e:DragEvent){
   e.preventDefault();e.stopPropagation()
   const file=e.dataTransfer.files[0];if(file)void uploadFile(file,mode==='all')
 }
 function apply(a:Asset){
   if(mode==='face')addLayer(imageLayer(a.id,a.name))
   else{updateDesign({full:a.id});ui({view:'split',isolate:false})}
 }
 return <>
  <section className="section"><FaceChoice/></section>
  <section className="section">
   <Segments label="이미지 범위" value={mode} onChange={setMode} items={[[ 'face','선택한 면'],['all','전개도 전체']]}/>
   <input ref={ref} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)void uploadFile(f,mode==='all');e.target.value=''}}/>
   <button className="upload-box" onDrop={onDrop} onDragOver={e=>e.preventDefault()} onClick={()=>ref.current?.click()}><Upload/><strong>이미지 선택 또는 드래그</strong><small>PNG, JPG, WebP · 최대 24 MB</small></button>
   {full&&<button className="secondary full" onClick={()=>updateDesign({full:undefined})}><X size={15}/>전체 아트워크 해제</button>}
   <p className="helper">이미지는 이 브라우저에 보관됩니다. 전체 아트워크는 도련 포함 전개도 비율로 배치됩니다.</p>
  </section>
  <section className="section">
   <h3>프로젝트 이미지</h3>
   <div className="media-grid">{Object.values(assets).map(a=><button key={a.id} onClick={()=>apply(a)} title={a.name}>
    <img src={a.src} alt={a.name}/><small>{a.width} × {a.height}</small>
   </button>)}</div>
   {!Object.keys(assets).length&&<p className="helper">업로드한 이미지를 다른 면에 다시 사용할 수 있어요.</p>}
  </section>
 </>
}
export function CodesDialog(){
 const [value,set]=useState(''),[error,setError]=useState(''),[working,setWorking]=useState(false)
 const face=useStudio(s=>s.face)
 async function generate(qr:boolean){
  setWorking(true)
  try{
   const {generateCode}=await import('../art/codes')
   const asset=await generateCode(value.trim(),qr)
   addLayer({...imageLayer(asset.id,asset.name),code:qr?'qr':'ean',size:qr?33:53},asset)
   show(null)
  }catch{setError(qr?'내용을 확인해 주세요. 최대 1,000자입니다.':'체크 숫자를 포함한 EAN-13 13자리를 확인하세요.')}
  finally{setWorking(false)}
 }
 const forms=[['식품','제품명 · 원재료명 · 내용량 · 유통기한 · 영양성분표 · 업소명 및 소재지 · 분리배출'],['화장품','제품명 · 전성분 · 용량 · 사용기한 · 제조 및 판매업자 · 주의사항'],['공통','분리배출 · 재활용 등급 · KC 마크 자리']]
 return <Dialog title="표기 요소" desc={faceNames[face]+'에 새 레이어로 추가합니다.'} locked={working}>
  <h3>바코드 · QR 코드</h3>
  <input className="input" aria-label="코드 내용" value={value} placeholder="13자리 숫자 또는 URL 입력" onChange={e=>{set(e.target.value);setError('')}}/>
  <div className="row button-row"><button className="secondary" disabled={working||!value} onClick={()=>generate(false)}>EAN-13 생성</button>
  <button className="secondary" disabled={working||!value} onClick={()=>generate(true)}>QR 생성</button></div>
  {error&&<p className="error">{error}</p>}
  <h3>표기 양식</h3>
  {forms.map(([name,fields])=><button key={name} className="form-option" onClick={()=>{
   addLayer({...textLayer(name+' 표기',fields.split(' · ').map(s=>s+'   __________').join('\n'),50,4.3,'#212128','pretendard',500),align:'left'})
   show(null)
  }}><Plus size={16}/><span>{name}<small>{fields}</small></span></button>)}
  <p className="helper">위치와 구성을 확인하기 위한 빈 양식입니다. 실제 표기 의무와 내용은 관련 법규를 확인하세요.</p>
 </Dialog>
}
