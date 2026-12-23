import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'
import {fromUrl} from './assets'
export async function generateCode(input:string,qr:boolean){
 if(!input||input.length>1000)throw new Error('입력값 오류')
 const cv=document.createElement('canvas')
 if(qr)await QRCode.toCanvas(cv,input,{margin:4,scale:14,errorCorrectionLevel:'M'})
 else{
   if(!/^\d{13}$/.test(input))throw new Error('13자리 숫자 필요')
   JsBarcode(cv,input,{format:'EAN13',width:8,height:380,fontSize:64,margin:96})
 }
 return fromUrl(qr?'QR 코드':'EAN-13',cv.toDataURL())
}
