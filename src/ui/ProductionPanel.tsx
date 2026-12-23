import {useEffect,useId,useState} from 'react'
import {AlertTriangle,CheckCircle2,ChevronRight,FileDown,Info} from 'lucide-react'
import {faceNames,round} from '../core/types'
import type {Net} from '../core/net'
import type {Quote,nesting} from '../core/production'
import {change,pickFace,show,ui,useStudio} from '../state/studio'
import type {Finding} from '../print/checks'
import {quoteInWorker} from '../print/client'
import {NumberRow,Select} from './common'
import {SimChoice} from './ScenePanel'

function Sheet({net}:{net:Net}){
 const id=useId().replaceAll(':','')
 const box=useStudio(s=>s.doc.box),quantity=useStudio(s=>s.doc.quantity)
 const [sheet,set]=useState('0'),[fee,setFee]=useState(50),[price,setPrice]=useState(2500),[gap,setGap]=useState(2)
 const [result,update]=useState<ReturnType<typeof nesting>|null>(null)
 const [error,fail]=useState(false)
 const [width,height]=sheet==='0'?[636,939]:[788,1091]
 useEffect(()=>{
  let cancelled=false
  const quote:Quote={width,height,quantity,fee,price,gap,gsm:box.gsm}
  quoteInWorker({kind:'quote',bounds:net.bounds,quote}).then(r=>{if(!cancelled)update(r)}).catch(()=>{if(!cancelled)fail(true)})
  return ()=>{cancelled=true}
 },[width,height,quantity,fee,price,net,gap,box.gsm])
 return <section className="section">
  <div className="row between"><h3>원지 배치 · 예상 단가</h3><span className="badge">추정치</span></div>
  <Select label="원지" value={sheet} values={[[ '0','국전지 · 636 × 939 mm'],['1','4×6전지 · 788 × 1091 mm']]} onChange={set}/>
  <NumberRow label="주문 수량" value={quantity} min={1} max={10000000} digits={0} suffix="개" onChange={quantity=>change({quantity:Math.round(quantity)},'quantity')}/>
  <details><summary>원가 기준 조정</summary>
   <NumberRow label="종이 kg당" value={price} max={1000000} suffix="원" onChange={setPrice}/>
   <NumberRow label="가공 1개당" value={fee} max={1000000} suffix="원" onChange={setFee}/>
   <NumberRow label="도면 간격" value={gap} max={30} suffix="mm" onChange={setGap}/>
  </details>
  {error?<p className="error">계산을 시작할 수 없습니다.</p>:result&&(!result.count?<p className="error">전개도가 원지보다 큽니다.</p>:<>
  <div className="nest-summary row">
  <svg aria-label="원지 배치" viewBox={'0 0 '+width+' '+height} width="98" height="150">
   <rect width={width} height={height} fill="#e6e6ef"/>
   {result.zones.map((z,i)=><g key={i}>
    <defs><pattern id={id+i} patternUnits="userSpaceOnUse" x={z.x} width={z.width+gap} height={z.height+gap}>
     <rect width={z.width} height={z.height} fill={i?'#b9acf9':'#826ce6'} stroke="#ffffff" strokeWidth="3"/>
    </pattern></defs>
    <rect x={z.x} width={z.cols*(z.width+gap)} height={z.rows*(z.height+gap)} fill={'url(#'+id+i+')'}/>
   </g>)}
  </svg>
  <div><b>{result.count}개 / 장</b><small>사용 {result.utilization}%<br/>잔여 {round(100-result.utilization,1)}%<br/>{result.sheets}장 · {result.weight} kg<br/>{result.unitPrice}원 / 장</small></div></div>
  {result.prices.map((v,i)=><div className="row between cost" key={i}><span>{['무광','유광','박','엠보싱'][i]}</span><b>약 {v.toLocaleString('ko-KR')}원 / 개</b></div>)}
  <p className="helper">도련을 포함한 사각 배치 기준입니다. 인쇄판, 배송비, 세금 등은 제외했습니다.</p>
  </>)}
 </section>
}
export function ProductionPanel({net,issues}:{net:Net;issues:Finding[]}){
 const errors=issues.filter(i=>i.level==='error').length
 return <>
  <section className="section">
    <div className={'inspection '+(issues.length?'warn':'ok')}>
    {issues.length?<AlertTriangle/>:<CheckCircle2/>}<b>{issues.length?'오류 '+errors+' · 주의 '+(issues.length-errors):'기본 검사 통과'}</b></div>
    <p className="helper">이미지 DPI, 3 mm 안전 여백, 6 pt 미만 글자, 배경 대비를 양면에서 검사합니다.</p>
    <div className="issue-list">{issues.map(i=><button key={i.id} className={i.level} onClick={()=>{
     pickFace(i.face,i.layer??null,i.side)
     ui({view:'flat',isolate:true,netZoom:1,artVisible:true})
    }}><Info/><span><small>{i.side==='inside'?'안쪽':'바깥'} · {faceNames[i.face]}</small>{i.message}</span><ChevronRight/></button>)}</div>
    <SimChoice/>
    <button className="secondary full" onClick={()=>show('export')}><FileDown/>도면 및 전달 파일</button>
    <p className="helper">색상과 대비는 근사값입니다. 도련과 칼선은 실제 제작 전 인쇄소와 확인하세요.</p>
  </section>
  <Sheet net={net}/>
 </>
}
