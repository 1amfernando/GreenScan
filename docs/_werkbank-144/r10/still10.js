// node still10.js <app> — welche Sätze aus N1p sind still, welche nennen die falsche Reihe (alle, nicht nur vier)
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
let q=fs.readFileSync('sc_neu.js','utf8'),a=q.indexOf("name: 'N1p"),i=q.indexOf('lauf: async () => {',a),e=q.indexOf('\n    },\n  },',i);
let f=q.slice(i+6,e+6).replace("l.slice(0, 4).join","l.slice(0, 80).join");
(async()=>{const b=await chromium.launch(),p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(process.argv[2])+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
const r=await p.evaluate('('+f+')()');console.log(r.ok?'GRUEN '+r.info:r.warum.replace(/ · (?=\d+ von|Stich|Sprach|die Nummer|der Off)/g,'\n\n'));await b.close();})();
