'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const z=require(path.resolve('scripts/planer_zufall.js')), {pruefer}=require(path.resolve('scripts/planer_regeln.js'));
const [quelle,ziel]=process.argv.slice(2);
(async()=>{
 const br=await require(process.env.GS_PW || 'playwright').chromium.launch({args:['--disable-gpu']});
 try{
   const {page,fehler}=await z.seite(br,quelle);
   const check=pruefer(await page.evaluate(z.tabellen));
   const liste=[18,32,194,196,199].map(i=>z.garten(i));
   const plaene=await page.evaluate(z.rechnen,liste);
   const aus=[];
   for(const [i,g]of liste.entries()){
     assert.equal(g.betten.length,0);
     const a={...g,einzel:true};
     const b={...a,data:{...a.data,length:Math.round(a.data.length*100+40)/100}};
     const c={...a,text:a.text.slice(0,-1),ziel:a.ziel.slice(0,-1)};
     const eins=await page.evaluate(z.rechnen,[a,b,c]);
     assert.equal(plaene[i].kg,eins[0].kg);
     assert.equal(plaene[i].mehr,eins[1].kg);
     const namen=p=>p.pfl.flatMap(x=>[x.name,...x.folge.map(y=>y.name)]);
     assert.deepEqual(plaene[i].weniger,namen(eins[2]));
     const daten=[a,b,c].map((garten,id)=>{
       const p=eins[id],n=namen(p);return {kg:p.kg,wuensche:garten.ziel.filter(w=>n.includes(w)),regeln:check(garten,p),beete:p.beds,kulturen:n};
     });
     aus.push({nr:g.nr,garten:g,grund:daten[0],laenger:daten[1],gekuerzt:daten[2]});
   }
   if(fehler.length)throw Error(fehler.join(' / '));
   fs.writeFileSync(ziel,JSON.stringify(aus,null,2)+'\n');
 }finally{await br.close();}
})()
