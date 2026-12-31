// node vergleich.js <alt> <neu> [Datei.txt …] : alle Sätze der Sammlung (und Zusatzdateien), bei denen sich die Stufe ändert
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const J=JSON.parse(fs.readFileSync('/home/user/GreenScan/scripts/_notfall_saetze.json','utf8')),L=[];
const geh=(o,w)=>{if(typeof o==='string')L.push([w,o]);else if(Array.isArray(o))o.forEach(x=>geh(x,w));else if(o&&typeof o==='object')Object.entries(o).forEach(([k,v])=>geh(v,w?w+'.'+k:k));};geh(J,'');
for(const f of process.argv.slice(4))fs.readFileSync(f,'utf8').split('\n').filter(Boolean).forEach(s=>L.push([path.basename(f),s]));
(async()=>{const b=await chromium.launch(),E=[];for(const d of [process.argv[2],process.argv[3]]){const p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(d)+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
const t0=Date.now();E.push(await p.evaluate((L)=>L.map((s)=>_gsNotfallStufe(s.toLowerCase())),L.map(x=>x[1])));console.log(d+': '+L.length+' Sätze in '+(Date.now()-t0)+' ms');}
const R={keiner:0,hinweis:1,dringend:2};let lei=0,lau={};L.forEach(([w,s],i)=>{const a=R[E[0][i]],n=R[E[1][i]];if(n<a){lei++;console.log('LEISER  '+w+': '+s);}else if(n>a)(lau[w]=lau[w]||[]).push(E[0][i][0]+'→'+E[1][i][0]+' '+s);});
console.log('leiser: '+lei);for(const [w,l] of Object.entries(lau)){console.log('LAUTER '+w+': '+l.length);l.slice(0,+process.env.N||60).forEach(s=>console.log('   '+s));}await b.close();})();
