import {z} from 'zod'
import {artKeys,faceKeys,fonts,modelKeys,papers,sides,uid,type Project} from '../core/types'
import {artLayer,blankDesign,imageLayer,makeProject,textLayer} from '../core/templates'
import {fromUrl,prepare} from '../art/assets'
const color=z.string().regex(/^#[\da-fA-F]{6}$/)
const key=z.string().regex(/^[a-zA-Z\d_-]{1,100}$/).refine(v=>!Object.prototype.hasOwnProperty.call(Object.prototype,v))
const url=z.string().regex(/^data:image\/(png|webp|jpeg);base64,[A-Za-z\d+/]+=*$/)
const num=(min:number,max:number)=>z.number().min(min).max(max)
const label=z.string().max(500)
const base={id:key,name:label,x:num(-100,200),y:num(-100,200),size:num(.1,240),rotation:num(-360,360),color,fitRatio:num(.01,10).optional(),
 effect:z.enum(['none','gold','silver','emboss']),hidden:z.boolean(),locked:z.boolean(),opacity:num(0,1)}
const layer=z.discriminatedUnion('kind',[
 z.object({...base,kind:z.literal('text'),text:z.string().max(2500),font:z.enum(fonts),weight:num(100,1000),tracking:num(-.2,.5),align:z.enum(['left','center','right']),autoFit:z.boolean().optional()}),
 z.object({...base,kind:z.literal('image'),asset:key,code:z.enum(['ean','qr']).optional()}),
 z.object({...base,kind:z.literal('art'),art:z.enum(artKeys),ink:color,accent:color})
])
const surface=z.object({color:color.nullable(),secondary:color,pattern:z.enum(['solid','stripes','checks','dots','gradient']),layers:z.array(layer).max(500)})
const design=z.object({faces:z.record(z.enum(faceKeys),surface),full:key.optional()})
const project=z.object({
 id:key,version:z.literal(2),title:label.min(1),quantity:num(1,1e7).int(),
 box:z.object({model:z.enum(modelKeys),paper:z.enum(papers),thickness:num(.1,4),gsm:num(60,1500),
 size:z.object({width:num(10,800),height:num(10,800),depth:num(10,800)}),finish:z.enum(['matte','gloss']),
 dust:z.boolean(),notch:z.boolean(),hang:z.boolean(),window:num(15,90),insert:z.boolean()}),
 scene:z.object({backdrop:z.enum(['studio','gradient','solid','table','shelf','cafe','photo']),background:color,end:color,photo:key.optional(),
 light:num(0,100),shadow:num(0,100),grid:z.boolean(),ground:z.boolean(),lines:z.boolean(),cutColor:color,layout:z.enum(['single','pair','trio','stack','set'])}),
 design:z.object({outside:design,inside:design}),
 assets:z.record(key,z.object({id:key,name:label,width:num(1,40000).int(),height:num(1,40000).int(),src:url}))
})
export function validate(data:unknown):Project{
 const doc:Project=project.parse(data)
 const check=(id:string)=>{if(!doc.assets[id]||doc.assets[id].id!==id)throw new Error('이미지 정보가 없습니다.')}
 if(doc.scene.photo)check(doc.scene.photo)
 for(const side of sides){
  const d=doc.design[side]
  if(d.full)check(d.full)
  for(const f of faceKeys){
   const layers=d.faces[f].layers
   if(new Set(layers.map(l=>l.id)).size!==layers.length)throw new Error('레이어 식별자가 중복됩니다.')
   for(const l of layers)if(l.kind==='image')check(l.asset)
  }
 }
 for(const id of Object.keys(doc.assets))check(id)
 return doc
}
const oldNum=(max:number)=>num(0,max).int()
const legacy=z.object({
 name:label,m:oldNum(7),d:z.array(num(10,800)).length(3),th:num(.1,5),gsm:num(50,1200),mat:oldNum(6),dust:z.boolean(),thumb:z.boolean(),
 hanger:z.boolean(),win:num(15,90),ground:z.boolean(),lines:z.boolean(),cut:color,bg:color,scene:oldNum(4),light:num(0,100),shadow:num(0,100),
 finish:oldNum(1),layout:oldNum(4),qty:num(1,1e7),insert:z.boolean(),photo:url.or(z.literal('')).optional(),full0:url.or(z.literal('')).optional(),full1:url.or(z.literal('')).optional(),
 f:z.array(z.object({color:color.or(z.literal('')),end:color,pattern:oldNum(4),items:z.array(z.object({
  type:z.enum(['text','image','orange','rect','circle','bean','leaf','triangle','star']),src:url.optional(),text:z.string().max(2500),x:num(0,100),y:num(0,100),size:num(.1,240),r:num(-180,180),color,bold:z.boolean(),font:oldNum(4),fx:oldNum(3)
 })).max(500)})).length(12)
})
async function migrate(data:unknown):Promise<Project>{
 const v=legacy.parse(data)
 const p=makeProject(true)
 p.title=v.name||'이전 프로젝트'
 p.box={model:modelKeys[v.m],paper:(['plain','sbs','kraft','emboss','black','corrugated','coated'] as const)[v.mat],
 size:{width:v.d[0],depth:v.d[1],height:v.d[2]},thickness:Math.min(4,v.th),gsm:Math.max(60,v.gsm),dust:v.dust,notch:v.thumb&&!v.hanger,hang:v.hanger,window:v.win,insert:v.insert,finish:v.finish?'gloss':'matte'}
 p.scene={...p.scene,background:v.bg,layout:(['single','pair','trio','stack','set'] as const)[v.layout],grid:v.ground,ground:v.ground,lines:v.lines,cutColor:v.cut,
 backdrop:(['solid','studio','table','cafe','shelf'] as const)[v.scene],light:v.light,shadow:v.shadow}
 p.quantity=Math.ceil(v.qty)
 async function add(src:string){
  const a=await fromUrl('이전 이미지',src);p.assets[a.id]=a;return a.id
 }
 if(v.photo){p.scene.photo=await add(v.photo);p.scene.backdrop='photo'}
 for(const [i,s] of sides.entries()){
  const design=blankDesign()
  const full=i===0?v.full0:v.full1
  if(full)design.full=await add(full)
  for(const [j,f] of faceKeys.entries()){
   const orig=v.f[i*6+j],face=design.faces[f]
   face.color=orig.color||null;face.secondary=orig.end;face.pattern=(['solid','stripes','dots','checks','gradient'] as const)[orig.pattern]
   for(const l of orig.items){
    const item=l.type==='text'?textLayer('텍스트',l.text,l.y,l.size,l.color,(['system','serif','pretendard','nanum','noto'] as const)[l.font],l.bold?800:400):
     l.type==='image'?imageLayer(await add(l.src!),l.text.slice(0,120)):artLayer(l.type==='orange'?'mandarin':l.type==='rect'?'square':l.type,l.y,l.size,l.color)
    face.layers.push({...item,x:l.x,y:l.y,size:l.size,rotation:l.r,effect:(['none','gold','silver','emboss'] as const)[l.fx]})
   }
  }
  p.design[s]=design
 }
 return p
}
export async function importData(file:File){
 if(file.size>150*1024*1024)throw new Error('150MB 이하의 프로젝트를 선택하세요.')
 const raw=JSON.parse(await file.text())
 const p=validate(raw?.version===2?raw:await migrate(raw))
 // Imported ids are not trusted as keys for another project's media.
 const map=new Map(Object.keys(p.assets).map(id=>[id,uid()]))
 p.assets=Object.fromEntries(Object.values(p.assets).map(a=>{
  const id=map.get(a.id)!
  return [id,{...a,id}]
 }))
 if(p.scene.photo)p.scene.photo=map.get(p.scene.photo)
 for(const s of sides){
   if(p.design[s].full)p.design[s].full=map.get(p.design[s].full!)
   for(const f of faceKeys)for(const l of p.design[s].faces[f].layers)if(l.kind==='image')l.asset=map.get(l.asset)!
 }
 p.id=uid()
 await prepare(p.assets)
 return p
}
