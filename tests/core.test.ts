import {describe,it,expect} from 'vitest'
import {availableFaces,initialBox} from '../src/core/catalog'
import {createNet,excludeFold,localSize,toLocal,toPanel} from '../src/core/net'
import {modelKeys} from '../src/core/types'
import {fitProduct,innerSize,nesting} from '../src/core/production'
import {makeProject,templateDesign,templates} from '../src/core/templates'
import {cutSvg} from '../src/print/vector'
import {cmyk,dpiLevel,ratio} from '../src/print/checks'
import {change,get,selectTool,setBox,setLayer,switchProject,travel,ui} from '../src/state/studio'
import {validate} from '../src/state/import'

describe('fold geometry',()=>{
 for(const model of modelKeys){
  it(model+' covers all editable faces without drawing full cuts over creases',()=>{
   const n=createNet({...initialBox,model})
   expect(new Set(n.panels.map(o=>o.face).filter(Boolean))).toEqual(new Set(availableFaces(model)))
   for(const o of n.panels){
    expect(o.parent).toBeLessThan(o.id)
    expect(o.w).toBeGreaterThan(0)
    expect(o.h).toBeGreaterThan(0)
    const {w,h}=localSize(o)
    const [a,b]=toLocal(o,...toPanel(o,w*.53,h*.24))
    expect(a).toBeCloseTo(w*.53)
    expect(b).toBeCloseTo(h*.24)
   }
   for(const [p,q] of n.crease.slice(0,n.panels.length-1)){
    expect(n.cut.some(([a,b])=>p[0]===a[0]&&p[1]===a[1]&&q[0]===b[0]&&q[1]===b[1])).toBe(false)
   }
   const svg=cutSvg(n,'#121826',false)
   expect(svg).toContain('id="Cut"')
   expect(svg).toContain('id="Fold"')
   expect(svg).not.toContain('id="Safe"')
   expect(svg).not.toMatch(/NaN|Infinity/)
  })
 }
 it('keeps partial edges and recalculates board allowance',()=>{
  expect(excludeFold([[0,1],[8,1]],[[2,1],[5,1]])).toEqual([[[0,1],[2,1]],[[5,1],[8,1]]])
  expect(createNet({...initialBox,thickness:.5}).bounds.width).toBeLessThan(createNet(initialBox).bounds.width)
  expect(new Set(modelKeys.map(model=>cutSvg(createNet({...initialBox,model}),'#111111'))).size).toBe(8)
 })
})
describe('print math',()=>{
 it('recovers the calculated internal size',()=>{
  const a=fitProduct({count:5,packing:'columns',size:{width:30,height:10,depth:20},cushion:2,gap:1,kg:.35},initialBox.thickness)
  expect(a.inside).toEqual({width:66,height:16,depth:66})
  expect(innerSize({...initialBox,size:a.outside})).toEqual(a.inside)
 })
 it('allows 90 degree layouts and does not invent an oversized fit',()=>{
  const q={width:240,height:300,quantity:15,gsm:300,price:2500,fee:30,gap:0}
  const result=nesting({width:150,height:80},q)
  expect(result.count).toBe(6);expect(result.sheets).toBe(3);expect(result.utilization).toBe(100)
  expect(nesting({width:401,height:420},q).count).toBe(0)
 })
 it('classifies DPI, converts black and calculates contrast',()=>{
  expect([149,150,299,300].map(dpiLevel)).toEqual(['error','warning','warning',null])
  expect(cmyk('#000000')).toEqual([0,0,0,100])
  expect(ratio('#000000','#ffffff')).toBeCloseTo(21)
 })
})
describe('editor integrity',()=>{
 it('round-trips shipped templates through the import validator',()=>{
   expect(templates).toHaveLength(24)
   for(const entry of templates){
    const doc=makeProject()
    doc.design.outside=templateDesign(entry)
    expect(validate(JSON.parse(JSON.stringify(doc)))).toEqual(doc)
   }
 })
 it('rejects corrupt dimensions and references to missing assets',()=>{
  const doc=makeProject()
  expect(()=>validate({...doc,box:{...doc.box,size:{width:-2,depth:0,height:30}}})).toThrow()
  doc.design.inside.full='missing';expect(()=>validate(doc)).toThrow()
 })
 it('coalesces text edits, keeps the other side intact and clears redo after a branch',()=>{
  const doc=makeProject();switchProject(doc)
  selectTool('design');ui({selected:doc.design.outside.faces.front.layers[2].id})
  setLayer({text:'new'},'text');setLayer({text:'newer'},'text')
  expect(get().past.length).toBe(1)
  expect(get().doc.design.inside).toBe(doc.design.inside)
  travel(true);expect(get().doc).toBe(doc)
  change({title:'branch'});expect(get().future.length).toBe(0)
  ui({face:'top'});setBox({model:'sleeve'});expect(get().face).toBe('front')
 })
})
