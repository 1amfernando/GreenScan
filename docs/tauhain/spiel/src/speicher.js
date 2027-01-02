// Spielstand laden und von Version 1 umziehen. Der Speicher kommt als Argument, damit Tests
// einen vollen oder defekten herstellen können. Der V1-Schlüssel wird nie beschrieben.
import {fresh,restore} from './rules.js'
const STORE='greenscan.tauhain'
export const KEYS={v1:STORE+'.v1',backup:STORE+'.v1.sicherung',v2:STORE+'.v2',options:STORE+'.v1.options',scan:STORE+'.scan.v1'}
export function laden(st,now=Date.now()){
 const ergebnis=(status,state,writable=true)=>({status,state,writable})
 const lesen=raw=>restore(JSON.parse(raw),now)
 const v2=st.getItem(KEYS.v2),v1=st.getItem(KEYS.v1)
 const ausV1=()=>{try{return v1?lesen(v1):fresh(now)}catch{return fresh(now)}}
 if(v2!==null){
  let version
  try{version=JSON.parse(v2)?.version}catch{}
  if(Number.isInteger(version)&&version>2)return ergebnis('neuer',ausV1(),false)
  try{return ergebnis('geladen',lesen(v2))}catch{return ergebnis('defekt',ausV1(),false)}
 }
 if(v1===null)return ergebnis('neu',fresh(now))
 let state
 try{state=lesen(v1)}catch{return ergebnis('defekt',fresh(now),false)}
 // Erst die unveränderte Sicherung, dann der neue Stand; aktiv wird er nur, wenn er sich wieder lesen lässt.
 try{
  if(st.getItem(KEYS.backup)===null)st.setItem(KEYS.backup,v1)
  if(st.getItem(KEYS.backup)===null)throw Error('Sicherung fehlt')
  st.setItem(KEYS.v2,JSON.stringify(state))
  lesen(st.getItem(KEYS.v2))
 }catch{return ergebnis('unspeicherbar',state,false)}
 return ergebnis('migriert',state)
}
