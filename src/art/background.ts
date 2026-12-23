import {imageOf} from './assets'
import type {Project,Sim} from '../core/types'

export const simulationNames:Record<Sim,string>={
 normal:'원본',cmyk:'CMYK 근사',gray:'흑백',muted:'저채도',redGreen:'적록색각',blueYellow:'청황색각'
}
export const simFilters:Record<Sim,string>={
 normal:'none',cmyk:'saturate(.76) contrast(.94)',gray:'grayscale(1)',muted:'saturate(.3)',redGreen:'url(#red-green)',blueYellow:'url(#blue-yellow)'
}
export function paintBackground(ctx:CanvasRenderingContext2D,project:Project,w:number,h:number){
 const {scene:s,assets}=project
 if(s.backdrop==='photo'&&s.photo){
  const im=imageOf(assets[s.photo])
  if(im){
   const k=Math.max(w/im.naturalWidth,h/im.naturalHeight)
   ctx.drawImage(im,(w-im.naturalWidth*k)/2,(h-im.naturalHeight*k)/2,im.naturalWidth*k,im.naturalHeight*k)
   return
  }
 }
 if(s.backdrop==='solid'){ctx.fillStyle=s.background;ctx.fillRect(0,0,w,h);return}
 const g=ctx.createLinearGradient(0,0,s.backdrop==='cafe'||s.backdrop==='gradient'?w*.65:0,h)
 const stops:Record<string,[number,string][]>={
  gradient:[[0,s.background],[1,s.end]],
  studio:[[0,s.background],[.7,s.background],[1,'#dcdfe8']],
  table:[[0,'#c7b198'],[.65,'#f0e8d9'],[.65,'#bd9370'],[1,'#d7b898']],
  cafe:[[0,'#675549'],[.46,'#ecd1ae'],[.73,'#ddbd94'],[1,'#765439']],
  shelf:[[0,'#b2d5d4'],[.63,'#e7ebe9'],[.63,'#f3f4f4'],[.9,'#e1e2e3'],[.9,'#cbd1d4'],[1,'#e0e5e5']]
 }
 for(const [t,c] of stops[s.backdrop]||stops.studio)g.addColorStop(t,c)
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 if(s.backdrop==='studio'){
  const light=ctx.createRadialGradient(w*.36,h*.28,0,w*.36,h*.28,Math.max(w,h)*.72)
  light.addColorStop(0,'#ffffffcd');light.addColorStop(1,'#ffffff00')
  ctx.fillStyle=light;ctx.fillRect(0,0,w,h)
 }
}
