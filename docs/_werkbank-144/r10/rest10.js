// dringend, Mensch, 145 zuerst — und doch ein Wort, das nach Lebensgefahr klingt
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const J=JSON.parse(fs.readFileSync('/home/user/GreenScan/scripts/_notfall_saetze.json','utf8')),L=new Set();const geh=(o)=>{if(typeof o==='string'){if(o.length>5)L.add(o);}else if(Array.isArray(o))o.forEach(geh);else if(o&&typeof o==='object')Object.values(o).forEach(geh);};geh(J);
for(const f of fs.readFileSync('dateien.txt','utf8').trim().split(/\s+/))fs.readFileSync(f,'utf8').split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('#')).forEach(s=>L.add(s));
(async()=>{const b=await chromium.launch(),p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(process.argv[2])+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
const R=await p.evaluate((L)=>L.map((s)=>{const s0=_gsNotfallStichRegeln(),h=_gsMundart(s.toLowerCase());return [_gsNotfallStufe(s.toLowerCase()),_gsNotfallWen(s),s0.tierOpfer.test(h),s0.mensch.test(h),h];}),[...L]);
const W=/wach|weck|bewusst|ohnm|atem|atm[eu]t|atmen|luft|schn[uü]+f|bl[aäo]+u|reglos|leblos|regungs|puls|ansprech|aaspr|antwort|reagier|umgekippt|umgefallen|umghei|zusammen|z[äa]mm?e|kollab|erstick|breath|wak[ei]|respir|svegl|despier|krampf|krämpf|röch|unconsc|consc|faint|collap|chok|évanou|réveil|réagi|étouff|sven|soffoc|desma|ahog|leur|tot |stirbt|sterb|die |died|mor[iìt]|mour|bewegt sich|rührt|steht nicht/;
const z=[];[...L].forEach((s,i)=>{const [st,wen,tier,m,h]=R[i];if(st==='dringend'&&wen===''&&W.test(h))z.push((tier?(m?'TM':'T '):(m?' M':'  '))+' '+s.slice(0,170)+(h!==s.toLowerCase()?'   ['+h.slice(0,90)+']':''));});
console.log(z.length+' Sätze');z.filter(x=>process.argv[3]==='tier'?x[0]==='T':x[0]!=='T').forEach(x=>console.log(x));await b.close();})();
