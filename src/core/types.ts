export const faceKeys = ['front','right','back','left','top','bottom'] as const
export type Face = typeof faceKeys[number]
export const faceNames: Record<Face,string> = {
  front:'앞면', right:'오른쪽', back:'뒷면', left:'왼쪽', top:'윗면', bottom:'아랫면',
}
export const modelKeys = ['reverse','straight','auto','mailer','sleeve','pillow','gable','window'] as const
export type ModelKey = typeof modelKeys[number]
export type Size = { width:number; depth:number; height:number }
export type Side = 'outside'|'inside'
export const papers = ['sbs','kraft','emboss','black','corrugated','plain','coated'] as const
export type Paper = typeof papers[number]
export type Packaging = {
  model:ModelKey
  size:Size
  paper:Paper
  thickness:number
  gsm:number
  finish:'matte'|'gloss'
  dust:boolean
  notch:boolean
  hang:boolean
  window:number
  insert:boolean
}
export const artKeys = ['mandarin','bean','leaf','star','petal','sun','wave','circle','square','triangle','branch','seal','heart','diamond','stripe','bars','bloom'] as const
export type ArtKey = typeof artKeys[number]
export const fonts = ['dm','fraunces','pretendard','serif','system','nanum','noto'] as const
export type Font = typeof fonts[number]
export type Treatment = 'none'|'gold'|'silver'|'emboss'
export type LayerBase = {
  id:string; name:string; x:number; y:number; size:number; rotation:number; color:string;
  effect:Treatment; hidden:boolean; locked:boolean; opacity:number
  /** Minimum height/width when laying out a template layer. New art can be freely sized. */
  fitRatio?:number
}
export type TextLayer = LayerBase & {kind:'text';text:string; font:Font; weight:number; tracking:number; align:'left'|'center'|'right';autoFit?:boolean}
export type ImageLayer = LayerBase & {kind:'image';asset:string; code?:'ean'|'qr'}
export type ArtLayer = LayerBase & {kind:'art'; art:ArtKey; ink:string; accent:string}
export type Layer = TextLayer|ImageLayer|ArtLayer
export type Pattern = 'solid'|'stripes'|'dots'|'checks'|'gradient'
export type Surface = {color:string|null;secondary:string;pattern:Pattern;layers:Layer[]}
export type Design = {faces:Record<Face,Surface>; full?:string}
export type Asset = {id:string; name:string; width:number;height:number;src:string}
export type Assets = Record<string,Asset>
export type Layout = 'single'|'pair'|'trio'|'stack'|'set'
export type SceneConfig = {
  backdrop:'studio'|'solid'|'gradient'|'table'|'cafe'|'shelf'|'photo'
  background:string; end:string; photo?:string
  light:number; shadow:number; grid:boolean; ground:boolean; lines:boolean; cutColor:string
  layout:Layout
}
export type Project = {
  version:2
  id:string
  title:string
  box:Packaging
  design:Record<Side,Design>
  scene:SceneConfig
  assets:Assets
  quantity:number
}
export type Unit = 'mm'|'cm'|'in'
export type View = '3d'|'split'|'flat'
export type Sim = 'normal'|'cmyk'|'gray'|'muted'|'redGreen'|'blueYellow'
export type Tool = 'box'|'templates'|'design'|'media'|'scene'|'print'|'versions'
export type DialogName = 'models'|'projects'|'export'|'calculator'|'codes'|'shelf'|'compare'|'help'|'new'|'confirmDelete'|'import'
export const clamp=(value:number,min=0,max=1)=>Math.min(max,Math.max(min,value))
export const round=(value:number,places=2)=>Number(value.toFixed(places))
export const uid=()=>crypto.randomUUID()
export const mmLabel=(s:Size)=>[s.width,s.depth,s.height].map(v=>round(v)).join(' × ')+' mm'
export const sides:Side[]=['outside','inside']
export const fontFamilies:Record<Font,string>={
  dm:'"DM Sans Variable", "Pretendard Variable", sans-serif',
  fraunces:'"Fraunces", "Pretendard Variable", serif',
  pretendard:'"Pretendard Variable", "Malgun Gothic", sans-serif',
  serif:'Georgia, "Batang", serif',
  system:'Arial, sans-serif',
  nanum:'NanumGothic, "Pretendard Variable", sans-serif',
  noto:'"Noto Sans KR", "Pretendard Variable", sans-serif'
}
export const fontLabels:Record<Font,string>={
  dm:'DM Sans',fraunces:'Fraunces',pretendard:'Pretendard',serif:'Georgia',system:'Arial',nanum:'나눔고딕 (설치 시)',noto:'Noto Sans KR (설치 시)'
}
