// misst je App: Stufe und was zuerst dasteht. node miss.js <app> [voll]
const path=require('path'),{chromium}=require('playwright'),D=require('./saetze.js');
(async()=>{const b=await chromium.launch(),p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(process.argv[2])+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
const m=(L)=>p.evaluate((L)=>L.map((s)=>{const st=_gsNotfallStufe(s.toLowerCase()),x=_gsNotfallSatz(s),a=x.indexOf('145'),c=x.indexOf('144');return [st,a<0?'144-ohne-145':c<0?'145-ohne-144':c<a?'144-zuerst':'145-zuerst',s];}),L);
const zaehl=(R)=>{const z={};R.forEach((r)=>{const k=r[0]+' '+r[1];z[k]=(z[k]||0)+1;});return JSON.stringify(z);};
const A=await m(D.mensch.map(x=>x[1]));console.log('MENSCH de',A.length,zaehl(A));
const still={};A.forEach((r,i)=>{if(r[0]!=='dringend')(still[D.mensch[i][0]]=still[D.mensch[i][0]]||[]).push(r[2]);});for(const k in still)console.log('   nicht dringend: '+k+' ('+still[k].length+'×) '+still[k].slice(0,2).join(' · '));
const falsch={};A.forEach((r,i)=>{if(r[0]==='dringend'&&r[1]!=='144-zuerst')(falsch[D.mensch[i][0]]=falsch[D.mensch[i][0]]||[]).push(r[2]);});if(process.argv[3])for(const k in falsch)console.log('   145 zuerst: '+k+' ('+falsch[k].length+'×) '+falsch[k].slice(0,2).join(' · '));
for(const [n,L] of [['FREMD',D.FREMD.map(x=>x[1])],['GIFT (145 zuerst)',D.GIFTSATZ],['TIER (wie heute)',D.TIER],['STICH',D.STICH.map(x=>x[0])],['BEIDES',D.BEIDES]]){const R=await m(L);console.log(n,R.length,zaehl(R));for(const r of R)console.log('   '+r[0].padEnd(9)+r[1].padEnd(13)+r[2]);}
await b.close();})();
