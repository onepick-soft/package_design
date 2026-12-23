import * as T from 'three'
import {stock} from '../core/catalog'
import {clamp,type Packaging,type Project,type Side} from '../core/types'
import type {Net,Panel} from '../core/net'
import {panelCanvas} from '../art/paint'
import {stationery} from '../art/stationery'
import {edges,panelGeo,rimGeometry} from './geometry'

const degree=Math.PI/180
function grainTexture(){
 const data=new Uint8Array(256*256*4)
 let seed=101
 for(let i=0;i<data.length;i+=4){
  seed=seed*48271%2147483647
  data[i]=data[i+1]=data[i+2]=seed%256;data[i+3]=255
 }
 const t=new T.DataTexture(data,256,256)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.repeat.set(3,3);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
type Hinge={node:T.Group;body:T.Group;panel:Panel;sx:number;sy:number}
interface Paint {mat:T.MeshStandardMaterial; o:Panel;side:Side}
function block(parent:T.Group,w:number,h:number,d:number,color:string,x:number,y:number,z:number){
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.65}))
 mesh.position.set(x,y,z);parent.add(mesh);return mesh
}
export class PackageRig{
 root=new T.Group()
 private hinges:Hinge[]=[]
 private paint:Paint[]=[]
 private grain=grainTexture()
 private edgeInk=new T.LineBasicMaterial({color:0x202333})
 private creaseInk=new T.LineDashedMaterial({color:0xfc4356,dashSize:2,gapSize:1.5})
 private guides:T.Group[]=[]
 private product=new T.Group()
 private tray=new T.Group()
 private set=new T.Group()
 private card=new T.Group()
 private band=new T.Group()
 private accent:T.MeshStandardMaterial[]=[]
 private covers:T.MeshStandardMaterial[]=[]
 private labels=new Map<'bottle'|'card'|'band',T.MeshStandardMaterial>()
 private lastDesign?:Project['design']['outside']
 private net:Net
 private box:Packaging
 private paper=new T.MeshStandardMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:3})
 private hasSet:boolean
 private unbox:boolean
 constructor(net:Net,box:Packaging,hasSet:boolean,unbox:boolean){
  this.net=net
  this.box=box
  this.hasSet=hasSet
  this.unbox=unbox
  this.root.name='Foldly'
  for(const o of net.panels)this.addPanel(o)
  this.addContents()
 }
 private addPanel(o:Panel){
  const {box,net}=this
  const {depth:d}=net.foldSize
  const t=box.thickness
  const node=new T.Group(),body=new T.Group()
  node.name='crease_'+o.id
  body.name=o.face??o.part
  const sx=o.dir==='L'?-1:o.dir==='R'?1:0,sy=o.dir==='B'?-1:o.dir==='T'?1:0
  if(o.parent>=0){
    const parent=this.hinges[o.parent]
    parent.body.add(node)
    node.position.set(sx*parent.panel.w/2,sy*parent.panel.h/2,0)
    const inset=({glue:1.7,dust:1.5,tab:1.7,wing:1.6,handle:0,lock:o.face?0:1.5,cap:0,lip:.5,face:0,gusset:0})[o.part]
    body.position.set(sx*o.w/2,sy*o.h/2,-inset*t)
  }else{
    this.root.add(node)
    node.position.z=box.model==='pillow'?0:d/2
  }
  node.add(body)
  this.hinges.push({node,body,panel:o,sx,sy})
  const geo=panelGeo(o,box)
  for(const side of ['outside','inside'] as const){
   const mat=new T.MeshStandardMaterial({
     side:side==='outside'?T.FrontSide:T.BackSide,bumpMap:this.grain,roughness:.86
   })
   this.paint.push({mat,o,side})
   const face=new T.Mesh(geo,mat)
   face.name=body.name+'_'+side
   if(o.face)face.userData={panel:o.id,side}
   if(side==='inside')face.position.z=-t
   body.add(face)
  }
  if(box.model!=='pillow')body.add(new T.Mesh(rimGeometry(o,t),this.paper))
  const lines=new T.Group()
  const e=edges(o)
  const solid=new T.LineSegments(e.cut,this.edgeInk)
  const dash=new T.LineSegments(e.crease,this.creaseInk)
  dash.computeLineDistances();dash.position.z=.04
  lines.add(solid,dash)
  this.guides.push(lines);body.add(lines)
 }
 private addContents(){
  const {width:w,height:h,depth:d}=this.net.foldSize
  const paper=stock[this.box.paper].color
  this.root.add(this.tray,this.product)
  if(this.box.model==='sleeve'){
   block(this.tray,w*.95,h*.985,d*.94,paper,0,0,0)
  }
  if(this.box.insert||this.unbox){
   block(this.tray,w*.94,h*.16,d*.89,paper,0,-h*.4,0)
   for(const sign of [-1,1])block(this.tray,w*.022,h*.59,d*.9,paper,sign*w*.34,-h*.108,0)
  }
  if(this.box.insert||this.unbox||this.box.model==='window'){
   const radius=Math.min(w*.29,d*.36)
   const bottle=new T.Mesh(new T.CylinderGeometry(radius*.9,radius,h*.57,42),new T.MeshStandardMaterial({roughness:.33}))
   bottle.position.y=-h*.045;this.product.add(bottle)
   const label=new T.Mesh(new T.CylinderGeometry(radius*.99,radius*1.02,h*.33,42,1,true,-1.04,2.08),new T.MeshStandardMaterial({roughness:.72}))
   label.position.y=-h*.045;this.product.add(label)
   this.labels.set('bottle',label.material)
   const lid=new T.Mesh(new T.CylinderGeometry(radius*.82,radius*.83,h*.089,42),new T.MeshStandardMaterial({color:'#f8dfaf'}))
   lid.position.y=h*.285;this.product.add(lid)
   this.accent.push(bottle.material)
  }
  if(!this.hasSet)return
  this.root.add(this.set,this.band,this.card)
  // A bag has two printed panels, gussets and an open top, all with separate materials.
  const tx=-w*1.35,ty=h*.09,tz=-d*.51
  for(const sign of [-1,1]){
   const side=block(this.set,.45,h*1.18,d,paper,tx+sign*w*.605,ty,tz)
   this.accent.push(side.material)
   const printed=block(this.set,w*1.21,h*1.18,.5,paper,tx,ty,tz+sign*d*.5)
   this.covers.push(printed.material)
  }
  block(this.set,w*1.21,.4,d,paper,tx,-h*.5,tz)
  for(const z of [-.3,.3]){
   const handle=new T.Mesh(new T.TorusGeometry(w*.26,Math.min(w,h)*.014,8,40,Math.PI),new T.MeshStandardMaterial({color:'#51412b'}))
   handle.position.set(tx,h*.675,d*(z*1.63-.51));this.set.add(handle)
  }
  const wrap=block(this.band,w*1.017,h*.157,d*1.038,'#ffffff',0,-h*.13,0)
  this.accent.push(wrap.material)
  const strip=new T.Mesh(new T.PlaneGeometry(w*1.017,h*.157),new T.MeshStandardMaterial({roughness:.6}))
  strip.position.set(0,-h*.13,d*.52+.07);this.band.add(strip)
  this.labels.set('band',strip.material)
  const cw=Math.min(w*.85,h*.67)
  const note=block(this.card,cw,cw*.62,.55,'#ffffff',0,0,0)
  this.labels.set('card',note.material)
  this.card.rotation.y=.19
 }
 update(doc:Project){
  const {paper,finish}=doc.box
  const fiber=stock[paper]
  this.edgeInk.color.set(doc.scene.cutColor)
  this.paper.color.set(fiber.color).multiplyScalar(.94)
  for(const g of this.guides)g.visible=doc.scene.lines
  for(const {mat,o,side} of this.paint){
   const design=doc.design[side]
   const f=o.face&&design.faces[o.face]
   const hasArt=design.full||f&&(f.color||f.layers.length||f.pattern!=='solid')
   const source=hasArt?panelCanvas(doc,this.net,o,side):null
   if((mat.map?.image??null)!==source){
    mat.map?.dispose()
    mat.map=source?new T.CanvasTexture(source):null
    if(mat.map){
      mat.map.anisotropy=4;mat.map.colorSpace=T.SRGBColorSpace
      if(side==='inside'){mat.map.repeat.x=-1;mat.map.offset.x=1}
      mat.map.needsUpdate=true
    }
    mat.needsUpdate=true
   }
   mat.roughness=finish==='gloss'?.22:.88
   mat.bumpScale=fiber.noise*.032
   mat.color.set(hasArt?'#ffffff':fiber.color)
   if(hasArt&&paper==='kraft')mat.color.lerp(new T.Color(fiber.color),.24)
   if(hasArt&&paper==='black')mat.color.multiplyScalar(.86)
  }
  for(const m of this.accent)m.color.set(doc.design.outside.faces.right.color||'#985422')
  const face=this.paint[0].mat
  for(const m of this.covers){m.map=face.map;m.color.copy(face.color);m.needsUpdate=true}
  if(this.lastDesign!==doc.design.outside){
   this.lastDesign=doc.design.outside
   for(const [kind,material] of this.labels){
    material.map?.dispose()
    const texture=new T.CanvasTexture(stationery(doc,kind))
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
    material.map=texture;material.needsUpdate=true
   }
  }
 }
 pose(step:number,lid:number,unboxing:boolean){
  const s=unboxing?4:step
  const open=unboxing?clamp(step-1):lid/100
  const {width:w,depth:d,height:h}=this.net.foldSize
  for(const {node,body,panel:o,sx,sy} of this.hinges){
   if(o.parent<0)continue
   const t=clamp(s-o.stage+1)
   const angle=o.angle*degree*t*(o.opens?1-open:1)
   node.rotation.set(-sy*angle,sx*angle,0)
   if(o.part==='cap')body.position.z=0
   if(o.part==='lock'&&o.parent!==0)body.position.z=-(1+o.parent*.5)*this.box.thickness
  }
  const tray=this.box.model==='sleeve'
  const lift=tray?open*h*.72:0
  this.tray.visible=s>=3
  this.tray.position.y=lift+(tray?(1-clamp(s-3))*h:0)
  this.product.visible=s>=3
  this.product.position.y=lift+(unboxing?clamp(step-3)*h*.77:0)
  this.band.position.y=unboxing?clamp(step)*h*1.23:0
  this.band.visible=!unboxing||step<1
  this.card.position.set(w*.885,-h*.5+Math.min(w*.85,h*.67)*.31+(unboxing?clamp(step-2)*h*.69:0),d*.77)
  this.set.visible=this.card.visible=s>=3
 }
 dispose(){
  const maps=new Set<T.Texture>(),materials=new Set<T.Material>(),geos=new Set<T.BufferGeometry>()
  this.root.traverse(o=>{
   if(o instanceof T.Mesh||o instanceof T.LineSegments){
    geos.add(o.geometry)
    const mat=o.material as T.MeshStandardMaterial
    materials.add(mat)
    if(mat.map)maps.add(mat.map)
   }
  })
  for(const m of maps)m.dispose()
  for(const m of materials)m.dispose()
  for(const g of geos)g.dispose()
  this.grain.dispose()
 }
}
