import {useState} from 'react'
import {Calculator,Check,ChevronDown,ChevronRight,PackageOpen,Search,Scaling} from 'lucide-react'
import {hasDust,hasHanger,hasNotch,models,presets,stock} from '../core/catalog'
import {clamp,mmLabel,modelKeys,papers,round,type ModelKey,type Size,type Unit} from '../core/types'
import {unitScale,fitProduct,checkSize,type Calculation} from '../core/production'
import {notify,resetView,setBox,show,ui,useStudio} from '../state/studio'
import {Dialog,NumberRow,NumericInput,Range,Segments,Select,Toggle} from './common'
import {ModelArt} from './ModelArt'

const units=[['mm','mm'],['cm','cm'],['in','inch']] as const
function Dimensions({value,onChange,unit='mm',min=10,max=800}:{value:Size;onChange:(v:Size,k:keyof Size)=>void;unit?:Unit;min?:number;max?:number}){
 const factor=unitScale[unit]
 return <div className="dimensions">{([['width','가로','L'],['depth','세로','W'],['height','높이','H']] as const).map(([k,n,en])=>
  <div key={k}><div className="dim-label">{n} <span>{en}</span></div>
  <NumericInput label={n} min={min/factor} max={max/factor} step={1/factor} value={value[k]/factor} digits={unit==='in'?4:3}
   onChange={v=>onChange({...value,[k]:clamp(round(v*factor,3),min,max)},k)}/></div>)}</div>
}
export function BoxPanel(){
 const b=useStudio(s=>s.doc.box),unit=useStudio(s=>s.unit)
 const m=models[b.model],paper=stock[b.paper]
 const [more,setMore]=useState(false)
 return <>
  <section className="section model-section">
   <div className="row between"><h3>박스 구조</h3><button className="text-action" onClick={()=>show('models')}>모델 변경<ChevronRight size={14}/></button></div>
   <button className="model-button" onClick={()=>show('models')} aria-label={'모델 선택 · '+m.name}>
    <ModelArt model={b.model}/><div><strong>{m.name}</strong><small>{m.category} · {m.code}</small></div><ChevronDown size={16}/>
   </button>
  </section>
  <section className="section">
   <div className="row between"><h3>패키지 크기</h3><Select compact label="치수 단위" values={units} value={unit} onChange={unit=>ui({unit})}/></div>
   <Dimensions value={b.size} unit={unit} onChange={(size,k)=>setBox({size},'box'+k)}/>
   <div className="presets row">
    <Select label="규격 프리셋" value="" values={[[ '', '규격 프리셋' ],...presets.map(([n,v],i)=>[String(i),n+' · '+mmLabel(v)] as const)]} onChange={v=>{if(v!=='')setBox({size:presets[+v][1]})}}/>
    <button className="secondary slim" onClick={()=>show('calculator')}><Calculator size={15}/>제품으로 계산</button>
   </div>
  </section>
  <section className="section">
    <div className="row between"><h3>재질 및 마감</h3><button className="quiet-link" onClick={()=>setMore(!more)}>{more?'접기':'두께 조절'}<ChevronDown className={more?'rotated':''} size={13}/></button></div>
    <div className="paper-picker">
      <div className={'paper-swatch '+b.paper} style={{background:paper.color}}/><div><strong>{paper.name}</strong><small>{b.gsm} gsm · {b.thickness} mm</small></div>
      <ChevronDown size={16}/>
      <select aria-label="종이 재질" value={b.paper} onChange={e=>{
       const key=e.target.value as typeof b.paper
       setBox({paper:key,gsm:stock[key].weight,thickness:stock[key].thickness})
      }}>{papers.map(v=><option key={v} value={v}>{stock[v].name} · {stock[v].weight} gsm</option>)}</select>
    </div>
    {more&&<><NumberRow label="평량" value={b.gsm} min={60} max={1500} suffix="gsm" onChange={gsm=>setBox({gsm},'gsm')}/>
    <NumberRow label="두께" value={b.thickness} min={.1} max={4} step={.05} digits={3} suffix="mm" onChange={thickness=>setBox({thickness},'thickness')}/></>}
    <Segments label="표면 마감" className="finishes" value={b.finish} onChange={finish=>setBox({finish})} items={[
     ['matte',<><i className="finish-dot"/>무광</>],['gloss',<><i className="finish-dot glossy"/>유광</>]
    ]}/>
  </section>
  <section className="section">
   <h3>구조 옵션</h3>
   {b.model==='window'&&<Range label="창 너비" value={b.window} min={15} max={90} onChange={window=>setBox({window},'window')}/>}
   {hasDust(b.model)&&<Toggle label="먼지날개" checked={b.dust} onChange={dust=>setBox({dust})}/>}
   {hasNotch(b.model)&&<Toggle label="엄지컷" checked={b.notch} onChange={notch=>setBox({notch,hang:notch?false:b.hang})}/>}
   {hasHanger(b.model)&&<Toggle label="행어탭" checked={b.hang} onChange={hang=>setBox({hang,notch:hang?false:b.notch})}/>}
   <Toggle label="내부 트레이" checked={b.insert} onChange={insert=>setBox({insert})}/>
  </section>
 </>
}
export function Models(){
 const b=useStudio(s=>s.doc.box)
 const [query,search]=useState(''),[selected,select]=useState(b.model),[resize,setResize]=useState(false)
 const choices=modelKeys.filter(k=>[models[k].name,models[k].code,models[k].category,models[k].summary,k].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 function apply(k:ModelKey){
  setBox({model:k,...(resize?{size:models[k].recommended}:{}),notch:hasNotch(k)&&b.notch,hang:hasHanger(k)&&b.hang})
  ui({view:'3d',step:4,lid:0,side:'outside',selected:null,unbox:false,dialog:null})
  resetView();notify(models[k].name+' 적용 · 디자인 유지')
 }
 return <Dialog title="패키지 모델" desc="구조를 바꿔도 면별 디자인은 유지됩니다." className="wide" footer={<>
  <label className="check"><input type="checkbox" checked={resize} onChange={e=>setResize(e.target.checked)}/>추천 크기 적용 <small>{mmLabel(models[selected].recommended)}</small></label>
  <button className="primary" disabled={!choices.includes(selected)} onClick={()=>apply(selected)}>모델 적용</button></>}>
  <label className="search"><Search size={17}/><input placeholder="이름, 용도 또는 모델 코드 검색" value={query} onChange={e=>search(e.target.value)}/></label>
  <div className="model-grid">{choices.map(k=><button key={k} className="choice-card" aria-pressed={selected===k} onClick={()=>select(k)} onDoubleClick={()=>apply(k)}>
   {k===selected&&<i className="selected-mark"><Check size={14}/></i>}<ModelArt model={k}/>
   <strong>{models[k].name}</strong><small>{models[k].summary}</small>
  </button>)}</div>
  {!choices.length&&<p className="empty">해당 모델이 없어요. 검색어를 바꿔 보세요.</p>}
 </Dialog>
}
export function CalculatorDialog(){
 const b=useStudio(s=>s.doc.box)
 const [c,set]=useState<Calculation>({size:{width:80,depth:36,height:120},count:1,packing:'compact',cushion:3,gap:2,kg:.5})
 const info=fitProduct(c,b.thickness)
 const possible=checkSize(info.outside)
 return <Dialog title="내용물로 크기 계산" desc="제품 하나의 크기를 입력하세요. 모든 길이는 mm 기준입니다."
  footer={<><button className="secondary" onClick={()=>show(null)}>취소</button><button className="primary" disabled={!possible} onClick={()=>{setBox({size:info.outside});show(null);resetView();notify('추천 외측 크기를 적용했습니다.')}}><Scaling/>크기 적용</button></>}>
  <Dimensions value={c.size} min={1} onChange={size=>set({...c,size})}/>
  <NumberRow label="제품 수량" value={c.count} min={1} max={1000} digits={0} suffix="개" onChange={count=>set({...c,count:Math.round(count)})}/>
  <div className="field-row">배치 방식<Select label="배치 방식" value={c.packing} onChange={packing=>set({...c,packing})}
   values={[['compact','자동 배치'],['row','한 줄'],['columns','2열'],['stack','적층']]}/></div>
  <NumberRow label="완충재 두께" value={c.cushion} max={60} suffix="mm" onChange={cushion=>set({...c,cushion})}/>
  <NumberRow label="면당 여유" value={c.gap} max={60} suffix="mm" onChange={gap=>set({...c,gap})}/>
  <NumberRow label="총 무게" value={c.kg} max={500} suffix="kg" step={.1} onChange={kg=>set({...c,kg})}/>
  <div className="callout">
   <div className="row between"><b><PackageOpen size={17}/> {info.columns}열 · {info.rows}행 · {info.layers}단</b><span>{info.delivery} 택배</span></div>
   <div className="row between">내측 <b>{mmLabel(info.inside)}</b></div>
   <div className="row between">외측 <b>{mmLabel(info.outside)}</b></div>
  </div>
  <small>세 변 합계 {info.sum} mm · 택배사별 기준은 다릅니다. 종이 두께 {b.thickness} mm를 포함한 직육면체 기준입니다.</small>
  {!possible&&<p className="error">각 외측 치수는 10~800 mm 범위여야 합니다.</p>}
 </Dialog>
}
