import {uid,type Asset,type Assets} from '../core/types'

const decoded=new WeakMap<Asset, HTMLImageElement>()
export function imageOf(asset?:Asset){return asset&&decoded.get(asset)}
export async function decode(asset:Asset){
 if(decoded.has(asset))return
 const im=new Image()
 im.src=asset.src
 await im.decode()
 if(!im.naturalWidth||!im.naturalHeight)throw new Error('이미지 크기를 확인할 수 없어요.')
 if(im.naturalWidth!==asset.width||im.naturalHeight!==asset.height)throw new Error('이미지 크기 정보가 다릅니다.')
 decoded.set(asset,im)
}
export async function prepare(assets:Assets){
 for(const a of Object.values(assets))await decode(a)
}
export async function fromUrl(name:string,src:string){
 const img=new Image()
 img.src=src;await img.decode()
 const asset:Asset={id:uid(),name,src,width:img.naturalWidth,height:img.naturalHeight}
 decoded.set(asset,img)
 return asset
}
export async function readImage(file:File){
 if(!/^image\/(png|webp|jpeg)$/.test(file.type))throw new Error('PNG, JPG, WebP 이미지를 선택해 주세요.')
 if(file.size>24*1024*1024)throw new Error('한 장에 24MB 이하인 이미지를 선택해 주세요.')
 const src=await new Promise<string>((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error)
   reader.readAsDataURL(file)
 })
 return fromUrl(file.name,src)
}
export async function readyFonts(){
 await Promise.allSettled([
   document.fonts.load('900 48px Fraunces','mori'),
   document.fonts.load('700 16px "DM Sans Variable"','BOTANICAL TEA'),
   document.fonts.load('600 16px "Pretendard Variable"','제주 감귤차')
 ])
}
