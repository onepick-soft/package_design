import * as T from 'three'
import type {Layout,Packaging, SceneConfig} from '../core/types'
import {canvas} from '../art/paint'
import type {Net} from '../core/net'
import {PackageRig} from './rig'

function floorShadow(){
 const cv=canvas(512,512),ctx=cv.getContext('2d')!
 ctx.fillStyle='#1b112c'
 ctx.filter='blur(28px)'
 ctx.globalAlpha=.66
 ctx.fillRect(102,110,306,300)
 ctx.filter='blur(6px)';ctx.globalAlpha=.85
 ctx.fillRect(118,115,276,282)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 const plane=new T.Mesh(new T.PlaneGeometry(1,1),mat)
 plane.rotation.x=-Math.PI/2
 return plane
}
function castShadow(){
 const cv=canvas(512,512),ctx=cv.getContext('2d')!
 const g=ctx.createRadialGradient(256,256,5,256,256,255)
 g.addColorStop(0,'#181328b0');g.addColorStop(.45,'#1b13316b');g.addColorStop(1,'#211b3100')
 ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
 const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 plane.rotation.x=-Math.PI/2
 return plane
}
export type Placement={x:number;y:number;z:number;angle:number}
export function places(layout:Layout,box:Packaging){
 const {width:w,height:h,depth:d}=box.size
 const origin={x:0,y:0,z:0,angle:0}
 switch(layout){
 case 'single':return [origin]
 case 'pair':return [{...origin,x:-w*.63,z:d*.14},{...origin,x:w*.63,angle:-.48,z:-d*.17}]
 case 'trio':return [{...origin,x:-w*1.18,z:-d*.3,angle:.19},{...origin,z:d*.4},{...origin,x:w*1.18,z:-d*.3,angle:-.18}]
 case 'stack':return [{...origin,y:-h*.5},{...origin,y:h*.5,angle:-.12}]
 case 'set':return [{...origin,x:w*.24}]
 }
}
export function studioObjects(net:Net,box:Packaging,layout:Layout,unbox:boolean){
 const positions=places(layout,box)
 const rigs=positions.map(()=>new PackageRig(net,box,layout==='set',unbox))
 const root=new T.Group(),floor=new T.Group()
 const grid=new T.GridHelper(1,48,'#9695ae','#acadc0')
 grid.material.transparent=true;grid.material.opacity=.3;grid.material.depthWrite=false
 const {width:w,height:h,depth:d}=net.foldSize
 grid.scale.setScalar(Math.max(w,d,h)*5)
 const y=-h*(layout==='stack'?1:.5)-box.thickness
 grid.position.y=y-.2
 floor.add(grid)
 const shadows:ReturnType<typeof floorShadow>[]=[]
 const casts:ReturnType<typeof castShadow>[]=[]
 const groundAt=(p:Placement)=>{
   const shadow=floorShadow(),cast=castShadow()
   shadow.scale.set(w*1.83,d*1.82,1)
   shadow.position.set(p.x,y,p.z);shadow.rotation.z=p.angle
   cast.scale.set(w*2.36,d*2.38+h*.46,1);cast.position.set(p.x,y-.1,p.z)
   shadows.push(shadow);casts.push(cast)
   floor.add(shadow,cast)
 }
 rigs.forEach((rig,i)=>{
   const pos=positions[i]
   rig.root.position.set(pos.x,pos.y,pos.z)
   rig.root.rotation.y=pos.angle
   root.add(rig.root)
   if(layout!=='stack'||i===0)groundAt(pos)
 })
 if(layout==='set')groundAt({x:-w*1.11,y:0,z:-d*.51,angle:0})
 function updateGround(scene:SceneConfig,visible:boolean){
   floor.visible=visible
   grid.visible=scene.grid
   shadows.forEach((s,i)=>{
    s.visible=scene.ground;s.material.opacity=scene.shadow/100*.8
    const cast=casts[i]
    cast.visible=scene.ground;cast.material.opacity=scene.shadow/100*.78
    cast.position.x=s.position.x+(50-scene.light)*.008*h
    cast.position.z=s.position.z-h*.16
   })
 }
 function dispose(){
   for(const r of rigs)r.dispose()
   grid.dispose()
   for(const mesh of [...shadows,...casts]){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose()}
 }
 return {root,floor,rigs,updateGround,dispose}
}
