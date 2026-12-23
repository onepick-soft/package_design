import {initializeApp} from 'firebase/app'
import {getAnalytics,isSupported,type Analytics} from 'firebase/analytics'

const firebaseConfig={
 apiKey:'AIzaSyDW3TPAYNlGWyUpbuAiM43fK_jZUgBu4e0',
 authDomain:'foldly-dd2a6.firebaseapp.com',
 projectId:'foldly-dd2a6',
 storageBucket:'foldly-dd2a6.firebasestorage.app',
 messagingSenderId:'470742499076',
 appId:'1:470742499076:web:5fc7356c4addb0f2cc5a51',
 measurementId:'G-DWBMMQXKEW'
}

export const firebaseApp=initializeApp(firebaseConfig)

let analyticsInstance:Analytics|null=null

export async function initAnalytics(){
 if(analyticsInstance||typeof window==='undefined')return analyticsInstance
 if(location.hostname==='localhost'||location.hostname==='127.0.0.1')return null
 try{
  if(await isSupported()){
   analyticsInstance=getAnalytics(firebaseApp)
  }
 }catch{
  return null
 }
 return analyticsInstance
}
