import test from 'node:test'
import assert from 'node:assert/strict'
import * as r from '../src/rules.js'
import {laden,KEYS} from '../src/speicher.js'
import {wildArten} from '../src/inhalt/wiese-arten.js'
import {erzeugen} from '../werkzeug/arten.mjs'
import {readFile} from 'node:fs/promises'
const now=new Date(2027,0,2,12).getTime()
// Ein alter Garten, wie ihn die Version 1.0 wirklich speichert.
const alt=(extra={})=>{const s=r.fresh(now);delete s.meadow;delete s.ort;s.version=1;return Object.assign(s,{name:'Mein Hof',xp:1234,coins:99,wood:11,open:6,levels:{house:2,well:3,hive:1},found:['bee'],collection:['carrot','strawberry','lavender'],trip:{id:'forest',end:now+5000}},{stats:{planted:9,harvested:7,watered:4,scans:1,visitors:1,days:3}},extra)}
const speicher=(init={},voll=()=>false)=>{const m=new Map(Object.entries(init));return {m,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){if(voll(k))throw Error('QuotaExceededError');m.set(k,String(v))}}}

test('Blühzeiten stammen unverändert aus dem Katalog',async()=>{
 assert.equal(await readFile(new URL('../src/inhalt/wiese-arten.js',import.meta.url),'utf8'),await erzeugen())
})
test('alter Garten wird migriert, Original bleibt byte-gleich, erneutes Laden vergibt nichts doppelt',()=>{
 const raw=JSON.stringify(alt()),st=speicher({[KEYS.v1]:raw})
 const a=laden(st,now)
 assert.equal(a.status,'migriert');assert.equal(a.writable,true)
 assert.equal(st.m.get(KEYS.v1),raw);assert.equal(st.m.get(KEYS.backup),raw)
 const s=a.state
 assert.equal(s.version,2)
 for(const k of ['name','xp','coins','wood','open','levels','found','collection','trip','beds','stats'])assert.deepEqual(s[k],JSON.parse(raw)[k],k)
 assert.equal(s.meadow.open,false);assert.equal(s.ort,'garten')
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
 assert.equal(r.chapter1(s).ready,false)
 assert.equal(r.act(s,'path',null,now).ok,false)
 assert.equal(r.act(s,'ort','wiese',now).ok,false)
 assert.equal(r.act(s,'wild',{i:0,id:'W022'},now).ok,false)
 Object.assign(s,{xp:900,coins:100,wood:10,collection:['carrot','strawberry','sunflower'],found:['bee']});s.stats.watered=3
 assert.equal(r.chapter1(s).ready,true)
 assert.ok(r.act(s,'path',null,now).ok);assert.equal(s.meadow.open,true);assert.equal(s.coins,60);assert.equal(s.wood,6)
 assert.equal(r.act(s,'path',null,now).ok,false);assert.equal(s.coins,60)
 assert.ok(r.act(s,'ort','wiese',now).ok);assert.equal(s.ort,'wiese')
})
const offen=()=>{const s=r.fresh(now);s.meadow.open=true;s.ort='wiese';s.coins=100;s.wood=10;return s}
test('Wiese: Gäste kommen durch gleichzeitige Blüte, jeder nur einmal, mit Begründung',()=>{
 const s=offen()
 assert.ok(r.act(s,'wild',{i:0,id:'W022'},now).ok);assert.equal(s.coins,100,'Gänseblümchen ist gratis')
 assert.equal(s.meadow.guests.length,0)
 assert.ok(r.act(s,'wild',{i:1,id:'P069'},now).ok)
 assert.deepEqual(s.meadow.guests,['bee']);const c=s.coins
 assert.ok(s.found.includes('bee'))
 assert.ok(r.act(s,'wild',{i:2,id:'P156'},now).ok)
 assert.ok(s.meadow.guests.includes('butterfly'));assert.equal(s.meadow.guests.filter(g=>g==='bee').length,1)
 assert.ok(s.coins<c+20)
 for(const g of s.meadow.guests)assert.ok(r.guest(g).warum.length>10)
})
test('Gartenbiene zählt rückwirkend und wird nicht doppelt belohnt',()=>{
 const s=offen();s.found=['bee']
 r.act(s,'wild',{i:0,id:'W022'},now);const c=s.coins;r.act(s,'wild',{i:1,id:'W022'},now)
 assert.deepEqual(s.meadow.guests,['bee']);assert.equal(s.coins,c);assert.equal(s.found.length,1)
})
test('beide Nisthilfen ändern die nächste Aufgabe und bleiben zugänglich',()=>{
 for(const [erst,dann,gast] of [['hecke','sand','bumblebee'],['sand','hecke','wildbee']]){
  const s=offen()
  assert.equal(r.meadowTask(s).id,'nisthilfe')
  assert.ok(r.act(s,'nest',erst,now).ok);assert.equal(r.meadowTask(s).id,erst)
  r.act(s,'wild',{i:0,id:erst==='hecke'?'P015':'P069'},now)
  assert.ok(s.meadow.guests.includes(gast),gast)
  assert.ok(r.act(s,'nest',dann,now).ok);assert.deepEqual(s.meadow.nest,[erst,dann])
  assert.equal(r.act(s,'nest',dann,now).ok,false)
 }
})
test('Blütenpfad: April bis September ist abgedeckt',()=>{
 const s=offen();r.act(s,'nest','hecke',now)
 r.act(s,'wild',{i:0,id:'P156'},now);assert.notEqual(r.meadowTask(s).id,'fertig')
 assert.deepEqual(r.bloomGaps(s),[4,5])
 r.act(s,'wild',{i:1,id:'P015'},now);assert.deepEqual(r.bloomGaps(s),[]);assert.equal(r.meadowTask(s).id,'fertig')
})
test('Wiese wird gespeichert und unverändert wieder geöffnet; Unsinn wird abgelehnt',()=>{
 const st=speicher(),s=offen();r.act(s,'wild',{i:3,id:'P043'},now);r.act(s,'nest','sand',now);r.act(s,'month',7,now)
 st.setItem(KEYS.v2,JSON.stringify(s))
 assert.deepEqual(laden(st,now).state,s)
 for(const bad of [m=>m.fields[0]='X999',m=>m.fields.push(null),m=>m.nest=['zaun'],m=>m.month=13,m=>m.guests=['bee','bee'],m=>m.open='ja']){
  const k=JSON.parse(JSON.stringify(s));bad(k.meadow);assert.throws(()=>r.restore(k,now))
 }
})
