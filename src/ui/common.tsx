import {useEffect,useId,useRef,useState,type ButtonHTMLAttributes,type ReactNode,type ChangeEvent} from 'react'
import {Check,ChevronDown,Minus,Plus,X} from 'lucide-react'
import {clamp,round} from '../core/types'
import {recordColor,show,useStudio} from '../state/studio'

export function IconButton({label,active=false,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string;active?:boolean}){
 return <button className={'icon-button '+className+(active?' active':'')} type="button" title={label} aria-label={label} {...props}/>
}
export function Segments<T extends string>({label,items,value,onChange,className=''}:{label:string;items:readonly (readonly [T,ReactNode])[];value:T;onChange:(v:T)=>void;className?:string}){
 return <div role="group" aria-label={label} className={'segments '+className}>
 {items.map(([key,node])=><button type="button" key={key} aria-pressed={key===value} data-value={key} onClick={()=>onChange(key)}>{node}</button>)}
 </div>
}
export function Toggle({label,checked,onChange,hint,disabled=false}:{label:string;checked:boolean;onChange:(v:boolean)=>void;hint?:string;disabled?:boolean}){
 return <label className="toggle field-row"><span>{label}{hint&&<small>{hint}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={e=>onChange(e.target.checked)} disabled={disabled}/></label>
}
export function Select<T extends string>({label,value,values,onChange,compact=false}:{label:string;value:T;values:readonly (readonly [T,string])[];onChange:(v:T)=>void;compact?:boolean}){
 return <label className={'select-box'+(compact?' compact':'')}><select aria-label={label} value={value} onChange={e=>onChange(e.target.value as T)}>
 {values.map(([v,n])=><option key={v} value={v}>{n}</option>)}
 </select><ChevronDown size={14}/></label>
}
type Numeric={label:string;value:number;min?:number;max?:number;step?:number;digits?:number;suffix?:string;onChange:(v:number)=>void}
export function NumericInput({label,value,min=0,max=9999,step=1,digits=2,suffix,onChange}:Numeric){
 const [draft,setDraft]=useState<string|null>(null)
 const initial=useRef(value)
 const valid=draft===null||!!draft.trim()&&Number.isFinite(Number(draft))&&+draft>=min&&+draft<=max
 function type(e:ChangeEvent<HTMLInputElement>){
  const raw=e.target.value.replace(',','.')
  setDraft(raw)
  if(raw.trim()&&Number.isFinite(+raw)&&+raw>=min&&+raw<=max)onChange(round(+raw,digits))
 }
 function adjust(by:number){
  const next=round(clamp(value+by,min,max),digits)
  setDraft(null);onChange(next)
 }
 return <div className={'number-wrap'+(!valid?' invalid':'')}>
  <input type="text" role="spinbutton" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-invalid={!valid} inputMode="decimal"
   value={draft??round(value,digits)} onChange={type}
   onFocus={e=>{initial.current=value;e.target.select()}}
   onKeyDown={e=>{
    if(e.key==='Enter')e.currentTarget.blur()
    if(e.key==='Escape'){e.stopPropagation();onChange(initial.current);setDraft(null);e.currentTarget.blur()}
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();adjust((e.key==='ArrowUp'?1:-1)*step*(e.shiftKey?10:1))}
   }}
   onBlur={()=>{if(draft?.trim()&&Number.isFinite(+draft)&&!valid)onChange(clamp(+draft,min,max));setDraft(null)}}/>
  {suffix&&<span>{suffix}</span>}
  {!valid&&<small className="validation">{round(min,digits)} – {round(max,digits)}</small>}
 </div>
}
export function NumberRow(props:Numeric){return <div className="field-row"><span>{props.label}</span><NumericInput {...props}/></div>}
export function Range({label,value,min=0,max=100,step=1,suffix='%',onChange}:Numeric){
 return <div className="range-row"><label>{label}<output>{round(value)}{suffix}</output></label>
 <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e=>onChange(e.target.valueAsNumber)}
 style={{'--amount':((value-min)*100/(max-min))+'%'} as React.CSSProperties}/></div>
}
export function Swatch({color,label,onChange}:{color:string;label:string;onChange:(s:string)=>void}){
 return <label className="color-well" style={{backgroundColor:color}} title={label}>
  <input aria-label={label} type="color" value={color} onChange={e=>onChange(e.target.value)} onBlur={e=>recordColor(e.target.value)}/>
 </label>
}
export function ColorField({label,color,onChange}:{label:string;color:string;onChange:(v:string)=>void}){
 const [draft,setDraft]=useState<string|null>(null)
 return <div className="field-row color-field"><span>{label}</span><div className="inline-color">
  <Swatch label={label} color={color} onChange={onChange}/>
  <input aria-label={label+' HEX'} value={draft??color.toUpperCase()} maxLength={7} onChange={e=>{
   const v=e.target.value;setDraft(v)
   if(/^#?[a-f0-9]{6}$/i.test(v))onChange('#'+v.replace('#',''))
  }} onBlur={()=>{setDraft(null);recordColor(color)}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/>
 </div></div>
}
export function Zoom({value,onChange,onReset,min=.32,max=4}:{value:number;onChange:(v:number)=>void;onReset:()=>void;min?:number;max?:number}){
 return <div className="zoom row">
 <IconButton label="축소" disabled={value<=min} onClick={()=>onChange(clamp(value/1.15,min,max))}><Minus/></IconButton>
 <button className="zoom-number" title="화면 맞춤" onClick={onReset}>{Math.round(value*100)}%</button>
 <IconButton label="확대" disabled={value>=max} onClick={()=>onChange(clamp(value*1.15,min,max))}><Plus/></IconButton>
 </div>
}
export function Dialog({title,desc,children,className='',onClose=()=>show(null),footer,locked=false}:{title:string;desc?:string;children:ReactNode;className?:string;onClose?:()=>void;footer?:ReactNode;locked?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 const id=useId()
 useEffect(()=>{
  const el=ref.current!;el.showModal()
  return ()=>el.close()
 },[])
 return <dialog aria-labelledby={id} ref={ref} className={'dialog '+className}
  onCancel={e=>{e.preventDefault();if(!locked)onClose()}} onClick={e=>{if(e.target===ref.current&&!locked){
    const r=e.currentTarget.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()
  }}}>
  <div className="dialog-head"><div><h2 id={id}>{title}</h2>{desc&&<p>{desc}</p>}</div>
   <IconButton label="닫기" disabled={locked} onClick={onClose}><X/></IconButton>
  </div>
  <div className="dialog-body">{children}</div>
  {footer&&<div className="dialog-footer">{footer}</div>}
 </dialog>
}
export function Palette({value,colors,onChange}:{value:string|null;colors:string[];onChange:(s:string)=>void}){
 const recent=useStudio(s=>s.recent)
 return <div className="palette">{[...new Set([...colors,...recent])].slice(0,16).map(color=>
 <button className="color-tile" key={color} aria-label={color} title={color} style={{backgroundColor:color}} onClick={()=>{onChange(color);recordColor(color)}}>{value===color&&<Check size={15}/>}</button>)}</div>
}
