import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,Check,Heart,Search} from 'lucide-react'
import {models} from '../core/catalog'
import {faceKeys} from '../core/types'
import {templateDesign,templates,type Template} from '../core/templates'
import {paintFace} from '../art/paint'
import {change,favorite,get,notify,resetView,ui,useStudio} from '../state/studio'
import {IconButton,Select,Toggle} from './common'

export function TemplatePreview({sample,large=false}:{sample:Template;large?:boolean}){
 const face=useMemo(()=>templateDesign(sample).faces.front,[sample])
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const el=ref.current!,ctx=el.getContext('2d')!
  ctx.save()
  const s=el.width/100;ctx.scale(s,s);paintFace(ctx,face,100,150)
  ctx.restore()
 },[face])
 const [bg,ink]=sample.palette
 return <div className={'template-preview'+(large?' large':'')} style={{'--paper':bg,'--side':ink,'--ground':sample.palette[2]} as React.CSSProperties}>
  <div className="sample-box"><canvas width={large?480:220} height={large?720:330} ref={ref}/><span>{sample.brand}</span></div>
 </div>
}
function applyColors(t:Template){
 const doc=get().doc
 const [paper,ink,fruit,accent]=t.palette
 const faces={...doc.design.outside.faces}
 for(const key of faceKeys){
  const dark=key==='left'||key==='right'||key==='bottom'
  faces[key]={...faces[key],color:dark?ink:paper,secondary:accent,layers:faces[key].layers.map(l=>{
    if(l.kind==='image')return l
    if(l.kind==='text')return {...l,color:dark?paper:ink}
    return {...l,color:dark?paper:fruit,accent,ink:dark?paper:ink}
  })}
 }
 change({design:{...doc.design,outside:{...doc.design.outside,faces}}})
 notify('바깥면에 색상을 적용했습니다.')
}
export function TemplatePanel(){
 const [selected,set]=useState<number|null>(null),[q,search]=useState(''),[cat,category]=useState('전체'),[tag,style]=useState('전체')
 const [fav,only]=useState(false),[structure,withStructure]=useState(false)
 const favorites=useStudio(s=>s.favorites)
 const categories=['전체',...new Set(templates.map(t=>t.category))]
 const styles=['전체',...new Set(templates.map(t=>t.style))]
 const visible=templates.map((t,i)=>({t,i})).filter(({t,i})=>{
  return (!fav||favorites.includes(i))&&(cat==='전체'||t.category===cat)&&(tag==='전체'||t.style===tag)
  &&[t.brand,t.label,t.product,t.category,t.style].join(' ').toLowerCase().includes(q.toLowerCase().trim())
 })
 function apply(t:Template){
   const doc=get().doc
   change({design:{...doc.design,outside:templateDesign(t)},...(structure?{box:{...doc.box,model:t.model,size:models[t.model].recommended,hang:false,notch:false}}:{})})
   ui({side:'outside',face:'front',selected:null,step:4,lid:0,playing:false,unbox:false})
   resetView();notify('바깥면에 적용했어요. 실행 취소로 되돌릴 수 있습니다.')
 }
 if(selected!==null){
  const t=templates[selected]
  return <section className="section template-details">
    <button className="back-button" onClick={()=>set(null)}><ArrowLeft size={15}/>목록으로</button>
    <TemplatePreview sample={t} large/>
    <div className="row between"><h2>{t.brand}</h2><IconButton label="무드보드 저장" active={favorites.includes(selected)} onClick={()=>favorite(selected)}><Heart fill={favorites.includes(selected)?'currentColor':'none'}/></IconButton></div>
    <p>{t.product} · {t.style}</p>
    <p className="helper">{({classic:'중심 일러스트와 브랜드를 분리해 작은 화면에서도 두 요소가 분명하게 보입니다.',type:'굵은 글자와 넓은 색면으로 제품 이름을 강조합니다.',badge:'스탬프 모양으로 정보를 모아 복고풍의 인상을 만듭니다.',clean:'여백과 절제된 그래픽으로 제품명이 잘 드러납니다.'})[t.layout]}</p>
    <div className="row">{t.palette.map(c=><i key={c} className="color-well" style={{background:c}} title={c}/>)}</div>
    <button onClick={()=>applyColors(t)} className="secondary full">색상만 적용</button>
    <Toggle label="추천 구조와 크기도 적용" hint={models[t.model].name} checked={structure} onChange={withStructure}/>
    <button className="primary full" onClick={()=>apply(t)}><Check/>템플릿 적용</button>
    <small>현재 바깥면 디자인이 교체됩니다. 안쪽면과 업로드 파일은 유지됩니다.</small>
  </section>
 }
 return <section className="section">
  <label className="search"><Search size={16}/><input value={q} onChange={e=>search(e.target.value)} placeholder="브랜드, 업종, 스타일 검색"/></label>
  <div className="row template-filters">
   <Select label="업종" value={cat} values={categories.map(v=>[v,v==='전체'?'모든 업종':v])} onChange={category}/>
   <Select label="스타일" value={tag} values={styles.map(v=>[v,v==='전체'?'스타일':v])} onChange={style}/>
   <IconButton label="무드보드 보기" active={fav} onClick={()=>only(!fav)}><Heart fill={fav?'currentColor':'none'}/></IconButton>
  </div>
  <div className="template-grid">{visible.map(({t,i})=><div className="template-card" key={t.brand}>
   <button onClick={()=>set(i)} aria-label={t.brand+' 템플릿'}>
    <TemplatePreview sample={t}/><strong>{t.brand}</strong><small>{t.category} · {t.style}</small>
   </button>
   <IconButton label={favorites.includes(i)?'무드보드에서 삭제':'무드보드에 추가'} active={favorites.includes(i)} onClick={()=>favorite(i)}><Heart fill={favorites.includes(i)?'currentColor':'none'}/></IconButton>
  </div>)}</div>
  {!visible.length&&<p className="empty">{fav?'하트로 좋아하는 템플릿을 모아보세요.':'일치하는 템플릿이 없습니다.'}</p>}
 </section>
}
