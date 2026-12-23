import {localSize,type Net} from '../core/net'
import {stock} from '../core/catalog'
import {faceNames,round,sides,type Face,type Project,type Side} from '../core/types'
import {layerBox,physicalSize} from '../art/paint'

export interface Finding{
 id:string;panel:number;side:Side;face:Face;layer?:string;level:'error'|'warning';message:string
}
export const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
export function luminance(color:string){
 return rgb(color).reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0)
}
export function ratio(a:string,b:string){
 const x=luminance(a)+.05,y=luminance(b)+.05
 return Math.max(x,y)/Math.min(x,y)
}
export function cmyk(color:string){
 const arr=rgb(color),m=Math.max(...arr)
 return [...arr.map(v=>m?1-v/m:0),1-m].map(v=>Math.round(v*100))
}
export function dpiLevel(dpi:number){
 return dpi<150?'error':dpi<300?'warning':null
}
export function inspect(doc:Project,net:Net){
 const results:Finding[]=[]
 for(const side of sides){
  const design=doc.design[side]
  const full=design.full?doc.assets[design.full]:null
  if(full){
   const dpi=25.4*Math.min(full.width/net.bounds.width,full.height/net.bounds.height)
   const level=dpiLevel(dpi)
   if(level)results.push({id:side+'-full',panel:0,side,face:'front',level,message:'전체 도안 '+Math.floor(dpi)+' dpi'})
  }
  const visited=new Set<Face>()
  for(const o of net.panels){
    const face=o.face
    if(!face||visited.has(face))continue
    visited.add(face)
    const f=design.faces[face],{w,h}=localSize(o),bg=f.color||stock[doc.box.paper].color
    function note(message:string,layer?:string,level:Finding['level']='warning'){
      results.push({id:side+'-'+results.length,panel:o.id,face:face!,side,level,layer,message})
    }
    const gamut=(c:string)=>Math.max(...rgb(c))-Math.min(...rgb(c))>.965
    if(gamut(bg))note('고채도 배경 · 색상 교정 확인')
    if(f.pattern!=='solid'&&!full)note('도련 3 mm의 패턴 연결 확인')
    const visible=f.layers.filter(l=>!l.hidden&&l.opacity>.01).map(l=>({l,...layerBox(l,w,h,doc.assets)}))
    for(const item of visible){
      const {l,cx,cy,dx,dy}=item
      const safe=Math.min(cx-dx,cy-dy,w-cx-dx,h-cy-dy)
      if(safe<3)note(l.name+' · 안전 여백 3 mm 침범',l.id,safe<0?'error':'warning')
      if(o.holes.length&&o.face==='front'&&Math.abs(cx-w/2)<dx+w*doc.box.window/200&&Math.abs(cy-h*.52)<dy+h*.185)note(l.name+' · 창문과 겹침',l.id)
      if(l.kind==='image'){
        const a=doc.assets[l.asset]
        if(!a){note('이미지 누락',l.id,'error');continue}
        const dpi=25.4*a.width/item.width
        const level=dpiLevel(dpi)
        if(level)note(l.name+' · '+Math.floor(dpi)+' dpi (권장 300)',l.id,level)
        if(l.code&&(safe<3||visible.some(v=>v.l!==l&&Math.abs(cx-v.cx)<dx+v.dx&&Math.abs(cy-v.cy)<dy+v.dy)))note('코드 여백에 요소가 겹칠 수 있어요.',l.id)
      }
      if(l.kind==='text'){
       const pt=physicalSize(l,w,h)*72/25.4
       if(pt<6)note(l.name+' · '+round(pt,1)+' pt로 작음',l.id)
       const contrast=ratio(l.color,bg)
       if(contrast<(pt>=18?3:4.5))note(l.name+' · 대비 '+round(contrast,1)+':1',l.id)
       if(gamut(l.color))note(l.name+' · 고채도 글자',l.id)
      }
    }
  }
 }
 return results
}
export function checkReport(issues:Finding[]){
 return ['Foldly · 인쇄 전 참고용 검토','',
 ...issues.map(i=>[i.level==='error'?'오류':'주의',i.side==='outside'?'바깥':'안쪽',faceNames[i.face],i.message].join(' / ')),
 issues.length?'총 '+issues.length+'건 확인 필요':'기본 검사 통과',
 '기본색 대비, 원본 DPI, 안전 여백 기준입니다. 도련, 최종 출력 해상도, 색 교정, 창·접착부 간섭은 인쇄소와 확인하세요.'].join('\n')
}
