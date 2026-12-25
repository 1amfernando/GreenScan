'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const z=require(path.resolve('scripts/planer_zufall.js'));
const [alt,neu,ziel,n="10000"]=process.argv.slice(2);
const les=(ver,i)=>JSON.parse(fs.readFileSync(path.join(ver,i+'.json'),'utf8'));
const check=require(path.resolve('scripts/planer_regeln.js')).pruefer(les(alt,'tabellen'));
const ids=z.auswahl(+n,z.START);
const tat=()=>({vorher:0,nachher:0,gesunken:0,gleich:0,gestiegen:0});
const aus={gaerten:0,kg:tat(),wuensche:tat(),mitEntfallenemWunsch:0,mitNeuemWunsch:0,hauptfelder:tat(),neuLeer:[],nichtMehrLeer:[]};
const sum=(x,a,b)=>{x.vorher+=a;x.nachher+=b;x[a>b?'gesunken':a===b?'gleich':'gestiegen']++;};
aus.vorherGueltig={gaerten:0,kg:tat(),wuensche:tat(),mitEntfallenemWunsch:0,mitNeuemWunsch:0};
aus.vorherMitVerstoss={gaerten:0,kg:tat(),wuensche:tat(),mitEntfallenemWunsch:0,mitNeuemWunsch:0};
aus.wunschverlustNachRegel={};
const zeilen=['nr,kg_alt,kg_neu,wuensche_alt,wuensche_neu,hauptfelder_alt,hauptfelder_neu,regeln_alt,weg,neu'];
for(let i=0;i<+n;i+=20){
 const altG=les(alt,i),neuG=les(neu,i);
 assert.equal(altG.length,neuG.length);
 for(let j=0;j<altG.length;j++){
   const a=altG[j],b=neuG[j];
   assert.equal(a.nr,b.nr);assert.equal(a.nr,ids[aus.gaerten]);
   const g=z.garten(a.nr);
   const getroffen=p=>{
     const vorhanden=new Set(p.pfl.flatMap(x=>[x.name,...x.folge.map(f=>f.name)]));
     return g.ziel.filter(name=>vorhanden.has(name)&&!g.verboten.includes(name));
   };
   const aW=getroffen(a),bW=getroffen(b),treffer=p=>p===a?aW.length:bW.length;
   const weg=aW.filter(w=>!bW.includes(w)),neuW=bW.filter(w=>!aW.includes(w));
   aus.gaerten++;sum(aus.kg,Math.round(10*a.kg),Math.round(10*b.kg));sum(aus.wuensche,treffer(a),treffer(b));sum(aus.hauptfelder,a.pfl.length,b.pfl.length);
   if(a.pfl.length&&!b.pfl.length)aus.neuLeer.push(a.nr);
   if(b.pfl.length&&!a.pfl.length)aus.nichtMehrLeer.push(a.nr);
   const regeln=Object.keys(check(g,a)).filter(k=>!['MehrFläche','WunschWeg'].includes(k));
   const sub=regeln.length?aus.vorherMitVerstoss:aus.vorherGueltig;
   if (weg.length){sub.mitEntfallenemWunsch++;aus.mitEntfallenemWunsch++;}
   if (neuW.length){sub.mitNeuemWunsch++;aus.mitNeuemWunsch++;}
   sub.gaerten++;sum(sub.kg,Math.round(10*a.kg),Math.round(10*b.kg));sum(sub.wuensche,treffer(a),treffer(b));
   if(treffer(a)>treffer(b))for(const regel of regeln)aus.wunschverlustNachRegel[regel]=(aus.wunschverlustNachRegel[regel]||0)+1;
   zeilen.push([a.nr,a.kg,b.kg,treffer(a),treffer(b),a.pfl.length,b.pfl.length,regeln.join('|'),weg.join('|'),neuW.join('|')].join(','));
 }
}
assert.equal(aus.gaerten,+n);
for (const h of [aus,aus.vorherGueltig,aus.vorherMitVerstoss]){h.kg.vorher/=10;h.kg.nachher/=10;}
console.log(aus);
fs.writeFileSync(path.join(ziel,'bilanz.json'),JSON.stringify(aus,null,2)+'\n');
fs.writeFileSync(path.join(ziel,'gaerten.csv'),zeilen.join('\n')+'\n');
