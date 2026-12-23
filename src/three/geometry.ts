import * as T from 'three'
import type {Panel, Point} from '../core/net'
import type {Packaging} from '../core/types'

function flat(o:Panel){
 const make=(points:Point[])=>points.map(([x,y])=>new T.Vector2(x-o.w/2,o.h/2-y))
 const shape=new T.Shape(make(o.border))
 shape.holes=o.holes.map(pts=>new T.Path(make(pts)))
 const geo=new T.ShapeGeometry(shape)
 const a=geo.getAttribute('position'),uv=geo.getAttribute('uv')
 for(let i=0;i<a.count;i++)uv.setXY(i,a.getX(i)/o.w+.5,a.getY(i)/o.h+.5)
 return geo
}
function curved(o:Panel,d:number){
 const geo=new T.PlaneGeometry(o.w,o.h,48,2)
 const attr=geo.getAttribute('position')
 for(let i=0;i<attr.count;i++){
   const f=2*attr.getX(i)/o.w
   if(o.part==='cap'){
     const sign=o.dir==='T'?1:-1
     attr.setY(i,(attr.getY(i)+sign*o.h/2)*(1-f*f)-sign*o.h/2)
   }else attr.setZ(i,d*.5*(1-f*f))
 }
 geo.computeVertexNormals()
 return geo
}
export function panelGeo(o:Panel,box:Packaging){
 const pillow=box.model==='pillow'&&o.part!=='glue'
 const geo=pillow?curved(o,box.size.depth-box.thickness):flat(o)
 return geo
}
export function rimGeometry(o:Panel,thickness:number){
 const data:number[]=[]
 for(const loop of [o.border,...o.holes]){
  loop.forEach(([x,y],i)=>{
   const [xx,yy]=loop[(i+1)%loop.length]
   const a=x-o.w/2,b=o.h/2-y,c=xx-o.w/2,d=o.h/2-yy
   data.push(a,b,0,c,d,0,c,d,-thickness,c,d,-thickness,a,b,-thickness,a,b,0)
  })
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.computeVertexNormals()
 return geo
}
export function edges(o:Panel){
 const cut:T.Vector3[]=[],crease:T.Vector3[]=[]
 const onHinge=([x,y]:Point)=>{
  if(o.parent<0)return false
  return o.dir==='L'?x===o.w:o.dir==='R'?x===0:o.dir==='T'?y===o.h:y===0
 }
 const convert=([x,y]:Point)=>new T.Vector3(x-o.w/2,o.h/2-y,.18)
 for(const loop of [o.border,...o.holes]){
   loop.forEach((p,i)=>{
    const q=loop[(i+1)%loop.length],target=onHinge(p)&&onHinge(q)?crease:cut
    target.push(convert(p),convert(q))
   })
 }
 return {cut:new T.BufferGeometry().setFromPoints(cut),crease:new T.BufferGeometry().setFromPoints(crease)}
}
