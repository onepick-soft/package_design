import {openDB,type DBSchema} from 'idb'
import {uid,type Asset,type Project} from '../core/types'
import {faceThumb} from '../art/paint'
import {prepare} from '../art/assets'
import {get,notify,switchProject,useStudio} from './studio'

export type Summary={id:string;title:string;stamp:number;thumb:string;model:Project['box']['model'];size:Project['box']['size']}
export type Version={key:string;slot:string;name:string;stamp:number;preview:string;doc:Project}
type RecordDoc=Omit<Project,'assets'>&{assets:string[]}
interface StudioDB extends DBSchema{
 projects:{key:string;value:RecordDoc}
 index:{key:string;value:Summary}
 media:{key:string;value:Asset}
 versions:{key:string;value:Version;indexes:{byProject:string}}
 meta:{key:string;value:string}
}
function connect(){return openDB<StudioDB>('foldly-studio',1,{upgrade(db){
 db.createObjectStore('projects',{keyPath:'id'})
 db.createObjectStore('index',{keyPath:'id'})
 db.createObjectStore('media',{keyPath:'id'})
 db.createObjectStore('versions',{keyPath:'key'}).createIndex('byProject','doc.id')
 db.createObjectStore('meta')
}})}
let instance:ReturnType<typeof connect>|undefined
function database(){return instance??=connect()}
export async function listProjects(){
 const db=await database()
 return (await db.getAll('index')).sort((a,b)=>b.stamp-a.stamp)
}
export async function persist(doc:Project,active=true){
 const db=await database()
 const {width,height}=doc.box.size
 const thumb=faceThumb(doc,'outside','front',width,height).toDataURL('image/webp',.82)
 const tx=db.transaction(['projects','index','media','meta'],'readwrite')
 const media=tx.objectStore('media')
 const pending=[]
 for(const a of Object.values(doc.assets)){
   if(!await media.getKey(a.id))pending.push(media.add(a))
 }
 pending.push(tx.objectStore('projects').put({...doc,assets:Object.keys(doc.assets)}))
 pending.push(tx.objectStore('index').put({id:doc.id,title:doc.title,stamp:Date.now(),size:doc.box.size,model:doc.box.model,thumb}))
 if(active)pending.push(tx.objectStore('meta').put(doc.id,'active'))
 await Promise.all([...pending,tx.done])
}
export async function readProject(id:string){
 const db=await database()
 const record=await db.get('projects',id)
 if(!record)throw new Error('프로젝트가 없습니다.')
 const assets:Project['assets']={}
 const files=await Promise.all(record.assets.map(key=>db.get('media',key)))
 for(const asset of files){
  if(!asset)throw new Error('저장된 이미지를 읽을 수 없습니다.')
  assets[asset.id]=asset
 }
 await prepare(assets)
 return {...record,assets}
}
let timer:ReturnType<typeof setTimeout>|undefined
let writing:Promise<void>=Promise.resolve()
export function saveNow(){
 clearTimeout(timer)
 const {doc,saved}=get()
 if(saved==='loading'||saved==='saved')return Promise.resolve(true)
 useStudio.setState({saved:'saving'})
 const task=writing.then(()=>persist(doc))
 writing=task.catch(()=>{})
 return task.then(()=>{
  if(get().doc===doc)useStudio.setState({saved:'saved'})
  return true
 },()=>{
  if(get().doc===doc)useStudio.setState({saved:'error'})
  notify('자동 저장 실패 · JSON으로 내보내서 작업을 보관하세요.',true)
  return false
 })
}
export async function bootstrap(){
 try{
  const db=await database()
  const active=await db.get('meta','active')
  if(active){switchProject(await readProject(active),'saved');return}
  switchProject(get().doc)
  await saveNow()
 }catch{
  useStudio.setState({saved:'error'})
  notify('저장소를 열 수 없습니다. 작업 파일을 JSON으로 보관하세요.',true)
 }
}
export function watchChanges(){
 const unsubscribe=useStudio.subscribe((s,prev)=>{
  if(s.doc!==prev.doc&&s.saved==='dirty'){
    clearTimeout(timer)
    timer=setTimeout(()=>void saveNow(),450)
  }
 })
 function onHide(){if(document.visibilityState==='hidden'&&get().saved==='dirty')void saveNow()}
 function onExit(e:BeforeUnloadEvent){if(['dirty','saving','error'].includes(get().saved)){e.preventDefault();e.returnValue=true}}
 document.addEventListener('visibilitychange',onHide)
 window.addEventListener('beforeunload',onExit)
 return ()=>{unsubscribe();document.removeEventListener('visibilitychange',onHide);window.removeEventListener('beforeunload',onExit)}
}
export async function openProject(doc:Project){
 if(!await saveNow())return
 switchProject(doc);await saveNow()
}
export async function duplicateProject(id:string){
 const doc=await readProject(id)
 await persist({...doc,id:uid(),title:doc.title+' 복사본'},false)
}
export async function deleteProject(id:string){
 if(id===get().doc.id)throw new Error('열린 프로젝트는 다른 작업으로 전환한 후 삭제하세요.')
 const db=await database()
 const tx=db.transaction(['projects','index','media','versions'],'readwrite')
 const projects=tx.objectStore('projects')
 const versions=tx.objectStore('versions')
 await projects.delete(id);await tx.objectStore('index').delete(id)
 const keys=await versions.index('byProject').getAllKeys(id)
 for(const key of keys)await versions.delete(key)
 const retained=new Set((await projects.getAll()).flatMap(d=>d.assets))
 const media=tx.objectStore('media')
 for(const key of await media.getAllKeys())if(!retained.has(key))await media.delete(key)
 await tx.done
}
export async function versionsOf(id:string){
 return (await (await database()).getAllFromIndex('versions','byProject',id)).sort((a,b)=>a.slot.localeCompare(b.slot))
}
export async function snapshotVersion(slot:string,name:string,preview:string){
 const doc=get().doc
 await (await database()).put('versions',{key:doc.id+':'+slot,slot,name,stamp:Date.now(),preview,doc})
}
