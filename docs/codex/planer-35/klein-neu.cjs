'use strict';
const fs=require('node:fs'),path=require('node:path');
const z=require(path.resolve('scripts/planer_zufall.js')), {pruefer}=require(path.resolve('scripts/planer_regeln.js'));
const [quelle,ziel]=process.argv.slice(2);
(async()=>{
 const br=await require(process.env.GS_PW || 'playwright').chromium.launch({args:['--disable-gpu']});
 try{
   const {page,fehler}=await z.seite(br);
   const check=pruefer(await page.evaluate(z.tabellen));
   const liste=JSON.parse(fs.readFileSync(quelle,'utf8'));
   const p=await page.evaluate(z.rechnen,liste.map(x=>x.garten));
   const ergebnis=liste.map(({regel,garten,befund},i)=>({regel,nr:garten.nr,vorher:befund,danach:check(garten,p[i]),kg:p[i].kg,mehr:p[i].mehr,weniger:p[i].weniger}));
   if(fehler.length)throw Error(fehler.join(' / '));
   console.log(ergebnis.map(x=>[x.regel,x.nr,x.danach]));
   fs.writeFileSync(ziel,JSON.stringify(ergebnis,null,2)+'\n');
 }finally{await br.close();}
})()
