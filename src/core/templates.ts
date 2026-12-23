import {initialBox,initialScene} from './catalog'
import {faceKeys,uid,type ArtKey,type ArtLayer,type Design,type Face,type Font,type ImageLayer,type Layer,type ModelKey,type Project,type Surface,type TextLayer} from './types'

export type Palette=[string,string,string,string]
export type Template={brand:string; category:string; product:string; label:string; style:string; motif:ArtKey
  palette:Palette; model:ModelKey; layout:'classic'|'type'|'badge'|'clean'}
function sample(brand:string, category:string, product:string, label:string, style:string, motif:ArtKey,
 colors:string,model:ModelKey, layout:Template['layout']):Template{
 return {brand,category,product,label,style,motif,model,layout,palette:colors.split(' ').map(c=>'#'+c) as Palette}
}
export const templates=[
 sample('mori','커피·차','제주 감귤차','Jeju Mandarin Tea','일러스트','mandarin','fff4d7 144837 ff671f ffb422','reverse','classic'),
 sample('NUDEW','뷰티','수분 진정 세럼','Hydrating Serum','미니멀','petal','f2dce6 51283a cf6a95 fbf0ea','straight','clean'),
 sample('drip.','커피·차','데일리 블렌드','Daily Blend','타이포','bean','ff5e28 1d211d f8ebd1 9a321a','auto','type'),
 sample('Oaty','식품','오트 크런치','Honey Oat Crunch','레트로','sun','ffe27a 422215 f04d32 ffa934','window','badge'),
 sample('mild','뷰티','허브 페이스 워시','Herbal Cleanser','미니멀','leaf','e0e6d5 264c3d 649471 fbfcdf','straight','clean'),
 sample('loop','전자','무선 이어폰','Wireless Audio','타이포','wave','252643 e8f0ff 898bff 5249d1','sleeve','type'),
 sample('pollen','선물','봄의 향기','Spring Edition','일러스트','bloom','fce6dd 552b2b f6655e f3b44d','gable','classic'),
 sample('MISO','식품','현미 쿠키','Rice Cookies','레트로','star','ffeded 6f272f ef6151 ffab37','mailer','badge'),
 sample('pure+','건강','데일리 비타민','Daily Vitamin C','미니멀','circle','e7f3ff 173968 338dee 93c9ff','auto','clean'),
 sample('SOOM','건강','아침 유산균','Morning Balance','타이포','stripe','cbebc2 143b29 489462 7ccdad','straight','type'),
 sample('bayo','음료','리얼 레몬 소다','Real Lemon Soda','일러스트','mandarin','fff9df 165650 e9b321 f9dc62','gable','classic'),
 sample('tiny','전자','미니 충전기','USB-C Charger','미니멀','diamond','ebebef 202335 686994 c3bdee','mailer','clean'),
 sample('jean','패션','오가닉 코튼','Organic Cotton','타이포','stripe','243d65 f7ede0 b1d3df de7243','pillow','type'),
 sample('DOTS','패션','컬러 삭스','Color Socks','레트로','circle','ff9eba 47214e fc402f e7fb75','window','badge'),
 sample('Glen','주류','싱글 몰트','Single Malt','레트로','branch','163e37 f4e5be bba264 87a072','auto','badge'),
 sample('NOVA','주류','로제 와인','Rose Wine','미니멀','seal','69223f ffeaee c5768d fdb09d','straight','clean'),
 sample('slow','친환경','대나무 칫솔','Bamboo Brush','친환경','leaf','ddbd91 233d30 668441 a69054','sleeve','classic'),
 sample('re:me','친환경','리필 키트','Refill Kit','친환경','branch','d7e6d6 28574d 479376 f1d47a','mailer','type'),
 sample('Dear','선물','감사 선물','With Love','미니멀','heart','f6ede0 603b25 f16b60 a6774d','pillow','clean'),
 sample('wave','음료','스파클링 워터','Sparkling Water','일러스트','wave','9bdeee 133e63 286dd6 e6fbff','reverse','classic'),
 sample('after','커피·차','디카페인','Decaf Blend','레트로','bean','463631 f5e6cc eb8542 d8b189','sleeve','badge'),
 sample('yoyo','식품','밀크 캔디','Milk Candy','타이포','petal','ed7158 462338 fddcbc f9dd6c','gable','type'),
 sample('tide','뷰티','배스 솔트','Sea Salt Bath','일러스트','wave','e6e5fa 32355d 857bd2 a2c2e4','window','classic'),
 sample('Fika','선물','한정판 티 세트','Tea Collection','친환경','bloom','faeac9 25453a c28842 d8a76b','mailer','badge'),
]
export const motifs:Record<ArtKey,string>={
 mandarin:'감귤',bean:'커피콩',leaf:'잎',star:'별',petal:'꽃잎',sun:'태양',wave:'파도',circle:'원',square:'사각형',
 triangle:'삼각형',branch:'새싹',seal:'스탬프',heart:'하트',diamond:'마름모',stripe:'줄무늬',bars:'장식선',bloom:'꽃송이'
}
const base=(name:string,y:number,size:number,color:string,x=50)=>({
 id:uid(),name,x,y,size,rotation:0,color,effect:'none' as const,opacity:1,hidden:false,locked:false
})
export const textLayer=(name:string,text:string,y:number,size:number,color:string,font:Font='dm',weight=650,tracking=0,x=50):TextLayer=>({
 ...base(name,y,size,color,x),kind:'text',text,font,weight,tracking,align:'center',autoFit:true
})
export const artLayer=(art:ArtKey,y:number,size:number,color:string,ink='#174a32',accent='#ffb22f',x=50):ArtLayer=>({
 ...base(motifs[art],y,size,color,x),kind:'art',art,ink,accent
})
export const imageLayer=(asset:string,name:string):ImageLayer=>({...base(name,50,54,'#000000'),kind:'image',asset})
export function surface(color:string|null=null,layers:Layer[]=[],secondary='#f2dcc2'):Surface{return {color,layers,secondary,pattern:'solid'}}
export function blankDesign():Design{
 return {faces:Object.fromEntries(faceKeys.map(f=>[f,surface()])) as Record<Face,Surface>}
}
export function templateDesign(template:Template):Design{
 const {brand,category,product,label,layout,palette:[bg,ink,fruit,highlight],motif}=template
 const outside=blankDesign()
 const font=layout==='clean'?'dm':'fraunces'
 const markSize=Math.min(38,139/brand.length)
 const logo=(y:number,s=markSize,color=ink)=>textLayer('브랜드명',brand,y,s,color,font,900,-.055)
 const illustration=(y:number,s:number)=>artLayer(motif,y,s,fruit,ink,highlight)
 const caption=(value:string,y:number,s:number,color=ink)=>textLayer('설명',value,y,s,color,'dm',720,.12)
 const isTea=category==='커피·차',meta=isTea?'20 TEA BAGS    /    40 g':'ORIGINAL    /    Nº 01'
 let front:Layer[]
 if(layout==='classic'){
  front=[illustration(53,78),caption(isTea?'BOTANICAL TEA':'NATURAL SERIES',7.6,3.5),logo(19),
    textLayer('제품명',label,83,Math.min(7.6,135/label.length),ink,'fraunces',900,-.035),
    caption(meta,92,3.5)]
 }else if(layout==='badge'){
  front=[artLayer('seal',43,84,fruit),artLayer('circle',43,69,bg),illustration(27,17),logo(42,markSize*.8),
   caption('ORIGINAL',55,3.7),caption(label.toUpperCase(),80,4.5),caption('NO. 01',91,3.3)]
 }else if(layout==='type'){
  front=[illustration(59,75),logo(18),caption(label.toUpperCase(),35,4.2),caption(meta,91,3.6)]
 }else{
  front=[logo(12,markSize*.62),illustration(45,48),textLayer('제품명',label,77,6,ink,'dm',500),
   caption('SERIES  01',91,3)]
 }
 outside.faces.front=surface(bg,front,highlight)
 outside.faces.right=surface(ink,[
  artLayer('branch',12,32,bg,bg),textLayer('측면 문구',(isTea?'FROM\nJEJU':'ORIGINAL\nEDITION'),25,9,bg,'dm',750,.09),
  artLayer('bars',39,24,bg),textLayer('제품명',product,49,8.6,bg,'pretendard',640),
  textLayer('제품 설명',label.toUpperCase().split(' ').join('\n'),60,6.3,bg,'dm',600,.08),
  logo(87,Math.min(24,122/brand.length),bg)
 ],fruit)
 outside.faces.left=surface(ink,[logo(13,22,bg),artLayer('branch',45,57,bg,bg),caption('Nº 01',87,7,bg)],fruit)
 outside.faces.back=surface(bg,[logo(15,22),textLayer('한글 제품명',product,30,7.5,ink,'pretendard',760),
  caption(label.toUpperCase(),39,4.3),artLayer('branch',59,28,ink,ink),caption(meta,84,3.8)],ink)
 outside.faces.top=surface(bg,[logo(52,18)],fruit)
 outside.faces.bottom=surface(ink,[caption('Nº 01',50,6,bg)],fruit)
 for(const face of faceKeys){
  const fitRatio={front:1.5,back:1.25,left:1.74,right:2.12,top:.43,bottom:.36}[face]
  for(const layer of outside.faces[face].layers)layer.fitRatio=fitRatio
 }
 return outside
}
export const defaultTitle='제주 감귤차 패키지'
export function makeProject(blank=false):Project{
 return {
  version:2,id:uid(),title:blank?'새 패키지':defaultTitle,
  box:{...initialBox},scene:{...initialScene},
  design:{outside:blank?blankDesign():templateDesign(templates[0]),inside:blankDesign()},
  assets:{},quantity:1000,
 }
}
