// Erzeugt src/inhalt/arten.js aus data/plants.v1.js. Nichts wird dazuerfunden:
// Name, Latein, Blühzeit und Farbe stammen aus dem Katalog. `node werkzeug/arten.mjs`
import {readFile,writeFile} from 'node:fs/promises'
const IDS=['W022','P015','P069','P172','P043','P156','F002','F001','F012','F040','F041','F008','M038','M003']
const MONATE=['jan','feb','mär','apr','mai','jun','jul','aug','sep','okt','nov','dez']
export function monate(text){
 if(text==='Ganzjährig')return MONATE.map((_,i)=>i+1)
 const [a,b]=String(text).split('–').map(t=>MONATE.indexOf(t.trim().toLowerCase().slice(0,3))+1)
 if(!a||!b)throw Error('Zeit nicht lesbar: '+text)
 // Über den Jahreswechsel (Okt–Apr) zählt der Bereich weiter.
 return Array.from({length:(b-a+12)%12+1},(_,i)=>(a-1+i)%12+1)
}
export async function erzeugen(){
 const window={};new Function('window',await readFile(new URL('../../../../data/plants.v1.js',import.meta.url),'utf8'))(window)
 const liste=IDS.map(id=>{const p=window.DB.find(p=>p.id===id);if(!p)throw Error('Art fehlt: '+id)
  if(p.protected||p.toxic||p.tox)throw Error('Nicht als Saatgut wählen: '+p.name)
  return {id,name:p.name,latin:p.lat,cat:p.cat,season:p.season,months:monate(p.season),color:p.color}})
 return '// Erzeugt von werkzeug/arten.mjs aus data/plants.v1.js — nicht von Hand ändern.\nexport const wildArten='+JSON.stringify(liste,null,1)+'\n'
}
if(import.meta.url===`file://${process.argv[1]}`)await writeFile(new URL('../src/inhalt/arten.js',import.meta.url),await erzeugen())
