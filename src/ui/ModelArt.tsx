import {useId} from 'react'
import type {ModelKey} from '../core/types'
export function ModelArt({model}:{model:ModelKey}){
 const id=useId().replaceAll(':','')
 const shadow='url(#'+id+'side)',main='url(#'+id+'base)'
 const short=model==='mailer'
 return <svg viewBox="0 0 140 112" aria-hidden="true" className="model-art">
  <defs>
    <linearGradient id={id+'side'} x2=".9" y2=".8"><stop stopColor="#c3c7d4"/><stop offset="1" stopColor="#989eae"/></linearGradient>
    <linearGradient id={id+'base'} x1="0" y1="0" x2=".65" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#e0e3ec"/></linearGradient>
  </defs>
  <ellipse cx="71" cy="93" rx={short?55:39} ry="6" fill="#a6a8bf" opacity=".19"/>
  <g stroke="#8b90a5" strokeWidth="1.05" strokeLinejoin="round" fill={main}>
  {model==='pillow'?<>
    <path fill={shadow} d="M20 51Q34 66 38 90Q70 94 122 64Q116 35 101 23Z"/>
    <path d="M18 44Q64 42 102 18Q125 37 122 64Q71 69 38 90Q40 60 18 44Z"/>
    <path fill={shadow} d="M18 44Q40 58 38 90Q19 82 18 44Z"/>
    <path d="M102 18Q99 41 122 64" fill="none" strokeDasharray="3 2"/>
  </>:model==='mailer'?<>
    <path d="M18 58 11 23 73 10 85 43Z"/>
    <path fill={shadow} d="M18 58 85 43 124 61 55 80Z"/>
    <path d="M18 58 55 80 55 100 18 78Z"/>
    <path fill={shadow} d="M55 80 124 61V81L55 100Z"/>
    <path d="M18 58 11 23 6 39 11 55ZM85 43 73 10 84 18 95 40Z"/>
  </>:model==='sleeve'?<>
    <path fill={shadow} d="M11 63 65 42 105 55 100 73 43 94Z"/>
    <path fill={main} d="M11 63 43 76 43 94 11 81Z"/>
    <path d="M34 42 90 23 128 37 70 58Z"/>
    <path fill={shadow} d="M70 58 128 37V68L70 89Z"/>
    <path fill="#b5bbca" d="M34 42 70 58V89L34 74ZM18 61 49 50 79 64 46 74Z"/>
    <path d="M11 63 43 76V94L11 81Z"/>
  </>:<>
   {model==='gable'?<>
    <path d="M32 40 46 21 92 33 79 53Z"/>
    <path fill={shadow} d="M79 53 92 33 108 38Z"/>
    <path d="M46 21V10L92 22V33Z"/>
    <path strokeWidth="3.5" strokeLinecap="round" d="M61 19 78 23"/>
   </>:<>
    <path fill="#c4c8d5" d="M32 40 61 26 108 38 79 53Z"/>
    <path d="M61 26 56 9 102 20 108 38Z"/>
    <path d="M56 9 60 5 99 14 102 20Z" fill="#e7e8f0"/>
    <path d="M32 40 24 32 51 20 61 26Z"/>
    <path d="M79 53 108 38 115 27 88 40Z"/>
    <path fill="#a2a8bb" d="M40 38 61 29 93 38 76 48Z"/>
   </>}
   <path fill={shadow} d="M79 53 108 38 108 85 79 99Z"/>
   <path d="M32 40 79 53 79 99 32 86Z"/>
   {model==='auto'&&<path d="M32 70 51 91 67 78 79 99 108 67" fill="none" strokeDasharray="3 2"/>}
   {model==='window'&&<path d="M41 52 70 60 70 83 41 75Z" fill={shadow}/>}
   {model==='straight'&&<path d="M32 86 79 99 76 105 34 95Z"/>}
   {model==='reverse'&&<path d="M79 99 108 85 100 94 80 104Z"/>}
  </>}
  </g>
 </svg>
}
