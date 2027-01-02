// Jahreslauf mit den Regeln des Spiels und gestellter Uhr. Keine XP von Hand: jede Änderung geht durch act().
// `node sim/jahr.mjs` schreibt ../MESSUNG-JAHR.md (TZ=Europe/Zurich, damit die Sommerzeit dabei ist).
import * as r from '../src/rules.js'
import {writeFile} from 'node:fs/promises'
const KORRIDOR={30:[8,15],90:[28,40],180:[63,80],270:[100,120],365:[145,150]}
export const profile=[
 {name:'Regelmässig (5×10 Min)',tage:5,min:10,korridor:KORRIDOR},
 {name:'Gelegentlich (3×5 Min)',tage:3,min:5},
 {name:'Intensiv (7×15 Min)',tage:7,min:15},
 {name:'Einseitig, nur Rüebli (5×10)',tage:5,min:10,nur:'carrot'},
 {name:'30 Tage Pause ab Tag 60 (5×10)',tage:5,min:10,pause:[60,90]},
 {name:'Einstieg im Dezember (5×10)',tage:5,min:10,start:[2027,11,1]},
 {name:'Schaltjahr 2028 (5×10)',tage:5,min:10,start:[2028,0,1],korridor:KORRIDOR},
 {name:'Uhr wird zurückgestellt (5×10)',tage:5,min:10,rueck:true}
]
const PLAN={wiese:['W022','P015','P069','P156'],wald:['M038','F012','F040','F002']}
const zufall=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
export function jahr(p,variante){
 const R=zufall(1000+variante),[J,M,T]=p.start||[2027,0,1],uhr=(d,sek)=>new Date(J,M,T+d,8+variante%12,0,sek).getTime()
 let s=r.fresh(uhr(0,0)),leer=0,schritte=0
 const offen={}
 const verstoesse=[],stufe={},wochen=[],truhen=new Set(),abgeholt=new Set()
 const tun=(art,arg,n)=>{const e=r.act(s,art,arg,n);if(e.ok){
   if(art==='chest'){if(truhen.has(s.day))verstoesse.push('Truhe doppelt '+s.day);truhen.add(s.day)}
   if(art==='mission'){const k=s.day+arg;if(abgeholt.has(k))verstoesse.push('Auftrag doppelt '+k);abgeholt.add(k)}}return e}
 for(let d=0;d<365;d++){
  const spielt=d%7<p.tage&&!(p.pause&&d>=p.pause[0]&&d<p.pause[1])
  if(spielt){
   s=r.restore(JSON.parse(JSON.stringify(s)),uhr(d,0))
   if(p.rueck&&d%20===10)r.tick(s,uhr(d-1,0))
   if(s.trip)tun('return',null,uhr(d,0))
   for(let j=0;j<p.min*60;j+=30){
    const n=uhr(d,j);r.tick(s,n);let getan=0;schritte++
    for(let i=0;i<s.open;i++){
     if(s.beds[i]&&s.beds[i].end<=n)getan+=tun('harvest',i,n).ok
     if(!s.beds[i]){
      const moeglich=Object.keys(r.crops).filter(id=>r.crops[id].level<=r.level(s)&&r.crops[id].price<=s.coins&&(r.crops[id].seconds<=600||j>=p.min*60-60))
      getan+=tun('plant',{i,id:p.nur||moeglich[Math.floor(R()*moeglich.length)]||'carrot'},n).ok}
     if(s.water&&s.beds[i]&&!s.beds[i].watered)getan+=tun('water',i,n).ok
    }
    for(const m of s.daily.missions)if(m.value>=m.goal&&!m.claimed)getan+=tun('mission',m.id,n).ok
    if(!s.daily.chest&&s.daily.missions.every(m=>m.claimed))getan+=tun('chest',null,n).ok
    if(!getan)leer++
    for(const k of ['coins','water','wood','xp'])if(!Number.isInteger(s[k])||s[k]<0)verstoesse.push('Bestand '+k+'='+s[k])
   }
   const n=uhr(d,p.min*60)
   for(const g of r.gebiete){
    if(!s.gebiete[g.id].open&&r.opening(s,g.id).ready)tun('open',g.id,n)
    if(!s.gebiete[g.id].open||s.gebiete[g.id].done)continue
    tun('ort',g.id,n)
    for(const k of Object.keys(g.bauten))if(!s.gebiete[g.id].bauten.includes(k))tun('build',k,n)
    PLAN[g.id].forEach((id,i)=>{if(s.gebiete[g.id].fields[i]!==id)tun('sow',{i,id},n)})
    tun('ort','garten',n)
   }
   if(!s.trip)tun('explore',r.level(s)>=2?'forest':'creek',n)
  }
  if([29,89,179,269,364].includes(d))stufe[d+1]=r.level(s)
  if(d%7===6)wochen.push({woche:(d+1)/7,stufe:r.level(s),muenzen:s.coins,holz:s.wood,arten:s.collection.length,gaeste:s.found.length+Object.values(s.gebiete).reduce((a,z)=>a+z.guests.length,0)})
  for(const g of r.gebiete)if(!offen[g.id]&&s.gebiete[g.id].done)offen[g.id]=d+1
 }
 // Pflichtziele: Wer ein Jahr spielt, darf an keinem Kapitel hängen bleiben.
 if(!p.nur)for(const g of r.gebiete)if(!offen[g.id])verstoesse.push(g.name+' nicht abgeschlossen: '+(s.gebiete[g.id].open?r.task(s,g.id).id:'zu'))
 return {verstoesse,stufe,wochen,fertigAbTag:offen,leerlauf:leer/schritte,xp:s.xp}
}
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)]}
if(import.meta.url===`file://${process.argv[1]}`){
 const tage=[30,90,180,270,365],zeilen=[],woechentlich=[]
 for(const p of profile){
  const l=Array.from({length:20},(_,v)=>jahr(p,v)),v=[...new Set(l.flatMap(e=>e.verstoesse))]
  zeilen.push(`| ${p.name} | ${tage.map(t=>median(l.map(e=>e.stufe[t]))).join(' | ')} | ${r.gebiete.map(g=>median(l.map(e=>e.fertigAbTag[g.id]??999))).map(t=>t===999?'nie':t).join(' / ')} | ${Math.round(median(l.map(e=>e.leerlauf))*100)} % | ${v.join('; ')||'keine'} |`)
  woechentlich.push(`\n### ${p.name} (Variante 0)\n\n| Woche | Stufe | Münzen | Holz | Arten | Gäste |\n|---|---|---|---|---|---|\n`+l[0].wochen.filter(w=>w.woche%4===0).map(w=>`| ${w.woche} | ${w.stufe} | ${w.muenzen} | ${w.holz} | ${w.arten} | ${w.gaeste} |`).join('\n'))
 }
 await writeFile(new URL('../../MESSUNG-JAHR.md',import.meta.url),`# Tauhain · Jahreslauf (erzeugt von spiel/sim/jahr.mjs, TZ=${Intl.DateTimeFormat().resolvedOptions().timeZone})

Median der Stufe aus 20 reproduzierbaren Varianten je Profil. Ein Rechentest der Regeln, keine Aussage über Spielfreude.
Zielkorridor (5×10): Tag 30 8–15 · Tag 90 28–40 · Tag 180 63–80 · Tag 270 100–120 · Tag 365 145–150.

| Profil | Tag 30 | Tag 90 | Tag 180 | Tag 270 | Tag 365 | Wiese / Wald fertig ab Tag | Leerlauf | Verstösse |
|---|---|---|---|---|---|---|---|---|
${zeilen.join('\n')}

Leerlauf: Anteil der 30-Sekunden-Schritte, in denen es nichts zu tun gab.
${woechentlich.join('\n')}
`)
}
