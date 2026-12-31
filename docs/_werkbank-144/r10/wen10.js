// node wen10.js <app> <neu> <Ausgabe.json> [Dateien] — alle Sätze der Sammlung und der Zusatzdateien: Stufe und Rufnummer, alt gegen neu
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const J=JSON.parse(fs.readFileSync('/home/user/GreenScan/scripts/_notfall_saetze.json','utf8')),L=[],da=new Set();
const nimm=(w,s)=>{if(s.length>5&&!da.has(s)){da.add(s);L.push([w,s]);}};
const geh=(o,w)=>{if(typeof o==='string')nimm(w,o);else if(Array.isArray(o))o.forEach(x=>geh(x,w));else if(o&&typeof o==='object')Object.entries(o).forEach(([k,v])=>geh(v,w?w+'.'+k:k));};geh(J,'');
const dateien=process.argv.slice(5);for(const f of dateien)fs.readFileSync(f,'utf8').split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('#')).forEach(s=>nimm(path.basename(f),s));
(async()=>{const b=await chromium.launch(),E=[];for(const d of [process.argv[2],process.argv[3]]){const p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(d)+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
E.push(await p.evaluate((L)=>L.map((s)=>{const s0=_gsNotfallStichRegeln(),h=_gsMundart(s.toLowerCase());return [_gsNotfallStufe(s.toLowerCase()),_gsNotfallWen(s),s0.tierOpfer.test(h),s0.mensch.test(h),h,_gsNotfallSatz(s)];}),L.map(x=>x[1])));}
const R={keiner:0,hinweis:1,dringend:2},z={leiser:[],lauter:[],verloren145:[],anders:[]},aus=[];
L.forEach(([w,s],i)=>{const a=E[0][i],n=E[1][i];if(R[n[0]]<R[a[0]])z.leiser.push(s);if(R[n[0]]>R[a[0]])z.lauter.push(w+': '+a[0][0]+'→'+n[0][0]+' '+s);if(a[5].indexOf('145')>=0&&n[5].indexOf('145')<0)z.verloren145.push(s);if(a[1]!==n[1]&&n[1]!=='leben')z.anders.push(s);
 if(n[1]==='leben')aus.push({w,s,st:n[0],tier:n[2],mensch:n[3],h:n[4]===s.toLowerCase()?'':n[4]});});
console.log(L.length+' Sätze · leiser '+z.leiser.length+' · lauter '+z.lauter.length+' · 145 verloren '+z.verloren145.length+' · andere Antwort als „leben“ '+z.anders.length);z.lauter.slice(0,60).forEach(x=>console.log('  LAUTER '+x));z.leiser.slice(0,20).forEach(x=>console.log('  LEISER '+x));z.anders.slice(0,20).forEach(x=>console.log('  ANDERS '+x));
const dr=aus.filter(x=>x.st==='dringend');console.log('144 zuerst: '+aus.length+', davon dringend '+dr.length+', davon mit Tier im Satz '+dr.filter(x=>x.tier).length);fs.writeFileSync(process.argv[4],JSON.stringify(aus,null,1));await b.close();})();
