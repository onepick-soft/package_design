import type { ModelKey, Paper, Packaging, SceneConfig, Size, Face } from './types'
import {faceKeys} from './types'
type ModelInfo={name:string; category:string;summary:string; recommended:Size; code:string}
export const size=(width:number,depth:number,height:number)=>({width,depth,height})
export const models: Record<ModelKey,ModelInfo>={
 reverse:{name:'리버스 턱 엔드',code:'RTE',category:'단상자',summary:'위아래 덮개가 서로 반대 방향으로 열리는 기본 구조',recommended:size(100,55,150)},
 straight:{name:'스트레이트 턱 엔드',code:'STE',category:'단상자',summary:'덮개가 같은 쪽으로 열려 앞면이 깔끔한 구조',recommended:size(60,40,150)},
 auto:{name:'오토락 바닥',code:'ALB',category:'단상자',summary:'하단 잠금 날개가 맞물리는 생활용품용 구조',recommended:size(85,70,165)},
 mailer:{name:'메일러 박스',code:'MLR',category:'배송',summary:'넓은 상단을 한 번에 펼치는 택배·구독 상자',recommended:size(220,160,90)},
 sleeve:{name:'슬리브 박스',code:'SLV',category:'선물',summary:'속 트레이를 위로 밀어 꺼내는 띠지 구조',recommended:size(150,42,120)},
 pillow:{name:'필로우 박스',code:'PLW',category:'선물',summary:'끝단이 오목하게 접히는 곡면의 소형 포장',recommended:size(125,35,165)},
 gable:{name:'게이블 박스',code:'GBL',category:'선물',summary:'경사진 지붕과 손잡이가 달린 테이크아웃 상자',recommended:size(160,85,125)},
 window:{name:'창문 박스',code:'WIN',category:'단상자',summary:'앞면 창으로 제품을 보여주는 디스플레이 포장',recommended:size(110,64,165)},
}
export const stock: Record<Paper,{name:string;color:string;weight:number;thickness:number;noise:number}>={
 sbs:{name:'백판지',color:'#fffefa',weight:300,thickness:0.389,noise:0.045},
 kraft:{name:'크라프트',color:'#c49862',weight:320,thickness:0.5,noise:0.25},
 emboss:{name:'엠보싱지',color:'#f8f7f2',weight:350,thickness:0.44,noise:0.42},
 black:{name:'블랙지',color:'#302f33',weight:350,thickness:0.5,noise:0.3},
 corrugated:{name:'골판지',color:'#b58a55',weight:480,thickness:1.5,noise:0.26},
 plain:{name:'무지',color:'#f0e9da',weight:250,thickness:0.3,noise:0.12},
 coated:{name:'코팅지',color:'#f4f3ef',weight:310,thickness:0.4,noise:0.02},
}
export const presets=[
 ['화장품',size(60,40,150)],['차 · 티백',size(100,55,150)],['과자',size(120,60,180)],['캔들',size(85,85,90)],
 ['향수',size(68,48,105)],['소형 택배',size(220,160,100)],
] as const
export const initialBox:Packaging={
 model:'reverse', size:models.reverse.recommended, paper:'sbs',thickness:stock.sbs.thickness,gsm:stock.sbs.weight,finish:'matte',
 dust:true,notch:false,hang:false,window:57,insert:false
}
export const initialScene:SceneConfig={
 backdrop:'studio',background:'#ececf2',end:'#d6d6e4',light:34,shadow:48,grid:false,ground:true,lines:false,
 cutColor:'#363946',layout:'single'
}
export function availableFaces(model:ModelKey):Face[]{
 if(model==='sleeve') return ['front','right','back','left']
 if(model==='pillow') return ['front','back','top','bottom']
 return [...faceKeys]
}
export const hasNotch=(model:ModelKey)=>['reverse','straight','auto','window'].includes(model)
export const hasDust=(model:ModelKey)=>!['sleeve','pillow'].includes(model)
export const hasHanger=(model:ModelKey)=>hasNotch(model)
export const modelSteps:Record<ModelKey,string[]>={
 reverse:['평면','옆면 접기','몸체 연결','먼지날개','덮개 닫기'],
 straight:['평면','옆면 접기','몸체 연결','먼지날개','덮개 닫기'],
 auto:['평면','잠금 바닥','옆면 접기','먼지날개','덮개 닫기'],
 mailer:['평면','앞뒤 세우기','벽면 접기','옆날개 접기','뚜껑 닫기'],
 sleeve:['평면','첫 옆면','둘째 옆면','뒷면 접기','트레이 넣기'],
 pillow:['평면','곡면 만들기','몸체 연결','아래 접기','위 접기'],
 gable:['평면','옆면 접기','바닥 접기','먼지날개','손잡이 모으기'],
 window:['평면','옆면 접기','몸체 연결','먼지날개','덮개 닫기']
}
export const unboxSteps=['포장 완료','띠지 제거','상자 열기','카드 꺼내기','제품 꺼내기']
