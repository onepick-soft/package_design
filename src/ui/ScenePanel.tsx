import {useRef} from 'react'
import {Box,Boxes,ImagePlus,LayoutGrid,PackageOpen,PanelsTopLeft,ShoppingBag,Store} from 'lucide-react'
import {readImage} from '../art/assets'
import {simulationNames} from '../art/background'
import type {SceneConfig,Sim,Layout} from '../core/types'
import {change,get,notify,resetView,setScene,show,ui,useStudio} from '../state/studio'
import {ColorField,Range,Select,Toggle} from './common'

export function SimChoice(){
 const v=useStudio(s=>s.sim)
 return <div className="field-row"><span>색상 미리보기</span><Select label="색상 미리보기" value={v} onChange={sim=>ui({sim})} values={Object.entries(simulationNames) as [Sim,string][]}/></div>
}
const backgrounds:[SceneConfig['backdrop'],string,string][]=[
 ['studio','스튜디오','linear-gradient(145deg,#fff,#d4d5e2)'],['solid','단색','#ebe7de'],['gradient','그라데이션','linear-gradient(130deg,#f6e6e0,#ad98ce)'],
 ['table','나무 테이블','linear-gradient(#eadecd 64%,#bd9370 64%)'],['cafe','카페','linear-gradient(120deg,#665844,#eed1ae,#8d6a58)'],['shelf','선반','linear-gradient(#afcecf 64%,#f6f6ff 64%)']]
const layouts:[Layout,string,typeof Box][]=[['single','1개',Box],['pair','나란히',PanelsTopLeft],['trio','3개',Boxes],['stack','쌓기',LayoutGrid],['set','세트',ShoppingBag]]
export function ScenePanel(){
 const s=useStudio(v=>v.doc.scene)
 const unbox=useStudio(v=>v.unbox)
 const input=useRef<HTMLInputElement>(null)
 async function photo(file:File){
  try{
   const a=await readImage(file),p=get().doc
   change({scene:{...p.scene,photo:a.id,backdrop:'photo'},assets:{...p.assets,[a.id]:a}})
  }catch{notify('배경 이미지를 열 수 없습니다.',true)}
 }
 return <>
  <section className="section">
   <h3>배경</h3>
   <div className="backgrounds">{backgrounds.map(([k,n,bg])=><button key={k} aria-pressed={s.backdrop===k} onClick={()=>setScene({backdrop:k})}><div style={{background:k==='solid'?s.background:bg}}/>{n}</button>)}</div>
   {['solid','gradient','studio'].includes(s.backdrop)&&<ColorField label="배경색" color={s.background} onChange={background=>setScene({background},'bg')}/>}
   {s.backdrop==='gradient'&&<ColorField label="끝 색상" color={s.end} onChange={end=>setScene({end},'end')}/>}
   <button className="secondary full" onClick={()=>input.current?.click()}><ImagePlus size={16}/>배경 이미지 선택</button>
   <input type="file" accept="image/jpeg,image/png,image/webp" hidden ref={input} onChange={e=>{const f=e.target.files?.[0];if(f)void photo(f);e.target.value=''}}/>
  </section>
  <section className="section">
   <h3>제품 배치</h3>
   <div className="layout-grid">{layouts.map(([k,n,Icon])=><button key={k} aria-pressed={!unbox&&s.layout===k} onClick={()=>{ui({unbox:false,step:4,lid:0,playing:false});setScene({layout:k});resetView()}}><Icon/>{n}</button>)}</div>
   <button className="secondary full" onClick={()=>{ui({unbox:!unbox,playing:!unbox,step:unbox?4:0,lid:0});resetView()}}><PackageOpen/>{unbox?'언박싱 종료':'언박싱 재생'}</button>
   <button className="secondary full" onClick={()=>show('shelf')}><Store/>매대 · 썸네일 테스트</button>
  </section>
  <section className="section">
   <h3>조명과 바닥</h3>
   <Range label="조명 방향" value={s.light} onChange={light=>setScene({light},'light')}/>
   <Toggle label="바닥 그림자" checked={s.ground} onChange={ground=>setScene({ground})}/>
   {s.ground&&<Range label="그림자 강도" value={s.shadow} onChange={shadow=>setScene({shadow},'shadow')}/>}
   <Toggle label="바닥 격자" checked={s.grid} onChange={grid=>setScene({grid})}/>
   <Toggle label="3D 칼선" checked={s.lines} onChange={lines=>setScene({lines})}/>
   <ColorField label="재단선 색상" color={s.cutColor} onChange={cutColor=>setScene({cutColor},'cut')}/>
   <SimChoice/>
  </section>
 </>
}
