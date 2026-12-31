// Abbau mit dem Fall N1o als Richter: grün = das weggelassene Teil misst niemand. node abbau10.js <teil> <von>; Bereiche: leib.js ganz, dazu die neuen Stücke in _gsNotfallRegeln
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const html=fs.readFileSync('neu/index.html','utf8'),alt=fs.readFileSync('app/index.html','utf8'),q=fs.readFileSync('scan_neu.js','utf8');
const fn=(h,n)=>{const a=h.indexOf('function '+n+'('),e=h.indexOf('\n}\n',a)+3;return h.slice(a,e);};
const quelle={leib:fn(html,'_gsNotfallAmLeib'),regeln:fn(html,'_gsNotfallRegeln'),mehr:fn(html,'_gsNotfallMehr')};
const teil=+process.argv[2]||0,von=+process.argv[3]||1,nur=process.argv[4];
// neue Stücke: Zeilen, die es im alten Stand nicht gibt; darin der abweichende Mittelteil
const neueBereiche=(neu,altq)=>{const A=altq.split('\n'),S=new Set(A);let p=0;const aus=[];for(const z of neu.split('\n')){if(!S.has(z)){let k=null,best=0;for(const y of A){let i=0;while(i<z.length&&z[i]===y[i])i++;if(i>best){best=i;k=y;}}let v=0,e=z.length;if(k&&best>12){v=best;let j=0;while(j<z.length-v&&j<k.length-v&&z[z.length-1-j]===k[k.length-1-j])j++;e=z.length-j;}aus.push([p+v,p+e]);}p+=z.length+1;}return aus;};
const varianten=(src,bereiche)=>{const V=[],st=[],auf=i=>st.push({von:i+1,trenn:[]});auf(-1);let klasse=false;
for(let i=0;i<src.length;i++){const ch=src[i],vor=src[i-1];if(vor==='\\')continue;if(klasse){if(ch===']')klasse=false;continue;}
 if(ch==='['&&(/[^\w\]\s,(=]/.test(vor||'')||(/['|:(]/.test(vor||'')&&/[^'\n ]/.test(src[i+1])))){klasse=true;continue;}
 if(ch==='(')auf(i);else if(ch===')'){const g=st.pop();if(g&&g.trenn.length){const k=[g.von-1,...g.trenn,i];for(let j=0;j<k.length-1;j++){let a=k[j]+1,e=k[j+1];if(j===0){const m=src.slice(a,e).match(/^\?(?:[:=!]|<[=!])/);if(m)a+=m[0].length;}V.push(j===0?[a,e+1,src.slice(a,e)]:[k[j],e,src.slice(a,e)]);}}if(!st.length)auf(-1);}
 else if(ch==='|'&&src[i+1]!=='|'&&vor!=='|')st[st.length-1].trenn.push(i);}
const re=/M\(\[/g;let m;while((m=re.exec(src))){let i=m.index+3,t=1,s=false,a=i,l=[];for(;i<src.length;i++){const ch=src[i];if(ch==="'"&&src[i-1]!=='\\')s=!s;if(s)continue;if(ch==='['||ch==='(')t++;if(ch===']'||ch===')'){t--;if(!t){l.push([a,i]);break;}}if(ch===','&&t===1){l.push([a,i]);a=i+1;}}if(l.length>1)l.forEach(([a,e],j)=>V.push(j===0?[a,e+1,'EINTRAG '+src.slice(a,e).trim()]:[a-1,e,'EINTRAG '+src.slice(a,e).trim()]));}
return V.filter(v=>v[2].trim()&&(!bereiche||bereiche.some(([x,y])=>v[0]>=x-1&&v[1]<=y+1)));};
let V=[];for(const v of varianten(quelle.leib))V.push(['leib',...v]);for(const v of varianten(quelle.regeln,neueBereiche(quelle.regeln,fn(alt,'_gsNotfallRegeln'))))V.push(['regeln',...v]);if(nur)V=V.filter(v=>v[0]===nur);V=V.filter((v,i)=>i%von===teil);
if(process.env.Z){const S=new Set(process.env.Z.split(','));V=V.filter(v=>v[0]==='leib'&&S.has(String(quelle.leib.slice(0,v[1]).split('\n').length)));}
const i0=q.indexOf("name: 'N1o "),l0=q.indexOf('lauf:',i0),e0=q.indexOf('\n    },\n  },',l0);const fall='('+q.slice(l0+5,e0).trim()+'\n})';
(async()=>{const b=await chromium.launch(),p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve('neu')+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
const setze=(wo,src)=>p.evaluate(([src])=>{try{(0,eval)(src);_gsAmLeibCache=null;_gsNotfallRegelnCache=null;_gsNotfallStufe('mein kind wird blau');return '';}catch(x){return String(x.message);}},[src]);
const SA=JSON.parse(fs.readFileSync('saetze.json','utf8'));await p.evaluate(([f,s])=>{window.__fall=(0,eval)(f);window.__sa=s;},[fall,SA]);
const richte=()=>p.evaluate(()=>{const r=window.__fall(),l=s=>_gsNotfallStufe(s.toLowerCase())==='dringend';return {kern:r.ok?'':r.warum,n:__sa.not.filter(s=>!l(s)),h:__sa.harm.filter(l)};});
console.log('Start: '+JSON.stringify(await richte()).slice(0,600));let kaputt=0;const ohne=[],mit=[];const t0=Date.now();
for(const [wo,a,e,was] of V){const src=quelle[wo],f=await setze(wo,src.slice(0,a)+src.slice(e));if(f){kaputt++;await setze(wo,src);continue;}const w=await richte();const z=wo+' '+src.slice(0,a).split('\n').length;(w.kern||w.n.length||w.h.length?mit:ohne).push({z,was:was.slice(0,100).replace(/\n/g,' '),kern:w.kern.slice(0,200),n:w.n,h:w.h});await setze(wo,src);}
console.log('=== '+V.length+' Varianten, '+kaputt+' nicht baubar, vom Kern rot '+mit.filter(x=>x.kern).length+', nur von Listen '+mit.filter(x=>!x.kern).length+', OHNE '+ohne.length+', '+Math.round((Date.now()-t0)/1000)+' s');fs.writeFileSync('ab13_'+teil+'.json',JSON.stringify({ohne,mit}));await b.close();})();
