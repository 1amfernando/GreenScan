import test from 'node:test'
import assert from 'node:assert/strict'
import * as r from '../src/rules.js'
import {jahr,profile} from '../sim/jahr.mjs'
const now=new Date(2027,0,4,12).getTime(),TAG=86400000
const ernte=(s,id,n)=>{s.beds[0]={id,start:n-1,end:n,watered:false};const vor=s.xp;assert.ok(r.act(s,'harvest',0,n).ok);return s.xp-vor}
test('dieselbe schnelle Ernte füllt nur den Topf ihrer Art, Vielfalt den Tagestopf',()=>{
 const s=r.fresh(now)
 let karotte=0;for(let i=0;i<200;i++)karotte+=ernte(s,'carrot',now)
 assert.equal(karotte,r.XP.art)
 let alle=karotte;for(const id of Object.keys(r.crops))for(let i=0;i<20;i++)alle+=ernte(s,id,now)
 assert.equal(alle,r.XP.tag)
 assert.equal(ernte(s,'carrot',now+TAG),3,'neuer Tag, neuer Topf')
})
test('Aufträge und Truhe geben Erfahrung, jede genau einmal',()=>{
 const s=r.fresh(now);s.daily.missions.forEach(m=>m.value=m.goal);const vor=s.xp
 for(const m of s.daily.missions){assert.ok(r.act(s,'mission',m.id,now).ok);assert.equal(r.act(s,'mission',m.id,now).ok,false)}
 assert.ok(r.act(s,'chest',null,now).ok);assert.equal(r.act(s,'chest',null,now).ok,false)
 assert.equal(s.xp-vor,3*r.XP.auftrag+r.XP.truhe)
})
test('Uhr zurückstellen gibt keinen zweiten Tag und blockiert das Wasser nicht',()=>{
 const s=r.fresh(now);s.daily.chest=true
 r.tick(s,now-TAG);assert.equal(s.daily.chest,true,'gestern gibt keine neue Truhe')
 s.water=0;r.tick(s,now-TAG+200000);assert.ok(s.water>0,'Wasser läuft nach der Rückstellung weiter')
 r.tick(s,now+TAG);assert.equal(s.daily.chest,false)
 r.tick(s,now-30*TAG);assert.equal(s.day,'2026-12-05','eine weit vorgestellte Uhr wird wieder angenommen')
})
test('Stände aus M1 ohne Tagestopf werden geladen; negative Töpfe nicht',()=>{
 const s=r.fresh(now);delete s.daily.xp
 assert.deepEqual(r.restore(JSON.parse(JSON.stringify(s)),now).daily.xp,{})
 s.daily.xp={carrot:-5};assert.throws(()=>r.restore(JSON.parse(JSON.stringify(s)),now))
})
test('Jahreslauf (je Profil 2 Varianten): Korridore, keine blockierten Ziele, nichts doppelt',()=>{
 for(const p of profile)for(let v=0;v<2;v++){const e=jahr(p,v)
  assert.deepEqual(e.verstoesse,[],p.name)
  if(p.korridor)for(const [tag,[von,bis]] of Object.entries(p.korridor))assert.ok(e.stufe[tag]>=von&&e.stufe[tag]<=bis,p.name+' Tag '+tag+': '+e.stufe[tag])}
})
