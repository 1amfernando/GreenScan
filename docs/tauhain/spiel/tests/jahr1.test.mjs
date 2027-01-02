import test from 'node:test'
import assert from 'node:assert/strict'
import * as r from '../src/rules.js'
import {laden,KEYS} from '../src/speicher.js'
import {wildArten} from '../src/inhalt/arten.js'
import {erzeugen} from '../werkzeug/arten.mjs'
import {readFile} from 'node:fs/promises'
const now=new Date(2027,0,2,12).getTime()
// Ein alter Garten, wie ihn die Version 1.0 wirklich speichert.
const alt=(extra={})=>{const s=r.fresh(now);delete s.gebiete;delete s.ort;s.version=1;return Object.assign(s,{name:'Mein Hof',xp:1234,coins:99,wood:11,open:6,levels:{house:2,well:3,hive:1},found:['bee'],collection:['carrot','strawberry','lavender'],trip:{id:'forest',end:now+5000}},{stats:{planted:9,harvested:7,watered:4,scans:1,visitors:1,days:3}},extra)}
const speicher=(init={},voll=()=>false)=>{const m=new Map(Object.entries(init));return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){if(voll(k))throw Error('QuotaExceededError');m.set(k,String(v))}}}

test('Zeiten und Namen stammen unverändert aus dem Katalog',async()=>{
 assert.equal(await readFile(new URL('../src/inhalt/arten.js',import.meta.url),'utf8'),await erzeugen())
})
test('alter Garten wird migriert, Original bleibt byte-gleich, erneutes Laden vergibt nichts doppelt',()=>{
 const raw=JSON.stringify(alt()),st=speicher({[KEYS.v1]:raw})
 const a=laden(st,now)
 assert.equal(a.status,'migriert');assert.equal(a.writable,true)
 assert.equal(st.m.get(KEYS.v1),raw);assert.equal(st.m.get(KEYS.backup),raw)
 const s=a.state
 assert.equal(s.version,2)
 for(const k of ['name','xp','coins','wood','open','levels','found','collection','trip','beds','stats'])assert.deepEqual(s[k],JSON.parse(raw)[k],k)
 assert.equal(s.gebiete.wiese.open,false);assert.equal(s.ort,'garten')
 const b=laden(st,now)
 assert.equal(b.status,'geladen');assert.deepEqual(b.state,s)
})
test('XP über der neuen Skala bleiben erhalten',()=>{
 const s=laden(speicher({[KEYS.v1]:JSON.stringify(alt({xp:50000}))}),now).state
 assert.equal(s.xp,50000);assert.equal(r.level(s),150);assert.equal(r.progress(s).ueber,50000-14900)
})
test('defekte und neuere Stände bleiben unangetastet',()=>{
 for(const [init,status] of [[{[KEYS.v1]:'{kaputt'},'defekt'],[{[KEYS.v2]:'{"version":9}'},'neuer'],[{[KEYS.v2]:'[1]',[KEYS.v1]:JSON.stringify(alt())},'defekt']]){
  const st=speicher(init),a=laden(st,now)
  assert.equal(a.status,status);assert.equal(a.writable,false);assert.deepEqual([...st.m],Object.entries(init))
 }
})
test('voller Speicher: kein halber Umzug, Original bleibt',()=>{
 const raw=JSON.stringify(alt())
 for(const k of [KEYS.backup,KEYS.v2]){
  const st=speicher({[KEYS.v1]:raw},x=>x===k),a=laden(st,now)
  assert.equal(a.status,'unspeicherbar');assert.equal(st.m.get(KEYS.v1),raw);assert.equal(st.m.has(KEYS.v2),false);assert.equal(a.state.name,'Mein Hof')
 }
})
test('Kapitel 1: Wiese erst mit Stufe, drei Arten, Wasser, Gast und Blumenweg',()=>{
 const s=r.fresh(now)
 assert.equal(r.opening(s,'wiese').ready,false)
 assert.equal(r.act(s,'open','wiese',now).ok,false)
 assert.equal(r.act(s,'ort','wiese',now).ok,false)
 assert.equal(r.act(s,'sow',{i:0,id:'W022'},now).ok,false)
 Object.assign(s,{xp:900,coins:100,wood:10,collection:['carrot','strawberry','sunflower'],found:['bee']});s.stats.watered=3
 assert.equal(r.opening(s,'wiese').ready,true)
 assert.ok(r.act(s,'open','wiese',now).ok);assert.equal(s.gebiete.wiese.open,true);assert.equal(s.coins,60);assert.equal(s.wood,6)
 assert.equal(r.act(s,'open','wiese',now).ok,false);assert.equal(s.coins,60)
 assert.ok(r.act(s,'ort','wiese',now).ok);assert.equal(s.ort,'wiese')
})
const offen=(id='wiese')=>{const s=r.fresh(now);s.gebiete[id].open=true;s.ort=id;s.coins=200;s.wood=20;return s}
const sae=(s,i,id)=>r.act(s,'sow',{i,id},now),bau=(s,k)=>r.act(s,'build',k,now)
test('Wiese: Gäste kommen durch gleichzeitige Blüte, jeder nur einmal, mit Begründung',()=>{
 const s=offen(),z=s.gebiete.wiese
 assert.ok(sae(s,0,'W022').ok);assert.equal(s.coins,200,'Gänseblümchen ist gratis')
 assert.equal(z.guests.length,0)
 assert.ok(sae(s,1,'P069').ok);assert.deepEqual(z.guests,['bee']);assert.ok(s.found.includes('bee'))
 assert.ok(sae(s,2,'P156').ok)
 assert.ok(z.guests.includes('butterfly'));assert.equal(z.guests.filter(g=>g==='bee').length,1)
 for(const g of z.guests)assert.ok(r.guest(g).warum.length>10)
})
test('Gartenbiene zählt rückwirkend und wird nicht doppelt belohnt',()=>{
 const s=offen();s.found=['bee']
 sae(s,0,'W022');const c=s.coins;sae(s,1,'W022')
 assert.deepEqual(s.gebiete.wiese.guests,['bee']);assert.equal(s.coins,c);assert.equal(s.found.length,1)
})
test('beide Nisthilfen ändern die nächste Aufgabe und bleiben zugänglich',()=>{
 for(const [erst,dann,gast] of [['hecke','sand','bumblebee'],['sand','hecke','wildbee']]){
  const s=offen()
  assert.equal(r.task(s,'wiese').id,'bauen')
  assert.ok(bau(s,erst).ok);assert.equal(r.task(s,'wiese').id,erst)
  sae(s,0,erst==='hecke'?'P015':'P069')
  assert.ok(s.gebiete.wiese.guests.includes(gast),gast)
  assert.ok(bau(s,dann).ok);assert.deepEqual(s.gebiete.wiese.bauten,[erst,dann])
  assert.equal(bau(s,dann).ok,false)
 }
})
test('Blütenpfad: April bis September abgedeckt, und einmal erreicht bleibt erreicht',()=>{
 const s=offen();bau(s,'hecke')
 sae(s,0,'P156');assert.notEqual(r.task(s,'wiese').id,'fertig')
 assert.deepEqual(r.gaps(s,'wiese'),[4,5])
 sae(s,1,'P015');assert.deepEqual(r.gaps(s,'wiese'),[]);assert.equal(s.gebiete.wiese.done,true)
 sae(s,1,'P156');assert.equal(r.task(s,'wiese').id,'fertig')
})
test('Wald öffnet erst nach dem Blütenpfad und Stufe 23',()=>{
 const s=offen();s.xp=2200
 assert.equal(r.act(s,'open','wald',now).ok,false)
 s.gebiete.wiese.done=true;assert.ok(r.act(s,'open','wald',now).ok);assert.equal(s.coins,120);assert.equal(s.wood,12)
})
test('Wald: Totholz, Moos und Pilze rufen Gäste; der Pilzpfad braucht alle drei',()=>{
 const s=offen('wald'),z=s.gebiete.wald
 sae(s,0,'M038');assert.deepEqual(z.guests,['snail'])
 assert.ok(bau(s,'totholz').ok);sae(s,1,'F012');sae(s,2,'F040')
 assert.ok(z.guests.includes('assel'));assert.ok(z.guests.includes('beetle'))
 assert.equal(z.done,false,'erst zwei Pilzfelder');sae(s,3,'F002');assert.equal(z.done,true)
 assert.equal(sae(s,0,'W022').ok,false,'Wiesenblume gehört nicht in den Wald')
})
test('Landschaften werden gespeichert und unverändert wieder geöffnet; Unsinn wird abgelehnt',()=>{
 const st=speicher(),s=offen();sae(s,3,'P043');bau(s,'sand');r.act(s,'month',7,now)
 st.setItem(KEYS.v2,JSON.stringify(s))
 assert.deepEqual(laden(st,now).state,s)
 for(const bad of [g=>g.wiese.fields[0]='F002',g=>g.wiese.fields.push(null),g=>g.wiese.bauten=['zaun'],g=>g.wiese.month=13,g=>g.wiese.guests=['bee','bee'],g=>g.wiese.open='ja',g=>g.mond={}]){
  const k=JSON.parse(JSON.stringify(s));bad(k.gebiete);assert.throws(()=>r.restore(k,now))
 }
 const alt=JSON.parse(JSON.stringify(s));delete alt.gebiete.wald;assert.equal(r.restore(alt,now).gebiete.wald.open,false,'neues Kapitel wird ergänzt')
})
