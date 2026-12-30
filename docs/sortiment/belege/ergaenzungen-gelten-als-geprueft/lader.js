// Passen die 233 Ergaenzungen in die Lader-Erkennung von v33.172 (warning und lookalike leer UND einer der zwei Vorlagensaetze in uses)? Nur lesend.
const fs=require('fs'),vm=require('vm');
const w={};const ctx={window:w};vm.createContext(ctx);vm.runInContext(fs.readFileSync('/home/user/GreenScan/data/plants.v1.js','utf8'),ctx);
const DB=w.DB;const erg=DB.filter(s=>s.src==='ergaenzung-2026-12');
const leer=s=>!String(s.warning||'').trim()&&!String(s.lookalike||'').trim();
const S1='Junge Blätter, Blüten oder Samen je nach Art verwendbar',S2='Früchte, Rinde oder Blüten je nach Art nutz- und essbar';
const o={roh:DB.length,erg:erg.length};
o.beideLeer=erg.filter(leer).length; o.beideLeerTox=erg.filter(leer).reduce((a,s)=>{a[s.tox]=(a[s.tox]||0)+1;return a},{});
o.satz1=erg.filter(s=>String(s.uses||'').includes(S1)).length; o.satz2=erg.filter(s=>String(s.uses||'').includes(S2)).length;
o.passtInLader=erg.filter(s=>leer(s)&&(String(s.uses||'').includes(S1)||String(s.uses||'').includes(S2))).length;
const zaehl=(f)=>{const m={};erg.forEach(s=>{const k=String(s[f]||'').trim();m[k]=(m[k]||0)+1;});return Object.entries(m).sort((a,b)=>b[1]-a[1]);};
const u=zaehl('uses'),wa=zaehl('warning'),lo=zaehl('lookalike');
o.usesVerschieden=u.length;o.usesTop=u.slice(0,8);o.usesMehrfach=u.filter(e=>e[1]>1).reduce((a,e)=>a+e[1],0);
o.warnVerschieden=wa.length;o.warnTop=wa.slice(0,8);
o.lookTop=lo.slice(0,4);
o.usesLeer=erg.filter(s=>!String(s.uses||'').trim()).length;
const t0=erg.filter(s=>s.tox===0);
o.tox0=t0.length;o.tox0_beideLeer=t0.filter(leer).length;
o.tox0_warnKeineRisiken=t0.filter(s=>/^keine bekannten risiken\.?$/i.test(String(s.warning||'').trim())).length;
o.tox0_warnNennt_ungiftig=t0.filter(s=>/nicht giftig|ungiftig|unbedenklich|keine bekannten/i.test(String(s.warning||''))).length;
o.tox0_lookLeer=t0.filter(s=>!String(s.lookalike||'').trim()).length;
o.tox0_usesMehrfach=t0.filter(s=>{const k=String(s.uses||'').trim();return u.find(e=>e[0]===k)[1]>1;}).length;
// im ganzen Bestand ausserhalb der 233: wer traegt Satz 1 / Satz 2
const rest=DB.filter(s=>s.src!=='ergaenzung-2026-12');
o.rest_satz1=rest.filter(s=>String(s.uses||'').includes(S1)).length;o.rest_satz2=rest.filter(s=>String(s.uses||'').includes(S2)).length;
o.rest_satz2_leer=rest.filter(s=>String(s.uses||'').includes(S2)&&leer(s)).length;
o.beideLeerBsp=erg.filter(leer).map(s=>s.id+' '+s.name+' tox'+s.tox+' uses:"'+String(s.uses||'').slice(0,70)+'"');
fs.writeFileSync(__dirname+'/lader.out.json',JSON.stringify(o,null,1));console.log(JSON.stringify(o,null,1));
