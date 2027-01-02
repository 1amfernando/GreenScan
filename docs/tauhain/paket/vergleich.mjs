// Referenzmessung des mitgelieferten Prototyps. Kein Modell für Spielspass.
import * as r from './quellcode/src/rules.js'
import assert from 'node:assert/strict'
const day=d=>new Date(2027,0,1+d,12).getTime()
for(const [profil,tage,minutes] of [['Gelegentlich',3,5],['Regelmässig',5,10],['Intensiv',7,15]]){
 let s=r.fresh(day(0)),sessions=0,last=0,chest=0
 for(let d=0;d<365;d++){
  if(d%7>=tage)continue
  sessions++
  s=r.restore(JSON.parse(JSON.stringify(s)),day(d))
  for(let j=0;j<minutes*60;j+=30){
   const n=day(d)+j*1000
   r.tick(s,n)
   for(let i=0;i<s.open;i++){
    if(s.beds[i] && s.beds[i].end<=n)assert.ok(r.act(s,'harvest',i,n).ok)
    if(!s.beds[i]){
     const id=['carrot','strawberry','sunflower','lavender','carrot','carrot'][i]
     assert.ok(r.act(s,'plant',{i,id:s.coins>=r.crops[id].price?id:'carrot'},n).ok)
    }
    if(s.water&&!s.beds[i].watered)r.act(s,'water',i,n)
   }
   for(const m of s.daily.missions)if(m.value>=m.goal&&!m.claimed)r.act(s,'mission',m.id,n)
   if(!s.daily.chest&&s.daily.missions.every(m=>m.claimed))assert.ok(r.act(s,'chest',null,n).ok)
   if(!last&&r.level(s)>=5)last=d+1
   if(!chest&&s.stats.days>=14)chest=d+1
   for(const v of [s.coins,s.water,s.wood,s.xp])assert.ok(Number.isFinite(v)&&v>=0)
  }
 }
 console.log(JSON.stringify({profil,sessions,tagStufe5:last,tagTruhe14:chest,endstufe:r.level(s),truhen:s.stats.days}))
}
