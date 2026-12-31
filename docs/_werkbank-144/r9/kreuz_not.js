// Kreuzprobe: WER × harmloser Alltag, alt gegen neu; zeigt nur, was NEU laut ist (und je Muster wie oft)
const path=require('path'),{chromium}=require('playwright');
const WER=['Mein Kind','Meine Tochter','Mein Sohn','Unser Baby','Meine Kinder','Mein Hund','Unsere Katze','Meine Hunde','Mein Pferd','Mein Mann','Meine Frau','Meine Mutter','Mein Nachbar','Unsere Gäste','Meine Hühner'];
const PL=/Kinder|Hunde|Gäste|Hühner/;
// {e|m}: Einzahl | Mehrzahl des Verbs
const ALLTAG=`{wird|werden} blau|{wird|werden} plötzlich ganz blau|{läuft|laufen} blau an|{ist|sind} blau angelaufen|{ist|sind} ganz blau im Gesicht|{hat|haben} blaue Lippen|{hat|haben} eine blaue Zunge
{wacht|wachen} nicht auf|{wacht|wachen} nicht mehr auf|{bewegt|bewegen} sich nicht|{bewegt|bewegen} sich nicht mehr|{rührt|rühren} sich nicht mehr|{liegt|liegen} reglos am Boden|{liegt|liegen} leblos da|{reagiert|reagieren} nicht mehr|{liegt|liegen} am Boden und {reagiert|reagieren} nicht|{antwortet|antworten} nicht mehr
{spuckt|spucken} Blut|{hustet|husten} Blut|{erbricht|erbrechen} Blut|{hat|haben} Blut gespuckt|{blutet|bluten} aus dem Mund|{bricht|brechen} seit gestern|{hat|haben} gebrochen|{hat|haben} die ganze Nacht gebrochen|{erbrach|erbrachen} heute Morgen
{hat|haben} Zuckungen|{zuckt|zucken} am ganzen Körper|{zittert|zittern} am ganzen Körper|{hält|halten} sich den Hals|{hyperventiliert|hyperventilieren}|{schreit|schreien} vor Schmerzen|{ist|sind} ganz blass seit den Beeren|{weint|weinen} seit den Beeren|{ist|sind} weggetreten
{war|waren} im Garten und {wird|werden} jetzt blau|{liegt|liegen} im Gras und {bewegt|bewegen} sich nicht|{spielte|spielten} im Wald, jetzt {wird|werden} sie blau|{ist|sind} umgefallen und {wacht|wachen} nicht auf|{isst|essen} gerade Pilze im Wald|{isst|essen} unbekannte Beeren`.split(/\n|\|(?![^{]*\})/).map(s=>s.trim()).filter(Boolean);
const satz=(w,a)=>{const pl=PL.test(w);return w+' '+a.replace(/\{([^|}]+)\|([^}]+)\}/g,(m,e,z)=>pl?z:e);};
(async()=>{const b=await chromium.launch();const lauf=async(app,L)=>{const p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(app)+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});const r=await p.evaluate(l=>l.map(s=>_gsNotfallStufe(s.toLowerCase())),L);await p.close();return r;};
const L=[],M=[];for(const a of ALLTAG)for(const w of WER){L.push(satz(w,a));M.push(a);}
const [A,B]=[await lauf('app',L),await lauf('neu',L)];const n={};let still=0,neuLaut=0;L.forEach((s,i)=>{if(B[i]!=='dringend'){still++;(n[M[i]]=n[M[i]]||[]).push(s);}else if(A[i]!=='dringend')neuLaut++;});
console.log(L.length+' Notfall-Sätze ('+ALLTAG.length+' Muster): laut '+(L.length-still)+', davon neu '+neuLaut+', still '+still+' (heute still: '+A.filter(x=>x!=='dringend').length+')');for(const k in n)console.log(String(n[k].length).padStart(3)+' still  '+k+'   '+n[k].slice(0,15).map(s=>s.split(' ').slice(0,2).join(' ')).join(' · '));await b.close();})();
