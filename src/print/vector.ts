import type {Net,Panel} from '../core/net'
import {lines,outline} from '../core/net'
import {round,faceNames,type Project,type Packaging} from '../core/types'
import {models,stock} from '../core/catalog'
import {innerSize} from '../core/production'
import {cmyk} from './checks'
import {fontLabels,mmLabel,sides} from '../core/types'
export function label(o:Panel){
 return o.face?faceNames[o.face]:({tab:'잠금날개',glue:'풀칠',handle:'손잡이',dust:'먼지날개',wing:'옆날개',lock:'잠금 바닥',face:'',cap:'',lip:'',gusset:'옆날개'})[o.part]
}
export function cutSvg(net:Net,color:string,annotations=true){
 const {x,y,width:w,height:h}=net.bounds
 const n=(v:number)=>round(v,4)
 const start='<svg xmlns="http://www.w3.org/2000/svg" width="'+n(w)+'mm" height="'+n(h)+'mm" viewBox="'+[x,y,w,h].map(n).join(' ')+'">'
 const group=(id:string,content:string)=>'<g id="'+id+'">'+content+'</g>'
 const map=(fn:(o:Panel)=>string)=>net.panels.map(o=>'<g transform="translate('+n(o.x)+' '+n(o.y)+')">'+fn(o)+'</g>').join('')
 const aux='<defs><pattern id="glue" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="#aaa" stroke-width=".2"/></pattern></defs>'+
 group('Bleed',map(o=>'<path d="'+outline(o)+'" stroke="#c2ddff" stroke-width="6" stroke-linejoin="round" fill="none"/>'))+
 group('Panels',map(o=>'<path d="'+outline(o)+'" fill-rule="evenodd" fill="'+(o.part==='glue'?'url(#glue)':'white')+'"/>'))+
 group('Safe',map(o=>o.face&&o.w>6&&o.h>6?'<rect x="3" y="3" width="'+n(o.w-6)+'" height="'+n(o.h-6)+'" stroke="#218379" stroke-width=".2" stroke-dasharray="2 1" fill="none"/>':''))+
 group('Labels',map(o=>'<text text-anchor="middle" font-family="sans-serif" font-size="'+Math.min(4,o.w/(label(o).length+1),o.h/3)+'" x="'+n(o.w/2)+'" y="'+n(o.h/2)+'">'+label(o)+'</text>'))
 return start+(annotations?aux:'')+group('Cut','<path d="'+lines(net.cut)+'" fill="none" stroke="'+color+'" stroke-width=".25"/>')+
 group('Fold','<path d="'+lines(net.crease)+'" fill="none" stroke="#df2f47" stroke-width=".25" stroke-dasharray="3 1.5"/>')+'</svg>'
}
export function spec(doc:Project,net:Net){
 const b:Packaging=doc.box
 const colors=new Set<string>([stock[b.paper].color]),fonts=new Set<string>(),effects=new Set<string>()
 for(const side of sides)for(const surface of Object.values(doc.design[side].faces)){
   if(surface.color)colors.add(surface.color)
   if(surface.pattern!=='solid')colors.add(surface.secondary)
   for(const l of surface.layers){
    if(l.hidden||l.kind==='image')continue
    colors.add(l.color)
    if(l.kind==='art'){colors.add(l.ink);colors.add(l.accent)}
    if(l.kind==='text')fonts.add(fontLabels[l.font])
    if(l.effect!=='none')effects.add(l.effect)
   }
 }
 return [doc.title,models[b.model].name,'외측 '+mmLabel(b.size),'내측 추정 '+mmLabel(innerSize(b)),
 '도련 포함 전개도 '+round(net.bounds.width)+' × '+round(net.bounds.height)+' mm',
 stock[b.paper].name+' '+b.gsm+' gsm, '+b.thickness+' mm',b.finish==='matte'?'무광':'유광',
 '마감 효과 '+([...effects].join(', ')||'없음'),'수량 '+doc.quantity+'개','글꼴 '+[...fonts].join(', '),'',
 '지정색과 CMYK 근사값 (%)',...[...colors].map(c=>c+'  '+cmyk(c).join(' / ')),
 '이미지 내 색상은 제외합니다. 실제 제작 전 인쇄소와 최종 칼선을 확인하세요.'].join('\n')
}
